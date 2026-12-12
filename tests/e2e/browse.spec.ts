import { expect, test } from "@playwright/test";

const prices = async (page: import("@playwright/test").Page) =>
  (await page.locator("article .type-price").allTextContents()).map((t) => Number(t.replace(/\D/g, "")));

test("sorting by price persists in the URL and orders the grid", async ({ page }) => {
  await page.goto("/categories/electromenager");
  await page.getByLabel("Trier par").selectOption("prix-croissant");
  await expect(page).toHaveURL(/tri=prix-croissant/);
  await expect.poll(async () => {
    const p = await prices(page);
    return p.length > 3 && p.every((v, i) => i === 0 || p[i - 1] <= v);
  }).toBe(true);
  await page.reload();
  await expect(page.getByLabel("Trier par")).toHaveValue("prix-croissant");
  await page.getByLabel("Trier par").selectOption("prix-decroissant");
  await expect.poll(async () => {
    const p = await prices(page);
    return p.length > 3 && p.every((v, i) => i === 0 || p[i - 1] >= v);
  }).toBe(true);
});

test("choosing a variant updates price and stock", async ({ page }) => {
  await page.goto("/products/tapis-geometrique-ras");
  const panel = page.locator("main");
  await expect(panel.getByText("1 290").first()).toBeVisible();
  await page.getByText("200 × 290 cm", { exact: true }).click();
  await expect(panel.getByText("1 990").first()).toBeVisible();
  await expect(panel.getByText("Plus que 2 en stock")).toBeVisible();
});

test("product photos are credited as illustrations", async ({ page }) => {
  await page.goto("/products/refrigerateur-2-portes-450l-no-frost");
  await expect(page.getByText(/Photo d.illustration/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "House Method" })).toHaveAttribute("href", /unsplash\.com/);
});

test("mobile: category sheet opens, navigates and closes", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "bottom navigation is mobile only");
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await nav.getByRole("button", { name: "Catégories" }).click();
  const sheet = page.getByRole("dialog", { name: "Catégories" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Fermer" }).click();
  await expect(sheet).toBeHidden();
  await nav.getByRole("button", { name: "Catégories" }).click();
  await sheet.getByText("Électroménager", { exact: true }).click();
  await sheet.getByRole("link", { name: /Réfrigérateurs/ }).click();
  await expect(page).toHaveURL(/\/categories\/refrigerateurs/);
  await expect(sheet).toBeHidden();
  await nav.getByRole("link", { name: "Favoris" }).click();
  await expect(page).toHaveURL(/\/favorites/);
});

test("desktop: editorial links are reachable at every width", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop");
  for (const width of [1024, 1200, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    for (const name of ["Par pièce", "Nouveautés", "Promotions"]) {
      await expect(page.getByRole("link", { name, exact: true }).filter({ visible: true }).first(), `${name} @${width}`).toBeVisible();
    }
  }
});
