export const sections = [
  { id: "intelligence-agent", label: "Intelligence Agent" },
  { id: "overview", label: "Overview" },
  { id: "returns", label: "Returns" },
  { id: "creatives", label: "Creatives" },
  { id: "investigations", label: "Investigations" },
  { id: "actions", label: "Actions" },
  { id: "simulation", label: "Simulation" },
  { id: "pilot", label: "Pilot analysis" },
  { id: "sources", label: "Sources" },
] as const;

export type Section = (typeof sections)[number]["id"];
export type Period = string;
export type Channel =
  | "Shopify"
  | "Self website"
  | "Amazon"
  | "Myntra"
  | "Corporate gifting"
  | "Popups";

export const periods = ["Jul 2026", "Aug 2026"] as const;

export function channelLabel(channel: Channel) {
  return channel === "Shopify" ? "Self website" : channel;
}

export function rate(returns: number, orders: number) {
  return (Math.round((returns * 1000) / orders) / 10).toFixed(1);
}

export const products = [
  {
    product: "Commuter 28L",
    sku: "CM28-BLK",
    colour: "Onyx",
    orders: 460,
    returns: 125,
  },
  {
    product: "Commuter 28L",
    sku: "CM28-OLV",
    colour: "Olive",
    orders: 280,
    returns: 71,
  },
  {
    product: "Voyager 40L",
    sku: "VG40-NVY",
    colour: "Navy",
    orders: 300,
    returns: 48,
  },
  {
    product: "Campus 22L",
    sku: "CP22-SND",
    colour: "Sand",
    orders: 210,
    returns: 25,
  },
];

export const reasons = [
  { name: "Laptop fit", value: 88 },
  { name: "Capacity", value: 66 },
  { name: "Colour", value: 44 },
  { name: "Quality", value: 31 },
  { name: "Other", value: 40 },
];

export const creatives = [
  {
    id: "CR-041",
    name: "Fits your workday",
    creator: "Breltz Studio",
    format: "Product demo",
    claim: "16-inch laptop fit",
    approved: "15.6-inch laptop fit",
    finding: "fit",
  },
  {
    id: "CR-052",
    name: "Pack with Riya",
    creator: "Riya",
    format: "Creator reel",
    claim: "Weekend packing capacity",
    approved: "28L capacity",
    finding: "capacity",
  },
  {
    id: "CR-063",
    name: "Everyday carry",
    creator: "Breltz Studio",
    format: "Carousel",
    claim: "15.6-inch laptop fit",
    approved: "15.6-inch laptop fit",
    finding: null,
  },
];

export const findings = [
  {
    id: "fit",
    title: "Laptop-fit claim exceeds the product spec",
    priority: "High",
    owner: "Growth",
    scope: "Commuter 28L · CM28-BLK · Self website · Paid social",
    counts: "34 of 106 attributed orders returned (32.1%).",
    exposure: "₹78,200 gross refund exposure in the creative cohort",
    roas: "3.2× retained ROAS",
    coverage: "40% website attribution coverage · Moderate evidence",
    cause:
      "The 16-inch claim may set an expectation the approved 15.6-inch sleeve cannot meet.",
    observed: [
      "The ad claims 16-inch fit. The approved sleeve specification is 15.6 inches.",
    ],
    records: [
      "CR-041 · Creative claims 16-inch laptop fit",
      "SPEC-CM28 · Approved sleeve fit is 15.6 inches",
      "TKT-219 · Customer reported laptop would not fit",
    ],
    action: "Correct the laptop-fit claim",
    success:
      "Track laptop-fit return rate for comparable cohorts after correction.",
  },
  {
    id: "capacity",
    title: "Creator packing demo may overstate capacity",
    priority: "Medium",
    owner: "Creative",
    scope: "Commuter 28L · CM28-OLV · Self website · Creator traffic",
    counts: "23 of 80 attributed orders returned (28.8%).",
    exposure: "₹48,300 gross refund exposure in the creative cohort",
    roas: "2.9× retained ROAS",
    coverage: "40% website attribution coverage · Moderate evidence",
    cause:
      "The packing sequence may imply more usable capacity than the 28L bag provides.",
    observed: [
      "The approved capacity is 28L. A support ticket describes less room than expected.",
    ],
    records: [
      "CR-052 · Riya’s packing demo",
      "SPEC-CM28 · Rated capacity is 28L",
      "TKT-313 · Customer reported less room than expected",
    ],
    action: "Brief a realistic packing demo",
    success:
      "Compare capacity-related returns after a realistic demo goes live.",
  },
  {
    id: "listing",
    title: "Myntra listing may show an older 30L model",
    priority: "High",
    owner: "Marketplace Operations",
    scope: "Commuter 28L · CM28-BLK · Myntra · Segment unavailable",
    counts: "109 of 350 channel orders returned (31.1%).",
    exposure: "Listing-level financial exposure unavailable",
    roas: "Creative ROAS unavailable",
    coverage: "Aggregate channel export · Limited evidence",
    cause:
      "The older listing could misstate the current product capacity. Aggregate returns cannot identify the listing’s contribution.",
    observed: [
      "The listing snapshot says 30L. The current approved model is 28L.",
    ],
    records: [
      "MYN-L30 · Listing states 30L",
      "SPEC-CM28 · Current version is 28L",
      "MYN-AUG · Aggregate channel return report",
    ],
    action: "Audit the Myntra listing",
    success:
      "Verify listing specifications and monitor channel returns after updates.",
  },
];

export const sources = [
  {
    name: "Shopify",
    content: "Website orders and customers",
    coverage: "40% attribution",
    note: "Paid traffic is partially attributed. Unknown sources remain a separate cohort.",
  },
  {
    name: "Meta Ads",
    content: "Creative claims and campaign metrics",
    coverage: "Creative level",
    note: "Retained ROAS is available where orders can be linked to creatives.",
  },
  {
    name: "Freshdesk",
    content: "Support tickets and complaints",
    coverage: "Sample only",
    note: "Ticket volume reflects reported complaints.",
  },
  {
    name: "Returns QC",
    content: "Return reason and condition grades",
    coverage: "Sample only",
    note: "Grade A, B and C are fixture values.",
  },
  {
    name: "Amazon",
    content: "Marketplace sales and returns",
    coverage: "Aggregate",
    note: "Marketplace totals are available at channel level.",
  },
  {
    name: "Myntra",
    content: "Marketplace totals and listing snapshots",
    coverage: "Aggregate",
    note: "Listing snapshots cannot be joined to individual orders.",
  },
];
