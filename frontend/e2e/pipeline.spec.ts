import { expect, test } from "@playwright/test";

test("the browser reaches FastAPI through the frontend route", async ({
  page,
}) => {
  await page.goto("/smoke");
  await expect(
    page.getByRole("heading", { name: "Hawky Return Intelligence" }),
  ).toBeVisible();
  const response = page.waitForResponse(
    (result) => new URL(result.url()).pathname === "/api/connection",
  );
  await page.getByRole("button", { name: "Test connection" }).click();
  expect((await response).ok()).toBe(true);
  await expect(page.getByRole("status")).toContainText("Backend: connected");
});
