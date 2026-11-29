from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .workspace import actor

router = APIRouter(prefix="/api/v1", dependencies=[Depends(actor)])
Channel = Literal["Shopify", "Amazon", "Myntra"]
Period = Literal["Jul 2026", "Aug 2026"]

# Synthetic counts from the approved workspace. Returns are customer-initiated.
MONTHS: dict[Period, list[tuple[Channel, int, int]]] = {
    "Jul 2026": [("Shopify", 1180, 272), ("Amazon", 580, 83), ("Myntra", 320, 102)],
    "Aug 2026": [("Shopify", 1250, 269), ("Amazon", 600, 81), ("Myntra", 350, 109)],
}
WEBSITE_FINANCIALS = {"Jul 2026": (2310000, 558000), "Aug 2026": (2480000, 542000)}
REASONS = [
    ("Laptop fit", 88),
    ("Capacity", 66),
    ("Colour", 44),
    ("Quality", 31),
    ("Other", 40),
]
PRODUCTS = [
    ("Commuter 28L", "CM28-BLK", "Onyx", 460, 125),
    ("Commuter 28L", "CM28-OLV", "Olive", 280, 71),
    ("Voyager 40L", "VG40-NVY", "Navy", 300, 48),
    ("Campus 22L", "CP22-SND", "Sand", 210, 25),
]
COHORTS = [("First purchase", 820, 205), ("Repeat customer", 430, 64)]
LATEST: Period = "Aug 2026"
CREATIVE_COHORTS = [
    ("CR-041", 106, 34, 234600, 78200, 48875),
    ("CR-052", 80, 23, 165025, 48300, 40250),
    ("CR-063", 125, 18, 195000, 30000, 50000),
]


def percentage(count: int, orders: int) -> float | None:
    if orders == 0:
        return None
    rounded = (Decimal(count) * 100 / orders).quantize(
        Decimal("0.1"), rounding=ROUND_HALF_UP
    )
    return float(rounded)


class ReturnCounts(BaseModel):
    orders: int
    returns: int
    rate: float | None


class ChannelMetrics(ReturnCounts):
    name: Channel
    gross_sales_inr: int | None
    reported_refunds_inr: int | None


class Month(BaseModel):
    period: Period
    channels: list[ChannelMetrics]
    totals: ReturnCounts
    net_revenue_inr: int | None = None
    contribution_margin_pct: float | None = None


class OverviewResponse(BaseModel):
    data_mode: Literal["synthetic"] = "synthetic"
    months: list[Month]


class Reason(BaseModel):
    name: str
    value: int


class Product(ReturnCounts):
    product: str
    sku: str
    colour: str


class Cohort(ReturnCounts):
    name: str


class ReturnToOrigin(BaseModel):
    orders: int
    count: int
    rate: float | None


class ReturnsResponse(BaseModel):
    data_mode: Literal["synthetic"] = "synthetic"
    month: Month
    website: ChannelMetrics
    reasons: list[Reason]
    top_reason: Reason
    products: list[Product]
    cohorts: list[Cohort]
    return_to_origin: ReturnToOrigin
    unused_grade_a_pct: int


def month_data(period: Period) -> Month:
    revenue, refunds = WEBSITE_FINANCIALS[period]
    channels = [
        ChannelMetrics(
            name=name,
            orders=orders,
            returns=returns,
            rate=percentage(returns, orders),
            gross_sales_inr=revenue if name == "Shopify" else None,
            reported_refunds_inr=refunds if name == "Shopify" else None,
        )
        for name, orders, returns in MONTHS[period]
    ]
    orders = sum(row.orders for row in channels)
    returns = sum(row.returns for row in channels)
    return Month(
        period=period,
        channels=channels,
        totals=ReturnCounts(
            orders=orders, returns=returns, rate=percentage(returns, orders)
        ),
    )


@router.get("/overview")
def overview() -> OverviewResponse:
    return OverviewResponse(months=[month_data(period) for period in MONTHS])


@router.get("/analytics/creatives")
def creative_summary():
    return {
        "data_mode": "synthetic",
        "creatives": [
            {
                "id": id_,
                "orders": orders,
                "returns": returns,
                "gross": round(gross / spend, 1),
                "retained": round((gross - refunds) / spend, 1),
            }
            for id_, orders, returns, gross, refunds, spend in CREATIVE_COHORTS
        ],
    }


@router.get("/analytics/returns")
def returns_summary() -> ReturnsResponse:
    month = month_data(LATEST)
    website = next(row for row in month.channels if row.name == "Shopify")
    reasons = [Reason(name=name, value=count) for name, count in REASONS]
    return ReturnsResponse(
        month=month,
        website=website,
        reasons=reasons,
        top_reason=max(reasons, key=lambda reason: reason.value),
        products=[
            Product(
                product=name,
                sku=sku,
                colour=colour,
                orders=orders,
                returns=returns,
                rate=percentage(returns, orders),
            )
            for name, sku, colour, orders, returns in PRODUCTS
        ],
        cohorts=[
            Cohort(
                name=name,
                orders=orders,
                returns=returns,
                rate=percentage(returns, orders),
            )
            for name, orders, returns in COHORTS
        ],
        return_to_origin=ReturnToOrigin(
            orders=website.orders, count=52, rate=percentage(52, website.orders)
        ),
        unused_grade_a_pct=78,
    )
