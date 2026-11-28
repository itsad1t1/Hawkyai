import { expect, test } from "@playwright/test";

test("navigates the seven-page workspace and uses mock controls", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/overview$/);
  await expect(
    page.getByRole("link", { name: "Hawky Return Intelligence overview" }),
  ).toBeVisible();
  await page.getByLabel("Demo persona").selectOption("ceo");
  await page.getByLabel("Reporting period").selectOption("Jul 2026");
  await expect(page.getByText("₹23.10L")).toBeVisible();
  await page.getByRole("button", { name: "Reset reporting" }).click();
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

test("keeps filters and keyboard interactions usable across viewport widths", async ({
  page,
}) => {
  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  test.setTimeout(90_000);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "overview",
      "returns",
      "creatives",
      "investigations",
      "actions",
      "experiments",
      "sources",
    ]) {
      await page.goto(`/${route}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${route} at ${width}px`,
      ).toBe(width);
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/returns");
  await page.getByRole("button", { name: "Products and SKUs" }).click();
  await page.getByRole("combobox", { name: /Colour/ }).selectOption("Onyx");
  await expect(
    page.getByRole("table", { name: "Product returns" }).locator("tbody tr"),
  ).toHaveCount(1);
  const persona = page.getByLabel("Demo persona");
  await persona.selectOption({ label: "Aditya · CEO" });
  await page.reload();
  await expect(persona).toHaveValue("ceo");

  await page.goto("/creatives");
  await page.getByLabel("Rank by").selectOption("gross");
  const creative = page
    .getByRole("table", { name: "Creative rankings" })
    .getByRole("button", { name: /Fits your workday/ });
  await creative.focus();
  await expect(creative).toBeFocused();
  expect(
    await creative.evaluate(
      (element) => getComputedStyle(element).outlineStyle,
    ),
  ).toBe("solid");
  await creative.press("Enter");
  await expect(creative).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Approved specification", { exact: true }),
  ).toBeVisible();

  await page.goto("/investigations");
  const records = page.locator("#fit summary");
  await records.click();
  const details = page.locator("#fit details");
  await expect(details).toHaveAttribute("open", "");
  await expect(records).toBeFocused();
  await records.press("Space");
  await expect(details).not.toHaveAttribute("open", "");
  const assistant = page.getByRole("button", { name: "Ask assistant" });
  await assistant.focus();
  await assistant.press("Enter");
  await expect(page.getByRole("textbox", { name: "Question" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(assistant).toBeFocused();
  expect(browserErrors).toEqual([]);
});
