import { getOverview, type Period } from "./data";

export const RETURN_TARGET = 12;
export const MARGIN_TARGET = 18;

export function revenueBridge(period: Period) {
  const data = getOverview(period);
  const rupees = (value: string) =>
    Math.round(Number(value.slice(1, -1)) * 100_000);
  const gross = rupees(data.revenue);
  const refunds = rupees(data.leakage);
  return { gross, refunds, afterRefundExposure: gross - refunds };
}

export function evaluateScenario(rate: number) {
  const { orders, returns: baseline } = getOverview("Aug 2026").channels[0];
  const scenarioReturns = Math.round((orders * rate) / 100);
  const avoided = Math.max(0, baseline - scenarioReturns);
  const pickup = avoided * 160;
  const retained = avoided * 2150;
  const { gross } = revenueBridge("Aug 2026");
  const baselineContribution =
    gross * (Number.parseFloat(getOverview("Aug 2026").margin) / 100);
  return {
    scenarioReturns,
    baseline,
    avoided,
    pickup,
    retained,
    grossRatio:
      ((baselineContribution + pickup + retained * 0.3) / gross) * 100,
    meetsTarget: rate < RETURN_TARGET,
  };
}
