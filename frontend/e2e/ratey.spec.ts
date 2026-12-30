import { expect, test, type Page } from "@playwright/test";

const suffix = Date.now().toString(36);
const userA = { email: `alice-${suffix}@e2e.dev`, username: `alice_${suffix}`, password: "Password123!" };
const userB = { email: `bob-${suffix}@e2e.dev`, username: `bob_${suffix}`, password: "Password123!" };

async function register(page: Page, user: typeof userA) {
  await page.goto("/register");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");
}

async function logout(page: Page) {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Log out" }).first().click();
  await page.waitForURL("**/login");
}

test.describe.configure({ mode: "serial" });

test("redirects anonymous users to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});

test("full flow: register, create category and item, rate it, data is private", async ({ page }) => {
  await register(page, userA);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(userA.username);

  // Create a category
  await page.goto("/categories");
  await page.getByRole("button", { name: /new category/i }).first().click();
  await page.locator("#cat-name").fill("Movies");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByText("Category created")).toBeVisible();
  await page.getByRole("link", { name: /Movies/ }).click();
  await page.waitForURL(/\/categories\/[0-9a-f-]+$/);
  const categoryUrl = page.url();

  // Add an item
  await page.getByRole("button", { name: /add (new )?item/i }).first().click();
  await page.locator("#item-name").fill("Interstellar");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Item added")).toBeVisible();
  await page.getByRole("link", { name: /Interstellar/ }).click();
  await page.waitForURL(/\/items\/[0-9a-f-]+$/);
  const itemUrl = page.url();

  // Rate it 87/100
  await page.locator("#rating-number").fill("87");
  await page.locator("#comment").fill("Masterpiece");
  await page.getByRole("button", { name: "Save rating" }).click();
  await expect(page.getByText("Review saved")).toBeVisible();

  // Persists after refresh
  await page.reload();
  await expect(page.locator("#rating-number")).toHaveValue("87");
  await expect(page.getByRole("img", { name: "Rating 87 out of 100" })).toBeVisible();

  // Category average reflects the rating
  await page.goto(categoryUrl);
  await expect(page.getByText("1 of 1 rated")).toBeVisible();

  // Second user cannot see the first user's data
  await logout(page);
  await register(page, userB);
  await page.goto(categoryUrl);
  await expect(page.getByText("Category not available")).toBeVisible();
  await page.goto(itemUrl);
  await expect(page.getByText("Item not available")).toBeVisible();
  await page.goto("/categories");
  await expect(page.getByText("No categories yet")).toBeVisible();
});

test("validates the registration form", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Username").fill("a");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("different");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("At least 3 characters")).toBeVisible();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
});
