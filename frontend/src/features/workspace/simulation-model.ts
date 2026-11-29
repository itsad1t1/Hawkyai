export const initialScenario = {
  orders: 2500,
  baseline: 21.5,
  after: 8,
  pickup: 165,
  target: 12,
  coverage: 100,
  eligibility: 100,
  volumeChange: 0,
  months: 1,
  orderValue: undefined,
  refundShare: undefined,
  refund: undefined,
  fee: undefined,
  contribution: undefined,
  baselineRevenue: undefined,
  baselineContribution: undefined,
  shopifyPickup: undefined,
  amazonPickup: undefined,
  myntraPickup: undefined,
  handling: undefined,
  refurbishment: undefined,
  disposal: undefined,
  restockShare: undefined,
  recovery: undefined,
  oneTimeCost: undefined,
  recurringCost: undefined,
  lowRate: undefined,
  highRate: undefined,
  lowPickup: undefined,
  highPickup: undefined,
  lowRefund: undefined,
  highRefund: undefined,
} satisfies Record<string, number | undefined>;

export type NumericInputs = {
  [Key in keyof typeof initialScenario]: number | undefined;
};

type Sensitivity = {
  returns: number;
  savings: number | null;
  refunds: number | null;
};

export type SimulationResult = {
  effectiveRate: number;
  effectivePickup: number | null;
  baselineReturns: number;
  scenarioReturns: number;
  scenarioOrders: number;
  avoided: number;
  pickupSavings: number | null;
  refundsAvoided: number | null;
  reduction: number;
  targetMet: boolean;
  net: number | null;
  contributionMargin: number | null;
  breakEven: number | null;
  payback: number | null;
  noPayback: boolean;
  breakEvenUnattainable: boolean;
  financialBasis: {
    oneTimeCost: number;
    monthlyCost: number;
    assumedZeroCosts: boolean;
    allocatedSpend: boolean;
    missingInspections: number;
    missingSpend: boolean;
  } | null;
  low: Sensitivity | null;
  high: Sensitivity | null;
};
