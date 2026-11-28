import { expect, test } from "@playwright/test";

test("shows the hosted sign-in page and protects a workspace link", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in(?:\?|$)/);
  await expect(
    page.getByRole("heading", { name: "Sign in to Hawky", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Sign in or create an account to open the Breltz Bags workspace.",
    ),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.goto("/investigations");
  await expect(page).toHaveURL(/sign-in\?next=%2Finvestigations/);
});

test("rejects guest reads of Neon-backed account data", async ({ request }) => {
  const response = await request.get("/api/workspace");
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ code: "sign_in_required" });
});
