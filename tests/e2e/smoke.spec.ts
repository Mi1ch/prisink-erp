import { expect, test } from "@playwright/test";

// Needs the dev database running and seeded (npm run db:local, npm run db:seed).
const password = process.env.SEED_USER_PASSWORD ?? "";

test("sends signed-out visitors to sign in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("validates the sign-up form", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Your full name").fill("A");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your full name")).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
});

test("demo owner signs in and sees the dashboard", async ({ page }) => {
  test.skip(!password, "SEED_USER_PASSWORD not set");
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("owner@demo.prisink.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Hello, Mutale")).toBeVisible();
  await expect(page.getByText(/Free trial: \d+ days? left/)).toBeVisible();
});
