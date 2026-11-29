from collections import Counter, defaultdict
from statistics import mean
from typing import Annotated

from fastapi import APIRouter, Depends

from .analytics import percentage
from .datasets import active_dataset
from .pilot import counts, grouped, report
from .pilot_data import Order, SourceBundle
from .workspace import actor

router = APIRouter(prefix="/api/v1/dataset")
Subject = Annotated[str, Depends(actor)]


def month_key(order: Order) -> str:
    return order.placed.strftime("%Y-%m")


def split_months(bundle: SourceBundle) -> dict[str, list[Order]]:
    months = defaultdict(list)
    for order in bundle.orders:
        months[month_key(order)].append(order)
    return dict(sorted(months.items()))


def return_totals(orders: list[Order]) -> dict:
    row = counts(orders)
    return {
        "orders": row["delivered"],
        "returns": row["returned"],
        "rate": row["returnRate"],
    }


def channel_metrics(orders: list[Order], name: str, inspections: dict) -> dict:
    delivered = [order for order in orders if order.status != "rto"]
    returned = [order for order in delivered if order.status == "returned"]
    inspected = [inspections[order.id] for order in returned if order.id in inspections]
    return {
        "name": name,
        **return_totals(orders),
        "gross_sales_inr": sum(order.gross for order in delivered),
        "reported_refunds_inr": sum(order.refund for order in returned),
        "average_refund_inr": round(mean(order.refund for order in returned), 2)
        if returned
        else None,
        "average_pickup_inr": round(mean(item.pickup for item in inspected), 2)
        if inspected
        else None,
        "inspected": len(inspected),
    }


def overview(bundle: SourceBundle) -> dict:
    months = split_months(bundle)
    inspections = {row.order_id: row for row in bundle.inspections}
    items = []
    spend_provided = "spend" in bundle.model_fields_set
    for month, orders in months.items():
        channels = [
            channel_metrics(
                [order for order in orders if order.channel == name], name, inspections
            )
            for name in sorted({order.channel for order in orders})
        ]
        ids = {order.id for order in orders}
        matching_spend = tuple(
            row for row in bundle.spend if row.month == month or len(months) == 1
        )
        complete_spend = spend_provided and (
            len(months) == 1 or all(row.month for row in bundle.spend)
        )
        fields = {
            "orders": orders,
            "inspections": tuple(inspections[id_] for id_ in ids & inspections.keys()),
            **({"spend": matching_spend} if complete_spend else {}),
        }
        monthly_ledger = report(SourceBundle(**fields), "submitted")["ledger"]
        items.append(
            {
                "period": month,
                "channels": channels,
                "totals": return_totals(orders),
                "net_revenue_inr": monthly_ledger["retained"],
                "contribution_margin_pct": monthly_ledger["margin"],
            }
        )
    return {"data_mode": "uploaded", "months": items}


def dashboard(bundle: SourceBundle) -> dict:
    analytics = overview(bundle)
    latest = analytics["months"][-1]
    current = [order for order in bundle.orders if month_key(order) == latest["period"]]
    website = [order for order in current if order.channel == "Self website"]
    tickets = {row.order_id: row.reason for row in bundle.tickets}
    inspections = {row.order_id: row for row in bundle.inspections}
    website_returns = [order for order in website if order.status == "returned"]
    reasons = Counter(
        tickets[order.id] for order in website_returns if order.id in tickets
    )
    reason_rows = [
        {"name": reason, "value": count} for reason, count in reasons.most_common()
    ]
    grades = [
        inspections[order.id].grade
        for order in website_returns
        if order.id in inspections and inspections[order.id].grade != "In transit"
    ]
    products = defaultdict(list)
    for order in current:
        products[(order.sku, order.color)].append(order)
    analysis = report(bundle, "active")
    website_count = counts(website)
    return {
        "name": bundle.name,
        "dataKind": bundle.data_kind,
        "overview": analytics,
        "returns": {
            "data_mode": "uploaded",
            "month": latest,
            "website": channel_metrics(website, "Self website", inspections),
            "reasons": reason_rows,
            "top_reason": reason_rows[0] if reason_rows else None,
            "products": [
                {"product": sku, "sku": sku, "colour": colour, **return_totals(orders)}
                for (sku, colour), orders in sorted(products.items())
            ],
            "cohorts": [
                {
                    "name": row["label"],
                    "orders": row["delivered"],
                    "returns": row["returned"],
                    "rate": row["returnRate"],
                }
                for row in grouped(tuple(website), lambda order: order.cohort)
            ],
            "return_to_origin": {
                "orders": website_count["attempted"],
                "count": website_count["rto"],
                "rate": website_count["rtoRate"],
            },
            "unused_grade_a_pct": percentage(grades.count("A"), len(grades)),
        },
        "creatives": analysis["creatives"],
        "attribution": analysis["attribution"],
        "findings": analysis["findings"],
        "sources": [
            {"name": name, "count": count}
            for name, count in [
                *sorted(Counter(order.channel for order in bundle.orders).items()),
                ("Meta Ads", len(bundle.spend)),
                ("Freshdesk", len(bundle.tickets)),
                ("Returns QC", len(bundle.inspections)),
            ]
        ],
    }


@router.get("/dashboard")
def read_dashboard(subject: Subject):
    bundle = active_dataset(subject)
    return dashboard(bundle) if bundle else None
