from math import ceil, floor
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from .analytics import MONTHS, percentage
from .datasets import active_dataset
from .finance import ObservedEconomics, scoped_economics
from .pilot_data import SourceBundle
from .workspace import actor

router = APIRouter(prefix="/api/v1", dependencies=[Depends(actor)])
Percent = Annotated[float, Field(ge=0, le=100)]
Amount = Annotated[float, Field(ge=0, le=1_000_000_000)]
SalesChannel = Literal[
    "Shopify", "Self website", "Amazon", "Myntra", "Corporate gifting", "Popups"
]


class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    period: Annotated[str, Field(min_length=1, max_length=16)] = "Aug 2026"
    channel: Literal["all"] | SalesChannel = "all"
    channels: tuple[SalesChannel, ...] = Field(default=(), max_length=5)
    orders: Annotated[int, Field(ge=1, le=100_000_000)]
    baseline: Percent
    after: Percent
    pickup: Annotated[float, Field(ge=0, le=1_000_000)] | None = None
    target: Percent = 12
    coverage: Percent = 100
    eligibility: Percent = 100
    volumeChange: Annotated[float, Field(ge=-100, le=1000)] = 0
    months: Annotated[int, Field(ge=1, le=120)] = 1
    orderValue: Amount | None = None
    refundShare: Percent | None = None
    refund: Amount | None = None
    fee: Amount | None = None
    contribution: Percent | None = None
    baselineRevenue: Amount | None = None
    baselineContribution: (
        Annotated[float, Field(ge=-1_000_000_000, le=1_000_000_000)] | None
    ) = None
    shopifyPickup: Amount | None = None
    amazonPickup: Amount | None = None
    myntraPickup: Amount | None = None
    handling: Amount | None = None
    refurbishment: Amount | None = None
    disposal: Amount | None = None
    restockShare: Percent | None = None
    recovery: Amount | None = None
    oneTimeCost: Amount | None = None
    recurringCost: Amount | None = None
    lowRate: Percent | None = None
    highRate: Percent | None = None
    lowPickup: Amount | None = None
    highPickup: Amount | None = None
    lowRefund: Amount | None = None
    highRefund: Amount | None = None


def weighted_pickup(data: Scenario, bundle: SourceBundle | None) -> float | None:
    overrides = {
        "Shopify": data.shopifyPickup,
        "Self website": data.shopifyPickup,
        "Amazon": data.amazonPickup,
        "Myntra": data.myntraPickup,
    }
    names = set(data.channels) or ({data.channel} if data.channel != "all" else set())
    if bundle is None:
        selected = [
            (name, orders, None)
            for name, orders, _ in MONTHS.get(data.period, [])
            if not names or name in names
        ]
    else:
        inspections = {row.order_id: row.pickup for row in bundle.inspections}
        relevant = [
            order
            for order in bundle.orders
            if order.placed.strftime("%Y-%m") == data.period
            and (not names or order.channel in names)
        ]
        if not relevant:
            raise HTTPException(
                422, "Select a period and channels in the active dataset."
            )
        selected = []
        for name in {order.channel for order in relevant}:
            returns = [
                order
                for order in relevant
                if order.channel == name and order.status == "returned"
            ]
            if returns:
                covered = all(order.id in inspections for order in returns)
                observed = (
                    sum(inspections[order.id] for order in returns) / len(returns)
                    if covered
                    else None
                )
                selected.append((name, len(returns), observed))
        if not selected:
            return data.pickup
    if not selected:
        raise HTTPException(422, "Select available sales channels for this period.")
    weighted = []
    for name, weight, observed in selected:
        override = overrides.get(name)
        cost = (
            override
            if override is not None
            else data.pickup
            if data.pickup is not None
            else observed
        )
        if cost is None:
            return None
        weighted.append((weight, cost))
    return sum(weight * cost for weight, cost in weighted) / sum(
        weight for weight, _ in weighted
    )


def unit_impact(
    data: Scenario,
    observed: ObservedEconomics | None,
    refund: float | None,
    pickup: float | None,
) -> float | None:
    if refund is None or pickup is None:
        return None
    if observed is None:
        required = (
            data.contribution,
            data.fee,
            data.handling,
            data.refurbishment,
            data.disposal,
            data.restockShare,
            data.recovery,
        )
        if any(value is None for value in required):
            return None
    if data.contribution is not None:
        retained = refund * data.contribution / 100
    elif observed and observed.complete_returns:
        # Grade C costs are already written off in the baseline ledger.
        incremental_cogs = sum(
            order.cogs
            for order in observed.returns
            if observed.inspections[order.id].grade != "C"
        ) / len(observed.returns)
        retained = refund - incremental_cogs
    else:
        return None
    handling = data.handling
    markdown = 0
    if observed and observed.complete_returns:
        volume = len(observed.returns)
        if handling is None:
            handling = observed.ledger["handling"] / volume
        markdown = observed.ledger["markdown"] / volume
    if handling is None:
        return None
    recovery = (data.restockShare or 0) * (data.recovery or 0) / 100
    return (
        retained
        + pickup * data.eligibility / 100
        + handling
        + markdown
        + (data.fee or 0)
        + (data.refurbishment or 0)
        + (data.disposal or 0)
        - recovery
    )


@router.post("/simulation")
def simulate(data: Scenario, subject: Annotated[str, Depends(actor)]):
    bundle = active_dataset(subject)
    names = set(data.channels) or ({data.channel} if data.channel != "all" else set())
    observed = scoped_economics(bundle, data.period, names) if bundle else None
    pickup = weighted_pickup(data, bundle)
    coverage = data.coverage / 100
    eligibility = data.eligibility / 100
    orders = floor(data.orders * (1 + data.volumeChange / 100) + 0.5)
    baseline_returns = floor(data.orders * data.baseline / 100 + 0.5)
    comparable_returns = floor(orders * data.baseline / 100 + 0.5)

    def effective(rate: float) -> float:
        return data.baseline + (rate - data.baseline) * coverage

    effective_rate = effective(data.after)
    returns = floor(orders * effective_rate / 100 + 0.5)
    avoided = comparable_returns - returns
    refund = data.refund
    if refund is None and data.orderValue is not None and data.refundShare is not None:
        refund = data.orderValue * data.refundShare / 100
    if refund is None and observed and observed.returns:
        refund = observed.ledger["refunds"] / len(observed.returns)
    per_return = unit_impact(data, observed, refund, pickup)
    baseline_revenue = data.baselineRevenue
    baseline_contribution = data.baselineContribution
    one_time, recurring = data.oneTimeCost, data.recurringCost
    assumed_zero = False
    if observed:
        if observed.delivered:
            scale = orders / observed.delivered
            if baseline_revenue is None:
                baseline_revenue = observed.ledger["retained"] * scale
            if (
                baseline_contribution is None
                and observed.ledger["contribution"] is not None
            ):
                baseline_contribution = observed.ledger["contribution"] * scale
        imported = bundle.simulation_costs
        assumed_zero = imported is None and (one_time is None or recurring is None)
        if one_time is None:
            one_time = imported.one_time if imported else 0
        if recurring is None:
            recurring = imported.monthly if imported else 0

    net = break_even = payback = margin = None
    break_even_unattainable = no_payback = False
    refunds_avoided = (
        0
        if avoided == 0 and observed
        else avoided * refund
        if refund is not None
        else None
    )
    benefit = (
        0
        if avoided == 0 and observed
        else avoided * per_return
        if per_return is not None
        else None
    )
    if one_time is not None and recurring is not None:
        action_cost = one_time + recurring * data.months
        if benefit is not None:
            net = benefit - action_cost
            monthly = benefit / data.months - recurring
            if monthly > 0 or (one_time == 0 and monthly == 0):
                payback = one_time / monthly if monthly > 0 else 0
            else:
                no_payback = True
        if orders and per_return is not None and per_return > 0:
            maximum_returns = comparable_returns - ceil(action_cost / per_return)
            if floor(orders * effective(0) / 100 + 0.5) <= maximum_returns:
                break_even = (
                    data.baseline
                    if action_cost == 0
                    else percentage(maximum_returns, orders)
                )
            else:
                break_even_unattainable = True
        elif orders and observed and not action_cost:
            break_even = data.baseline
    if baseline_revenue is not None and refunds_avoided is not None:
        revenue = baseline_revenue + refunds_avoided
        if revenue > 0 and baseline_contribution is not None and net is not None:
            margin = 100 * (baseline_contribution + net) / revenue

    def sensitivity(rate, pickup_override, refund_override):
        if rate is None and pickup_override is None and refund_override is None:
            return None
        count = floor(
            orders * effective(data.after if rate is None else rate) / 100 + 0.5
        )
        avoided = comparable_returns - count
        per_pickup = pickup if pickup_override is None else pickup_override
        per_refund = refund if refund_override is None else refund_override
        return {
            "returns": count,
            "savings": avoided * per_pickup * eligibility
            if per_pickup is not None
            else None,
            "refunds": avoided * per_refund if per_refund is not None else None,
        }

    return {
        "effectiveRate": effective_rate,
        "effectivePickup": pickup,
        "baselineReturns": baseline_returns,
        "scenarioReturns": returns,
        "scenarioOrders": orders,
        "avoided": avoided,
        "pickupSavings": avoided * pickup * eligibility if pickup is not None else None,
        "refundsAvoided": refunds_avoided,
        "reduction": data.baseline - effective_rate,
        "targetMet": effective_rate < data.target,
        "net": net,
        "contributionMargin": margin,
        "breakEven": break_even,
        "payback": payback,
        "breakEvenUnattainable": break_even_unattainable,
        "noPayback": no_payback,
        "financialBasis": {
            "oneTimeCost": one_time,
            "monthlyCost": recurring,
            "assumedZeroCosts": assumed_zero,
            "allocatedSpend": observed.allocated_spend,
            "missingInspections": observed.ledger["missingInspections"],
            "missingSpend": observed.ledger["marketing"] is None,
        }
        if observed
        else None,
        "low": sensitivity(data.lowRate, data.lowPickup, data.lowRefund),
        "high": sensitivity(data.highRate, data.highPickup, data.highRefund),
    }
