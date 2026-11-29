from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Label = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]
Money = Annotated[int, Field(ge=0, le=10_000_000)]
Channel = Literal["Self website", "Amazon", "Myntra", "Corporate gifting", "Popups"]
Status = Literal["kept", "returned", "rto"]


class Order(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    id: Label
    placed: date
    channel: Channel
    payment: Literal["COD", "Prepaid"]
    pincode: Annotated[str, StringConstraints(pattern=r"^[0-9]{6}$")]
    sku: Label
    color: Label
    cohort: Literal["Sale", "Regular"]
    status: Status
    gross: Money
    cogs: Money
    fees: Money
    outbound: Money
    refund: Money
    utm: Label | None = None
    creator_code: Label | None = None
    survey: Label | None = None

    @model_validator(mode="after")
    def valid_refund(self):
        if self.refund > self.gross or (self.status != "returned" and self.refund):
            raise ValueError(
                "Only post-delivery returns record a refund, up to gross sales."
            )
        return self


class Ticket(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    order_id: Label
    reason: Label


class Inspection(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    order_id: Label
    grade: Literal["A", "B", "C", "In transit"]
    pickup: Money
    handling: Money
    markdown: Money
    days: Annotated[int, Field(ge=0, le=365)]


class Spend(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    creative: Label
    amount: Money
    month: (
        Annotated[str, StringConstraints(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")] | None
    ) = None


class ProductSpec(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, allow_inf_nan=False)
    capacity: Annotated[float, Field(gt=0, le=150)] | None = None
    laptop: Annotated[float, Field(gt=0, le=30)] | None = None


class SimulationCosts(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    one_time: Money = 0
    monthly: Money = 0


class SourceBundle(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    name: Label = "Uploaded return records"
    data_kind: Literal["synthetic", "provided"] = "provided"
    orders: tuple[Order, ...] = Field(min_length=1, max_length=2_000)
    tickets: tuple[Ticket, ...] = Field(default=(), max_length=2_000)
    inspections: tuple[Inspection, ...] = Field(default=(), max_length=2_000)
    spend: tuple[Spend, ...] = Field(default=(), max_length=200)
    creator_codes: dict[Label, Label] = Field(default_factory=dict, max_length=100)
    specifications: dict[Label, ProductSpec] = Field(
        default_factory=dict, max_length=100
    )
    simulation_costs: SimulationCosts | None = None

    @model_validator(mode="after")
    def check_links(self):
        orders = {order.id: order for order in self.orders}
        if len(orders) != len(self.orders):
            raise ValueError("Order IDs must be unique.")
        for rows in (self.tickets, self.inspections):
            ids = {row.order_id for row in rows}
            if len(ids) != len(rows) or not ids <= orders.keys():
                raise ValueError(
                    "Each source needs unique order IDs present in orders."
                )
        if any(orders[row.order_id].status != "returned" for row in self.inspections):
            raise ValueError(
                "A reverse inspection must reference a post-delivery return."
            )
        months = {order.placed.strftime("%Y-%m") for order in self.orders}
        if any(row.month and row.month not in months for row in self.spend):
            raise ValueError("Spend months must exist in the order date range.")
        if len({(row.creative.casefold(), row.month) for row in self.spend}) != len(
            self.spend
        ):
            raise ValueError(
                "Spend must be aggregated to one row per creative and month."
            )
        if len({code.casefold() for code in self.creator_codes}) != len(
            self.creator_codes
        ):
            raise ValueError("Creator codes must be unique regardless of letter case.")
        return self


CREATOR_CODES = {"RIYA15": "Riya packing reel", "ANANYA15": "Ananya colour reel"}

_ORDERS = (
    (
        "W01",
        "Self website",
        "COD",
        "400001",
        "Sage Green",
        "Sale",
        "returned",
        None,
        "ANANYA15",
        "Instagram",
    ),
    (
        "W02",
        "Self website",
        "COD",
        "400001",
        "Dusty Rose",
        "Sale",
        "returned",
        "Ananya colour reel",
        None,
        None,
    ),
    (
        "W03",
        "Self website",
        "COD",
        "110001",
        "Black",
        "Regular",
        "rto",
        None,
        None,
        None,
    ),
    (
        "W04",
        "Self website",
        "COD",
        "110001",
        "Black",
        "Regular",
        "kept",
        "Laptop fit ad",
        None,
        None,
    ),
    (
        "W05",
        "Self website",
        "Prepaid",
        "560001",
        "Black",
        "Regular",
        "returned",
        "Laptop fit ad",
        None,
        None,
    ),
    (
        "W06",
        "Self website",
        "Prepaid",
        "560001",
        "Sage Green",
        "Regular",
        "kept",
        None,
        "RIYA15",
        None,
    ),
    (
        "W07",
        "Self website",
        "Prepaid",
        "400001",
        "Black",
        "Sale",
        "returned",
        None,
        "RIYA15",
        "Instagram",
    ),
    (
        "W08",
        "Self website",
        "Prepaid",
        "400001",
        "Dusty Rose",
        "Regular",
        "kept",
        None,
        None,
        "Ananya colour reel",
    ),
    ("W09", "Self website", "COD", "110001", "Black", "Sale", "rto", None, None, None),
    (
        "W10",
        "Self website",
        "Prepaid",
        "560001",
        "Black",
        "Regular",
        "kept",
        None,
        None,
        None,
    ),
    (
        "A01",
        "Amazon",
        "Prepaid",
        "400001",
        "Black",
        "Sale",
        "returned",
        None,
        None,
        None,
    ),
    (
        "A02",
        "Amazon",
        "Prepaid",
        "400001",
        "Black",
        "Regular",
        "kept",
        None,
        None,
        None,
    ),
    (
        "M01",
        "Myntra",
        "Prepaid",
        "560001",
        "Black",
        "Regular",
        "returned",
        None,
        None,
        None,
    ),
    ("M02", "Myntra", "COD", "110001", "Dusty Rose", "Sale", "kept", None, None, None),
    (
        "C01",
        "Corporate gifting",
        "Prepaid",
        "560001",
        "Black",
        "Regular",
        "kept",
        None,
        None,
        None,
    ),
    (
        "P01",
        "Popups",
        "Prepaid",
        "400001",
        "Sage Green",
        "Sale",
        "kept",
        None,
        None,
        None,
    ),
)
_REASONS = {
    "W01": "Colour differs from the reel",
    "W02": "Ordered both colours during sale",
    "W05": "16-inch laptop does not fit",
    "W07": "Expected more capacity after packing reel",
    "A01": "Sizing unclear in product images",
    "M01": "Listing advertised older 30 L version",
}

DEMO = SourceBundle(
    orders=tuple(
        Order(
            id=id_,
            placed=date(2026, 8, 1 + index),
            channel=channel,
            payment=payment,
            pincode=pincode,
            sku="Commuter 28L",
            color=color,
            cohort=cohort,
            status=status,
            gross=3000,
            cogs=1150,
            fees=150,
            outbound=120,
            refund=3000 if status == "returned" else 0,
            utm=utm,
            creator_code=code,
            survey=survey,
        )
        for index, (
            id_,
            channel,
            payment,
            pincode,
            color,
            cohort,
            status,
            utm,
            code,
            survey,
        ) in enumerate(_ORDERS)
    ),
    tickets=tuple(
        Ticket(order_id=id_, reason=reason) for id_, reason in _REASONS.items()
    ),
    inspections=tuple(
        Inspection(
            order_id=id_,
            grade=grade,
            pickup=165,
            handling=45,
            markdown=1200 if grade == "B" else 0,
            days=days,
        )
        for id_, grade, days in (
            ("W01", "A", 9),
            ("W02", "In transit", 8),
            ("W05", "A", 10),
            ("W07", "B", 11),
            ("A01", "A", 8),
            ("M01", "A", 9),
        )
    ),
    spend=tuple(
        Spend(creative=creative, amount=amount)
        for creative, amount in (
            ("Riya packing reel", 1100),
            ("Ananya colour reel", 1400),
            ("Laptop fit ad", 1200),
        )
    ),
)
