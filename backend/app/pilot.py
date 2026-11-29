from collections import Counter, defaultdict
from statistics import mean
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from .analytics import percentage
from .datasets import active_dataset
from .pilot_data import CREATOR_CODES, DEMO, Label, Order, ProductSpec, SourceBundle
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


def attribution(
    order: Order, creatives: dict[str, str], codes: dict[str, str]
) -> tuple[str, str | None]:
    for method, value in (
        ("UTM", order.utm),
        ("Creator code", codes.get((order.creator_code or "").upper())),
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
    codes = CREATOR_CODES | {
        key.upper(): value for key, value in bundle.creator_codes.items()
    }
    spend_totals = Counter()
    for row in bundle.spend:
        spend_totals[spend[row.creative.casefold()]] += row.amount
    assigned = defaultdict(list)
    methods = Counter()
    for order in orders:
        if order.status != "rto":
            method, creative = attribution(order, spend, codes)
            methods[method] += 1
            if creative:
                assigned[creative].append(order)
    creatives = []
    for creative, amount in spend_totals.items():
        matched = assigned[creative]
        gross = sum(order.gross for order in matched)
        refunds = sum(order.refund for order in matched)
        creatives.append(
            {
                "label": creative,
                "matched": len(matched),
                "returns": sum(order.status == "returned" for order in matched),
                "spend": amount,
                "gross": gross,
                "refunds": refunds,
                "retained": gross - refunds,
                "grossRoas": round(gross / amount, 2) if amount else None,
                "retainedRoas": round((gross - refunds) / amount, 2)
                if amount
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
    complete = len(inspections) == len(returned) and (
        "spend" in bundle.model_fields_set or mode == "synthetic"
    )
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
        "name": bundle.name,
        "dataKind": bundle.data_kind,
        "specifications": list(bundle.specifications),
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
        else evidence_findings(links)
        if mode == "active"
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
def demo_report(subject: Annotated[str, Depends(actor)]):
    bundle = active_dataset(subject)
    if bundle:
        return report(bundle, "active")
    return report(DEMO, "synthetic")


@router.get("/sample")
def sample():
    return DEMO


@router.post("/analyze")
def analyze(bundle: SourceBundle):
    return report(bundle, "submitted")


def evidence_findings(links: list[dict]) -> list[dict]:
    rules = (
        (
            "colour",
            "Review colour expectations",
            "Compare regular-light product imagery and the stated variant with the complaints.",
            ("colour", "color", "filtered"),
        ),
        (
            "bracketing",
            "Review sale and multi-colour ordering",
            "Compare return reasons for sale and regular cohorts before changing the policy.",
            ("ordered two", "bracket", "sale", "free return"),
        ),
        (
            "marketplace",
            "Verify dimensions in marketplace listings",
            "Audit marketplace specifications and imagery against the approved version.",
            ("listing", "30 l"),
        ),
        (
            "fit",
            "Verify laptop fit claims",
            "Compare the sizing claim with the approved fit and measured sleeve dimensions.",
            ("laptop", "sleeve", "16-inch"),
        ),
        (
            "capacity",
            "Review packing expectations",
            "Compare the demo packing sequence and product dimensions against the reported capacity gap.",
            ("capacity", "packing"),
        ),
    )
    findings = []
    for id_, title, hypothesis, terms in rules:
        matched = [
            row
            for row in links
            if any(term in (row["ticket"] or "").casefold() for term in terms)
        ]
        if matched:
            findings.append(
                {
                    "id": id_,
                    "title": title,
                    "hypothesis": hypothesis,
                    "evidence": [row["id"] for row in matched[:8]],
                    "matches": len(matched),
                }
            )
    return findings


SKU = "Commuter 28L"
DEMO_SPEC = ProductSpec(capacity=28, laptop=15.6)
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
def guide_return(data: CXRequest, subject: Annotated[str, Depends(actor)]):
    uploaded = active_dataset(subject)
    bundle = uploaded or DEMO
    order = next((order for order in bundle.orders if order.id == data.orderId), None)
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
    help_text = REASONS[data.reason]
    if uploaded and data.reason in ("Laptop fit", "Capacity"):
        spec = bundle.specifications.get(order.sku) if order else None
        if data.reason == "Laptop fit" and spec and spec.laptop:
            help_text = f"Check the rated {spec.laptop:g}-inch fit and ask support to confirm your laptop dimensions."
        elif data.reason == "Capacity" and spec and spec.capacity:
            help_text = f"Compare what you need to carry with the {spec.capacity:g} L product spec."
        else:
            help_text = "Ask support to confirm the product dimensions from the approved specification."
    return {**capture, "signal": data.reason, "help": help_text}


class Claim(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    sku: Label = SKU
    capacity: Annotated[float, Field(gt=0, le=150)] | None = None
    laptop: Annotated[float, Field(gt=0, le=30)] | None = None
    colourAdjusted: bool = False


@router.post("/claim")
def check_claim(data: Claim, subject: Annotated[str, Depends(actor)]):
    bundle = active_dataset(subject)
    spec = (
        bundle.specifications.get(data.sku)
        if bundle
        else DEMO_SPEC
        if data.sku == SKU
        else None
    )
    issues = []
    if spec is None:
        issues.append("Supply an approved product specification for this SKU.")
    else:
        if data.capacity is not None and spec.capacity is None:
            issues.append("Approved capacity is missing.")
        elif data.capacity is not None and data.capacity != spec.capacity:
            issues.append(f"Capacity must match {spec.capacity:g} L.")
        if data.laptop is not None and spec.laptop is None:
            issues.append("Approved laptop fit is missing.")
        elif data.laptop is not None and data.laptop > spec.laptop:
            issues.append(f"The verified laptop claim is up to {spec.laptop:g} inches.")
    if data.colourAdjusted:
        issues.append(
            "Review the colour against an unfiltered reference before publishing."
        )
    if data.capacity is None and data.laptop is None:
        issues.append("Enter a numeric claim for comparison.")
    return {
        "sku": data.sku,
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
