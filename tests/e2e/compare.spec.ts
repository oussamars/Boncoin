import { expect as baseExpect, test, type Page } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 10_000 });
/** One header cell per compared product (phones also have a header row per spec label). */
const productColumns = (page: Page) => page.locator("thead th");

/** Sets this device's compare list directly (visiting /compare saves it only once hydrated). */
async function seedCompare(page: Page, ids: string[]) {
  await page.goto("/");
  await page.evaluate(`localStorage.setItem("bc:compare:v1", ${JSON.stringify(JSON.stringify(ids))})`);
}

async function hydrated(page: Page) {
  await page.getByRole("button", { name: /^Comparer/ }).first().evaluate((el) => new Promise<void>((resolve) => {
    const check = () => (Object.keys(el).some((k) => k.startsWith("__reactProps")) ? resolve() : setTimeout(check, 50));
    check();
  }));
}

test("compare two fridges from the category page, then reload", async ({ page }) => {
  await page.goto("/categories/refrigerateurs");
  await hydrated(page);
  await page.getByRole("button", { name: /Comparer : Réfrigérateur combiné 340/ }).click();
  const tray = page.getByRole("complementary", { name: "Comparateur" });
  await expect(tray).toContainText("1 produit à comparer");
  await page.getByRole("button", { name: /Comparer : Réfrigérateur 2 portes 450/ }).click();
  await expect(tray).toContainText("2 produits à comparer");
  await tray.getByRole("link", { name: "Comparer" }).click();

  await expect(page).toHaveURL(/\/compare\?ids=p_bc0033,p_bc0034$/);
  await expect(productColumns(page).first()).toContainText("Réfrigérateur combiné 340");
  await expect(page.getByText("Le moins cher")).toBeVisible();
  await expect(page.getByText("+2 500 DH par rapport au moins cher")).toBeVisible();
  // Desktop: one row per spec. Phones: a label row, then the values row.
  const table = page.getByRole("table");
  await expect(table.getByText("Capacité").locator("visible=true")).toContainText("Diffère");
  await expect(table.getByRole("cell", { name: "340\u00a0L", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "450\u00a0L", exact: true })).toBeVisible();

  await page.reload();
  await expect(productColumns(page)).toHaveCount(2);
  // The device list follows the page: back on a listing, both products are marked as compared.
  await page.goto("/categories/refrigerateurs");
  await expect(page.getByRole("button", { name: /Comparé : Réfrigérateur combiné 340/ })).toHaveAttribute("aria-pressed", "true");
});

test("only differences, alternatives and removal", async ({ page }) => {
  await page.goto("/compare?ids=p_bc0033,p_bc0034");
  await page.getByRole("link", { name: "Afficher seulement les différences" }).click();
  await expect(page).toHaveURL(/diff=1/);
  await expect(page.getByRole("row", { name: /^No Frost/ })).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Capacité/ }).first()).toBeAttached();

  await page.goto("/compare?ids=p_bc0033,p_bc0034");
  await page.getByRole("button", { name: /Ajouter à la comparaison : Réfrigérateur rétro/ }).click();
  await expect(productColumns(page)).toHaveCount(3);
  await page.getByRole("button", { name: /Retirer Réfrigérateur 2 portes 450.* de la comparaison/ }).click();
  await expect(productColumns(page)).toHaveCount(2);
  await expect(page).not.toHaveURL(/p_bc0034/);
});

test("a fifth product is refused with an explanation", async ({ page }) => {
  await seedCompare(page, ["p_bc0031", "p_bc0032", "p_bc0033", "p_bc0034"]);
  await page.goto("/categories/lave-linge");
  await hydrated(page);
  const first = page.getByRole("button", { name: /^Comparer : / }).first();
  await first.click();
  await expect(page.getByText("Vous comparez déjà 4 produits : retirez-en un pour ajouter celui-ci.")).toBeVisible();
  await expect(first).toHaveAttribute("aria-pressed", "false");
});

test("different kinds are explained, not forced into one table", async ({ page }) => {
  await page.goto("/compare?ids=p_bc0033,p_bc0001,p_bc0034");
  await expect(page.getByText("Ces produits ne sont pas du même type")).toBeVisible();
  await expect(page.getByRole("row", { name: /Capacité/ })).toHaveCount(0);
  // No price ranking across kinds, and no "keep" link for a kind that would leave a single product.
  await expect(page.getByText("Le moins cher")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Garder seulement : Miroirs/ })).toHaveCount(0);
  await page.getByRole("link", { name: /Garder seulement : Réfrigérateurs \(2\)/ }).click();
  await expect(productColumns(page)).toHaveCount(2);
  await expect(page.getByText("Le moins cher")).toBeVisible();
});

test("an empty comparison explains how to start", async ({ page }) => {
  await page.goto("/compare");
  await expect(page.getByText("Aucun produit à comparer")).toBeVisible();
  await page.goto("/compare?ids=nimporte_quoi,p_inconnu1");
  await expect(page.getByText("2 produits ne sont plus au catalogue et ont été retirés.")).toBeVisible();
});

test("a shared link does not replace the visitor's own comparison", async ({ page }) => {
  await seedCompare(page, ["p_bc0033", "p_bc0034"]);
  // A link from someone else, with other products.
  await page.goto("/compare?ids=p_bc0032,p_bc0035");
  const notice = page.getByRole("status").filter({ hasText: "ne correspond pas à la vôtre" });
  await expect(notice).toContainText("2 produits gardés sur cet appareil");
  await page.goto("/categories/refrigerateurs");
  await expect(page.getByRole("button", { name: /Comparé : Réfrigérateur combiné 340/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/compare?ids=p_bc0032,p_bc0035");
  await notice.getByRole("button", { name: "Remplacer ma comparaison" }).click();
  await expect(notice).toHaveCount(0);
  await page.goto("/compare");
  await expect(page).toHaveURL(/ids=p_bc0032,p_bc0035$/);
});

test("the refusal message goes away once the list has room", async ({ page }) => {
  await seedCompare(page, ["p_bc0031", "p_bc0032", "p_bc0033", "p_bc0034"]);
  await page.goto("/categories/lave-linge");
  await hydrated(page);
  await page.getByRole("button", { name: /^Comparer : / }).first().click();
  const refusal = page.getByText("Vous comparez déjà 4 produits");
  await expect(refusal).toBeVisible();
  await page.getByRole("button", { name: "Vider le comparateur" }).click();
  await expect(refusal).toHaveCount(0);
});

test("saved products that left the catalogue do not trap the page", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("bc:compare:v1", JSON.stringify(["p_disparu1", "p_disparu2"])));
  await page.goto("/compare");
  await expect(page.getByText("Aucun produit à comparer")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("bc:compare:v1"))).toBe("[]");
  // Malformed data is ignored as well.
  await page.evaluate(() => localStorage.setItem("bc:compare:v1", JSON.stringify(["bad id"])));
  await page.goto("/compare");
  await expect(page.getByText("Aucun produit à comparer")).toBeVisible();
});
