import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Page } from "@playwright/test";
import { formatPrice } from "../../src/lib/money";
import { deleteOrder, deleteOrdersWith, orderByReference, ordersWith, productPrice, setProductPrice, setStock, stockOf } from "./db";

const expect = baseExpect.configure({ timeout: 10_000 });

// Each device project gets its own products: both run at the same time and change stock.
const ITEMS = {
  desktop: { variantId: "v_bc0012_std", sku: "BC-0012", title: "Voilage" },
  mobile: { variantId: "v_bc0021_std", sku: "BC-0021", title: "Panières" },
} as const;

// Checkouts are limited per address (30 a minute): each test sends from its own, so repeated runs do not run out.
let address = 0;
const ownAddress = () => ({ "x-forwarded-for": `192.0.2.${((process.pid * 13 + ++address * 7) % 250) + 1}` });
test.beforeEach(async ({ context }) => context.setExtraHTTPHeaders(ownAddress()));

async function fillCart(page: Page, lines: { variantId: string; quantity: number }[]) {
  await page.goto("/");
  await page.evaluate(`localStorage.setItem("bc:cart:v1", ${JSON.stringify(JSON.stringify(lines))})`);
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const blocking = violations.filter((v) => v.impact !== "minor").map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(blocking, blocking.join("\n")).toEqual([]);
}

async function fillContact(page: Page) {
  await page.getByLabel("Nom complet").fill("Client Démo");
  await page.getByLabel("Téléphone").fill("+212 6 12 34 56 78");
}

test("from the cart to a demo order: validation, pickup or delivery, confirmation, stock and cart updated", async ({ page }, info) => {
  const item = ITEMS[info.project.name as keyof typeof ITEMS];
  const delivery = info.project.name === "mobile"; // desktop picks up in store, mobile has it delivered
  const stock = await stockOf(item.variantId);
  const unit = await productPrice(item.sku);
  await fillCart(page, [{ variantId: item.variantId, quantity: 2 }]);
  await page.goto("/cart");
  await page.locator("main").getByRole("link", { name: "Passer commande" }).click();
  await expect(page).toHaveURL("/checkout");
  await expect(page.getByText("Commande de démonstration.")).toBeVisible();
  const submit = page.getByRole("button", { name: /Valider la commande/ });
  await expect(submit).toContainText(/\d/);

  // Invalid form: every problem is shown next to its field, nothing is created.
  const before = await ordersWith(item.variantId);
  await page.getByLabel("Téléphone").fill("12345");
  await page.getByRole("radio", { name: /^Livraison/ }).check();
  await submit.click();
  await expect(page.locator("#checkout-error")).toHaveText("Vérifiez les champs signalés.");
  await expect(page.locator("#f-name-error")).toHaveText("Indiquez votre nom.");
  await expect(page.locator("#f-phone-error")).toHaveText("Ce numéro ne correspond pas à un numéro marocain.");
  await expect(page.locator("#f-city-error")).toHaveText("Indiquez la ville de livraison.");
  await expect(page.getByLabel("Téléphone")).toHaveValue("12345");
  expect(await ordersWith(item.variantId)).toBe(before);
  await expectAccessible(page);

  await fillContact(page);
  if (delivery) {
    await page.getByLabel("Ville").fill("Agadir");
    await page.getByLabel("Adresse").fill("12 rue des Orangers, Tassila");
  } else {
    await page.getByRole("radio", { name: /^Retrait au magasin/ }).check();
    await expect(page.getByLabel("Ville")).toBeHidden();
  }
  await submit.click();
  await expect(page).toHaveURL(/\/order\/[\w-]+$/);
  await expect(page.getByRole("heading", { name: "Commande de démonstration enregistrée" })).toBeVisible();
  const reference = (await page.getByText(/DEMO-[0-9A-Z]{6}/).textContent())!.match(/DEMO-[0-9A-Z]{6}/)![0];
  try {
    await expect(page.getByText("aucun paiement n'a été pris")).toBeVisible();
    await expect(page.getByText("06 12 34 56 78")).toBeVisible();

    const order = (await orderByReference(reference))!;
    expect(order.fulfillment).toBe(delivery ? "DELIVERY" : "PICKUP");
    expect(order.city).toBe(delivery ? "Agadir" : null);
    await expectAccessible(page);
    expect(order.customerPhone).toBe("0612345678");
    expect(order.items).toEqual([expect.objectContaining({ sku: item.sku, quantity: 2, unitPriceMinor: unit })]);
    expect(order.totalMinor).toBe(unit * 2);
    expect(await stockOf(item.variantId)).toBe(stock - 2);
    expect(await page.evaluate(`localStorage.getItem("bc:cart:v1")`)).toBe("[]");

    // The confirmation page (with contact details) opens only on this device.
    const url = page.url();
    const other = await page.context().browser()!.newContext();
    const stranger = await other.newPage();
    await stranger.goto(url);
    await expect(stranger.getByRole("heading", { name: "Commande introuvable" })).toBeVisible();
    await expect(stranger.getByText("06 12 34 56 78")).toHaveCount(0);
    await other.close();
  } finally {
    await deleteOrder(reference);
    await setStock(item.variantId, stock);
  }
});

test.describe("server checks (desktop)", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(({ isMobile }) => isMobile, "These tests change a shared product's price or stock: once is enough.");
  const OLIVE = { variantId: "v_bc0008_std", sku: "BC-0008" };

  test("stock taken by someone else meanwhile: refused, summary updated", async ({ page }) => {
    const stock = await stockOf(OLIVE.variantId);
    await fillCart(page, [{ variantId: OLIVE.variantId, quantity: 2 }]);
    await page.goto("/checkout");
    await fillContact(page);
    const before = await ordersWith(OLIVE.variantId);
    await setStock(OLIVE.variantId, 1);
    try {
      await page.getByRole("button", { name: /Valider la commande/ }).click();
      await expect(page.locator("#checkout-error")).toContainText("Il ne reste que 1");
      await expect(page.getByText("Seulement 1 en stock")).toBeVisible();
      await expect(page.getByRole("button", { name: /Valider la commande/ })).toBeDisabled();
      await expect(page.getByLabel("Nom complet")).toHaveValue("Client Démo");
      expect(await ordersWith(OLIVE.variantId)).toBe(before);
      expect(await stockOf(OLIVE.variantId)).toBe(1);
    } finally {
      await setStock(OLIVE.variantId, stock);
    }
  });

  test("a price changed after the summary was shown is never charged silently", async ({ page }) => {
    const price = await productPrice(OLIVE.sku);
    await fillCart(page, [{ variantId: OLIVE.variantId, quantity: 1 }]);
    await page.goto("/checkout");
    await fillContact(page);
    const before = await ordersWith(OLIVE.variantId);
    await setProductPrice(OLIVE.sku, price + 10_000);
    try {
      await page.getByRole("button", { name: /Valider la commande/ }).click();
      await expect(page.locator("#checkout-error")).toContainText("Un prix ou un article a changé");
      expect(await ordersWith(OLIVE.variantId)).toBe(before);
      // The summary now shows the new price; validating again uses it.
      await expect(page.getByRole("button", { name: /Valider la commande/ })).toContainText(formatPrice(price + 10_000));
    } finally {
      await setProductPrice(OLIVE.sku, price);
    }
  });

  test("two customers ordering the last unit at the same moment: exactly one order", async ({ browser }) => {
    const stock = await stockOf(OLIVE.variantId);
    const before = await ordersWith(OLIVE.variantId);
    const contexts = await Promise.all([browser.newContext({ extraHTTPHeaders: ownAddress() }), browser.newContext({ extraHTTPHeaders: ownAddress() })]);
    try {
      const pages = await Promise.all(contexts.map((c) => c.newPage()));
      for (const page of pages) {
        await fillCart(page, [{ variantId: OLIVE.variantId, quantity: 1 }]);
        await page.goto("/checkout");
        await fillContact(page);
        await expect(page.getByRole("button", { name: /Valider la commande/ })).toBeEnabled();
      }
      await setStock(OLIVE.variantId, 1);
      await Promise.all(pages.map((page) => page.getByRole("button", { name: /Valider la commande/ }).click()));
      const outcomes = await Promise.all(
        pages.map((page) =>
          Promise.race([
            page.waitForURL(/\/order\//).then(() => "order"),
            expect(page.locator("#checkout-error")).toContainText("vient d'être épuisé").then(() => "refused"),
          ]),
        ),
      );
      expect(outcomes.sort()).toEqual(["order", "refused"]);
      expect(await ordersWith(OLIVE.variantId)).toBe(before + 1);
      expect(await stockOf(OLIVE.variantId)).toBe(0);
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
      await deleteOrdersWith(OLIVE.variantId, before);
      await setStock(OLIVE.variantId, stock);
    }
  });

  test("tampered form fields: no order beyond stock, no price from the client", async ({ page }) => {
    const stock = await stockOf(OLIVE.variantId);
    const price = await productPrice(OLIVE.sku);
    const before = await ordersWith(OLIVE.variantId);
    // Each tampering on a fresh page: after an answer React resets the form to the genuine values.
    const tampered = [
      // More than the stock, total adjusted to match so that the stock check is what refuses it.
      [`[{"variantId":"${OLIVE.variantId}","quantity":${stock + 1}}]`, String(price * (stock + 1)), "Il ne reste que"],
      [null, "100", "Un prix ou un article a changé"],
      [`[{"variantId":"v_inconnu_std","quantity":1}]`, null, "Un prix ou un article a changé"],
      ["pas du json", null, "Votre panier n'a pas pu être lu"],
    ] as const;
    for (const [lines, expected, message] of tampered) {
      await fillCart(page, [{ variantId: OLIVE.variantId, quantity: 1 }]);
      await page.goto("/checkout");
      await fillContact(page);
      await expect(page.getByRole("button", { name: /Valider la commande/ })).toBeEnabled();
      if (lines) await page.evaluate(`document.querySelector('input[name=lines]').value = ${JSON.stringify(lines)}`);
      if (expected) await page.evaluate(`document.querySelector('input[name=expected]').value = ${JSON.stringify(expected)}`);
      await page.getByRole("button", { name: /Valider la commande/ }).click();
      await expect(page.locator("#checkout-error")).toContainText(message);
    }
    expect(await ordersWith(OLIVE.variantId)).toBe(before);
    expect(await stockOf(OLIVE.variantId)).toBe(stock);
  });
});

test("an empty cart cannot be ordered", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page.getByText("Votre panier est vide")).toBeVisible();
  await expect(page.getByRole("button", { name: /Valider la commande/ })).toHaveCount(0);
});
