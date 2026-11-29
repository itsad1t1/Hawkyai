import { expect, test } from "@playwright/test";

const storageState = process.env.HAWKY_E2E_STORAGE_STATE;
test.use({ storageState });
test.beforeEach(async ({ page }) => {
  test.skip(
    !storageState,
    "A Clerk test account session is required for workspace browser tests.",
  );
  // Test the UI against the workspace contract without using a cloud database.
  const decisions: Record<string, string> = {};
  const conversations = new Map<string, string[]>();
  await page.route("**/api/workspace", async (route) => {
    if (route.request().method() === "POST") {
      const change = route.request().postDataJSON();
      if (change.kind === "question") {
        conversations.set(change.conversation, [
          ...(conversations.get(change.conversation) ?? []),
          change.question,
        ]);
      } else if (change.decision) {
        decisions[change.finding] = change.decision;
      } else {
        delete decisions[change.finding];
      }
    }
    await route.fulfill({
      json: {
        decisions,
        conversations: [...conversations].map(([id, questions]) => ({
          id,
          questions,
        })),
      },
    });
  });
});

test("clears the workspace session on sign out", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in to Hawky" }),
  ).toBeVisible();
  await page.goto("/overview");
  await expect(page).toHaveURL(/sign-in\?next=%2Foverview/);
});

test("navigates the workspace and retrieves agent evidence", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/overview$/);
  await expect(
    page.getByRole("link", { name: "Hawky Return Intelligence overview" }),
  ).toBeVisible();
  const overview = page.locator("main");
  await expect(
    overview.getByText("20.9%", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    overview.getByRole("heading", { name: "Overall return trend" }),
  ).toBeVisible();
  await expect(
    overview.getByRole("row", { name: /Self website/ }),
  ).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("Jul 2026");
  await expect(page.getByText("₹23.10L")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Workspace" });
  await expect(nav.getByRole("link").first()).toHaveText("Intelligence Agent");
  await expect(page.getByLabel("Demo persona")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask assistant" })).toHaveCount(
    0,
  );
  for (const label of [
    "Returns",
    "Creatives",
    "Investigations",
    "Actions",
    "Simulation",
    "Pilot analysis",
    "Sources",
  ]) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: label, exact: true }),
    ).toBeVisible();
  }
  await nav.getByRole("link", { name: "Returns" }).click();
  const returns = page.locator("main");
  await expect(
    returns.getByText("459 of 2,200 orders across all channels"),
  ).toBeVisible();
  await expect(
    returns.getByRole("heading", { name: "Website return reasons" }),
  ).toBeVisible();
  await expect(
    returns.getByText("Return to origin", { exact: true }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Intelligence Agent" }).click();
  await expect(
    page.getByText(/Myntra has the highest return rate/),
  ).toBeVisible();
  await page.getByRole("button", { name: "New conversation" }).click();
  await page
    .getByRole("textbox", { name: "Question" })
    .fill("How complete is attribution?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(
    page.getByText(/source attribution on roughly 40% of Shopify orders/),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "How complete is attribution?" })
    .click();
  await expect(
    page.getByText(/source attribution on roughly 40% of Shopify orders/),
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
    .getByRole("link", { name: "Simulation" })
    .click();
  await expect(page.getByRole("heading", { name: "Simulation" })).toBeVisible();
  const slider = page.getByRole("slider", {
    name: "Simulated return rate after action (%) slider",
  });
  await slider.focus();
  await slider.press("Home");
  await expect(
    page.getByText("Return-rate target met", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("calculates and resets the reference scenario and loads channel fixtures", async ({
  page,
}) => {
  await page.goto("/experiments");
  await expect(page).toHaveURL(/\/simulation$/);
  await expect(page.getByText("₹55,770", { exact: true })).toBeVisible();
  await expect(page.getByText("13.5 pp", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Advanced assumptions" }).click();
  await page.getByLabel("Rollout coverage").fill("50");
  await page.getByLabel("Average net refund override").fill("2000");
  await page.getByLabel("Low scenario return rate").fill("5");
  await expect(
    page.getByText("Low assumptions", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to simulation" }).click();
  await expect(
    page.getByText("Return-rate target missed", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Reset simulation" }).click();
  await expect(page.getByText("₹55,770", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Load fixture baseline" }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("2200");
  await expect(
    page.getByRole("spinbutton", { name: "Baseline return rate (%)" }),
  ).toHaveValue("20.9");
  await expect(page.getByText("459", { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Self website" }).check();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("1250");
  await page.getByRole("checkbox", { name: "Amazon" }).check();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("1850");
  await page.getByRole("checkbox", { name: "All channels" }).check();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("2200");
});

test("submits pilot records, reviews claims, and routes a delivery exception", async ({
  page,
}) => {
  await page.goto("/pilot");
  await expect(
    page
      .getByRole("table", { name: "Sales channels" })
      .getByRole("row", { name: /Corporate gifting/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Check claims" }).click();
  await expect(
    page.getByText("Hold for review", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Claimed laptop size").fill("15.6");
  await page.getByRole("button", { name: "Check claims" }).click();
  await expect(
    page.getByText("Spec checks passed", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Order ID").fill("W03");
  await page.getByLabel("Customer detail").fill("My parcel did not arrive");
  await page.getByRole("button", { name: "Get return guidance" }).click();
  await expect(page.getByText("Delivery exception · W03")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page
    .getByLabel("Upload JSON file")
    .setInputFiles("public/samples/breltz-return-pilot.json");
  await page.getByRole("button", { name: "Save and apply dataset" }).click();
  await expect(
    page.getByText("Active uploaded simulation", { exact: true }),
  ).toBeVisible();
  await page.goto("/overview");
  await expect(
    page.getByText("47 of 254 eligible orders", { exact: true }),
  ).toBeVisible();
  await page.goto("/simulation");
  await page.getByRole("checkbox", { name: "Myntra" }).check();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("39");
  await page.getByRole("checkbox", { name: "Amazon" }).check();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("100");
  await page.reload();
  await expect(
    page.getByRole("spinbutton", { name: "Delivered orders" }),
  ).toHaveValue("254");
});
