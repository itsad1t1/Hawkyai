"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getOverview, products, type Channel, type Period } from "./data";

export const periods = ["Aug 2026", "Jul 2026"] as const;
const channels = ["Shopify", "Amazon", "Myntra"] as const;
const segments = ["First purchase", "Repeat customer"] as const;
const productNames = [...new Set(products.map((item) => item.product))];
export type Reporting = {
  period: Period;
  product: string;
  sku: string;
  channel: Channel | "";
  segment: (typeof segments)[number] | "";
};
const defaults: Reporting = {
  period: "Aug 2026",
  product: "",
  sku: "",
  channel: "",
  segment: "",
};
const key = "hawky-reporting";
const event = "hawky-reporting-changed";
let memory: string | undefined;

function read() {
  try {
    return memory ?? window.localStorage.getItem(key) ?? "";
  } catch {
    return memory ?? "";
  }
}

export function parseReporting(raw: string): Reporting {
  try {
    const value: Partial<Reporting> = JSON.parse(raw) ?? {};
    const product = productNames.find((item) => item === value.product) ?? "";
    return {
      period: periods.find((item) => item === value.period) ?? defaults.period,
      product,
      sku:
        products.find(
          (item) =>
            item.sku === value.sku && (!product || item.product === product),
        )?.sku ?? "",
      channel: channels.find((item) => item === value.channel) ?? "",
      segment: segments.find((item) => item === value.segment) ?? "",
    };
  } catch {
    return defaults;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(event, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(event, listener);
    window.removeEventListener("storage", listener);
  };
}

function save(next: Reporting) {
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, serialized);
    memory = undefined;
  } catch {
    memory = serialized;
  }
  window.dispatchEvent(new Event(event));
}

const ReportingContext = createContext<{
  report: Reporting;
  change: (patch: Partial<Reporting>) => void;
  reset: () => void;
} | null>(null);

export function ReportingProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const report = parseReporting(raw);
  return (
    <ReportingContext.Provider
      value={{
        report,
        change: (patch) =>
          save(
            parseReporting(
              JSON.stringify({ ...parseReporting(read()), ...patch }),
            ),
          ),
        reset: () => save(defaults),
      }}
    >
      {children}
    </ReportingContext.Provider>
  );
}

export function useReporting() {
  const context = useContext(ReportingContext);
  if (!context) throw new Error("ReportingProvider is missing");
  return context;
}

export const hasCohort = (report: Reporting) =>
  Boolean(report.product || report.sku || report.segment);
export const hasFilters = (report: Reporting) =>
  Boolean(hasCohort(report) || report.channel);
export const websiteOnly = (report: Reporting) =>
  !report.channel || report.channel === "Shopify";
export function selectedChannels(report: Reporting) {
  return getOverview(report.period).channels.filter(
    (channel) => !report.channel || channel.name === report.channel,
  );
}

export function ReportingControls() {
  const { report, change, reset } = useReporting();
  const selected = [
    report.product,
    report.sku,
    report.channel,
    report.segment,
  ].filter(Boolean);
  return (
    <section
      className="panel reporting-controls"
      aria-label="Workspace reporting"
    >
      <div className="reporting-fields">
        <label>
          Reporting period
          <select
            value={report.period}
            onChange={(event) =>
              change({ period: event.target.value as Period })
            }
          >
            {periods.map((period) => (
              <option key={period}>{period}</option>
            ))}
          </select>
        </label>
        <label>
          Product
          <select
            value={report.product}
            onChange={(event) =>
              change({ product: event.target.value, sku: "" })
            }
          >
            <option value="">All products</option>
            {productNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          SKU
          <select
            value={report.sku}
            onChange={(event) => change({ sku: event.target.value })}
          >
            <option value="">All SKUs</option>
            {products
              .filter(
                (item) => !report.product || item.product === report.product,
              )
              .map((item) => (
                <option key={item.sku}>{item.sku}</option>
              ))}
          </select>
        </label>
        <label>
          Channel
          <select
            value={report.channel}
            onChange={(event) =>
              change({ channel: event.target.value as Reporting["channel"] })
            }
          >
            <option value="">All channels</option>
            {channels.map((channel) => (
              <option key={channel}>{channel}</option>
            ))}
          </select>
        </label>
        <label>
          Customer segment
          <select
            value={report.segment}
            onChange={(event) =>
              change({ segment: event.target.value as Reporting["segment"] })
            }
          >
            <option value="">All segments</option>
            {segments.map((segment) => (
              <option key={segment}>{segment}</option>
            ))}
          </select>
        </label>
        <button className="secondary-button" onClick={reset}>
          Reset reporting
        </button>
      </div>
      {selected.length > 0 && (
        <p className="muted" role="status">
          Active filters · {selected.join(" · ")}
        </p>
      )}
    </section>
  );
}
