import { expect, test } from "@playwright/test";

/**
 * Phone purchase flow: the page's main action stays at hand in a bar above the bottom navigation while the original
 * button is off screen, and it does exactly what the original does.
 */
test.skip(({ isMobile }) => !isMobile, "Phone layout");

const FRIDGE = "/products/refrigerateur-2-portes-450l-no-frost";
const cartOf = (page: import("@playwright/test").Page) => page.evaluate(`JSON.parse(localStorage.getItem("bc:cart:v1") || "[]")`) as Promise<{ variantId: string; quantity: number }[]>;

test("product page: the buy bar shows while the buy row is off screen and adds the chosen variant", async ({ page }) => {
  await page.goto(FRIDGE);
  const bar = page.getByRole("complementary", { name: "Achat rapide" });
  // On arrival the photo comes first: the price and the action are in the bar.
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("8 990");

  // The buy row peeking under the bottom navigation is not usable yet: the bar stays.
  const row = page.locator("main").getByRole("button", { name: "Ajouter au panier" });
  await page.evaluate(`(() => { const r = document.querySelector("main button.min-w-48") ?? [...document.querySelectorAll("main button")].find((b) => b.textContent.trim() === "Ajouter au panier"); scrollBy(0, r.getBoundingClientRect().top - innerHeight + 30); })()`);
  await expect(row).toBeAttached();
  await expect(bar).toBeVisible();

  // At the buy row the bar steps aside (never two identical buttons on screen).
  // Brought to the middle of the screen, where it can be tapped.
  await row.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(bar).toBeHidden();
  await page.locator("label").filter({ hasText: "Noir" }).click();
  await page.getByRole("button", { name: "Augmenter la quantité" }).click();

  // Further down, the bar is back, with the same choice: Noir, quantity 2.
  await page.getByRole("heading", { name: "Caractéristiques" }).scrollIntoViewIfNeeded();
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Noir");
  await expect(bar).toContainText("× 2");
  await bar.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(bar.getByRole("link", { name: "Voir le panier" })).toBeVisible();
  expect(await cartOf(page)).toEqual([{ variantId: "v_bc0034_02", quantity: 2 }]);

  // The bar never covers the bottom navigation.
  const nav = await page.getByRole("navigation", { name: "Navigation principale" }).boundingBox();
  const box = await bar.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(nav!.y + 1);
});

test("cart: the checkout bar shows while the summary is off screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.addInitScript(`localStorage.setItem("bc:cart:v1", JSON.stringify([{ variantId: "v_bc0034_01", quantity: 1 }]))`);
  await page.goto("/cart");
  const bar = page.getByRole("complementary", { name: "Commander" });
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("8 990");
  await expect(bar).toContainText("1 article");
  // The bar sits outside <main>: the only "Passer commande" in the page content is the summary's.
  await page.locator("main").getByRole("link", { name: "Passer commande" }).evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(bar).toBeHidden();
  await page.evaluate("scrollTo(0, 0)");
  await expect(bar).toBeVisible();
  await bar.getByRole("link", { name: "Passer commande" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
});
