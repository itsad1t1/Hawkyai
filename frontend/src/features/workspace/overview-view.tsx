"use client";

import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { getOverview, rate } from "./data";
import { Card, Heading, Metric, Table, Tag } from "./primitives";
import { usePersona } from "./persona-context";
import {
  answerPersonaQuestion,
  overviewEvidence,
  overviewMetrics,
  prioritizedFindings,
} from "./persona-data";
import {
  useReporting,
  hasCohort,
  selectedChannels,
  websiteOnly,
} from "./reporting";
import {
  ChartEmptyState,
  ComparisonChart,
  TargetProgress,
  TrendChart,
  formatValue,
} from "./charts";
import { MARGIN_TARGET, RETURN_TARGET, revenueBridge } from "./metrics";

export function Overview() {
  const { id, persona } = usePersona();
  const { report, change } = useReporting();
  const { period } = report;
  const data = getOverview(period);
  const ordered = prioritizedFindings(persona.investigations);
  const supported = !hasCohort(report);
  const website = supported && websiteOnly(report);
  const roleData =
    supported && (id === "ceo" ? website : website && period === "Aug 2026");
  const periodFindings =
    period === "Aug 2026" && supported
      ? ordered.filter(
          (finding) =>
            !report.channel ||
            (finding.id === "listing"
              ? report.channel === "Myntra"
              : report.channel === "Shopify"),
        )
      : [];
  const priority =
    periodFindings.find((finding) => finding.id === persona.priority) ??
    periodFindings[0];
  const evidence = overviewEvidence(id, period);
  const roleUnit =
    id === "growth"
      ? "roas"
      : id === "operations"
        ? "percent"
        : id === "cx"
          ? "count"
          : null;
  const bridge = revenueBridge(period);
  const current = Number(
    rate(data.channels[0].returns, data.channels[0].orders),
  );
  const channelRows = selectedChannels(report).map((item) => ({
    id: item.name,
    label: item.name,
    value: Number(rate(item.returns, item.orders)),
    count: item.returns,
    orders: item.orders,
  }));
  return (
    <>
      <Heading
        title={persona.heading}
        description={persona.objective}
        actions={<Tag>{period} · Mock</Tag>}
      />
      {priority ? (
        <section className="brief">
          <div>
            <div className="brief-label">
              <ChartNoAxesCombined size={17} /> Priority investigation · August
              fixture
            </div>
            <h2>
              {priority.id === persona.priority
                ? persona.briefing
                : priority.title}
            </h2>
            <p>{priority.cause}</p>
            <div className="brief-impact">
              <strong>{priority.counts}</strong>
              <span>{priority.exposure}</span>
            </div>
          </div>
          <Link
            className="primary-button"
            href={`/investigations#${priority.id}`}
          >
            View investigation <ArrowRight size={16} />
          </Link>
        </section>
      ) : (
        <ChartEmptyState>
          {period === "Jul 2026"
            ? "Priority investigations are unavailable for July. August findings are not included."
            : "No priority investigation supports this reporting selection."}
        </ChartEmptyState>
      )}
      {roleData ? (
        <div className="metrics persona-metrics" aria-label="Priority metrics">
          {overviewMetrics(id, period).map((metric) => (
            <Metric key={metric.label} {...metric} />
          ))}
        </div>
      ) : (
        <ChartEmptyState>
          These persona KPIs are unavailable for the selected period or cohort.
          Supported aggregate charts appear below.
        </ChartEmptyState>
      )}
      {(priority || roleData) && (
        <div className="split">
          {priority && (
            <Card
              title="Recommended next action"
              description={priority.success}
            >
              <Link
                className="text-button"
                href={`/actions#action-${priority.id}`}
              >
                {priority.action} <ArrowRight size={16} />
              </Link>
            </Card>
          )}
          {roleData && (
            <Card
              className="persona-evidence"
              title={evidence.title}
              description={`${period} · Mock evidence`}
            >
              {roleUnit && (
                <ComparisonChart
                  rows={evidence.rows.map(([label, value]) => ({
                    id: label,
                    label,
                    value: Number.parseFloat(value),
                  }))}
                  unit={roleUnit}
                  label={evidence.columns[1]}
                  horizontal
                />
              )}
              <Table headers={evidence.columns} caption={evidence.title}>
                {evidence.rows
                  .filter(
                    ([label]) =>
                      id !== "ceo" ||
                      !report.channel ||
                      label === report.channel,
                  )
                  .map(([label, value]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
              </Table>
              {id !== "ceo" && (
                <p className="muted">
                  {answerPersonaQuestion(persona.evidence, id)}
                </p>
              )}
              <Link
                className="text-button"
                href={
                  persona.focus === "overview"
                    ? "#business-targets"
                    : `/${persona.focus}`
                }
              >
                Explore evidence <ArrowRight size={16} />
              </Link>
            </Card>
          )}
        </div>
      )}
      <div className="split">
        <Card
          title="Website return trend"
          description="Six synthetic readings ending in the reporting period"
        >
          {website ? (
            <TrendChart
              rows={data.trend.map((value, index) => ({
                id: `W${index + 1}`,
                label: `W${index + 1}`,
                value,
              }))}
              label="Website return rate"
              threshold={RETURN_TARGET}
            />
          ) : (
            <ChartEmptyState>
              The trend is available only for aggregate Shopify orders.
            </ChartEmptyState>
          )}
        </Card>
        <Card
          title="Channel comparison"
          description="Customer-initiated returns · marketplaces are aggregate"
        >
          {supported ? (
            <>
              <ComparisonChart
                rows={channelRows}
                unit="percent"
                label="Channel return rate"
                horizontal
                active={report.channel}
                onSelect={(channel) =>
                  change({ channel: channel as typeof report.channel })
                }
              />
              <Table
                headers={["Channel", "Returns / eligible orders", "Rate"]}
                caption="Channel comparison denominators"
              >
                {channelRows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.label}</th>
                    <td>
                      {row.count} / {row.orders.toLocaleString("en-IN")}
                    </td>
                    <td>{row.value}%</td>
                  </tr>
                ))}
              </Table>
              <Link className="text-button" href="/returns#channels">
                Open channel breakdown <ArrowRight size={15} />
              </Link>
            </>
          ) : (
            <ChartEmptyState>
              Channel totals cannot be split by the selected product, SKU, or
              customer segment.
            </ChartEmptyState>
          )}
        </Card>
      </div>
      <div className="split">
        <Card
          title="Website revenue bridge"
          description="Gross website revenue less reported refund exposure"
        >
          {website ? (
            <>
              <ComparisonChart
                rows={[
                  {
                    id: "Gross",
                    label: "Gross website revenue",
                    value: bridge.gross,
                  },
                  {
                    id: "Refunds",
                    label: "Refund exposure",
                    value: bridge.refunds,
                  },
                  {
                    id: "After",
                    label: "After reported refund exposure",
                    value: bridge.afterRefundExposure,
                  },
                ]}
                unit="inr"
                label="Website revenue bridge"
              />
              <p className="muted">
                {formatValue(bridge.gross, "inr")} −{" "}
                {formatValue(bridge.refunds, "inr")} ={" "}
                {formatValue(bridge.afterRefundExposure, "inr")}. This is an
                illustrative bridge. Reconciled net retained revenue is
                unavailable.
              </p>
            </>
          ) : (
            <ChartEmptyState>
              Website revenue and refund exposure are unavailable for this
              selection.
            </ChartEmptyState>
          )}
        </Card>
        <Card
          anchor="business-targets"
          title="Quarter targets"
          description="Website return rate and reported contribution margin"
        >
          {website ? (
            <>
              <TargetProgress
                label="Website return rate"
                current={current}
                target={RETURN_TARGET}
                below
              />
              <TargetProgress
                label="Contribution margin"
                current={Number.parseFloat(data.margin)}
                target={MARGIN_TARGET}
              />
            </>
          ) : (
            <ChartEmptyState>
              Website-wide targets cannot be evaluated for this selection.
            </ChartEmptyState>
          )}
          {periodFindings
            .filter((finding) => finding.id !== priority?.id)
            .map((finding) => (
              <Link
                className="finding-link"
                key={finding.id}
                href={`/investigations#${finding.id}`}
              >
                {finding.title}
                <ArrowRight size={16} />
              </Link>
            ))}
        </Card>
      </div>
    </>
  );
}
