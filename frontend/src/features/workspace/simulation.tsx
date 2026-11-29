"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  channelLabel,
  products,
  rate,
  reasons,
  type Channel,
  type Period,
} from "./data";
import { Card, Heading, Metric, Tag } from "./primitives";
import {
  initialScenario,
  type NumericInputs,
  type SimulationResult,
} from "./simulation-model";
import { pilotRequest } from "./pilot-api";
import type {
  AnalyticsMonth,
  OverviewAnalytics,
  ReturnsAnalytics,
} from "../../lib/api/analytics";

const amount = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const count = new Intl.NumberFormat("en-IN");
const percent = (value: number) => value.toFixed(1) + "%";
const available = (
  value: number | null | undefined,
  formatter: (value: number) => string = amount.format,
) => (value == null ? "Unavailable" : formatter(value));

const initialScope = {
  name: "",
  period: "Aug 2026" as Period,
  channels: [] as Channel[],
  sku: "",
  segment: "",
  reason: "",
};
type Field = {
  key: keyof NumericInputs;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  slider?: number;
};

const coreFields: Field[] = [
  {
    key: "orders",
    label: "Delivered orders",
    min: 1,
    max: 100000000,
    step: 1,
    slider: 10000,
  },
  { key: "baseline", label: "Baseline return rate (%)", max: 100, slider: 100 },
  {
    key: "after",
    label: "Simulated return rate after action (%)",
    max: 100,
    slider: 100,
  },
  {
    key: "pickup",
    label: "Reverse pickup cost (₹)",
    max: 1000000,
    slider: 1000,
  },
  { key: "target", label: "Target return rate (%)", max: 100, slider: 100 },
];

const economics: Field[] = [
  { key: "orderValue", label: "Average order value (₹)" },
  { key: "refund", label: "Average net refund override (₹)" },
  { key: "refundShare", label: "Refund share of order value (%)", max: 100 },
  { key: "fee", label: "Avoidable platform or payment fees (₹ per return)" },
  {
    key: "contribution",
    label: "Contribution on additional retained sales (%)",
    max: 100,
  },
  { key: "baselineRevenue", label: "Baseline net retained revenue (₹)" },
  {
    key: "baselineContribution",
    label: "Baseline contribution (₹)",
    min: -1000000000,
  },
];

const logistics: Field[] = [
  { key: "eligibility", label: "Pickup eligibility (%)", max: 100 },
  { key: "shopifyPickup", label: "Self website pickup override (₹)" },
  { key: "amazonPickup", label: "Amazon pickup override (₹)" },
  { key: "myntraPickup", label: "Myntra pickup override (₹)" },
  { key: "handling", label: "Handling and inspection (₹ per return)" },
  { key: "refurbishment", label: "Average refurbishment (₹ per return)" },
  { key: "disposal", label: "Average disposal (₹ per return)" },
  { key: "restockShare", label: "Restockable or resale share (%)", max: 100 },
  { key: "recovery", label: "Net recovery (₹ per recovered return)" },
];

const sensitivity: Field[] = [
  { key: "oneTimeCost", label: "One-time corrective action cost (₹)" },
  { key: "recurringCost", label: "Recurring action cost (₹ per month)" },
  { key: "lowRate", label: "Low scenario return rate (%)", max: 100 },
  { key: "highRate", label: "High scenario return rate (%)", max: 100 },
  { key: "lowPickup", label: "Low pickup cost assumption (₹)" },
  { key: "highPickup", label: "High pickup cost assumption (₹)" },
  { key: "lowRefund", label: "Low refund assumption (₹)" },
  { key: "highRefund", label: "High refund assumption (₹)" },
];

function NumericField({
  field,
  values,
  update,
}: {
  field: Field;
  values: NumericInputs;
  update: (key: Field["key"], value: number | undefined) => void;
}) {
  const { key, label, min = 0, max = 1000000000, step = 0.1, slider } = field;
  const value = values[key];
  return (
    <div className="scenario-field">
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value ?? ""}
        aria-invalid={
          value !== undefined &&
          (value < min ||
            value > max ||
            (step === 1 && !Number.isInteger(value)))
        }
        placeholder="Optional"
        onChange={(event) => {
          const parsed = event.target.valueAsNumber;
          update(key, Number.isFinite(parsed) ? parsed : undefined);
        }}
      />
      {slider !== undefined && (
        <input
          type="range"
          className="slider"
          aria-label={label + " slider"}
          min={min}
          max={Math.max(slider, value ?? 0)}
          step={step}
          value={value ?? min}
          onChange={(event) => update(key, event.target.valueAsNumber)}
        />
      )}
    </div>
  );
}

function baselineFor(
  month: AnalyticsMonth,
  selection: Channel[],
  uploaded: boolean,
) {
  const selected = month.channels.filter(
    ({ name }) => !selection.length || selection.includes(name),
  );
  const orders = selected.reduce((sum, row) => sum + row.orders, 0);
  const returned = selected.reduce((sum, row) => sum + row.returns, 0);
  return {
    orders: orders || undefined,
    baseline: orders ? Number(rate(returned, orders)) : undefined,
    exact: orders ? (returned * 100) / orders : undefined,
    pickup: uploaded ? undefined : initialScenario.pickup,
  };
}

export function Simulation({
  analytics,
  dataset,
}: {
  analytics: OverviewAnalytics;
  dataset?: ReturnsAnalytics;
}) {
  const latest = analytics.months.at(-1)!;
  const uploaded = analytics.data_mode === "uploaded";
  const reference = baselineFor(latest, [], uploaded);
  const initialValues = uploaded
    ? {
        ...initialScenario,
        orders: reference.orders,
        baseline: reference.baseline,
        pickup: reference.pickup,
        after: Number(((reference.exact ?? 0) * 0.75).toFixed(1)),
      }
    : initialScenario;
  const [values, setValues] = useState<NumericInputs>(initialValues);
  const [scope, setScope] = useState({
    ...initialScope,
    period: latest.period,
  });
  const [fixtureRate, setFixtureRate] = useState<number | undefined>(
    uploaded ? reference.exact : undefined,
  );
  const [origin, setOrigin] = useState(
    uploaded ? "Uploaded baseline" : "Custom example",
  );
  const [customAfter, setCustomAfter] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const month =
    analytics.months.find(({ period }) => period === scope.period) ?? latest;
  const { channels } = month;
  const fields = (items: Field[]) =>
    items.map((item) => (
      <NumericField
        key={item.key}
        field={item}
        values={values}
        update={(key, value) => {
          if (key === "orders" || key === "baseline") setFixtureRate(undefined);
          if (key === "after") setCustomAfter(true);
          setValues((previous) => ({ ...previous, [key]: value }));
          setOrigin("Custom scenario");
        }}
      />
    ));
  const rollout: Field[] = [
    {
      key: "months",
      label: "Forecast horizon (months)",
      min: 1,
      max: 120,
      step: 1,
    },
    {
      key: "coverage",
      label: "Rollout coverage (% of scoped orders)",
      max: 100,
    },
    {
      key: "volumeChange",
      label: "Delivered volume change (%)",
      min: -100,
      max: 1000,
    },
  ];
  const invalid = [
    ...coreFields,
    ...rollout,
    ...economics,
    ...logistics,
    ...sensitivity,
  ].some(({ key, min = 0, max = 1000000000, step }) => {
    const value = values[key];
    return value === undefined
      ? key in initialScenario &&
          initialScenario[key] !== undefined &&
          !(uploaded && key === "pickup")
      : value < min || value > max || (step === 1 && !Number.isInteger(value));
  });
  const input = invalid
    ? null
    : JSON.stringify({
        ...values,
        baseline: fixtureRate ?? values.baseline,
        channels: scope.channels,
        period: scope.period,
      });
  const [calculated, setCalculated] = useState<{
    input: string;
    result?: SimulationResult;
    error?: string;
  }>();
  const [attempt, setAttempt] = useState(0);
  const result =
    input && calculated?.input === input ? calculated.result : undefined;
  const calculationError =
    input && calculated?.input === input ? calculated.error : undefined;
  useEffect(() => {
    if (!input) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      pilotRequest<SimulationResult>(
        "simulation",
        JSON.parse(input),
        controller.signal,
      )
        .then((result) => setCalculated({ input, result }))
        .catch((error) => {
          if (!controller.signal.aborted)
            setCalculated({ input, error: error.message });
        });
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input, attempt]);
  const cohortSelected = Boolean(scope.sku || scope.segment || scope.reason);
  function applyBaseline(period: AnalyticsMonth, selection: Channel[]) {
    const baseline = baselineFor(period, selection, uploaded);
    setValues((previous) => ({
      ...previous,
      orders: baseline.orders,
      baseline: baseline.baseline,
      ...(uploaded && {
        ...(!customAfter && {
          after: Number(((baseline.exact ?? 0) * 0.75).toFixed(1)),
        }),
      }),
    }));
    setFixtureRate(baseline.exact);
    setOrigin(
      period.period + (uploaded ? " uploaded baseline" : " fixture baseline"),
    );
  }

  function selectChannels(selection: Channel[]) {
    setScope({
      ...scope,
      channels: selection,
      sku: "",
      segment: "",
      reason: "",
    });
    applyBaseline(month, selection);
  }

  const scopeSelect = (
    <fieldset className="scenario-channels">
      <legend>Sales channels</legend>
      <label>
        <input
          type="checkbox"
          checked={!scope.channels.length}
          onChange={() => selectChannels([])}
        />{" "}
        All channels
      </label>
      {channels.map(({ name }) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={scope.channels.includes(name)}
            onChange={(event) =>
              selectChannels(
                event.target.checked
                  ? [...scope.channels, name]
                  : scope.channels.filter((value) => value !== name),
              )
            }
          />{" "}
          {channelLabel(name)}
        </label>
      ))}
    </fieldset>
  );

  function reset() {
    setValues(initialValues);
    setFixtureRate(uploaded ? reference.exact : undefined);
    setScope({ ...initialScope, period: latest.period });
    setOrigin(uploaded ? "Uploaded baseline" : "Custom example");
    setCustomAfter(false);
  }

  return (
    <>
      <Heading
        title={advanced ? "Advanced simulation inputs" : "Simulation"}
        description={
          advanced
            ? "Adjust scope, rollout, unit economics, recovery, and costs."
            : "Model the impact of a change in return rate and reverse pickup costs."
        }
        actions={
          <div className="agent-controls">
            {advanced ? (
              <button
                className="secondary-button"
                onClick={() => setAdvanced(false)}
              >
                <ArrowLeft size={16} /> Back to simulation
              </button>
            ) : (
              <>
                <button className="secondary-button" onClick={reset}>
                  Reset simulation
                </button>
                <button
                  className="primary-button"
                  onClick={() => setAdvanced(true)}
                >
                  Advanced assumptions <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        }
      />
      {calculationError && (
        <div className="scenario-notice" role="alert">
          {calculationError}{" "}
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setCalculated(undefined);
              setAttempt((previous) => previous + 1);
            }}
          >
            Retry calculation
          </button>
        </div>
      )}
      {!invalid && !result && !calculationError && (
        <p role="status">Calculating scenario…</p>
      )}
      {invalid && (
        <p className="scenario-notice" role="status">
          Enter valid required inputs to calculate results. Check values on both
          the core and advanced screens.
        </p>
      )}
      {advanced ? (
        <>
          <p className="scenario-notice">
            {uploaded
              ? "Blank financial overrides use the uploaded records and action cost assumptions where available."
              : "Enter zero for costs or recovery that do not apply. Blank inputs keep dependent estimates unavailable."}
          </p>
          <div className="split scenario-grid">
            <Card
              title="Scope and rollout"
              description="Enter delivered orders for the full forecast horizon."
            >
              <div className="scenario-fields">
                <label>
                  Scenario name or corrective action
                  <input
                    value={scope.name}
                    maxLength={100}
                    onChange={(event) =>
                      setScope({ ...scope, name: event.target.value })
                    }
                  />
                </label>
                <label>
                  Reference period
                  <select
                    value={scope.period}
                    onChange={(event) => {
                      const selected = analytics.months.find(
                        ({ period }) => period === event.target.value,
                      );
                      if (!selected) return;
                      const names = scope.channels.filter((name) =>
                        selected.channels.some((row) => row.name === name),
                      );
                      setScope({
                        ...scope,
                        period: selected.period,
                        channels: names,
                        sku: "",
                        segment: "",
                        reason: "",
                      });
                      applyBaseline(selected, names);
                    }}
                  >
                    {analytics.months.map(({ period }) => (
                      <option key={period}>{period}</option>
                    ))}
                  </select>
                </label>
                {scopeSelect}
                <label>
                  Product or SKU
                  <select
                    value={scope.sku}
                    onChange={(event) => {
                      setScope({ ...scope, sku: event.target.value });
                      setFixtureRate(undefined);
                      setOrigin("Custom scenario");
                    }}
                  >
                    <option value="">All products</option>
                    {(dataset?.products ?? products).map((item) => (
                      <option
                        key={
                          item.sku + "/" + ("colour" in item ? item.colour : "")
                        }
                        value={item.sku}
                      >
                        {item.product} · {item.sku}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {uploaded ? "Sale cohort" : "Customer segment"}
                  <select
                    value={scope.segment}
                    onChange={(event) => {
                      setScope({ ...scope, segment: event.target.value });
                      setFixtureRate(undefined);
                      setOrigin("Custom scenario");
                    }}
                  >
                    <option value="">All segments</option>
                    {(
                      dataset?.cohorts.map(({ name }) => name) ?? [
                        "First purchase",
                        "Repeat customer",
                      ]
                    ).map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Return reason
                  <select
                    value={scope.reason}
                    onChange={(event) => {
                      setScope({ ...scope, reason: event.target.value });
                      setFixtureRate(undefined);
                      setOrigin("Custom scenario");
                    }}
                  >
                    <option value="">All reasons</option>
                    {(dataset?.reasons ?? reasons).map((reason) => (
                      <option key={reason.name}>{reason.name}</option>
                    ))}
                  </select>
                </label>
                {fields(rollout)}
              </div>
              {cohortSelected && (
                <p className="muted">
                  Cohort selection labels the scenario. Enter delivered orders
                  and the baseline rate for that cohort manually.
                </p>
              )}
            </Card>
            <Card
              title="Refunds and unit economics"
              description={
                uploaded
                  ? "Refund, contribution and baseline fields use the selected uploaded records when blank. Enter values here to override those estimates."
                  : "The refund override takes precedence over order value × refund share. Enter reconciled baselines at the modeled volume and horizon."
              }
            >
              <div className="scenario-fields">{fields(economics)}</div>
              <p className="muted">
                Include separately entered fees, logistics, and recovery only
                when excluded from the contribution percentage.
              </p>
            </Card>
            <Card
              title="Reverse logistics and recovery"
              description="Channel pickup overrides apply to the selected mix. Uploaded pickup averages use observed returns and QC coverage."
            >
              <div className="scenario-fields">{fields(logistics)}</div>
            </Card>
            <Card
              title="Implementation and sensitivity"
              description={
                uploaded
                  ? "Action costs use the uploaded assumptions when supplied. Enter your own costs here to override them."
                  : "Low and high scenarios use the base value for any assumption left blank."
              }
            >
              <div className="scenario-fields">{fields(sensitivity)}</div>
            </Card>
          </div>
        </>
      ) : (
        <>
          <div className="scenario-notice">
            <strong>{scope.name || origin}</strong> ·{" "}
            {origin === "Custom example"
              ? "The starting values match the example. Load the fixture to start from observed channel totals."
              : "Core assumptions are editable."}
          </div>
          <div className="split scenario-grid">
            <Card
              title="Scenario inputs"
              description="Set the baseline and expected rate after the action."
            >
              <div className="scenario-fields">{scopeSelect}</div>
              <button
                className="secondary-button"
                onClick={() => applyBaseline(month, scope.channels)}
                disabled={cohortSelected}
              >
                {uploaded
                  ? "Reload uploaded baseline"
                  : "Load fixture baseline"}
              </button>
              {cohortSelected && (
                <p className="muted">
                  Enter baseline values manually for a scoped cohort.
                </p>
              )}
              {fields(coreFields)}
              <p className="muted">
                {percent(values.eligibility ?? 0)} pickup eligibility ·{" "}
                {available(result?.effectivePickup)} effective pickup cost
              </p>
            </Card>
            <Card
              title="Estimated outcome"
              description="Avoided returns compare both rates at simulated order volume."
            >
              <div className="metrics scenario-metrics" aria-live="polite">
                <Metric
                  label="Baseline returns"
                  value={available(result?.baselineReturns, count.format)}
                  note="At baseline orders"
                />
                <Metric
                  label="Simulated returns"
                  value={available(result?.scenarioReturns, count.format)}
                  note={
                    result
                      ? count.format(result.scenarioOrders) +
                        " delivered orders"
                      : "At simulated orders"
                  }
                />
                <Metric
                  label="Avoided returns"
                  value={available(result?.avoided, count.format)}
                  note="At comparable volume"
                />
                <Metric
                  label="Return-rate reduction"
                  value={available(
                    result?.reduction,
                    (value) => value.toFixed(1) + " pp",
                  )}
                  note="Includes rollout coverage"
                />
              </div>
              <Metric
                label="Estimated reverse pickup savings"
                value={available(result?.pickupSavings)}
                note="Avoided returns × pickup eligibility × effective pickup cost"
              />
              {result && (
                <div className="target-row">
                  <span>
                    Effective rate {percent(result.effectiveRate)} · target
                    below {percent(values.target ?? 12)}
                  </span>
                  <Tag tone={result.targetMet ? "good" : "neutral"}>
                    {result.targetMet
                      ? "Return-rate target met"
                      : "Return-rate target missed"}
                  </Tag>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
      <Card
        title="Projected financial outputs"
        description="Financial impact isolates the return-rate change at the simulated volume."
      >
        {result?.financialBasis && (
          <p className="scenario-notice">
            Based on the selected uploaded records and any overrides.{" "}
            {result.financialBasis.assumedZeroCosts
              ? "Missing implementation costs default to ₹0."
              : `Action costs used are ${amount.format(result.financialBasis.oneTimeCost)} upfront and ${amount.format(result.financialBasis.monthlyCost)} per month.`}
            {result.financialBasis.allocatedSpend &&
              " Paid spend is allocated by gross sales for this channel selection."}
            {result.financialBasis.missingInspections > 0 &&
              ` ${result.financialBasis.missingInspections} selected returns are missing QC records.`}
            {result.financialBasis.missingSpend &&
              " The selected period is missing reconciled spend."}
          </p>
        )}
        <div className="metrics scenario-finance" aria-live="polite">
          <Metric
            label="Estimated refunds avoided"
            value={available(result?.refundsAvoided)}
            note="Uses the net refund amount"
          />
          <Metric
            label="Net impact after costs"
            value={available(result?.net)}
            note="Incremental contribution and reverse cost savings, less action costs"
          />
          <Metric
            label="Contribution margin"
            value={available(result?.contributionMargin, percent)}
            note="Uses reconciled baseline revenue and contribution"
          />
          <Metric
            label="Break-even effective return rate"
            value={
              result?.breakEven == null
                ? result?.breakEvenUnattainable
                  ? "Unattainable"
                  : "Unavailable"
                : "≈" + result.breakEven.toFixed(1) + "%"
            }
            note="Requires positive per-return impact and attainable savings"
          />
          <Metric
            label="Payback period"
            value={
              result?.noPayback
                ? "No payback"
                : available(result?.payback, (value) =>
                    value === 0
                      ? "Immediate"
                      : value < 0.1
                        ? "<0.1 months"
                        : value.toFixed(1) + " months",
                  )
            }
            note="Requires positive monthly benefit after recurring costs"
          />
        </div>
        {result && (result.low || result.high) && (
          <div className="scenario-sensitivity">
            {[
              ["Low assumptions", result.low],
              ["High assumptions", result.high],
            ].map(
              ([label, outcome]) =>
                outcome &&
                typeof outcome !== "string" && (
                  <div key={String(label)}>
                    <strong>{String(label)}</strong>
                    <p>
                      {count.format(outcome.returns)} returns ·{" "}
                      {available(outcome.savings)} pickup savings ·{" "}
                      {available(outcome.refunds)} refunds avoided
                    </p>
                  </div>
                ),
            )}
          </div>
        )}
      </Card>
      <p className="muted">
        What-if estimates use editable assumptions. Return counts are rounded to
        whole orders.
      </p>
    </>
  );
}
