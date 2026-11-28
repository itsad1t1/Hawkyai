"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  Film,
  ChevronDown,
  FileText,
  Wallet,
  ShieldCheck,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  creatives,
  findings,
  getOverview,
  products,
  rate,
  reasons,
  sources,
  type Period,
} from "./data";
import { Card, Heading, Metric, Table, Tag } from "./primitives";

const amount = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function Overview() {
  const [period, setPeriod] = useState<Period>("Aug 2026");
  const data = getOverview(period);
  const shopify = data.channels[0];
  const trend = data.trend.map((value, index) => ({
    reading: `W${index + 1}`,
    value,
  }));
  const current = Number(rate(shopify.returns, shopify.orders));
  const returnChange = (current - data.trend.at(-2)!).toFixed(1);

  return (
    <>
      <Heading
        title="Overview"
        description="Track what’s coming back, what it costs, and where to act first."
        actions={
          <label className="period">
            <CalendarDays size={16} />
            <span className="sr-only">Reporting period</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value as Period)}
            >
              <option>Aug 2026</option>
              <option>Jul 2026</option>
            </select>
          </label>
        }
      />
      <section className="brief">
        <div>
          <div className="brief-label">
            <ChartNoAxesCombined size={17} /> Priority investigation · August
            fixture
          </div>
          <h2>The Commuter 28L ad overstates laptop fit.</h2>
          <p>
            The creative advertises 16-inch compatibility. The approved spec is
            15.6 inches.
          </p>
          <div className="brief-impact">
            <strong>{findings[0].counts}</strong>
            <span>{findings[0].exposure}</span>
          </div>
        </div>
        <Link href="/investigations#fit" className="primary-button">
          View investigation <ArrowRight size={16} />
        </Link>
      </section>
      <div className="metrics">
        <Metric
          label="Website return rate"
          value={`${current.toFixed(1)}%`}
          note={`${returnChange} pp vs prior reading`}
          tone="good"
        />
        <Metric
          label="Revenue leakage"
          value={data.leakage}
          note="Website refund exposure"
        />
        <Metric
          label="Contribution margin"
          value={data.margin}
          note="18% target"
        />
        <Metric
          label="Gross website revenue"
          value={data.revenue}
          note={`${shopify.orders.toLocaleString("en-IN")} Shopify orders`}
        />
      </div>
      <div className="split">
        <Card
          title="Website return trend"
          description="Six synthetic readings ending in the selected period"
        >
          <div className="trend-key">
            <i /> Return rate <span>·</span> <i className="goal-key" /> 12%
            target threshold
          </div>
          <div
            className="chart"
            role="img"
            aria-label={`Website return rate: ${data.trend.join(", ")} percent. Target below 12 percent.`}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 400, height: 215 }}
            >
              <AreaChart
                data={trend}
                margin={{ top: 10, right: 15, bottom: 0, left: -10 }}
              >
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="reading"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <YAxis
                  domain={[0, 30]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    borderRadius: "var(--control-radius)",
                    fontSize: 12,
                  }}
                  formatter={(value) => [`${value}%`, "Return rate"]}
                />
                <ReferenceLine y={12} stroke="#82766c" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--chart-ink)"
                  strokeWidth={2.5}
                  fill="var(--chart-fill)"
                  isAnimationActive={false}
                  dot={{ r: 3, fill: "var(--chart-ink)", strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card
          title="Channel comparison"
          description="Customer-initiated returns"
        >
          <div className="channel-list">
            {data.channels.map((item) => {
              const value = rate(item.returns, item.orders);
              return (
                <div className="channel" key={item.name}>
                  <div>
                    <strong>{item.name}</strong>
                    <strong>{value}%</strong>
                  </div>
                  <progress
                    value={Number(value)}
                    max={40}
                    aria-label={`${item.name} return rate`}
                  />
                  <small>
                    {item.returns} returns /{" "}
                    {item.orders.toLocaleString("en-IN")} orders
                  </small>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
      <div className="split">
        <Card
          title="Quarter targets"
          description="Website return rate and contribution margin"
        >
          <div className="target-row">
            <span>Website return rate</span>
            <strong>
              {current.toFixed(1)}% <small>/ &lt;12%</small>
            </strong>
          </div>
          <div className="target-row">
            <span>Contribution margin</span>
            <strong>
              {data.margin} <small>/ 18%</small>
            </strong>
          </div>
        </Card>
        <Card
          title="Other findings"
          description="August investigation fixtures"
        >
          {findings.slice(1).map((finding) => (
            <Link
              key={finding.id}
              className="finding-link"
              href={`/investigations#${finding.id}`}
            >
              <span>{finding.title}</span>
              <ArrowRight size={16} />
            </Link>
          ))}
        </Card>
      </div>
    </>
  );
}

export function Returns() {
  const [colour, setColour] = useState("");
  const filtered = colour
    ? products.filter((product) => product.colour === colour)
    : products;
  return (
    <>
      <Heading
        title="Returns"
        description="See which reasons, products, channels, and customer groups account for returns."
        actions={<Tag>Aug 2026 · Mock</Tag>}
      />
      <div className="metrics">
        <Metric
          label="Website return rate"
          value="21.5%"
          note="269 of 1,250 Shopify orders"
        />
        <Metric
          label="Return to origin"
          value="4.2%"
          note="52 of 1,250 orders · tracked separately"
        />
        <Metric
          label="Top return reason"
          value="Laptop fit"
          note="88 of 269 website returns"
        />
        <Metric
          label="Unused Grade A"
          value="78%"
          note="Sample of returned Commuter units"
        />
      </div>
      <div className="split">
        <Card
          title="Website return reasons"
          description="269 customer-initiated returns"
        >
          {reasons.map((reason) => (
            <div className="reason-row" key={reason.name}>
              <span>{reason.name}</span>
              <progress
                value={reason.value}
                max={100}
                aria-label={`${reason.name} return count`}
              />
              <strong>{reason.value}</strong>
            </div>
          ))}
        </Card>
        <Card
          title="Customer cohorts"
          description="Shopify by purchase history"
        >
          <Table
            headers={["Customer", "Returns / orders", "Rate"]}
            caption="Website customer cohorts"
          >
            <tr>
              <th scope="row">First purchase</th>
              <td>205 / 820</td>
              <td>25.0%</td>
            </tr>
            <tr>
              <th scope="row">Repeat customer</th>
              <td>64 / 430</td>
              <td>14.9%</td>
            </tr>
          </Table>
        </Card>
      </div>
      <Card
        title="Product and SKU breakdown"
        description="Shopify orders grouped by SKU"
      >
        <label className="filters">
          Colour{" "}
          <select
            value={colour}
            onChange={(event) => setColour(event.target.value)}
          >
            <option value="">All colours</option>
            {products.map((item) => (
              <option key={item.sku}>{item.colour}</option>
            ))}
          </select>
        </label>
        <Table
          headers={[
            "Product",
            "SKU",
            "Colour",
            "Orders",
            "Returns",
            "Return rate",
          ]}
          caption="Product returns"
        >
          <>
            {filtered.map((item) => (
              <tr key={item.sku}>
                <th scope="row">{item.product}</th>
                <td className="mono">{item.sku}</td>
                <td>{item.colour}</td>
                <td>{item.orders}</td>
                <td>{item.returns}</td>
                <td>{rate(item.returns, item.orders)}%</td>
              </tr>
            ))}
          </>
        </Table>
      </Card>
      <Card
        title="Channel comparison"
        description="Marketplace figures are aggregate reports"
      >
        <Table
          headers={["Channel", "Orders", "Returns", "Rate"]}
          caption="Channel return rates"
        >
          {getOverview("Aug 2026").channels.map((item) => (
            <tr key={item.name}>
              <th scope="row">{item.name}</th>
              <td>{item.orders}</td>
              <td>{item.returns}</td>
              <td>{rate(item.returns, item.orders)}%</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}

export function Creatives() {
  const [sort, setSort] = useState("retained");
  const [selected, setSelected] = useState<string>();
  const creative = creatives.find((item) => item.id === selected);
  const ordered = [...creatives].sort((a, b) =>
    sort === "gross"
      ? b.gross - a.gross
      : sort === "returns"
        ? b.returns / b.orders - a.returns / a.orders
        : b.retained - a.retained,
  );
  return (
    <>
      <Heading
        title="Creatives"
        description="Compare purchase ROAS with the revenue retained after returns."
        actions={<Tag>40% website attribution</Tag>}
      />
      <Card
        title="Creative performance"
        description="Attributed August cohorts only"
      >
        <label className="filters">
          Rank by{" "}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="retained">Retained ROAS</option>
            <option value="gross">Gross ROAS</option>
            <option value="returns">Return rate</option>
          </select>
        </label>
        <Table
          headers={[
            "Creative",
            "Gross ROAS",
            "Retained ROAS",
            "Returns / orders",
            "Claim",
          ]}
          caption="Creative rankings"
        >
          {ordered.map((item) => (
            <tr key={item.id}>
              <th scope="row">
                <button
                  className="text-button creative-button"
                  aria-pressed={selected === item.id}
                  onClick={() =>
                    setSelected(selected === item.id ? undefined : item.id)
                  }
                >
                  <span className="creative-thumb" aria-hidden="true">
                    <Film size={16} />
                  </span>
                  <span>
                    {item.name}
                    <small>
                      {item.creator} · {item.format}
                    </small>
                  </span>
                </button>
              </th>
              <td>{item.gross.toFixed(1)}×</td>
              <td>{item.retained.toFixed(1)}×</td>
              <td>
                {item.returns} / {item.orders} ·{" "}
                {rate(item.returns, item.orders)}%
              </td>
              <td>
                <Tag
                  tone={
                    item.finding === "fit"
                      ? "alert"
                      : item.finding
                        ? "neutral"
                        : "good"
                  }
                >
                  {item.finding === "fit"
                    ? "Mismatch"
                    : item.finding
                      ? "Review"
                      : "Aligned"}
                </Tag>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      {creative ? (
        <Card title={creative.name} description={creative.id}>
          <div className="claim-grid">
            <div
              className={
                creative.finding === "fit" ? "claim-mismatch" : undefined
              }
            >
              <span>Creative claim</span>
              <strong>{creative.claim}</strong>
            </div>
            <div>
              <span>Approved specification</span>
              <strong>{creative.approved}</strong>
            </div>
          </div>
          {creative.finding && (
            <Link
              className="finding-link"
              href={`/investigations#${creative.finding}`}
            >
              View evidence <ArrowRight size={16} />
            </Link>
          )}
        </Card>
      ) : (
        <Card>
          <p className="muted">
            Select a creative to compare its claim with the approved
            specification.
          </p>
        </Card>
      )}
    </>
  );
}

export function Investigations() {
  return (
    <>
      <Heading
        title="Investigations"
        description="Review hypotheses, evidence quality, and the next action for each finding."
        actions={<Tag>Fixture reports</Tag>}
      />
      {findings.map((finding) => (
        <article id={finding.id} className="panel report" key={finding.id}>
          <header>
            <div>
              <h2>{finding.title}</h2>
              <p>{finding.scope}</p>
            </div>
            <Tag tone={finding.priority === "High" ? "alert" : "neutral"}>
              {finding.priority} priority
            </Tag>
          </header>
          <div className="report-impact">
            <Wallet size={16} aria-hidden="true" />
            <strong>{finding.exposure}</strong>
          </div>
          <div className="report-evidence">
            <div>
              <h3>Observed in the fixture</h3>
              <p>{finding.counts}</p>
              <p>{finding.roas}</p>
            </div>
            <div>
              <h3>Working hypothesis</h3>
              <p>{finding.cause}</p>
              <p>{finding.coverage}</p>
            </div>
          </div>
          <details>
            <summary>
              <FileText size={15} aria-hidden="true" /> Supporting records (
              {finding.records.length}){" "}
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <ul>
              {finding.records.map((record) => (
                <li key={record}>{record}</li>
              ))}
            </ul>
          </details>
          <div className="target-row">
            <span>
              Recommended action · {finding.owner}
              <small>{finding.success}</small>
            </span>
            <Link
              href={`/actions#action-${finding.id}`}
              className="text-button"
            >
              {finding.action} <ArrowRight size={15} />
            </Link>
          </div>
        </article>
      ))}
    </>
  );
}

type Decision = "Approved" | "Rejected";
const key = "hawky-return-decisions";
const signal = "hawky-return-decisions-changed";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(signal, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(signal, listener);
  };
}

function readDecisions() {
  try {
    return window.localStorage.getItem(key) ?? "{}";
  } catch {
    return "{}";
  }
}

export function Actions() {
  const saved = useSyncExternalStore(subscribe, readDecisions, () => "{}");
  const [warning, setWarning] = useState(false);
  let decisions: Record<string, Decision> = {};
  try {
    decisions = JSON.parse(saved) ?? {};
  } catch {
    /* Ignore invalid browser state. */
  }

  function decide(id: string, decision?: Decision) {
    const next = { ...decisions };
    if (decision) next[id] = decision;
    else delete next[id];
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(signal));
      setWarning(false);
    } catch {
      setWarning(true);
    }
  }

  return (
    <>
      <Heading
        title="Actions"
        description="Review the corrective actions and simulate an approval decision."
        actions={<Tag>Browser-only decisions</Tag>}
      />
      {warning && (
        <p role="alert" className="panel">
          This browser could not save your decision.
        </p>
      )}
      {findings.map((finding) => (
        <article
          className="panel action-card"
          key={finding.id}
          id={`action-${finding.id}`}
        >
          <div>
            <Tag tone={finding.priority === "High" ? "alert" : "neutral"}>
              {finding.priority} priority
            </Tag>
            <h2>{finding.action}</h2>
            <p>
              {finding.owner} · {finding.success}
            </p>
            <Link
              className="text-button"
              href={`/investigations#${finding.id}`}
            >
              Review evidence <ArrowRight size={15} />
            </Link>
          </div>
          <div className="decision">
            <span role="status">
              <Tag
                tone={decisions[finding.id] === "Approved" ? "good" : "neutral"}
              >
                {decisions[finding.id] ?? "Pending review"}
              </Tag>
            </span>
            {decisions[finding.id] ? (
              <button
                className="secondary-button"
                onClick={() => decide(finding.id)}
              >
                Reset decision
              </button>
            ) : (
              <>
                <button
                  className="secondary-button"
                  onClick={() => decide(finding.id, "Rejected")}
                >
                  Reject
                </button>
                <button
                  className="primary-button"
                  onClick={() => decide(finding.id, "Approved")}
                >
                  <Check size={15} /> Approve
                </button>
              </>
            )}
          </div>
        </article>
      ))}
    </>
  );
}

export function Experiments() {
  const [target, setTarget] = useState(12);
  const orders = 1250;
  const baseline = 269;
  const avoided = Math.max(0, baseline - Math.round((orders * target) / 100));
  const pickup = avoided * 160;
  const retained = avoided * 2150;
  const margin = ((223200 + pickup + retained * 0.3) / 2480000) * 100;
  return (
    <>
      <Heading
        title="Experiments"
        description="Change an assumption to estimate the impact of fewer website returns."
        actions={<Tag>What-if simulation</Tag>}
      />
      <Card
        title="Website return-rate scenario"
        description="August fixture baseline: 269 returns across 1,250 Shopify orders (21.5%)"
      >
        <label className="slider-label" htmlFor="return-rate">
          Scenario return rate <strong>{target}%</strong>
        </label>
        <input
          className="slider"
          id="return-rate"
          type="range"
          min={5}
          max={21}
          value={target}
          onChange={(event) => setTarget(Number(event.target.value))}
        />
        <div className="slider-bounds">
          <span>5%</span>
          <span>21%</span>
        </div>
        <div className="target-row">
          <span>Business target</span>
          <Tag tone={target < 12 ? "good" : "neutral"}>
            {target < 12 ? "Below 12%" : "Target is below 12%"}
          </Tag>
        </div>
      </Card>
      <div className="metrics" aria-live="polite">
        <Metric
          label="Avoided returns"
          value={String(avoided)}
          note="Against fixture baseline"
        />
        <Metric
          label="Pickup savings"
          value={amount.format(pickup)}
          note="₹160 per avoided pickup"
        />
        <Metric
          label="Revenue retained"
          value={amount.format(retained)}
          note="₹2,150 per avoided refund"
        />
        <Metric
          label="Scenario contribution margin"
          value={`${margin.toFixed(1)}%`}
          note="18% target"
        />
      </div>
      <Card
        title="Corrected-creative comparison"
        description="Two illustrative cohorts of 200 attributed orders each"
      >
        <Table
          headers={["Cohort", "Returned orders", "Return rate"]}
          caption="Simulated creative cohorts"
        >
          <tr>
            <th scope="row">Historical creative fixture</th>
            <td>64 / 200</td>
            <td>32.0%</td>
          </tr>
          <tr>
            <th scope="row">Corrected 15.6-inch claim scenario</th>
            <td>44 / 200</td>
            <td>22.0%</td>
          </tr>
        </Table>
        <p className="muted">
          The simulated 10-point difference illustrates what a future comparison
          could measure. No live experiment was run.
        </p>
      </Card>
      <Card title="Simulation assumptions">
        <p className="muted">
          The model holds orders and gross website revenue at ₹24.80L. It
          applies a 30% contribution rate to retained revenue and adds pickup
          savings to the ₹2.23L baseline contribution. Results are scenario
          estimates.
        </p>
      </Card>
    </>
  );
}

export function Sources() {
  return (
    <>
      <Heading
        title="Sources"
        description="See which datasets support the demo and where coverage limits the analysis."
        actions={<Tag>Six mock sources</Tag>}
      />
      <div className="source-grid">
        {sources.map((source) => (
          <Card className="source" key={source.name}>
            <div className="source-top">
              <span className="source-icon">
                <span aria-hidden="true">
                  {source.name === "Returns QC"
                    ? "QC"
                    : source.name.slice(0, 2)}
                </span>
              </span>
              <Tag>{source.coverage}</Tag>
            </div>
            <h2>{source.name}</h2>
            <p>{source.content}</p>
            <div className="source-note">{source.note}</div>
          </Card>
        ))}
      </div>
      <Card title="Data quality">
        <p className="quality">
          <ShieldCheck size={20} /> All sources use synthetic fixtures. Account
          connections and live sync are unavailable in this UI phase.
        </p>
      </Card>
    </>
  );
}
