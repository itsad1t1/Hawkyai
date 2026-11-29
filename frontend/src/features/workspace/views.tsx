"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Film,
  Layers3,
  ShieldCheck,
} from "lucide-react";
import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  channelLabel,
  creatives,
  findings,
  rate,
  sources,
  type Period,
} from "./data";
import { Card, Heading, Metric, Table, Tag } from "./primitives";
import type {
  CreativeCounts,
  OverviewAnalytics,
  ReturnsAnalytics,
  UploadedFinding,
  AccountAnalytics,
} from "../../lib/api/analytics";
import { type Decision, useWorkspaceStorage } from "./persistence";

const returnSeries = [
  { name: "Overall", color: "#d55034" },
  { name: "Self website", color: "#7152ad" },
  { name: "Amazon", color: "#226fa6" },
  { name: "Myntra", color: "#30825d" },
  { name: "Corporate gifting", color: "#a15d16" },
  { name: "Popups", color: "#9a3c71" },
];

const formatCount = (value: number) => value.toLocaleString("en-IN");
const formatRate = (value: number | null) =>
  value === null ? "Unavailable" : value.toFixed(1) + "%";
const formatLakh = (value: number | null) =>
  value === null ? "Unavailable" : "₹" + (value / 100000).toFixed(2) + "L";

const storefront = { file: "shopify.svg", website: "https://www.shopify.com/" };
const channelBrands: Partial<
  Record<string, { file: string; website: string }>
> = {
  Shopify: storefront,
  "Self website": storefront,
  Amazon: { file: "amazon.svg", website: "https://www.amazon.in/" },
  Myntra: { file: "myntra.png", website: "https://www.myntra.com/" },
};

const sourceBrands: Partial<Record<string, { file: string; website: string }>> =
  {
    ...channelBrands,
    "Meta Ads": {
      file: "meta.svg",
      website: "https://www.facebook.com/business/ads",
    },
    Freshdesk: {
      file: "freshdesk.svg",
      website: "https://www.freshworks.com/freshdesk/",
    },
  };

export function Overview({ analytics }: { analytics: OverviewAnalytics }) {
  const { months } = analytics;
  const uploaded = analytics.data_mode === "uploaded";
  const labels = new Set<string>(
    months.flatMap(({ channels }) =>
      channels.map(({ name }) => channelLabel(name)),
    ),
  );
  const series = returnSeries.filter(
    ({ name }) => name === "Overall" || labels.has(name),
  );
  const [period, setPeriod] = useState<Period>(months.at(-1)!.period);
  const month = months.find((item) => item.period === period) ?? months[0];
  const { channels, totals } = month;
  const trend = months.map((entry) => ({
    reading: entry.period,
    Overall: entry.totals.rate,
    ...Object.fromEntries(
      entry.channels.map((channel) => [
        channelLabel(channel.name),
        channel.rate,
      ]),
    ),
  }));

  return (
    <>
      <Heading
        title="Overview"
        description="Returns and commercial impact across every available sales channel."
        actions={
          <label className="period">
            <CalendarDays size={16} />
            <span className="sr-only">Reporting period</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value as Period)}
            >
              {months.map(({ period: month }) => (
                <option key={month}>{month}</option>
              ))}
            </select>
          </label>
        }
      />
      <div className="metrics">
        <Metric
          label="Total return rate"
          value={formatRate(totals.rate)}
          note={`${formatCount(totals.returns)} of ${formatCount(totals.orders)} eligible orders`}
        />
        <Metric
          label="Eligible orders"
          value={formatCount(totals.orders)}
          note={`Across ${channels.length} sales channels`}
        />
        <Metric
          label="Returned orders"
          value={formatCount(totals.returns)}
          note="Customer-initiated returns"
        />
        <Metric
          label="Net revenue and margin"
          value={formatLakh(month.net_revenue_inr)}
          note={
            month.contribution_margin_pct === null
              ? uploaded
                ? "Some cost records are missing"
                : "Marketplace financials are missing"
              : formatRate(month.contribution_margin_pct) +
                " contribution margin"
          }
        />
      </div>
      <div className="split">
        <Card
          title="Overall return trend"
          description="The combined rate is weighted by eligible orders."
        >
          <div className="trend-key">
            {series.map(({ name, color }) => (
              <span key={name}>
                <i style={{ background: color }} /> {name}
              </span>
            ))}
          </div>
          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 400, height: 215 }}
            >
              <LineChart
                data={trend}
                margin={{ top: 10, right: 25, bottom: 0, left: -10 }}
              >
                <CartesianGrid vertical={false} stroke="#ece5dc" />
                <XAxis dataKey="reading" tickLine={false} axisLine={false} />
                <YAxis
                  domain={uploaded ? [0, "auto"] : [0, 40]}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip formatter={(value) => `${value}%`} />
                {series.map(({ name, color }) => (
                  <Line
                    key={name}
                    dataKey={name}
                    stroke={color}
                    strokeWidth={name === "Overall" ? 3 : 2}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>View trend data</summary>
            <Table
              caption="Monthly return rates"
              headers={["Period", ...series.map(({ name }) => name)]}
            >
              {months.map(({ period: month, totals, channels }) => (
                <tr key={month}>
                  <th scope="row">{month}</th>
                  <td>{formatRate(totals.rate)}</td>
                  {series.slice(1).map(({ name }) => (
                    <td key={name}>
                      {formatRate(
                        channels.find(
                          (channel) => channelLabel(channel.name) === name,
                        )?.rate ?? null,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </Table>
          </details>
        </Card>
        <Card
          title="Channel comparison"
          description={`${period} · customer-initiated returns per eligible order`}
        >
          <div className="channel-list">
            {channels.map((item) => {
              const label = channelLabel(item.name);
              const value = item.rate;
              const brand = channelBrands[item.name];
              return (
                <div className="channel" key={item.name}>
                  <div>
                    <strong className="channel-brand">
                      {brand && (
                        <Image
                          src={`/brands/${brand.file}`}
                          width={60}
                          height={20}
                          alt=""
                          unoptimized
                        />
                      )}
                      {label}
                    </strong>
                    <strong>{formatRate(value)}</strong>
                  </div>
                  <progress
                    value={value ?? undefined}
                    max={100}
                    aria-label={`${label} return rate`}
                  />
                  <small>
                    {formatCount(item.returns)} returns /{" "}
                    {formatCount(item.orders)} orders
                  </small>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
      <Card
        title="Channel source metrics"
        description={
          uploaded
            ? "Sales and refunds are calculated from delivered order records."
            : "Order and return totals cover all three sources. Financial coverage is limited to the Self website."
        }
      >
        <Table
          caption={`Sales channel metrics for ${period}`}
          headers={[
            "Sales channel",
            "Eligible orders",
            "Returns",
            "Return rate",
            "Gross sales",
            "Reported refunds",
          ]}
        >
          {channels.map((channel) => (
            <tr key={channel.name}>
              <th scope="row">
                {channelLabel(channel.name)}
                {channel.name === "Shopify" && (
                  <small className="source-label">Shopify storefront</small>
                )}
              </th>
              <td>{formatCount(channel.orders)}</td>
              <td>{formatCount(channel.returns)}</td>
              <td>{formatRate(channel.rate)}</td>
              <td>{formatLakh(channel.gross_sales_inr)}</td>
              <td>{formatLakh(channel.reported_refunds_inr)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">All channels</th>
            <td>{formatCount(totals.orders)}</td>
            <td>{formatCount(totals.returns)}</td>
            <td>{formatRate(totals.rate)}</td>
            <td>
              {uploaded
                ? formatLakh(
                    channels.reduce(
                      (sum, row) => sum + (row.gross_sales_inr ?? 0),
                      0,
                    ),
                  )
                : "Incomplete coverage"}
            </td>
            <td>
              {uploaded
                ? formatLakh(
                    channels.reduce(
                      (sum, row) => sum + (row.reported_refunds_inr ?? 0),
                      0,
                    ),
                  )
                : "Incomplete coverage"}
            </td>
          </tr>
        </Table>
      </Card>
      <p className="muted">
        {uploaded
          ? "Review the supplied support, spend and inspection records in Pilot analysis."
          : "Support, ads, and quality-control fixtures provide evidence alongside the sales metrics."}
      </p>
    </>
  );
}

export function Returns({ analytics }: { analytics: ReturnsAnalytics }) {
  const uploaded = analytics.data_mode === "uploaded";
  const {
    month,
    website,
    reasons,
    products,
    cohorts,
    top_reason,
    return_to_origin,
    unused_grade_a_pct,
  } = analytics;
  const [colour, setColour] = useState("");
  const filtered = colour
    ? products.filter((product) => product.colour === colour)
    : products;
  return (
    <>
      <Heading
        title="Returns"
        description="See which reasons, products, channels, and customer groups account for returns."
        actions={
          <Tag>
            {month.period}
            {uploaded ? "" : " · Mock"}
          </Tag>
        }
      />
      <div className="metrics">
        <Metric
          label="Total return rate"
          value={formatRate(month.totals.rate)}
          note={`${formatCount(month.totals.returns)} of ${formatCount(month.totals.orders)} orders across all channels`}
        />
        <Metric
          label="Return to origin"
          value={formatRate(return_to_origin.rate)}
          note={`${formatCount(return_to_origin.count)} of ${formatCount(return_to_origin.orders)} orders · tracked separately`}
        />
        <Metric
          label="Top return reason"
          value={top_reason?.name ?? "Unavailable"}
          note={
            top_reason
              ? `${formatCount(top_reason.value)} of ${formatCount(website.returns)} website returns`
              : "No linked website support reasons"
          }
        />
        <Metric
          label={uploaded ? "Grade A share" : "Unused Grade A"}
          value={formatRate(unused_grade_a_pct)}
          note={
            uploaded
              ? "Closed website inspections"
              : "Sample of returned Commuter units"
          }
        />
      </div>
      <div className="split">
        <Card
          title="Website return reasons"
          description={`${formatCount(website.returns)} customer-initiated returns`}
        >
          {reasons.map((reason) => (
            <div className="reason-row" key={reason.name}>
              <span>{reason.name}</span>
              <progress
                value={reason.value}
                max={uploaded ? website.returns : 100}
                aria-label={`${reason.name} return count`}
              />
              <strong>{reason.value}</strong>
            </div>
          ))}
        </Card>
        <Card
          title={uploaded ? "Sale cohorts" : "Customer cohorts"}
          description={
            uploaded
              ? "Website sale and regular orders"
              : "Shopify by purchase history"
          }
        >
          <Table
            headers={[
              uploaded ? "Cohort" : "Customer",
              "Returns / orders",
              "Rate",
            ]}
            caption="Website customer cohorts"
          >
            {cohorts.map((cohort) => (
              <tr key={cohort.name}>
                <th scope="row">{cohort.name}</th>
                <td>
                  {cohort.returns} / {cohort.orders}
                </td>
                <td>{formatRate(cohort.rate)}</td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
      <Card
        title="Product and SKU breakdown"
        description={
          uploaded
            ? "Delivered orders across the uploaded channels"
            : "Shopify orders grouped by SKU"
        }
      >
        <label className="filters">
          Colour{" "}
          <select
            value={colour}
            onChange={(event) => setColour(event.target.value)}
          >
            <option value="">All colours</option>
            {[...new Set(products.map((item) => item.colour))].map((value) => (
              <option key={value}>{value}</option>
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
              <tr key={item.sku + "/" + item.colour}>
                <th scope="row">{item.product}</th>
                <td className="mono">{item.sku}</td>
                <td>{item.colour}</td>
                <td>{item.orders}</td>
                <td>{item.returns}</td>
                <td>{formatRate(item.rate)}</td>
              </tr>
            ))}
          </>
        </Table>
      </Card>
      <Card
        title="Channel comparison"
        description={
          uploaded
            ? "Calculated from uploaded delivered orders"
            : "Marketplace figures are aggregate reports"
        }
      >
        <Table
          headers={["Channel", "Orders", "Returns", "Rate"]}
          caption="Channel return rates"
        >
          {month.channels.map((item) => (
            <tr key={item.name}>
              <th scope="row">
                {uploaded ? channelLabel(item.name) : item.name}
              </th>
              <td>{item.orders}</td>
              <td>{item.returns}</td>
              <td>{formatRate(item.rate)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}

export function Creatives({ metrics }: { metrics: CreativeCounts[] }) {
  const [sort, setSort] = useState("retained");
  const [selected, setSelected] = useState<string>();
  const creative = creatives.find((item) => item.id === selected);
  const ordered = metrics
    .flatMap((item) => {
      const metadata = creatives.find(({ id }) => id === item.id);
      return metadata ? [{ ...metadata, ...item }] : [];
    })
    .sort((a, b) =>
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
        actions={
          <Link className="secondary-button" href="/pilot#creative-check">
            Check creative claims
          </Link>
        }
      />
      <Card
        title="Creative performance"
        description="Attributed August cohorts only · 40% website attribution in the dashboard fixture"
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
                  className="text-button"
                  aria-pressed={selected === item.id}
                  onClick={() =>
                    setSelected(selected === item.id ? undefined : item.id)
                  }
                >
                  <Film size={17} /> {item.name}
                </button>
                <small>
                  {item.creator} · {item.format}
                </small>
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
          <div className="target-row">
            <span>Creative claim</span>
            <strong>{creative.claim}</strong>
          </div>
          <div className="target-row">
            <span>Approved specification</span>
            <strong>{creative.approved}</strong>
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

export function UploadedCreatives({ dataset }: { dataset: AccountAnalytics }) {
  const [sort, setSort] = useState("retained");
  const rows = [...dataset.creatives].sort((first, second) => {
    if (sort === "gross")
      return (second.grossRoas ?? -1) - (first.grossRoas ?? -1);
    if (sort === "returns")
      return (
        (second.matched ? second.returns / second.matched : -1) -
        (first.matched ? first.returns / first.matched : -1)
      );
    return (second.retainedRoas ?? -1) - (first.retainedRoas ?? -1);
  });
  return (
    <>
      <Heading
        title="Creatives"
        description="Compare spend, refunds and retained sales from the uploaded orders."
        actions={
          <Link href="/pilot#creative-check" className="secondary-button">
            Check creative claims
          </Link>
        }
      />
      <div className="metrics">
        {Object.entries(dataset.attribution).map(([label, volume]) => (
          <Metric
            key={label}
            label={label}
            value={formatCount(volume)}
            note="Delivered orders"
          />
        ))}
      </div>
      <Card title="Creative performance">
        {rows.length ? (
          <>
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
              caption="Uploaded creative rankings"
              headers={[
                "Creative",
                "Spend",
                "Refunds",
                "Retained sales",
                "Gross ROAS",
                "Retained ROAS",
                "Returns / delivered",
              ]}
            >
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{formatLakh(row.spend)}</td>
                  <td>{formatLakh(row.refunds)}</td>
                  <td>{formatLakh(row.retained)}</td>
                  <td>
                    {row.grossRoas == null
                      ? "Unavailable"
                      : row.grossRoas.toFixed(2) + "×"}
                  </td>
                  <td>
                    {row.retainedRoas == null
                      ? "Unavailable"
                      : row.retainedRoas.toFixed(2) + "×"}
                  </td>
                  <td>
                    {row.returns} / {row.matched}
                  </td>
                </tr>
              ))}
            </Table>
          </>
        ) : (
          <p className="muted">
            Supply spend rows and matching creative attribution to calculate
            ROAS.
          </p>
        )}
      </Card>
    </>
  );
}

export function Investigations({
  uploaded,
}: { uploaded?: UploadedFinding[] } = {}) {
  return (
    <>
      <Heading
        title="Investigations"
        description="Review hypotheses, evidence quality, and the next action for each finding."
        actions={
          <Link className="secondary-button" href="/pilot#return-evidence">
            Review linked pilot evidence
          </Link>
        }
      />
      {uploaded?.length === 0 && (
        <Card>
          <p className="muted">
            There are no matching findings in the uploaded support records.
          </p>
        </Card>
      )}
      {uploaded
        ? uploaded.map((finding) => (
            <article id={finding.id} key={finding.id} className="panel report">
              <h2>{finding.title}</h2>
              <div className="report-evidence">
                <h3>Observed in uploaded records</h3>
                <p>{finding.matches} matching post-delivery support reasons.</p>
                <ul>
                  {finding.evidence.map((id) => (
                    <li key={id}>
                      <Link href={`/pilot#order-${encodeURIComponent(id)}`}>
                        {id}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p>
                  <strong>Working hypothesis</strong> {finding.hypothesis}
                </p>
              </div>
              <Link
                className="text-button"
                href={`/actions#action-${finding.id}`}
              >
                Review corrective action <ArrowRight size={15} />
              </Link>
            </article>
          ))
        : findings.map((finding) => (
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
              <div className="report-evidence">
                <h3>Observed in the fixture</h3>
                <ul>
                  {[
                    finding.counts,
                    ...finding.observed,
                    finding.exposure,
                    finding.roas,
                  ].map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
                <p className="report-hypothesis">
                  <strong>Working hypothesis</strong> {finding.cause}
                </p>
                <p className="muted">{finding.coverage}</p>
              </div>
              <details>
                <summary>Supporting records</summary>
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

export function Actions({ uploaded }: { uploaded?: UploadedFinding[] } = {}) {
  const { snapshot, error, busy, save, retry } = useWorkspaceStorage();
  const decisions = snapshot?.decisions ?? {};
  const locked = !snapshot || busy;
  const actions =
    uploaded?.map((finding) => ({
      id: finding.id,
      action: finding.title,
      priority: "Review",
      owner: "Uploaded evidence",
      success: finding.hypothesis,
    })) ?? findings;

  function decide(finding: string, decision: Decision | null = null) {
    if (!locked) void save({ kind: "decision", finding, decision });
  }

  return (
    <>
      <Heading
        title="Actions"
        description="Review the corrective actions and simulate an approval decision."
        actions={<Tag>Saved to your account</Tag>}
      />
      {error && (
        <p role="alert" className="panel">
          {error}{" "}
          <button className="secondary-button" onClick={retry}>
            Reload saved work
          </button>
        </p>
      )}
      {!snapshot && !error && (
        <p role="status" className="muted">
          Loading saved decisions…
        </p>
      )}
      {uploaded?.length === 0 && (
        <Card>
          <p className="muted">
            Add linked return reasons to surface actions for review.
          </p>
        </Card>
      )}
      {actions.map((finding) => (
        <article
          className="panel action-card"
          key={finding.id}
          id={`action-${finding.id}`}
        >
          <div>
            <Tag tone={finding.priority === "High" ? "alert" : "neutral"}>
              {uploaded ? "Review" : finding.priority + " priority"}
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
                disabled={locked}
                onClick={() => decide(finding.id)}
              >
                Reset decision
              </button>
            ) : (
              <>
                <button
                  className="secondary-button"
                  disabled={locked}
                  onClick={() => decide(finding.id, "Rejected")}
                >
                  Reject
                </button>
                <button
                  className="primary-button"
                  disabled={locked}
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

export function Sources({ dataset }: { dataset?: AccountAnalytics } = {}) {
  const rows =
    dataset?.sources.map((row) => ({
      name: row.name,
      content: formatCount(row.count) + " records in the active dataset",
      coverage: row.count ? "Uploaded" : "No records",
      note: null,
    })) ?? sources;
  return (
    <>
      <Heading
        title="Sources"
        description={
          dataset
            ? "Source coverage for " + dataset.name
            : "See which datasets support the demo and where coverage limits the analysis."
        }
        actions={<Tag>{dataset ? "Account dataset" : "Six mock sources"}</Tag>}
      />
      <div className="source-grid">
        {rows.map((source) => {
          const brand = sourceBrands[source.name];
          return (
            <Card className="source" key={source.name}>
              <div className="source-top">
                {brand ? (
                  <Image
                    className="source-logo"
                    src={`/brands/${brand.file}`}
                    width={92}
                    height={30}
                    alt=""
                    unoptimized
                  />
                ) : (
                  <span className="source-icon" aria-hidden="true">
                    <Layers3 size={18} />
                  </span>
                )}
                <Tag>{source.coverage}</Tag>
              </div>
              <h2>
                {brand ? (
                  <a href={brand.website}>{source.name}</a>
                ) : (
                  source.name
                )}
              </h2>
              <p>{source.content}</p>
              {source.note && <div className="source-note">{source.note}</div>}
            </Card>
          );
        })}
      </div>
      <Card title="Data quality">
        <p className="quality">
          <ShieldCheck size={20} />{" "}
          {dataset
            ? "Source counts reflect the most recent upload. Update the bundle from Pilot analysis."
            : "The default workspace uses synthetic fixtures. Upload a bundle from Pilot analysis to use your records."}
        </p>
      </Card>
    </>
  );
}
