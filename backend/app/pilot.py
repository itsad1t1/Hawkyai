from collections import Counter, defaultdict
from statistics import mean
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from .analytics import percentage
from .pilot_data import CREATOR_CODES, DEMO, Label, Order, SourceBundle
from .workspace import actor

router = APIRouter(prefix="/api/v1/pilot", dependencies=[Depends(actor)])

FINDINGS = (
    (
        "colour",
        "Filtered colour reel",
        ("W01",),
        "Check whether neutral lighting and labelled swatches reduce colour mismatch.",
        ("colour", "color", "ananya", "filter", "sage", "rose"),
    ),
    (
        "bracketing",
        "Sale and multi-colour ordering",
        ("W02",),
        "Test clearer colour comparison during sales. The fixture cannot isolate the free-return policy.",
        ("sale", "bracket", "policy", "season", "free return"),
    ),
    (
        "marketplace",
        "Marketplace sizing and listing version",
        ("A01", "M01"),
        "Verify dimensions in Amazon imagery and replace the older 30 L Myntra claim.",
        ("amazon", "myntra", "marketplace", "listing", "channels"),
    ),
    (
        "fit",
        "Laptop fit claim",
        ("W05",),
        "Test replacing the 16-inch claim with the verified 15.6-inch spec and pocket dimensions.",
        ("fit", "laptop", "16-inch", "defect", "quality"),
    ),
    (
        "capacity",
        "Packing expectations",
        ("W07",),
        "Show a measured packing list in the Riya reel and track capacity-related returns.",
        ("capacity", "riya", "pack", "creator", "roas"),
    ),
)


def attribution(order: Order, creatives: dict[str, str]) -> tuple[str, str | None]:
    for method, value in (
        ("UTM", order.utm),
        ("Creator code", CREATOR_CODES.get((order.creator_code or "").upper())),
        ("Survey", order.survey),
    ):
        if value and value.casefold() in creatives:
            return method, creatives[value.casefold()]
    return "Unknown", None


def counts(orders: list[Order]) -> dict:
    status = Counter(order.status for order in orders)
    delivered = len(orders) - status["rto"]
    return {
        "attempted": len(orders),
        "delivered": delivered,
        "returned": status["returned"],
        "returnRate": percentage(status["returned"], delivered),
        "rto": status["rto"],
        "rtoRate": percentage(status["rto"], len(orders)),
    }


def grouped(orders: tuple[Order, ...], key) -> list[dict]:
    groups = defaultdict(list)
    for order in orders:
        groups[key(order)].append(order)
    return [{"label": label, **counts(rows)} for label, rows in sorted(groups.items())]


def report(bundle: SourceBundle, mode: str) -> dict:
    orders = bundle.orders
    tickets = {row.order_id: row for row in bundle.tickets}
    inspections = {row.order_id: row for row in bundle.inspections}
    spend = {row.creative.casefold(): row.creative for row in bundle.spend}
    assigned = defaultdict(list)
    methods = Counter()
    for order in orders:
        if order.status != "rto":
            method, creative = attribution(order, spend)
            methods[method] += 1
            if creative:
                assigned[creative].append(order)
    creatives = []
    for row in bundle.spend:
        matched = assigned[row.creative]
        gross = sum(order.gross for order in matched)
        refunds = sum(order.refund for order in matched)
        creatives.append(
            {
                "label": row.creative,
                "matched": len(matched),
                "spend": row.amount,
                "gross": gross,
                "refunds": refunds,
                "retained": gross - refunds,
                "grossRoas": round(gross / row.amount, 2) if row.amount else None,
                "retainedRoas": round((gross - refunds) / row.amount, 2)
                if row.amount
                else None,
            }
        )
    delivered = [order for order in orders if order.status != "rto"]
    returned = [order for order in delivered if order.status == "returned"]
    gross = sum(order.gross for order in delivered)
    refunds = sum(order.refund for order in returned)
    retained = gross - refunds
    pickup = sum(row.pickup for row in bundle.inspections)
    handling = sum(row.handling for row in bundle.inspections)
    markdown = sum(row.markdown for row in bundle.inspections)
    cogs = sum(
        order.cogs
        for order in delivered
        if order.status == "kept"
        or (order.id in inspections and inspections[order.id].grade == "C")
    )
    fees = sum(order.fees for order in orders)
    outbound = sum(order.outbound for order in orders)
    marketing = sum(row.amount for row in bundle.spend)
    contribution = (
        retained - pickup - handling - markdown - cogs - fees - outbound - marketing
    )
    complete = len(inspections) == len(returned)
    closed = [row.days for row in bundle.inspections if row.grade != "In transit"]
    website = tuple(order for order in orders if order.channel == "Self website")
    links = [
        {
            "id": order.id,
            "channel": order.channel,
            "sku": order.sku,
            "color": order.color,
            "cohort": order.cohort,
            "ticket": tickets[order.id].reason if order.id in tickets else None,
            "grade": inspections[order.id].grade if order.id in inspections else None,
        }
        for order in returned
    ]
    return {
        "mode": mode,
        "from": min(order.placed for order in orders),
        "through": max(order.placed for order in orders),
        "channels": grouped(orders, lambda order: order.channel),
        "payment": grouped(website, lambda order: order.payment),
        "pincodes": grouped(website, lambda order: order.pincode),
        "pincodePayment": grouped(
            website, lambda order: f"{order.pincode} / {order.payment}"
        ),
        "cohorts": grouped(
            orders, lambda order: f"{order.sku} / {order.color} / {order.cohort}"
        ),
        "creatives": creatives,
        "attribution": {
            key: methods[key] for key in ("UTM", "Creator code", "Survey", "Unknown")
        },
        "links": links,
        "findings": [
            {
                "id": id_,
                "title": title,
                "evidence": evidence,
                "hypothesis": hypothesis,
            }
            for id_, title, evidence, hypothesis, _ in FINDINGS
        ]
        if mode == "synthetic"
        else [],
        "ledger": {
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
            "contribution": contribution if complete else None,
            "margin": round(contribution / retained * 100, 1)
            if retained and complete
            else None,
            "inTransit": sum(row.grade == "In transit" for row in bundle.inspections),
            "averageClosedDays": round(mean(closed), 1) if closed else None,
            "missingInspections": len(returned) - len(inspections),
        },
        "websiteReturnRate": counts(list(website))["returnRate"],
    }


@router.get("")
def demo_report():
    return report(DEMO, "synthetic")


@router.get("/sample")
def sample():
    return DEMO


@router.post("/analyze")
def analyze(bundle: SourceBundle):
    return report(bundle, "submitted")


SKU = "Commuter 28L"
CAPACITY_LITRES = 28
LAPTOP_INCHES = 15.6
Reason = Literal["Laptop fit", "Capacity", "Colour", "Damage", "Changed mind", "Other"]
REASONS = {
    "Laptop fit": "Check the rated 15.6-inch fit and ask support to confirm your laptop dimensions.",
    "Capacity": "Compare what you need to carry with the 28 L spec and request an example packing list.",
    "Colour": "Ask support for a photo in neutral daylight and confirm the colour on the order.",
    "Damage": "Keep the packaging and share photos with support for review.",
    "Changed mind": "Offer a colour comparison or the current exchange and return options.",
    "Other": "Capture a specific reason and hand off to support.",
}


class CXRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    reason: Reason
    orderId: Label
    detail: Annotated[str, Field(min_length=3, max_length=300)]


@router.post("/cx")
def guide_return(data: CXRequest):
    order = next((order for order in DEMO.orders if order.id == data.orderId), None)
    capture = {
        "orderId": data.orderId,
        "detail": data.detail,
        "linked": order is not None,
    }
    if order and order.status == "rto":
        return {
            **capture,
            "signal": "Delivery exception",
            "help": "Route to delivery support and verify the shipment status.",
        }
    return {**capture, "signal": data.reason, "help": REASONS[data.reason]}


class Claim(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    capacity: Annotated[float, Field(gt=0, le=100)] | None = None
    laptop: Annotated[float, Field(gt=0, le=30)] | None = None
    colourAdjusted: bool = False


@router.post("/claim")
def check_claim(data: Claim):
    issues = []
    if data.capacity is not None and data.capacity != CAPACITY_LITRES:
        issues.append(f"Capacity must match {CAPACITY_LITRES} L.")
    if data.laptop is not None and data.laptop > LAPTOP_INCHES:
        issues.append(f"The verified laptop claim is up to {LAPTOP_INCHES} inches.")
    if data.colourAdjusted:
        issues.append(
            "Review the colour against an unfiltered reference before publishing."
        )
    if data.capacity is None and data.laptop is None:
        issues.append("Enter a numeric claim for comparison.")
    return {
        "sku": SKU,
        "status": "Hold for review" if issues else "Spec checks passed",
        "issues": issues,
    }


class Scorecard(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    return_rate: Annotated[float, Field(ge=0, le=100)]
    margin: Annotated[float, Field(ge=-1000, le=100)]
    conversion_delta: Annotated[float, Field(ge=-100, le=100)]
    volume_delta: Annotated[float, Field(ge=-100, le=1000)]


@router.post("/scorecard")
def scorecard(data: Scorecard):
    checks = {
        "Website returns below 12%": data.return_rate < 12,
        "Contribution margin at least 18%": data.margin >= 18,
        "Conversion maintained": data.conversion_delta >= 0,
        "Delivered volume maintained": data.volume_delta >= 0,
    }
    return {"checks": checks, "met": all(checks.values())}
