"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Card, Heading, Metric, Tag } from "./primitives";
import { pilotRequest } from "./pilot-api";

type Count = {
  label: string;
  attempted: number;
  delivered: number;
  returned: number;
  returnRate: number | null;
  rto: number;
  rtoRate: number | null;
};
type Report = {
  mode: "synthetic" | "submitted" | "active";
  name: string;
  dataKind: "synthetic" | "provided";
  specifications: string[];
  from: string;
  through: string;
  channels: Count[];
  payment: Count[];
  pincodes: Count[];
  pincodePayment: Count[];
  cohorts: Count[];
  attribution: Record<string, number>;
  creatives: {
    label: string;
    matched: number;
    spend: number;
    gross: number;
    refunds: number;
    retained: number;
    grossRoas: number | null;
    retainedRoas: number | null;
  }[];
  links: {
    id: string;
    channel: string;
    sku: string;
    color: string;
    cohort: string;
    ticket: string | null;
    grade: string | null;
  }[];
  findings: {
    id: string;
    title: string;
    evidence: string[];
    hypothesis: string;
  }[];
  ledger: {
    gross: number;
    refunds: number;
    retained: number;
    pickup: number;
    handling: number;
    markdown: number;
    cogs: number;
    fees: number;
    outbound: number;
    marketing: number | null;
    contribution: number | null;
    margin: number | null;
    inTransit: number;
    averageClosedDays: number | null;
    missingInspections: number;
  };
  websiteReturnRate: number | null;
};

const rup = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const money = (value: number | null) =>
  value === null ? "Unavailable" : rup.format(value);
const percent = (value: number | null) =>
  value === null ? "Unavailable" : value.toFixed(1) + "%";
const roas = (value: number | null) =>
  value === null ? "Unavailable" : value.toFixed(2) + "×";
const message = (error: unknown) =>
  error instanceof Error ? error.message : "Try again.";

function Table({
  label,
  headers,
  rows,
}: {
  label: string;
  headers: string[];
  rows: { id: string; cells: ReactNode[] }[];
}) {
  if (!rows.length) return <p className="muted">No matching records.</p>;
  return (
    <div className="pilot-table">
      <table aria-label={label}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th scope="col" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id}>
              <th scope="row">{cells[0]}</th>
              {cells.slice(1).map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReturnsTable({ label, rows }: { label: string; rows: Count[] }) {
  return (
    <Table
      label={label}
      headers={[
        "Group",
        "Attempted",
        "Delivered",
        "Returned",
        "Return rate",
        "RTO",
        "RTO rate",
      ]}
      rows={rows.map((row) => ({
        id: row.label,
        cells: [
          row.label,
          row.attempted,
          row.delivered,
          row.returned,
          percent(row.returnRate),
          row.rto,
          percent(row.rtoRate),
        ],
      }))}
    />
  );
}

function ToolForm<Result>({
  operation,
  children,
  submit,
  input,
  render,
}: {
  operation: string;
  children: ReactNode;
  submit: string;
  input: (data: FormData) => object;
  render: (result: Result) => ReactNode;
}) {
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setResult(undefined);
    try {
      setResult(
        await pilotRequest<Result>(
          operation,
          input(new FormData(event.currentTarget)),
        ),
      );
    } catch (error) {
      setError(message(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="pilot-form" onSubmit={run}>
      <fieldset disabled={pending}>{children}</fieldset>
      <button type="submit" className="primary-button" disabled={pending}>
        {pending ? "Running…" : submit}
      </button>
      {error && <p role="alert">{error}</p>}
      {result !== undefined && (
        <div className="report-evidence" role="status">
          {render(result)}
        </div>
      )}
    </form>
  );
}

const reasons = [
  "Laptop fit",
  "Capacity",
  "Colour",
  "Damage",
  "Changed mind",
  "Other",
];

function PilotTools({ report }: { report?: Report }) {
  const active = report?.mode === "active";
  const specs = active ? report.specifications : ["Commuter 28L"];
  return (
    <>
      <div className="split">
        <Card
          title="Return intake and early help"
          description="Look up an order in the active records and capture a specific reason for the support handoff."
        >
          <ToolForm<{
            signal: string;
            help: string;
            linked: boolean;
            detail: string;
            orderId: string;
          }>
            operation="cx"
            submit="Get return guidance"
            input={(data) => Object.fromEntries(data)}
            render={(result) => (
              <>
                <strong>
                  {result.signal} · {result.orderId}
                </strong>
                <p>{result.help}</p>
                <p>
                  {result.detail} ·{" "}
                  {result.linked
                    ? "Linked pilot order"
                    : "Order match unavailable"}
                </p>
              </>
            )}
          >
            <label>
              Order ID
              <input
                required
                name="orderId"
                defaultValue={active ? report.links[0]?.id : "W05"}
                maxLength={80}
              />
            </label>
            <label>
              Reason
              <select name="reason">
                {reasons.map((reason) => (
                  <option key={reason}>{reason}</option>
                ))}
              </select>
            </label>
            <label>
              Customer detail
              <input
                name="detail"
                required
                minLength={3}
                maxLength={300}
                placeholder="My 16-inch laptop does not fit"
              />
            </label>
          </ToolForm>
        </Card>
        <div id="creative-check">
          <Card
            title="Creative spec approval"
            description="Compare each proposed claim with the approved product specification before publishing."
          >
            <ToolForm<{ status: string; issues: string[] }>
              operation="claim"
              submit="Check claims"
              input={(data) => ({
                sku: data.get("sku"),
                capacity:
                  data.get("capacity") === ""
                    ? null
                    : Number(data.get("capacity")),
                laptop:
                  data.get("laptop") === "" ? null : Number(data.get("laptop")),
                colourAdjusted: data.has("colour"),
              })}
              render={(result) => (
                <>
                  <strong>{result.status}</strong>
                  {result.issues.length > 0 && (
                    <ul>
                      {result.issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            >
              <label>
                Product
                {specs.length ? (
                  <select name="sku">
                    {specs.map((sku) => (
                      <option key={sku}>{sku}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    name="sku"
                    required
                    placeholder="Enter a product SKU"
                  />
                )}
              </label>
              <label>
                Claimed capacity (L)
                <input
                  name="capacity"
                  type="number"
                  min="0.1"
                  max="150"
                  step="0.1"
                  defaultValue={active ? undefined : "28"}
                />
              </label>
              <label>
                Claimed laptop size (inches)
                <input
                  name="laptop"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  defaultValue={active ? undefined : "16"}
                />
              </label>
              <label className="pilot-checkbox">
                <input type="checkbox" name="colour" /> Colour adjusted in
                production
              </label>
            </ToolForm>
          </Card>
        </div>
      </div>
      <Card
        title="Two-quarter scorecard"
        description="Enter measured website return rate, contribution margin, and changes against the pre-pilot conversion and delivered-volume baselines."
      >
        <div className="split">
          {["Quarter 1", "Quarter 2"].map((quarter) => (
            <div key={quarter}>
              <h3>{quarter}</h3>
              <ToolForm<{ checks: Record<string, boolean>; met: boolean }>
                operation="scorecard"
                submit={`Evaluate ${quarter.toLowerCase()}`}
                input={(data) =>
                  Object.fromEntries(
                    [...data].map(([key, value]) => [key, Number(value)]),
                  )
                }
                render={(result) => (
                  <>
                    <strong>
                      {result.met ? "All thresholds met" : "Follow-up needed"}
                    </strong>
                    <ul>
                      {Object.entries(result.checks).map(([label, pass]) => (
                        <li key={label}>
                          {label} · {pass ? "Met" : "Missed"}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              >
                <label>
                  Website return rate (%)
                  <input
                    name="return_rate"
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </label>
                <label>
                  Contribution margin (%)
                  <input
                    name="margin"
                    type="number"
                    required
                    min="-1000"
                    max="100"
                    step="0.1"
                  />
                </label>
                <label>
                  Conversion change (pp)
                  <input
                    name="conversion_delta"
                    type="number"
                    required
                    min="-100"
                    max="100"
                    step="0.1"
                  />
                </label>
                <label>
                  Delivered volume change (%)
                  <input
                    name="volume_delta"
                    type="number"
                    required
                    min="-100"
                    max="1000"
                    step="0.1"
                  />
                </label>
              </ToolForm>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

export function Pilot() {
  const router = useRouter();
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [json, setJson] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    pilotRequest<Report>("report", undefined, controller.signal)
      .then(setReport)
      .catch((error) => {
        if (!controller.signal.aborted) setError(message(error));
      });
    return () => controller.abort();
  }, []);
  async function loadSample() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/samples/breltz-return-pilot.json");
      if (!response.ok) throw new Error("The sample could not be loaded.");
      setJson(await response.text());
      setNotice("Sample loaded. Save to apply it across your workspace.");
    } catch (error) {
      setError(message(error));
    } finally {
      setPending(false);
    }
  }
  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      const saved = await pilotRequest<{ name: string; orders: number }>(
        "upload",
        JSON.parse(json),
      );
      setNotice(
        `${saved.name} saved. ${saved.orders} order records now power your workspace.`,
      );
      router.refresh();
      setReport(await pilotRequest<Report>("report"));
    } catch (error) {
      setError(
        error instanceof SyntaxError
          ? "Check the JSON format and try again."
          : message(error),
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <Heading
        title="Pilot analysis"
        description="Trace return drivers from order to ticket and inspection, then check the cost and proposed response."
      />
      <Card
        title="Source records"
        description="Upload a JSON bundle to update the dashboards, Simulation, and Intelligence Agent for your signed-in account. Use synthetic or de-identified records. Saving replaces the active bundle."
      >
        <form className="pilot-form" onSubmit={analyze}>
          <label>
            Upload JSON file
            <input
              type="file"
              accept=".json,application/json"
              disabled={pending}
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                if (!file) return;
                event.currentTarget.value = "";
                setError("");
                setNotice("");
                if (file.size > 2_000_000) {
                  setError("Choose a JSON file under 2 MB.");
                  return;
                }
                try {
                  setJson(await file.text());
                  setNotice(
                    file.name +
                      " loaded. Save to apply it across your workspace.",
                  );
                } catch {
                  setError("This file could not be read.");
                }
              }}
            />
          </label>
          <label>
            Source bundle (JSON)
            <textarea
              rows={6}
              value={json}
              onChange={(event) => setJson(event.target.value)}
              maxLength={2000000}
              disabled={pending}
            />
          </label>
          <div className="agent-controls">
            <button
              className="secondary-button"
              type="button"
              onClick={loadSample}
              disabled={pending}
            >
              Load sample records
            </button>
            <a
              className="secondary-button"
              href="/samples/breltz-return-pilot.json"
              download
            >
              Download sample JSON
            </a>
            <button
              className="primary-button"
              type="submit"
              disabled={!json.trim() || pending}
            >
              {pending ? "Working…" : "Save and apply dataset"}
            </button>
          </div>
          <div role="status">
            {report && (
              <>
                <Tag>
                  {report.mode === "active"
                    ? report.dataKind === "synthetic"
                      ? "Active uploaded simulation"
                      : "Active uploaded records"
                    : "Synthetic pilot sample"}
                </Tag>{" "}
                <span className="muted">
                  {report.mode === "active" ? report.name + " · " : ""}
                  {report.from} through {report.through}
                </span>
              </>
            )}
            {notice && <p>{notice}</p>}
          </div>
          {error && <p role="alert">{error}</p>}
        </form>
      </Card>
      {!report && !error && <p role="status">Loading pilot analysis…</p>}
      {report && (
        <>
          <Card
            title="Channels and delivery exceptions"
            description="Post-delivery return rate uses delivered orders. RTO rate uses attempted shipments."
          >
            <ReturnsTable label="Sales channels" rows={report.channels} />
            <div className="split">
              <div>
                <h3>Website payment methods</h3>
                <ReturnsTable label="Payment methods" rows={report.payment} />
              </div>
              <div>
                <h3>Website pincodes</h3>
                <ReturnsTable label="Pincodes" rows={report.pincodes} />
              </div>
            </div>
            <h3>Website pincode and payment cohorts</h3>
            <ReturnsTable
              label="Pincode and payment cohorts"
              rows={report.pincodePayment}
            />
            <h3>SKU, colour and sale cohorts</h3>
            <ReturnsTable label="SKU and sale cohorts" rows={report.cohorts} />
          </Card>
          <Card
            title="Creative retained ROAS"
            description="Uses one matched UTM, creator code or survey per delivered order, in that order. Unmatched orders remain unknown. These associations cannot establish causality."
          >
            <div className="metrics">
              {Object.entries(report.attribution).map(([method, total]) => (
                <Metric key={method} label={method} value={String(total)} />
              ))}
            </div>
            <Table
              label="Creative economics"
              headers={[
                "Creative",
                "Matched",
                "Spend",
                "Gross",
                "Refunds",
                "Retained",
                "Gross ROAS",
                "Retained ROAS",
              ]}
              rows={report.creatives.map((row) => ({
                id: row.label,
                cells: [
                  row.label,
                  row.matched,
                  money(row.spend),
                  money(row.gross),
                  money(row.refunds),
                  money(row.retained),
                  roas(row.grossRoas),
                  roas(row.retainedRoas),
                ],
              }))}
            />
          </Card>
          <Card
            title="Revenue leakage and reverse inventory"
            description="Contribution uses the submitted costs and paid media spend. Missing inspections suppress margin and contribution."
          >
            <div className="metrics">
              <Metric
                label="Website return rate"
                value={percent(report.websiteReturnRate)}
              />
              <Metric
                label="Retained revenue"
                value={money(report.ledger.retained)}
              />
              <Metric
                label="Contribution"
                value={money(report.ledger.contribution)}
              />
              <Metric
                label="Contribution margin"
                value={percent(report.ledger.margin)}
              />
              <Metric
                label="Units in reverse transit"
                value={String(report.ledger.inTransit)}
              />
              <Metric
                label="Average closed reverse days"
                value={
                  report.ledger.averageClosedDays === null
                    ? "Unavailable"
                    : String(report.ledger.averageClosedDays)
                }
              />
            </div>
            <Table
              label="Revenue and cost breakdown"
              headers={["Item", "Amount"]}
              rows={(
                [
                  ["Gross delivered sales", report.ledger.gross],
                  ["Refunds", report.ledger.refunds],
                  ["Reverse pickup", report.ledger.pickup],
                  ["Handling", report.ledger.handling],
                  ["Resale markdown", report.ledger.markdown],
                  ["Cost of goods", report.ledger.cogs],
                  ["Fees", report.ledger.fees],
                  ["Outbound", report.ledger.outbound],
                  ["Paid media", report.ledger.marketing],
                ] as const
              ).map(([label, value]) => ({
                id: label,
                cells: [label, money(value)],
              }))}
            />
            <p className="muted">
              {report.ledger.missingInspections} returns without inspection
              records
            </p>
          </Card>
          <div id="return-evidence">
            <Card
              title="Order, support and inspection evidence"
              description="Missing links are visible. Hypotheses need controlled tests or independent evidence."
            >
              <Table
                label="Linked returns"
                headers={[
                  "Order",
                  "Channel",
                  "SKU",
                  "Colour",
                  "Cohort",
                  "Support reason",
                  "QC grade",
                ]}
                rows={report.links.map((row) => ({
                  id: row.id,
                  cells: [
                    <span id={`order-${row.id}`} key={row.id}>
                      {row.id}
                    </span>,
                    row.channel,
                    row.sku,
                    row.color,
                    row.cohort,
                    row.ticket ?? "Unlinked",
                    row.grade ?? "Unlinked",
                  ],
                }))}
              />
              <div className="split">
                {report.findings.map((finding) => (
                  <div className="report-evidence" key={finding.id}>
                    <h3>{finding.title}</h3>
                    <ul>
                      {finding.evidence.map((id) => {
                        const order = report.links.find((row) => row.id === id);
                        return (
                          <li key={id}>
                            <a className="text-button" href={`#order-${id}`}>
                              {id}
                            </a>{" "}
                            · {order?.ticket}
                          </li>
                        );
                      })}
                    </ul>
                    <p>
                      <strong>Working hypothesis.</strong> {finding.hypothesis}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
      <PilotTools
        key={report?.mode === "active" ? report.name : "demo"}
        report={report}
      />
    </>
  );
}
