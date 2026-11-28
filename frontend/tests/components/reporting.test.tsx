import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { ComparisonChart } from "../../src/features/workspace/charts";
import {
  evaluateScenario,
  revenueBridge,
} from "../../src/features/workspace/metrics";
import { parseReporting } from "../../src/features/workspace/reporting";

test("validates saved scope and removes mismatched SKU selections", () => {
  expect(parseReporting("invalid")).toMatchObject({
    period: "Aug 2026",
    product: "",
    channel: "",
  });
  expect(
    parseReporting(
      JSON.stringify({
        period: "Jul 2026",
        product: "Voyager 40L",
        sku: "CM28-BLK",
        channel: "Amazon",
        segment: "unverified",
      }),
    ),
  ).toEqual({
    period: "Jul 2026",
    product: "Voyager 40L",
    sku: "",
    channel: "Amazon",
    segment: "",
  });
});

test("keeps gross bridge and scenario denominators explicit and applies the strict target", () => {
  expect(revenueBridge("Aug 2026")).toEqual({
    gross: 2480000,
    refunds: 542000,
    afterRefundExposure: 1938000,
  });
  expect(evaluateScenario(12)).toMatchObject({
    baseline: 269,
    scenarioReturns: 150,
    avoided: 119,
    pickup: 19040,
    retained: 255850,
    meetsTarget: false,
  });
  expect(evaluateScenario(11).meetsTarget).toBe(true);
});

test("renders a readable empty chart state", () => {
  render(<ComparisonChart rows={[]} unit="count" label="Returned orders" />);
  expect(screen.getByRole("status")).toHaveTextContent("No matching data");
});
