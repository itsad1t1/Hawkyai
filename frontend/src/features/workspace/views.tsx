"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Wallet,
  ShieldCheck,
} from "lucide-react";
import { creatives, getOverview, sources } from "./data";
import { Card, Heading, Metric, Table, Tag } from "./primitives";
import { usePersona } from "./persona-context";
import { prioritizedFindings } from "./persona-data";
import {
  ChartEmptyState,
  ComparisonChart,
  TrendChart,
  formatValue,
} from "./charts";
import { evaluateScenario, RETURN_TARGET } from "./metrics";
import { hasCohort, hasFilters, useReporting, websiteOnly } from "./reporting";

export function Investigations() {
  const { persona } = usePersona();
  const { report } = useReporting();
  const [selectedRecord, setSelectedRecord] = useState("");
  const items =
    report.period === "Aug 2026" && !report.segment
      ? prioritizedFindings(persona.investigations).filter(
          (finding) =>
            (!report.channel ||
              (finding.id === "listing"
                ? report.channel === "Myntra"
                : report.channel === "Shopify")) &&
            (!report.product || finding.scope.includes(report.product)) &&
            (!report.sku || finding.scope.includes(report.sku)),
        )
      : [];
  return (
    <>
      <Heading
        title="Investigations"
        description="Review hypotheses, evidence quality, and the next action for each finding."
        actions={<Tag>{report.period} · Fixture reports</Tag>}
      />
      {!items.length && (
        <ChartEmptyState>
          {report.period === "Jul 2026"
            ? "Investigations are unavailable for July. Evidence summaries are August-only."
            : "No fixture evidence matches this selection."}
        </ChartEmptyState>
      )}
      {items.map((finding) => {
        const creative = creatives.find((item) => item.finding === finding.id);
        const cohort = creative ?? getOverview("Aug 2026").channels[2];
        return (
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
                <meter
                  min={0}
                  max={cohort.orders}
                  value={cohort.returns}
                  aria-label={`Returned orders in ${finding.title}`}
                />
                <p>{finding.roas}</p>
                {finding.id === "fit" && (
                  <Tag tone="alert">
                    Verified specification mismatch in fixture
                  </Tag>
                )}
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
                  <li key={record}>
                    <button
                      className="text-button"
                      aria-pressed={selectedRecord === record}
                      onClick={() =>
                        setSelectedRecord(
                          selectedRecord === record ? "" : record,
                        )
                      }
                    >
                      {record.split(" · ")[0]}
                    </button>{" "}
                    · {record.split(" · ").slice(1).join(" · ")}
                  </li>
                ))}
              </ul>
              {finding.records.find((record) => record === selectedRecord) && (
                <div className="evidence-record" role="status">
                  <strong>{selectedRecord}</strong>
                  <p>
                    Available fixture summary. The linked source record and
                    order-level lineage are unavailable.
                  </p>
                </div>
              )}
            </details>
            {creative && (
              <Link
                className="text-button"
                href={`/creatives#creative-${creative.id}`}
              >
                Open {creative.name} · {creative.id} <ArrowRight size={15} />
              </Link>
            )}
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
        );
      })}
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
  const { persona } = usePersona();
  const { report } = useReporting();
  const [scope, setScope] = useState<"all" | "team">("all");
  const recommended = prioritizedFindings(persona.actions);
  const visible =
    scope === "all"
      ? recommended
      : recommended.filter((finding) => persona.actions.includes(finding.id));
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
      <label className="filters">
        Action scope
        <select
          value={scope}
          onChange={(event) =>
            setScope(event.target.value === "team" ? "team" : "all")
          }
        >
          <option value="all">All actions</option>
          <option value="team">My team</option>
        </select>
      </label>
      {(report.period !== "Aug 2026" || hasFilters(report)) && (
        <p className="panel muted">
          Actions are the August demo workflow. Reporting filters do not change
          saved decisions.
        </p>
      )}
      {warning && (
        <p role="alert" className="panel">
          This browser could not save your decision.
        </p>
      )}
      {visible.map((finding) => (
        <article
          className="panel action-card"
          key={finding.id}
          id={`action-${finding.id}`}
          data-relevant={persona.actions.includes(finding.id) || undefined}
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
  const { id } = usePersona();
  const { report } = useReporting();
  const [target, setTarget] = useState(RETURN_TARGET);
  const {
    avoided,
    pickup,
    retained,
    grossRatio,
    baseline,
    scenarioReturns,
    meetsTarget,
  } = evaluateScenario(target);
  const supported =
    report.period === "Aug 2026" && websiteOnly(report) && !hasCohort(report);
  const scenarioRates = [...new Set([5, 8, 12, 15, 18, 21, target])].sort(
    (a, b) => a - b,
  );
  const comparison = <CreativeComparison />;
  return (
    <>
      <Heading
        title="Experiments"
        description={
          id === "ceo"
            ? "Model contribution margin and retained revenue as website returns change."
            : id === "growth"
              ? "Compare the corrected-creative scenario and estimate the effect on website returns."
              : "Change an assumption to estimate the impact of fewer website returns."
        }
        actions={<Tag>What-if simulation</Tag>}
      />
      {!supported ? (
        <ChartEmptyState>
          {report.period === "Jul 2026"
            ? "The scenario is unavailable for July. The model requires the August Shopify baseline."
            : "This model supports aggregate Shopify only. An intersection baseline is unavailable."}
        </ChartEmptyState>
      ) : (
        <>
          {id === "growth" && comparison}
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
              <Tag tone={meetsTarget ? "good" : "neutral"}>
                {meetsTarget ? "Below 12%" : "Target is below 12%"}
              </Tag>
            </div>
          </Card>
          <div className="metrics" aria-live="polite">
            {id === "ceo" && (
              <Metric
                label="Scenario contribution / gross sales"
                value={`${grossRatio.toFixed(1)}%`}
                note="Net-retained-revenue margin unavailable"
              />
            )}
            <Metric
              label="Avoided returns"
              value={String(avoided)}
              note="Against fixture baseline"
            />
            <Metric
              label="Pickup savings"
              value={formatValue(pickup, "inr")}
              note="₹160 per avoided pickup"
            />
            <Metric
              label="Revenue retained"
              value={formatValue(retained, "inr")}
              note="₹2,150 per avoided refund"
            />
            {id !== "ceo" && (
              <Metric
                label="Scenario contribution / gross sales"
                value={`${grossRatio.toFixed(1)}%`}
                note="Net-retained-revenue margin unavailable"
              />
            )}
          </div>
          <div className="split">
            <Card
              title="Simulated returns by assumed rate"
              description={`Selected ${target}% · ${scenarioReturns} simulated returns`}
            >
              <TrendChart
                rows={scenarioRates.map((value) => ({
                  id: String(value),
                  label: `${value}%`,
                  value: evaluateScenario(value).scenarioReturns,
                }))}
                unit="count"
                label="Simulated returned orders"
              />
            </Card>
            <Card
              title="Baseline and simulated returns"
              description="Same August order volume"
            >
              <ComparisonChart
                rows={[
                  {
                    id: "Baseline",
                    label: "Observed fixture",
                    value: baseline,
                  },
                  {
                    id: "Scenario",
                    label: "Selected scenario",
                    value: scenarioReturns,
                  },
                  { id: "Avoided", label: "Avoided returns", value: avoided },
                ]}
                unit="count"
                label="Returns"
              />
            </Card>
          </div>
          <Card
            title="Simulated financial impact"
            description="Two separate estimates based on avoided refunds"
          >
            <ComparisonChart
              rows={[
                { id: "Pickup", label: "Pickup savings", value: pickup },
                {
                  id: "Revenue",
                  label: "Additional retained revenue",
                  value: retained,
                },
              ]}
              unit="inr"
              label="Simulated impact"
            />
          </Card>
          {id !== "growth" && comparison}
          <Card title="Simulation assumptions">
            <p className="muted">
              The simulation holds orders and gross sales fixed. Simulated
              contribution equals baseline contribution, plus pickup savings,
              plus 30% of additional retained revenue. The displayed ratio
              divides that contribution by gross sales.
            </p>
            <p className="muted">
              The agreed contribution margin uses reconciled net retained
              revenue. That denominator and the corresponding cost
              reconciliation are unavailable. Pickup savings and retained
              revenue are simulated.
            </p>
          </Card>
        </>
      )}
    </>
  );
}

function CreativeComparison() {
  return (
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
            <details className="source-details">
              <summary>Coverage details</summary>
              <p>
                {source.name === "Amazon" || source.name === "Myntra"
                  ? "Aggregate marketplace exports. Order-level joins are unavailable."
                  : "Fixture summaries are available. Source-level records and joins are unavailable."}
              </p>
              {source.name === "Shopify" && (
                <>
                  <meter
                    max={100}
                    value={40}
                    aria-label="General website attribution"
                  />
                  <p>
                    40% general website attribution. Exact creative-level
                    attribution is unavailable.
                  </p>
                </>
              )}
              {source.name === "Meta Ads" && (
                <p>
                  Attributed creative cohorts are available for August. Exact
                  creative-level attribution coverage is unavailable.
                </p>
              )}
            </details>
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
