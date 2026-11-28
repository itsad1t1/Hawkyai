import { expect, test } from "@playwright/test";

test("navigates the seven-page workspace and uses mock controls", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/overview$/);
  await expect(
    page.getByRole("link", { name: "Hawky Return Intelligence overview" }),
  ).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("Jul 2026");
  await expect(page.getByText("₹23.10L")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Workspace" });
  for (const label of [
    "Returns",
    "Creatives",
    "Investigations",
    "Actions",
    "Experiments",
    "Sources",
  ]) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: label, exact: true }),
    ).toBeVisible();
  }
  await page.getByRole("button", { name: "Ask assistant" }).click();
  await page
    .getByRole("button", { name: "How complete is attribution?" })
    .click();
  await expect(
    page.getByText(/Shopify source attribution is 40%/),
  ).toBeVisible();
});

test("keeps demo decisions after a reload and fits mobile navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/actions");
  const first = page.locator("#action-fit");
  await first.getByRole("button", { name: "Approve" }).click();
  await page.reload();
  await expect(first.getByText("Approved", { exact: true })).toBeVisible();
  await first.getByRole("button", { name: "Reset decision" }).click();
  await expect(first.getByText("Pending review")).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("navigation", { name: "Workspace" })
    .getByRole("link", { name: "Experiments" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Experiments" }),
  ).toBeVisible();
  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.press("Home");
  await expect(page.getByText("Below 12%", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
