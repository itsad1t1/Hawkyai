import { rate } from "./data";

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

export function calculateScenario(inputs: NumericInputs, pickup: number) {
  const orders = inputs.orders ?? 0;
  const baseline = inputs.baseline ?? 0;
  const after = inputs.after ?? 0;
  const coverage = (inputs.coverage ?? 100) / 100;
  const eligibility = (inputs.eligibility ?? 100) / 100;
  const exampleRate = (value: number) =>
    baseline + (value - baseline) * coverage;
  const effectiveRate = exampleRate(after);
  const scenarioOrders = Math.round(
    orders * (1 + (inputs.volumeChange ?? 0) / 100),
  );
  const returnCount = (volume: number, value: number) =>
    Math.round((volume * value) / 100);
  const baselineReturns = returnCount(orders, baseline);
  const scenarioReturns = returnCount(scenarioOrders, effectiveRate);
  const comparableBaseline = returnCount(scenarioOrders, baseline);
  const avoided = comparableBaseline - scenarioReturns;
  const pickupSavings = avoided * pickup * eligibility;
  const refund =
    inputs.refund ??
    (inputs.orderValue !== undefined && inputs.refundShare !== undefined
      ? (inputs.orderValue * inputs.refundShare) / 100
      : undefined);
  const months = inputs.months ?? 1;
  const extraLogistics =
    inputs.handling !== undefined &&
    inputs.refurbishment !== undefined &&
    inputs.disposal !== undefined
      ? inputs.handling + inputs.refurbishment + inputs.disposal
      : undefined;
  const recovery =
    inputs.restockShare !== undefined && inputs.recovery !== undefined
      ? (inputs.restockShare * inputs.recovery) / 100
      : undefined;
  const perReturnImpact =
    refund !== undefined &&
    inputs.contribution !== undefined &&
    inputs.fee !== undefined &&
    extraLogistics !== undefined &&
    recovery !== undefined
      ? (refund * inputs.contribution) / 100 +
        inputs.fee +
        pickup * eligibility +
        extraLogistics -
        recovery
      : undefined;
  const recurringCost = inputs.recurringCost;
  const oneTimeCost = inputs.oneTimeCost;
  const actionCost =
    recurringCost !== undefined && oneTimeCost !== undefined
      ? oneTimeCost + recurringCost * months
      : undefined;
  const net =
    perReturnImpact === undefined || actionCost === undefined
      ? undefined
      : avoided * perReturnImpact - actionCost;
  const monthlyBenefit =
    perReturnImpact === undefined || recurringCost === undefined
      ? undefined
      : (avoided * perReturnImpact) / months - recurringCost;
  const requiredAvoided =
    perReturnImpact && perReturnImpact > 0 && actionCost !== undefined
      ? Math.ceil(actionCost / perReturnImpact)
      : undefined;
  const breakEven =
    requiredAvoided !== undefined &&
    scenarioOrders > 0 &&
    requiredAvoided <= comparableBaseline &&
    returnCount(scenarioOrders, exampleRate(0)) <=
      comparableBaseline - requiredAvoided
      ? rate(comparableBaseline - requiredAvoided, scenarioOrders)
      : undefined;
  const refundsAvoided = refund === undefined ? undefined : avoided * refund;
  // The baseline financials apply to the same volume and horizon as the return-rate improvement.
  const projectedRevenue =
    inputs.baselineRevenue !== undefined && refundsAvoided !== undefined
      ? inputs.baselineRevenue + refundsAvoided
      : undefined;
  const contributionMargin =
    projectedRevenue !== undefined &&
    projectedRevenue > 0 &&
    inputs.baselineContribution !== undefined &&
    net !== undefined
      ? (100 * (inputs.baselineContribution + net)) / projectedRevenue
      : undefined;

  function sensitivity(
    rate: number | undefined,
    pickupAmount: number | undefined,
    refundAmount: number | undefined,
  ) {
    if (
      rate === undefined &&
      pickupAmount === undefined &&
      refundAmount === undefined
    )
      return undefined;
    const returns = returnCount(scenarioOrders, exampleRate(rate ?? after));
    const avoided = comparableBaseline - returns;
    const savings = avoided * (pickupAmount ?? pickup) * eligibility;
    const scenarioRefund = refundAmount ?? refund;
    return {
      returns,
      savings,
      refunds:
        scenarioRefund === undefined ? undefined : avoided * scenarioRefund,
    };
  }

  return {
    effectiveRate,
    baselineReturns,
    scenarioReturns,
    scenarioOrders,
    avoided,
    pickupSavings,
    refundsAvoided,
    reduction: baseline - effectiveRate,
    targetMet: effectiveRate < (inputs.target ?? 12),
    net,
    contributionMargin,
    breakEven,
    payback:
      monthlyBenefit && monthlyBenefit > 0 && oneTimeCost !== undefined
        ? oneTimeCost / monthlyBenefit
        : undefined,
    low: sensitivity(inputs.lowRate, inputs.lowPickup, inputs.lowRefund),
    high: sensitivity(inputs.highRate, inputs.highPickup, inputs.highRefund),
  };
}
