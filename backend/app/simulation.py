from math import ceil, floor
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from .analytics import MONTHS, Period, percentage
from .workspace import actor

router = APIRouter(prefix="/api/v1", dependencies=[Depends(actor)])
Percent = Annotated[float, Field(ge=0, le=100)]
Amount = Annotated[float, Field(ge=0, le=1_000_000_000)]


class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    period: Period = "Aug 2026"
    channel: Literal["all", "Shopify", "Amazon", "Myntra"] = "all"
    orders: Annotated[int, Field(ge=1, le=100_000_000)]
    baseline: Percent
    after: Percent
    pickup: Annotated[float, Field(ge=0, le=1_000_000)]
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


def weighted_pickup(data: Scenario) -> float:
    overrides = {
        "Shopify": data.shopifyPickup,
        "Amazon": data.amazonPickup,
        "Myntra": data.myntraPickup,
    }
    selected = [
        (name, orders)
        for name, orders, _ in MONTHS[data.period]
        if data.channel in ("all", name)
    ]
    return sum(
        orders * (overrides[name] if overrides[name] is not None else data.pickup)
        for name, orders in selected
    ) / sum(orders for _, orders in selected)


@router.post("/simulation")
def simulate(data: Scenario):
    pickup = weighted_pickup(data)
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
    per_return = None
    costs = (
        refund,
        data.contribution,
        data.fee,
        data.handling,
        data.refurbishment,
        data.disposal,
        data.restockShare,
        data.recovery,
    )
    if all(value is not None for value in costs):
        (
            refund_value,
            margin,
            fee,
            handling,
            refurbishment,
            disposal,
            restock,
            recovery,
        ) = costs
        per_return = (
            refund_value * margin / 100
            + fee
            + pickup * eligibility
            + handling
            + refurbishment
            + disposal
            - restock * recovery / 100
        )
    net = monthly = break_even = payback = margin = None
    refunds_avoided = avoided * refund if refund is not None else None
    if per_return is not None and data.recurringCost is not None:
        monthly = avoided * per_return / data.months - data.recurringCost
        if data.oneTimeCost is not None:
            action_cost = data.oneTimeCost + data.recurringCost * data.months
            net = avoided * per_return - action_cost
            if monthly > 0:
                payback = data.oneTimeCost / monthly
            if per_return > 0 and orders:
                maximum_returns = comparable_returns - ceil(action_cost / per_return)
                if floor(orders * effective(0) / 100 + 0.5) <= maximum_returns:
                    break_even = percentage(maximum_returns, orders)
    if data.baselineRevenue is not None and refunds_avoided is not None:
        revenue = data.baselineRevenue + refunds_avoided
        if revenue > 0 and data.baselineContribution is not None and net is not None:
            margin = 100 * (data.baselineContribution + net) / revenue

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
            "savings": avoided * per_pickup * eligibility,
            "refunds": avoided * per_refund if per_refund is not None else None,
        }

    return {
        "effectiveRate": effective_rate,
        "effectivePickup": pickup,
        "baselineReturns": baseline_returns,
        "scenarioReturns": returns,
        "scenarioOrders": orders,
        "avoided": avoided,
        "pickupSavings": avoided * pickup * eligibility,
        "refundsAvoided": refunds_avoided,
        "reduction": data.baseline - effective_rate,
        "targetMet": effective_rate < data.target,
        "net": net,
        "contributionMargin": margin,
        "breakEven": break_even,
        "payback": payback,
        "low": sensitivity(data.lowRate, data.lowPickup, data.lowRefund),
        "high": sensitivity(data.highRate, data.highPickup, data.highRefund),
    }
