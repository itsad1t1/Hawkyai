"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  augustWebsite,
  findings,
  getOverview,
  products,
  rate,
  reasons,
} from "./data";
import { ComparisonChart, ChartEmptyState, type PlotRow } from "./charts";
import { Card, Heading, Metric, Table, Tag } from "./primitives";
import { usePersona } from "./persona-context";
import { useReporting, selectedChannels, websiteOnly } from "./reporting";

const tabs = [
  "Return reasons",
  "Products and SKUs",
  "Customer segments",
  "Sales channels",
] as const;
type Tab = (typeof tabs)[number];
type Row = PlotRow & {
  count: number;
  orders: number;
  product?: string;
  colour?: string;
};
const august = getOverview("Aug 2026").channels[0];
const cohorts = [
  { name: "First purchase", ...augustWebsite.first },
  { name: "Repeat customer", ...augustWebsite.repeat },
];

const subscribeHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

export function Returns() {
  const { id } = usePersona();
  const { report, change } = useReporting();
  const [tab, setTab] = useState<Tab>();
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => "",
  );
  const active =
    tab ??
    (hash === "#channels"
      ? "Sales channels"
      : report.channel && !websiteOnly(report)
        ? "Sales channels"
        : report.segment
          ? "Customer segments"
          : id === "operations" || report.product || report.sku
            ? "Products and SKUs"
            : "Return reasons");
  const [selection, setSelection] = useState("");
  const [colour, setColour] = useState("");
  const [sort, setSort] = useState("rate");
  const channelTab = active === "Sales channels";
  const reasonTab = active === "Return reasons";
  const productTab = active === "Products and SKUs";
  const segmentTab = active === "Customer segments";
  const unsupportedPeriod = !channelTab && report.period !== "Aug 2026";
  const unsupportedFilters = channelTab
    ? Boolean(report.product || report.sku || report.segment)
    : !websiteOnly(report) ||
      (productTab
        ? Boolean(report.segment)
        : segmentTab
          ? Boolean(report.product || report.sku)
          : Boolean(report.product || report.sku || report.segment));
  const rows: Row[] = reasonTab
    ? [...reasons]
        .sort((a, b) => b.value - a.value)
        .map((reason) => ({
          id: reason.name,
          label: reason.name,
          value: reason.value,
          count: reason.value,
          orders: august.returns,
        }))
    : productTab
      ? products
          .filter(
            (item) =>
              (!report.product || item.product === report.product) &&
              (!report.sku || item.sku === report.sku) &&
              (!colour || item.colour === colour),
          )
          .map((item) => ({
            id: item.sku,
            label: item.sku,
            value: Number(rate(item.returns, item.orders)),
            count: item.returns,
            orders: item.orders,
            product: item.product,
            colour: item.colour,
          }))
          .sort((a, b) =>
            sort === "count"
              ? b.count - a.count
              : sort === "orders"
                ? b.orders - a.orders
                : b.value - a.value,
          )
      : (segmentTab
          ? cohorts.filter(
              (item) => !report.segment || item.name === report.segment,
            )
          : selectedChannels(report)
        ).map((item) => ({
          id: item.name,
          label: item.name,
          value: Number(rate(item.returns, item.orders)),
          count: item.returns,
          orders: item.orders,
        }));
  const selected = rows.find((row) => row.id === selection);
  const displayed = selected ? [selected] : rows;
  const evidence =
    selected?.id === "Laptop fit"
      ? findings[0]
      : selected?.id === "Capacity"
        ? findings[1]
        : selected?.id === "Myntra"
          ? findings[2]
          : undefined;
  const title = reasonTab
    ? "Website return reasons"
    : productTab
      ? "Product returns"
      : segmentTab
        ? "Website customer cohorts"
        : "Channel return rates";

  return (
    <>
      <Heading
        title="Returns"
        description={
          id === "operations"
            ? "Compare SKU performance and keep RTO separate from delivered returns."
            : "Review return reasons, cohorts, products, and sales channels."
        }
        actions={<Tag>{report.period} · Mock</Tag>}
      />
      <div
        className="segmented"
        role="group"
        aria-label="Return analysis views"
      >
        {tabs.map((item) => (
          <button
            key={item}
            className="secondary-button"
            aria-pressed={active === item}
            onClick={() => {
              setTab(item);
              setSelection("");
            }}
          >
            {item}
          </button>
        ))}
      </div>
      {!unsupportedFilters &&
        report.period === "Aug 2026" &&
        websiteOnly(report) &&
        !report.product &&
        !report.sku &&
        !report.segment && (
          <div className="metrics">
            <Metric
              label="Website return rate"
              value={`${rate(august.returns, august.orders)}%`}
              note={`${august.returns} of ${august.orders.toLocaleString("en-IN")} Shopify orders`}
            />
            <Metric
              label="Return to origin"
              value={`${rate(augustWebsite.rto, august.orders)}%`}
              note={`${augustWebsite.rto} of ${august.orders.toLocaleString("en-IN")} orders · tracked separately`}
            />
            <Metric
              label="Top return reason"
              value={reasons[0].name}
              note={`${reasons[0].value} of ${august.returns} returns`}
            />
            <Metric
              label="Unused Grade A"
              value={`${augustWebsite.gradeA}%`}
              note="Sample of returned Commuter units"
            />
          </div>
        )}
      {unsupportedPeriod || unsupportedFilters ? (
        <ChartEmptyState>
          {unsupportedPeriod
            ? `${active} is unavailable for July. This fixture provides August detail only.`
            : "This breakdown is unavailable for the selected filter combination. The source does not link these dimensions."}
        </ChartEmptyState>
      ) : (
        <Card
          anchor={channelTab ? "channels" : undefined}
          title={title}
          description={
            channelTab
              ? "Amazon and Myntra are marketplace aggregates."
              : "Shopify · August mock fixture"
          }
        >
          {productTab && (
            <div className="analysis-controls">
              <label className="filters">
                Colour{" "}
                <select
                  value={colour}
                  onChange={(event) => {
                    setColour(event.target.value);
                    setSelection("");
                  }}
                >
                  <option value="">All colours</option>
                  {products.map((item) => (
                    <option key={item.sku}>{item.colour}</option>
                  ))}
                </select>
              </label>
              <label className="filters">
                Sort products{" "}
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="rate">Return rate</option>
                  <option value="count">Returned orders</option>
                  <option value="orders">Eligible orders</option>
                </select>
              </label>
            </div>
          )}
          <ComparisonChart
            rows={rows}
            unit={reasonTab ? "count" : "percent"}
            label={reasonTab ? "Returned orders" : "Return rate"}
            horizontal
            active={selection}
            onSelect={setSelection}
          />
          {selected && (
            <div className="analysis-controls">
              <Tag>Selected · {selected.label}</Tag>
              <button
                className="secondary-button"
                onClick={() => setSelection("")}
              >
                Clear chart selection
              </button>
            </div>
          )}
          <Table
            headers={
              productTab
                ? [
                    "SKU",
                    "Product",
                    "Colour",
                    "Returns / eligible orders",
                    "Return rate",
                  ]
                : [
                    reasonTab ? "Reason" : segmentTab ? "Customer" : "Channel",
                    reasonTab ? "Returned orders" : "Returns / eligible orders",
                    reasonTab ? "Share of returns" : "Return rate",
                  ]
            }
            caption={title}
          >
            {displayed.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                {productTab && (
                  <>
                    <td>{row.product}</td>
                    <td>{row.colour}</td>
                  </>
                )}
                <td>
                  {row.count}
                  {!reasonTab && ` / ${row.orders.toLocaleString("en-IN")}`}
                </td>
                <td>
                  {rate(row.count, row.orders)}%{" "}
                  {productTab && row.id === rows[0]?.id && sort === "rate" && (
                    <Tag tone="alert">Highest displayed</Tag>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          {reasonTab && (
            <p className="muted">
              Other is a recorded reason bucket. A separate unknown count is
              unavailable.
            </p>
          )}
          {segmentTab && (
            <p className="muted">
              First-purchase returns are{" "}
              {(
                Number(rate(cohorts[0].returns, cohorts[0].orders)) -
                Number(rate(cohorts[1].returns, cohorts[1].orders))
              ).toFixed(1)}{" "}
              percentage points above repeat returns. COD and prepaid breakdowns
              are unavailable.
            </p>
          )}
          {selected && (
            <div className="target-row">
              <span>
                {evidence
                  ? evidence.title
                  : "Detailed source records are unavailable for this selection."}
              </span>
              {evidence && report.period === "Aug 2026" && (
                <Link
                  className="text-button"
                  href={`/investigations#${evidence.id}`}
                >
                  Open supporting evidence
                </Link>
              )}
              {channelTab && !report.channel && (
                <button
                  className="secondary-button"
                  onClick={() =>
                    change({ channel: selected.id as typeof report.channel })
                  }
                >
                  Filter workspace to {selected.label}
                </button>
              )}
            </div>
          )}
        </Card>
      )}
    </>
  );
}
