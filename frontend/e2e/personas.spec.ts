import { expect, test } from "@playwright/test";

test("personalizes one dashboard and its assistant for all five personas", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/overview");
  const selector = page.getByLabel("Demo persona");
  await expect(selector.locator("option")).toHaveCount(5);
  await page.getByRole("button", { name: "Ask assistant" }).click();
  const roles = [
    [
      "ceo",
      "Executive overview",
      "Contribution margin",
      "Where are we losing the most money?",
      "fit",
      "₹5.42L",
    ],
    [
      "growth",
      "Growth overview",
      "Retained ROAS",
      "Which creative has the highest retained ROAS?",
      "fit",
      "Everyday carry",
    ],
    [
      "operations",
      "Operations overview",
      "Return-to-origin orders",
      "Which SKU has the highest return rate?",
      "listing",
      "CM28-BLK",
    ],
    [
      "cx",
      "Customer Experience overview",
      "Laptop fit returns",
      "What are the most common customer complaints?",
      "capacity",
      "laptop fit (88)",
    ],
    [
      "product",
      "Product overview",
      "Approved laptop fit",
      "Which marketplace listings contain outdated information?",
      "listing",
      "30L listing snapshot",
    ],
  ] as const;
  const assistant = page.getByRole("complementary", {
    name: "Return assistant",
  });
  const evidenceTitles = {
    ceo: "Channel return rates",
    growth: "Creative ranking",
    operations: "SKU return rates",
    cx: "Customer return evidence",
    product: "Specification checks",
  };
  for (const [id, heading, metric, prompt, finding, answer] of roles) {
    await selector.selectOption(id);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(
      page.getByRole("table", { name: evidenceTitles[id] }),
    ).toBeVisible();
    await expect(
      page.locator(".persona-metrics").getByText(metric, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "View investigation" }),
    ).toHaveAttribute("href", `/investigations#${finding}`);
    await assistant.getByRole("button", { name: prompt, exact: true }).click();
    await expect(assistant.locator(".answer")).toContainText(answer);
  }
  await assistant.getByRole("button", { name: "Close assistant" }).click();
  await page.reload();
  await expect(selector).toHaveValue("product");
  await page
    .getByRole("navigation", { name: "Workspace" })
    .getByRole("link", { name: "Creatives" })
    .click();
  await expect(selector).toHaveValue("product");
  await expect(page.getByRole("combobox", { name: /Rank by/ })).toHaveValue(
    "claims",
  );
  await page.evaluate(() =>
    localStorage.setItem("hawky-demo-persona", "invalid"),
  );
  await page.reload();
  await expect(selector).toHaveValue("growth");
  expect(errors).toEqual([]);
});

test("prioritizes investigations and filters actions without losing approvals", async ({
  page,
}) => {
  await page.goto("/investigations");
  await page.getByLabel("Demo persona").selectOption("operations");
  await expect(page.locator(".report").first()).toHaveAttribute(
    "id",
    "listing",
  );
  await expect(page.locator(".report")).toHaveCount(3);
  await page
    .getByRole("navigation", { name: "Workspace" })
    .getByRole("link", { name: "Actions" })
    .click();
  const scope = page.getByRole("combobox", { name: /Action scope/ });
  await expect(page.locator(".action-card")).toHaveCount(3);
  await scope.selectOption("team");
  await expect(page.locator(".action-card")).toHaveCount(2);
  await expect(page.locator("#action-listing")).toBeVisible();
  await expect(page.locator("#action-capacity")).toHaveCount(0);
  await page
    .locator("#action-listing")
    .getByRole("button", { name: "Approve" })
    .click();
  await page.reload();
  await expect(
    page.locator("#action-listing").getByText("Approved", { exact: true }),
  ).toBeVisible();
  await scope.selectOption("team");
  await page.getByLabel("Demo persona").selectOption("cx");
  await expect(page.locator("#action-capacity")).toBeVisible();
  await scope.selectOption("all");
  await expect(
    page.locator("#action-listing").getByText("Approved", { exact: true }),
  ).toBeVisible();
});
