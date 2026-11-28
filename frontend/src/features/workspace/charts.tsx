"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

export type Unit = "count" | "percent" | "roas" | "inr";
export type PlotRow = {
  id: string;
  label: string;
  value: number;
  comparison?: number;
  detail?: string;
};
export type ScatterPoint = {
  id: string;
  label: string;
  returnRate: number;
  retained: number;
  detail: string;
};

const color = {
  main: "#aa432e",
  second: "#786254",
  grid: "#e9e0d6",
  text: "#695f57",
  selected: "#261b17",
};
const tick = { fill: color.text, fontSize: 11 };
const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 8,
  fontSize: 12,
};
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatValue(value: number, unit: Unit) {
  if (unit === "inr") return inr.format(value);
  if (unit === "percent") return `${value}%`;
  if (unit === "roas") return `${value.toFixed(1)}×`;
  return value.toLocaleString("en-IN");
}

export function ChartEmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="panel chart-empty" role="status">
      {children}
    </p>
  );
}

function Frame({
  description,
  children,
}: {
  description: string;
  children: ReactNode;
}) {
  return (
    <figure className="plot" aria-label={description}>
      {children}
    </figure>
  );
}

export function ComparisonChart({
  rows,
  unit,
  label,
  comparisonLabel,
  active,
  onSelect,
  horizontal = false,
}: {
  rows: PlotRow[];
  unit: Unit;
  label: string;
  comparisonLabel?: string;
  active?: string;
  onSelect?: (id: string) => void;
  horizontal?: boolean;
}) {
  if (!rows.length)
    return <ChartEmptyState>No matching data for this chart.</ChartEmptyState>;
  const format = (value: number) => formatValue(value, unit);
  const description = rows
    .map(
      (row) =>
        `${row.label}: ${format(row.value)}${row.comparison === undefined ? "" : `, ${format(row.comparison)} ${comparisonLabel ?? ""}`}`,
    )
    .join("; ");
  return (
    <Frame description={`${label}. ${description}`}>
      <div className="chart plot-body">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 240, height: 210 }}
        >
          <BarChart
            data={rows}
            layout={horizontal ? "vertical" : "horizontal"}
            margin={{ top: 8, left: 0, right: 12, bottom: 4 }}
          >
            <CartesianGrid
              stroke={color.grid}
              horizontal={!horizontal}
              vertical={horizontal}
            />
            {horizontal ? (
              <>
                <XAxis type="number" tickFormatter={format} tick={tick} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={84}
                  tick={tick}
                  interval={0}
                />
              </>
            ) : (
              <>
                <XAxis dataKey="id" tick={tick} interval={0} />
                <YAxis
                  width={unit === "inr" ? 82 : 44}
                  tickFormatter={format}
                  tick={tick}
                />
              </>
            )}
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={(_, entries) =>
                entries[0]?.payload?.label ?? label
              }
              formatter={(value) => format(Number(value))}
            />
            <Bar
              dataKey="value"
              name={label}
              fill={color.main}
              radius={3}
              isAnimationActive={false}
              onClick={(entry) => onSelect?.(entry.payload.id)}
            >
              {rows.map((row) => (
                <Cell
                  key={row.id}
                  fill={row.id === active ? color.selected : color.main}
                  cursor={onSelect ? "pointer" : undefined}
                />
              ))}
            </Bar>
            {comparisonLabel && (
              <Bar
                dataKey="comparison"
                name={comparisonLabel}
                fill={color.second}
                radius={3}
                isAnimationActive={false}
                onClick={(entry) => onSelect?.(entry.payload.id)}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {comparisonLabel && (
        <figcaption className="muted">
          <span className="plot-key" /> {label} ·{" "}
          <span className="plot-key comparison" /> {comparisonLabel}
        </figcaption>
      )}
      {onSelect && (
        <div className="plot-controls">
          {rows.map((row) => (
            <button
              className="secondary-button"
              key={row.id}
              aria-pressed={active === row.id}
              onClick={() => onSelect(row.id)}
            >
              {row.label}
            </button>
          ))}
        </div>
      )}
    </Frame>
  );
}

export function TrendChart({
  rows,
  unit = "percent",
  label,
  threshold,
}: {
  rows: PlotRow[];
  unit?: Unit;
  label: string;
  threshold?: number;
}) {
  if (!rows.length)
    return <ChartEmptyState>No readings for this selection.</ChartEmptyState>;
  const format = (value: number) => formatValue(value, unit);
  return (
    <Frame
      description={`${label}. ${rows.map((row) => `${row.label} ${format(row.value)}`).join("; ")}`}
    >
      <div className="chart plot-body">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 240, height: 210 }}
        >
          <AreaChart
            data={rows}
            margin={{ top: 10, right: 12, left: 0, bottom: 6 }}
          >
            <CartesianGrid vertical={false} stroke={color.grid} />
            <XAxis dataKey="label" interval="preserveStartEnd" tick={tick} />
            <YAxis
              width={48}
              tick={tick}
              tickFormatter={format}
              domain={[0, "auto"]}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [format(Number(value)), label]}
            />
            {threshold !== undefined && (
              <ReferenceLine
                y={threshold}
                stroke={color.second}
                strokeDasharray="4 4"
              />
            )}
            <Area
              name={label}
              dataKey="value"
              stroke={color.main}
              strokeWidth={2}
              fill="#f8e6dc"
              type="linear"
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {threshold !== undefined && (
        <figcaption className="muted">
          Dashed line shows the {format(threshold)} threshold. The target is
          strictly below it.
        </figcaption>
      )}
    </Frame>
  );
}

export function CreativeScatter({
  points,
  selected,
  select,
}: {
  points: ScatterPoint[];
  selected?: string;
  select: (id: string) => void;
}) {
  if (!points.length)
    return (
      <ChartEmptyState>No matching creatives for this chart.</ChartEmptyState>
    );
  return (
    <Frame
      description={points
        .map(
          (point) =>
            `${point.label}: ${point.returnRate}% returns, ${point.retained.toFixed(1)} times retained ROAS`,
        )
        .join("; ")}
    >
      <div className="chart plot-body">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 240, height: 210 }}
        >
          <ScatterChart margin={{ top: 8, right: 15, left: 0, bottom: 5 }}>
            <CartesianGrid stroke={color.grid} />
            <XAxis
              type="number"
              dataKey="returnRate"
              name="Return rate"
              unit="%"
              tick={tick}
              domain={[0, "auto"]}
            />
            <YAxis
              type="number"
              dataKey="retained"
              name="Retained ROAS"
              unit="×"
              width={45}
              tick={tick}
              domain={[0, "auto"]}
            />
            <ZAxis range={[85, 85]} />
            <Tooltip
              contentStyle={tooltipStyle}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as ScatterPoint | undefined;
                return active && point ? (
                  <div className="panel plot-tooltip">
                    <strong>
                      {point.label} · {point.id}
                    </strong>
                    <p>
                      {point.returnRate}% return rate ·{" "}
                      {point.retained.toFixed(1)}× retained ROAS
                    </p>
                    <p>{point.detail}</p>
                  </div>
                ) : null;
              }}
            />
            <Scatter
              data={points}
              isAnimationActive={false}
              onClick={(entry) => select(entry.payload.id)}
            >
              {points.map((point) => (
                <Cell
                  key={point.id}
                  fill={point.id === selected ? color.selected : color.main}
                  cursor="pointer"
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="muted">
        X axis · Return rate. Y axis · Retained ROAS.
      </figcaption>
      <div className="plot-controls">
        {points.map((point) => (
          <button
            key={point.id}
            aria-pressed={selected === point.id}
            className="secondary-button"
            onClick={() => select(point.id)}
          >
            {point.id} · {point.label}
          </button>
        ))}
      </div>
    </Frame>
  );
}

export function TargetProgress({
  label,
  current,
  target,
  below = false,
}: {
  label: string;
  current: number;
  target: number;
  below?: boolean;
}) {
  const met = below ? current < target : current >= target;
  const scale = Math.max(30, current, target);
  return (
    <div className="target-progress">
      <div>
        <strong>{label}</strong>
        <span>
          {current}% · {met ? "Target met" : "Target open"}
        </span>
      </div>
      <div className="target-meter">
        <meter min={0} max={scale} value={current} aria-label={label} />
        <i aria-hidden="true" style={{ left: `${(target / scale) * 100}%` }} />
      </div>
      <small>
        Target {below ? "below" : "at least"} {target}%
      </small>
    </div>
  );
}
