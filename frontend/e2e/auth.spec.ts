import { expect, test } from "@playwright/test";

test("shows Google sign-in and protects direct workspace links", async ({
  page,
}) => {
  test.skip(
    Boolean(process.env.SMOKE_FRONTEND_URL?.trim()),
    "Run against the new auth build locally.",
  );
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole("heading", { name: "Sign in to Hawky" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Login", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("link", { name: "Continue with Google" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.goto("/investigations");
  await expect(page).toHaveURL(/sign-in\?next=%2Finvestigations/);
  await expect(
    page.getByRole("link", { name: "Continue with Google" }),
  ).toHaveAttribute("href", /next=%2Finvestigations/);
  await page.goto("/sign-in?next=https%3A%2F%2Fexample.test");
  await expect(
    page.getByRole("link", { name: "Continue with Google" }),
  ).toHaveAttribute("href", /next=%2Foverview/);
});

test("rejects an OAuth callback without a matching browser transaction", async ({
  page,
}) => {
  test.skip(
    Boolean(process.env.SMOKE_FRONTEND_URL?.trim()),
    "Run against the new auth build locally.",
  );
  await page.goto("/api/auth/callback/google?code=test&state=wrong");
  await expect(page).toHaveURL(/sign-in\?error=expired/);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "expired",
  );
});
