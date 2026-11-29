import "server-only";
import type { Channel, Period } from "../../features/workspace/data";
import { fetchBackend } from "./backend";

type ReturnCounts = { orders: number; returns: number; rate: number | null };
export type ChannelMetrics = ReturnCounts & {
  name: Channel;
  gross_sales_inr: number | null;
  reported_refunds_inr: number | null;
  average_refund_inr?: number | null;
  average_pickup_inr?: number | null;
  inspected?: number;
};
export type AnalyticsMonth = {
  period: Period;
  channels: ChannelMetrics[];
  totals: ReturnCounts;
  net_revenue_inr: number | null;
  contribution_margin_pct: number | null;
};
export type OverviewAnalytics = {
  data_mode: "synthetic" | "uploaded";
  months: AnalyticsMonth[];
};
export type CreativeCounts = {
  id: string;
  orders: number;
  returns: number;
  gross: number;
  retained: number;
};
type Reason = { name: string; value: number };
export type ReturnsAnalytics = {
  data_mode: "synthetic" | "uploaded";
  month: AnalyticsMonth;
  website: ChannelMetrics;
  reasons: Reason[];
  top_reason: Reason | null;
  products: (ReturnCounts & { product: string; sku: string; colour: string })[];
  cohorts: (ReturnCounts & { name: string })[];
  return_to_origin: { orders: number; count: number; rate: number | null };
  unused_grade_a_pct: number | null;
};

export type UploadedCreative = {
  label: string;
  matched: number;
  returns: number;
  spend: number;
  gross: number;
  refunds: number;
  retained: number;
  grossRoas: number | null;
  retainedRoas: number | null;
};

export type UploadedFinding = {
  id: string;
  title: string;
  evidence: string[];
  hypothesis: string;
  matches: number;
};

export type AccountAnalytics = {
  name: string;
  dataKind: "synthetic" | "provided";
  overview: OverviewAnalytics;
  returns: ReturnsAnalytics;
  creatives: UploadedCreative[];
  attribution: Record<string, number>;
  findings: UploadedFinding[];
  sources: { name: string; count: number }[];
};

export async function getAccountAnalytics(
  subject: string,
): Promise<AccountAnalytics | null | undefined> {
  try {
    const response = await fetchBackend(subject, "/api/v1/dataset/dashboard");
    if (response.ok) return await response.json();
  } catch {
    // Avoid displaying the default fixtures when account storage is unavailable.
  }
}

async function fetchAnalytics(subject: string, path: string) {
  try {
    const response = await fetchBackend(subject, path);
    if (!response.ok) return;
    const value: unknown = await response.json();
    if (
      typeof value === "object" &&
      value !== null &&
      "data_mode" in value &&
      value.data_mode === "synthetic"
    )
      return value;
  } catch {
    // Show the workspace error state when the service cannot be reached.
  }
}

export async function getOverviewAnalytics(subject: string) {
  const data = await fetchAnalytics(subject, "/api/v1/overview");
  if (
    data &&
    "months" in data &&
    Array.isArray(data.months) &&
    data.months.length
  ) {
    return data as OverviewAnalytics;
  }
}

export async function getReturnsAnalytics(subject: string) {
  const data = await fetchAnalytics(subject, "/api/v1/analytics/returns");
  if (
    data &&
    "month" in data &&
    "products" in data &&
    "reasons" in data &&
    "cohorts" in data
  ) {
    return data as ReturnsAnalytics;
  }
}

export async function getCreativeAnalytics(
  subject: string,
): Promise<CreativeCounts[] | undefined> {
  const data = await fetchAnalytics(subject, "/api/v1/analytics/creatives");
  if (data && "creatives" in data && Array.isArray(data.creatives))
    return data.creatives;
}
