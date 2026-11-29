from dataclasses import dataclass

from .pilot_data import Inspection, Order, SourceBundle


def return_ledger(
    orders: list[Order] | tuple[Order, ...],
    inspections: dict[str, Inspection],
    marketing: float | None,
) -> dict:
    delivered = [order for order in orders if order.status != "rto"]
    returned = [order for order in delivered if order.status == "returned"]
    known = [inspections[order.id] for order in returned if order.id in inspections]
    gross = sum(order.gross for order in delivered)
    refunds = sum(order.refund for order in returned)
    retained = gross - refunds
    pickup = sum(row.pickup for row in known)
    handling = sum(row.handling for row in known)
    markdown = sum(row.markdown for row in known)
    cogs = sum(
        order.cogs
        for order in delivered
        if order.status == "kept"
        or (order.id in inspections and inspections[order.id].grade == "C")
    )
    fees = sum(order.fees for order in orders)
    outbound = sum(order.outbound for order in orders)
    missing = len(returned) - len(known)
    contribution = (
        retained - pickup - handling - markdown - cogs - fees - outbound - marketing
        if not missing and marketing is not None
        else None
    )
    return {
        "gross": gross,
        "refunds": refunds,
        "retained": retained,
        "pickup": pickup,
        "handling": handling,
        "markdown": markdown,
        "cogs": cogs,
        "fees": fees,
        "outbound": outbound,
        "marketing": marketing,
        "contribution": contribution,
        "margin": round(contribution / retained * 100, 1)
        if retained and contribution is not None
        else None,
        "missingInspections": missing,
    }


@dataclass(frozen=True)
class ObservedEconomics:
    delivered: int
    returns: list[Order]
    inspections: dict[str, Inspection]
    ledger: dict
    allocated_spend: bool

    @property
    def complete_returns(self) -> bool:
        return bool(self.returns) and not self.ledger["missingInspections"]


def scoped_economics(
    bundle: SourceBundle,
    period: str,
    channels: set[str],
) -> ObservedEconomics | None:
    period_orders = [
        order for order in bundle.orders if order.placed.strftime("%Y-%m") == period
    ]
    orders = [
        order for order in period_orders if not channels or order.channel in channels
    ]
    if not orders:
        return None
    marketing = None
    allocated = False
    if "spend" in bundle.model_fields_set:
        single_month = all(
            order.placed.strftime("%Y-%m") == period for order in bundle.orders
        )
        if single_month or all(row.month for row in bundle.spend):
            spend = sum(
                row.amount
                for row in bundle.spend
                if single_month or row.month == period
            )
            if len(orders) == len(period_orders) or spend == 0:
                marketing = spend
            else:
                gross = sum(
                    order.gross for order in period_orders if order.status != "rto"
                )
                if gross:
                    selected_gross = sum(
                        order.gross for order in orders if order.status != "rto"
                    )
                    marketing = spend * selected_gross / gross
                    allocated = True
    inspections = {row.order_id: row for row in bundle.inspections}
    return ObservedEconomics(
        delivered=sum(order.status != "rto" for order in orders),
        returns=[order for order in orders if order.status == "returned"],
        inspections=inspections,
        ledger=return_ledger(orders, inspections, marketing),
        allocated_spend=allocated,
    )
