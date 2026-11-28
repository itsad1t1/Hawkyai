import {
  creatives,
  findings,
  getOverview,
  products,
  rate,
  reasons,
  augustWebsite,
  type Period,
} from "./data";
import { personas, type PersonaId, type QuestionTopic } from "./personas";
import type { ComponentProps } from "react";
import type { Metric } from "./primitives";

export function prioritizedFindings(
  ids: readonly (typeof findings)[number]["id"][],
) {
  return [...findings].sort((first, second) => {
    const rank = (id: typeof first.id) => {
      const index = ids.indexOf(id);
      return index < 0 ? ids.length : index;
    };
    return rank(first.id) - rank(second.id);
  });
}

const august = "August mock fixture";
const workday = creatives[0];
export const topSku = [...products].sort(
  (a, b) => b.returns / b.orders - a.returns / a.orders,
)[0];
const topRoas = [...creatives].sort((a, b) => b.retained - a.retained)[0];
const percentage = (value: number) => `${value}%`;
const reasonCount = (name: string) =>
  String(
    reasons.find((reason) => reason.name === name)?.value ?? "Unavailable",
  );

export function overviewMetrics(id: PersonaId, period: Period) {
  const data = getOverview(period);
  const website = data.channels[0];
  const metrics = {
    margin: {
      label: "Contribution margin",
      value: data.margin,
      note: "18% target",
    },
    leakage: {
      label: "Revenue leakage",
      value: data.leakage,
      note: "Website refund exposure",
    },
    revenue: {
      label: "Gross website revenue",
      value: data.revenue,
      note: `${website.orders.toLocaleString("en-IN")} Shopify orders`,
    },
    retainedRevenue: {
      label: "Retained website revenue",
      value: "Unavailable",
      note: "No reconciled net revenue in the fixture",
    },
    websiteRate: {
      label: "Website return rate",
      value: `${rate(website.returns, website.orders)}%`,
      note: "Target below 12%",
    },
    grossRoas: {
      label: "Gross ROAS",
      value: `${workday.gross.toFixed(1)}×`,
      note: workday.name,
    },
    retainedRoas: {
      label: "Retained ROAS",
      value: `${workday.retained.toFixed(1)}×`,
      note: workday.name,
    },
    creativeRate: {
      label: "Creative return rate",
      value: `${rate(workday.returns, workday.orders)}%`,
      note: `${workday.returns} of ${workday.orders} attributed orders`,
    },
    attribution: {
      label: "Website attribution coverage",
      value: "40%",
      note: "Shopify demo source coverage",
    },
    returns: {
      label: "Website customer-initiated returns",
      value: String(getOverview("Aug 2026").channels[0].returns),
      note: august,
    },
    rto: {
      label: "Return-to-origin orders",
      value: String(augustWebsite.rto),
      note: "Separate from customer-initiated returns",
    },
    gradeA: {
      label: "Unused Grade A",
      value: percentage(augustWebsite.gradeA),
      note: "Sample of returned Commuter units",
    },
    qcDistribution: {
      label: "QC grade distribution",
      value: "Unavailable",
      note: "Grade counts are absent from the fixture",
    },
    fitReasons: {
      label: "Laptop fit returns",
      value: reasonCount("Laptop fit"),
      note: august,
    },
    capacityReasons: {
      label: "Capacity returns",
      value: reasonCount("Capacity"),
      note: august,
    },
    colourReasons: {
      label: "Colour returns",
      value: reasonCount("Colour"),
      note: august,
    },
    firstPurchase: {
      label: "First purchase return rate",
      value: `${rate(augustWebsite.first.returns, augustWebsite.first.orders)}%`,
      note: `Repeat customers: ${rate(augustWebsite.repeat.returns, augustWebsite.repeat.orders)}%`,
    },
    advertisedFit: {
      label: "Advertised laptop fit",
      value: workday.claim.split(" laptop")[0],
      note: workday.name,
    },
    approvedFit: {
      label: "Approved laptop fit",
      value: workday.approved.split(" laptop")[0],
      note: "Commuter 28L specification",
    },
    listedCapacity: {
      label: "Myntra listing capacity",
      value: "30L",
      note: "Older listing snapshot",
    },
    approvedCapacity: {
      label: "Current capacity",
      value: "28L",
      note: "Approved Commuter specification",
    },
  } satisfies Record<string, ComponentProps<typeof Metric>>;
  return personas[id].metrics.map((metric) => metrics[metric]);
}

export function answerPersonaQuestion(
  topic: QuestionTopic,
  id: PersonaId,
): string {
  const priority = prioritizedFindings(personas[id].investigations)[0];
  const latest = getOverview("Aug 2026");
  switch (topic) {
    case "financial":
      return `The August website fixture shows ${latest.leakage} in gross refund exposure. Fits your workday is the largest creative exposure quantified in the investigations: ${findings[0].exposure}.`;
    case "margin":
      return `August contribution margin is ${latest.margin}, 9 percentage points below 18%. See Overview for July and August.`;
    case "priority":
      return `${priority.action}. ${priority.success}`;
    case "scenario":
      return "Holding August order volume fixed, fewer returns would reduce simulated pickup costs at ₹160 each and retain some otherwise refunded revenue. Use Experiments to see how the assumptions affect the estimate.";
    case "fit":
      return `${workday.name} advertises ${workday.claim}; the approved spec is ${workday.approved}. ${findings[0].counts} This cohort does not establish the cause of every return.`;
    case "bestRoas":
      return `${topRoas.name} has the highest retained ROAS among the three mock creatives at ${topRoas.retained.toFixed(1)}×. Attribution is partial.`;
    case "claims":
      return "Fits your workday advertises 16-inch fit against the approved 15.6-inch spec. Riya’s packing demo also needs review against the 28L specification.";
    case "scaling":
      return `Review ${topRoas.name} as a candidate for evaluation at ${topRoas.retained.toFixed(1)}× retained ROAS. Correct the Fits your workday claim first. The mock cohorts do not support a spend decision by themselves.`;
    case "sku":
      return `${topSku.sku} leads the August Shopify SKU fixture at ${rate(topSku.returns, topSku.orders)}% (${topSku.returns} of ${topSku.orders} orders).`;
    case "defects":
      return "The available QC fixtures do not establish a manufacturing defect or show an inspection count by defect type. Review the QC evidence before attributing returns to defects.";
    case "grade":
      return `${augustWebsite.gradeA}% of sampled returned Commuter units were unused Grade A. The sample count and inventory recovery total are unavailable.`;
    case "operations":
      return `Audit the Myntra listing and keep the ${augustWebsite.rto} website return-to-origin orders separate from post-delivery returns. Actual reverse logistics exposure is unavailable.`;
    case "complaints":
      return `In the August website fixture, the leading reasons were laptop fit (${reasonCount("Laptop fit")}), capacity (${reasonCount("Capacity")}), and colour (${reasonCount("Colour")}). These counts are site-wide; the fixtures do not supply a complete Commuter-only breakdown.`;
    case "cohorts":
      return `First purchases returned at ${rate(augustWebsite.first.returns, augustWebsite.first.orders)}% versus ${rate(augustWebsite.repeat.returns, augustWebsite.repeat.orders)}% for repeat customers in August.`;
    case "expectations":
      return "Correct laptop-fit copy and brief a realistic packing demonstration. Track fit and capacity return reasons in comparable cohorts after the changes.";
    case "listing":
      return "The Myntra fixture includes a 30L listing snapshot while the current Commuter spec is 28L. Aggregate channel reports cannot identify the listing’s return rate.";
    case "checklist":
      return "Verify laptop fit, rated capacity, the product version, and colour presentation against approved specifications before publishing.";
    case "attribution":
      return "Shopify source attribution is 40% in the demo. Amazon and Myntra use aggregate reports. See Sources for coverage and limitations.";
  }
}

export function overviewEvidence(
  id: PersonaId,
  period: Period,
): {
  title: string;
  columns: [string, string];
  rows: Array<[string, string]>;
} {
  switch (id) {
    case "growth":
      return {
        title: "Creative ranking",
        columns: ["Creative", "Retained ROAS"],
        rows: [...creatives]
          .sort((a, b) => b.retained - a.retained)
          .map((creative) => [
            creative.name,
            `${creative.retained.toFixed(1)}×`,
          ]),
      };
    case "operations":
      return {
        title: "SKU return rates",
        columns: ["Shopify SKU", "Return rate"],
        rows: [...products]
          .sort((a, b) => b.returns / b.orders - a.returns / a.orders)
          .slice(0, 3)
          .map((product) => [
            product.sku,
            `${rate(product.returns, product.orders)}%`,
          ]),
      };
    case "cx":
      return {
        title: "Customer return evidence",
        columns: ["Website reason", "Returns"],
        rows: reasons.map((reason) => [reason.name, String(reason.value)]),
      };
    case "product":
      return {
        title: "Specification checks",
        columns: ["Published claim", "Approved specification"],
        rows: [
          [workday.claim, workday.approved],
          ["Myntra listing · 30L", "Commuter specification · 28L"],
        ],
      };
    case "ceo":
      return {
        title: "Channel return rates",
        columns: ["Sales channel", "Return rate"],
        rows: getOverview(period).channels.map((channel) => [
          channel.name,
          `${rate(channel.returns, channel.orders)}%`,
        ]),
      };
  }
}
