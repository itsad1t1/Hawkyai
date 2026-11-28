import { expect, test } from "@playwright/test";

test("shares reporting period, explains limits, and resets cohort filters", async ({
  page,
}) => {
  await page.goto("/overview");
  await page.getByLabel("Reporting period").selectOption("Jul 2026");
  const navigation = page.getByRole("navigation", { name: "Workspace" });
  await navigation.getByRole("link", { name: "Returns" }).click();
  await expect(
    page.getByText(/Return reasons is unavailable for July/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sales channels" }).click();
  const channels = page.getByRole("table", { name: "Channel return rates" });
  await expect(channels.getByRole("row", { name: /Shopify/ })).toContainText(
    "272 / 1,180",
  );
  await navigation.getByRole("link", { name: "Creatives" }).click();
  await expect(
    page.getByText(/Creative intelligence is unavailable for July/),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Reporting period")).toHaveValue("Jul 2026");
  await page.getByRole("button", { name: "Reset reporting" }).click();
  await page
    .getByRole("combobox", { name: "Product", exact: true })
    .selectOption("Voyager 40L");
  await expect(page.getByText(/Active filters · Voyager 40L/)).toBeVisible();
  await navigation.getByRole("link", { name: "Returns" }).click();
  const skus = page.getByRole("table", { name: "Product returns" });
  await expect(skus.locator("tbody tr")).toHaveCount(1);
  await expect(skus.locator("tbody")).toContainText("VG40-NVY");
  await page.getByLabel("Colour").selectOption("Onyx");
  await expect(
    page.getByText("No matching data for this chart."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset reporting" }).click();
  await page
    .getByRole("button", { name: "Return reasons", exact: true })
    .click();
  const reasons = page.getByRole("table", { name: "Website return reasons" });
  await page
    .getByRole("button", { name: "Laptop fit", exact: true })
    .press("Enter");
  await expect(reasons.locator("tbody tr")).toHaveCount(1);
  await expect(reasons.locator("tbody")).toContainText("88");
  await expect(reasons.locator("tbody")).toContainText("32.7%");
  await page.getByRole("link", { name: "Open supporting evidence" }).click();
  await page.locator("#fit summary").click();
  await page.getByRole("button", { name: "TKT-219" }).click();
  await expect(
    page.getByText(
      /linked source record and order-level lineage are unavailable/,
    ),
  ).toBeVisible();
});

test("compares creatives through charts, gallery, and shared evidence", async ({
  page,
}) => {
  await page.goto("/creatives");
  const ranking = page.getByRole("table", { name: "Creative rankings" });
  await expect(ranking.locator("tbody tr").first()).toContainText(
    "Everyday carry",
  );
  await page.getByLabel("Rank by").selectOption("gross");
  await expect(ranking.locator("tbody tr").first()).toContainText(
    "Fits your workday",
  );
  await expect(page.locator(".recharts-scatter-symbol").first()).toBeVisible();
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page.locator(".recharts-scatter-symbol").first().click();
  const detail = page.locator("#creative-details");
  await expect(detail).toContainText("16-inch laptop fit");
  await expect(detail).toContainText("15.6-inch laptop fit");
  await expect(detail).toContainText("34 of 106");
  await page.getByRole("button", { name: "Gallery" }).click();
  await expect(page.locator(".gallery-card")).toHaveCount(3);
  await expect(page.locator(".gallery-card").first()).toContainText(
    "Illustrative mock ad",
  );
  await page.getByLabel("Claim status").selectOption("Mismatch");
  await expect(page.locator(".gallery-card")).toHaveCount(1);
  await detail.getByRole("link", { name: "View evidence" }).click();
  await expect(page).toHaveURL(/investigations#fit$/);
});

test("keeps exactly 12 percent outside the target and labels the gross ratio", async ({
  page,
}) => {
  await page.goto("/experiments");
  await expect(page.getByRole("slider")).toHaveValue("12");
  await expect(
    page.getByText("Target is below 12%", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Scenario contribution / gross sales", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Net-retained-revenue margin unavailable", { exact: true }),
  ).toBeVisible();
  await page.getByRole("slider").press("ArrowLeft");
  await expect(page.getByText("Below 12%", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Baseline and simulated returns" }),
  ).toBeVisible();
});
