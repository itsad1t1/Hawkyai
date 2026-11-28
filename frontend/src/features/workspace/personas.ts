import type { FindingId, Section } from "./data";

export const personaIds = [
  "growth",
  "ceo",
  "operations",
  "cx",
  "product",
] as const;
export type PersonaId = (typeof personaIds)[number];
export const defaultPersona: PersonaId = "growth";

type MetricId =
  | "margin"
  | "leakage"
  | "revenue"
  | "retainedRevenue"
  | "websiteRate"
  | "grossRoas"
  | "retainedRoas"
  | "creativeRate"
  | "attribution"
  | "returns"
  | "rto"
  | "gradeA"
  | "qcDistribution"
  | "fitReasons"
  | "capacityReasons"
  | "colourReasons"
  | "firstPurchase"
  | "advertisedFit"
  | "approvedFit"
  | "listedCapacity"
  | "approvedCapacity";
export type QuestionTopic =
  | "financial"
  | "margin"
  | "priority"
  | "scenario"
  | "fit"
  | "bestRoas"
  | "claims"
  | "scaling"
  | "sku"
  | "defects"
  | "grade"
  | "operations"
  | "complaints"
  | "cohorts"
  | "expectations"
  | "listing"
  | "checklist"
  | "attribution";

type Prompt = { text: string; topic: QuestionTopic };
type Persona = {
  name: string;
  role: string;
  label: string;
  objective: string;
  heading: string;
  metrics: readonly MetricId[];
  priority: FindingId;
  briefing: string;
  investigations: readonly FindingId[];
  actions: readonly FindingId[];
  focus: Section;
  evidence: QuestionTopic;
  questions: readonly Prompt[];
};

export const personas: Record<PersonaId, Persona> = {
  growth: {
    name: "Sneha",
    role: "Head of Growth",
    label: "Sneha · Head of Growth",
    objective:
      "Improve advertising efficiency and retain more revenue after returns.",
    heading: "Growth overview",
    metrics: ["grossRoas", "retainedRoas", "creativeRate", "attribution"],
    priority: "fit",
    briefing: "The Commuter 28L ad overstates laptop fit.",
    investigations: ["fit", "capacity"],
    actions: ["fit", "capacity"],
    focus: "creatives",
    evidence: "bestRoas",
    questions: [
      { text: "Which advertisement should I investigate first?", topic: "fit" },
      {
        text: "Which creative has the highest retained ROAS?",
        topic: "bestRoas",
      },
      {
        text: "Which advertising claims conflict with product specifications?",
        topic: "claims",
      },
      {
        text: "Which creative should we consider scaling or correcting?",
        topic: "scaling",
      },
    ],
  },
  ceo: {
    name: "Aditya",
    role: "CEO",
    label: "Aditya · CEO",
    objective: "Restore profitability while maintaining revenue growth.",
    heading: "Executive overview",
    metrics: ["margin", "leakage", "revenue", "retainedRevenue", "websiteRate"],
    priority: "fit",
    briefing:
      "Start with the largest quantified refund exposure among the findings.",
    investigations: ["fit", "capacity", "listing"],
    actions: ["fit", "capacity", "listing"],
    focus: "overview",
    evidence: "financial",
    questions: [
      { text: "Where are we losing the most money?", topic: "financial" },
      {
        text: "How far are we from our 18% contribution margin target?",
        topic: "margin",
      },
      {
        text: "Which corrective action should we prioritize?",
        topic: "priority",
      },
      {
        text: "What would reducing website returns below 12% achieve?",
        topic: "scenario",
      },
    ],
  },
  operations: {
    name: "Farhan",
    role: "Head of Operations",
    label: "Farhan · Operations",
    objective:
      "Reduce operational losses from avoidable returns and protect resellable inventory.",
    heading: "Operations overview",
    metrics: ["returns", "rto", "gradeA", "qcDistribution"],
    priority: "listing",
    briefing: "Audit the older Myntra listing and monitor channel returns.",
    investigations: ["listing", "fit"],
    actions: ["listing", "fit"],
    focus: "returns",
    evidence: "sku",
    questions: [
      { text: "Which SKU has the highest return rate?", topic: "sku" },
      {
        text: "Are manufacturing defects responsible for returns?",
        topic: "defects",
      },
      { text: "How many returned products are resellable?", topic: "grade" },
      {
        text: "Which operational issues require immediate attention?",
        topic: "operations",
      },
    ],
  },
  cx: {
    name: "Pooja",
    role: "Customer Experience Lead",
    label: "Pooja · Customer Experience",
    objective:
      "Understand customer dissatisfaction and prevent avoidable returns.",
    heading: "Customer Experience overview",
    metrics: [
      "fitReasons",
      "capacityReasons",
      "colourReasons",
      "firstPurchase",
    ],
    priority: "capacity",
    briefing:
      "Investigate whether the packing demo sets the wrong expectation.",
    investigations: ["capacity", "fit"],
    actions: ["capacity", "fit"],
    focus: "returns",
    evidence: "cohorts",
    questions: [
      {
        text: "Why are customers returning Commuter 28L?",
        topic: "complaints",
      },
      {
        text: "What are the most common customer complaints?",
        topic: "complaints",
      },
      {
        text: "Which customer segments have higher return rates?",
        topic: "cohorts",
      },
      {
        text: "How can we prevent expectation-related returns?",
        topic: "expectations",
      },
    ],
  },
  product: {
    name: "Product team",
    role: "Product specifications and catalogue",
    label: "Product team",
    objective:
      "Make product claims and marketplace listings match approved specifications.",
    heading: "Product overview",
    metrics: [
      "advertisedFit",
      "approvedFit",
      "listedCapacity",
      "approvedCapacity",
    ],
    priority: "listing",
    briefing:
      "Verify the Myntra 30L listing against the current Commuter 28L spec.",
    investigations: ["listing", "fit", "capacity"],
    actions: ["listing", "fit"],
    focus: "investigations",
    evidence: "checklist",
    questions: [
      { text: "Which advertising claims need correction?", topic: "claims" },
      { text: "Does the Commuter 28L support 16-inch laptops?", topic: "fit" },
      {
        text: "Which marketplace listings contain outdated information?",
        topic: "listing",
      },
      {
        text: "What product information should be verified before publishing creatives?",
        topic: "checklist",
      },
    ],
  },
};

export function readPersonaId(value: string | null) {
  return (
    personaIds.find((id) => id === value || personas[id].label === value) ??
    defaultPersona
  );
}

export function getPrompts(id: PersonaId, section: Section): readonly Prompt[] {
  const questions = personas[id].questions;
  const contextual: Partial<Record<Section, Prompt>> = {
    returns: {
      text: "Which customer segments have higher return rates?",
      topic: "cohorts",
    },
    creatives: {
      text: "Which creative has the highest retained ROAS?",
      topic: "bestRoas",
    },
    investigations: {
      text: "Which advertising claims conflict with product specifications?",
      topic: "claims",
    },
    actions: {
      text: "Which corrective action should we prioritize?",
      topic: "priority",
    },
    experiments: {
      text: "What would reducing website returns below 12% achieve?",
      topic: "scenario",
    },
    sources: { text: "How complete is attribution?", topic: "attribution" },
  };
  const prompt = contextual[section];
  if (!prompt) return questions;
  return [
    prompt,
    ...questions.filter((question) => question.text !== prompt.text),
  ].slice(0, 4);
}
