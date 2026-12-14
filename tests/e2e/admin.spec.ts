import { expect as baseExpect, test, type Page } from "@playwright/test";
import "dotenv/config";
import { demoQrCode } from "../../src/lib/qr/demo-codes";
import { deleteLabel, deleteOrder, insertDemoOrder, productPrice } from "./db";

const expect = baseExpect.configure({ timeout: 10_000 });
const EMAIL = (process.env.ADMIN_EMAIL || "admin@demo.local").toLowerCase();
const PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const LAMP = { id: "p_bc0061", sku: "BC-0061", slug: "suspension-rotin-50", title: "Suspension en rotin Ø 50 cm" };

test.skip(PASSWORD.length < 12, "ADMIN_PASSWORD (12+ characters) must be set in .env and seeded with `npm run db:seed`.");

let address = 0;
/** Signs in from an address of its own: sign-ins are limited per address (10 a minute), and tests sign in often. */
async function signIn(page: Page, path = "/admin/products") {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(process.pid + ++address * 7) % 250 + 1}` });
  await page.goto(path);
  await page.getByLabel("Adresse e-mail").fill(EMAIL);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

test.describe("read-only (all devices)", () => {
  test("admin pages need a session; the login returns to the page asked for", async ({ page, request }) => {
    for (const path of ["/admin", "/admin/products", `/admin/products/${LAMP.id}`, "/admin/qr", "/admin/demandes", "/admin/commandes", "/admin/diagnostic", `/admin/qr/${demoQrCode("BC-0034")}/svg`]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers().location, path).toMatch(/\/admin\/login/);
    }
    // A forged session cookie is refused too.
    const forged = await request.get("/admin/products", { maxRedirects: 0, headers: { cookie: "bc_admin=eyJzdWIiOiJhZG1fZGVtbyJ9.forged" } });
    expect(forged.status()).toBe(307);

    await signIn(page, `/admin/products/${LAMP.id}`);
    await expect(page).toHaveURL(`/admin/products/${LAMP.id}`);
    // The admin header fits on phones too (no sideways scrolling).
    for (const path of ["/admin/products", "/admin/commandes", "/admin/qr", "/admin/demandes", "/admin/analytics"]) {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Administration" })).toBeVisible();
      expect(await page.evaluate("document.documentElement.scrollWidth - innerWidth"), path).toBeLessThanOrEqual(0);
    }
    await page.goto(`/admin/products/${LAMP.id}`);
    await expect(page.getByRole("heading", { level: 1, name: LAMP.title })).toBeVisible();
    await page.goto("/admin/products?q=rotin");
    await expect(page.getByRole("link", { name: LAMP.title })).toBeVisible();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("the diagnostic page shows the configuration without any secret", async ({ page }) => {
    await signIn(page, "/admin/diagnostic");
    await expect(page.getByRole("heading", { level: 1, name: "Diagnostic" })).toBeVisible();
    const assistant = page.getByRole("region", { name: "Assistant" });
    await expect(assistant).toContainText(/Mode démo|Assistant IA/);
    await expect(assistant).toContainText(/présente|absente sur ce déploiement/);
    await expect(page.getByRole("region", { name: "Base de données" })).toContainText(/sslmode|aucun/);
    const html = await page.content();
    for (const secret of [process.env.GEMINI_API_KEY, process.env.DATABASE_URL, process.env.ADMIN_PASSWORD, process.env.ADMIN_SESSION_SECRET].filter((v): v is string => !!v && v.length > 8))
      expect(html).not.toContain(secret);
    // The Gemini test is only offered when a key is present (not clicked here: it would use the API quota).
    const button = page.getByRole("button", { name: "Tester Gemini" });
    if (process.env.GEMINI_API_KEY) await expect(button).toBeEnabled();
    else await expect(button).toBeDisabled();
  });

  test("a wrong password gets one generic message, and guessing is slowed down", async ({ browser }) => {
    // Own address: this test exhausts the login bucket.
    const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 250) + 1}` } });
    const page = await context.newPage();
    await page.goto("/admin/login");
    for (let i = 0; i < 11; i++) {
      await page.getByLabel("Adresse e-mail").fill(i % 2 ? EMAIL : "personne@demo.local");
      await page.getByLabel("Mot de passe").fill("mauvais mot de passe");
      // Each try waits for its own answer (the message text is the same from one try to the next).
      await Promise.all([page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/admin/login")), page.getByRole("button", { name: "Se connecter" }).click()]);
      await expect(page.locator("#login-error")).toHaveText(i < 10 ? "Adresse e-mail ou mot de passe incorrect." : /Trop de tentatives/);
      // React resets the form after each answer: wait for it, or the next password would be typed then erased.
      await expect(page.getByLabel("Mot de passe")).toHaveValue("");
    }
    await context.close();
  });
});

test.describe("changes (desktop only, in order)", () => {
  test.describe.configure({ mode: "serial" });
  test.skip(({ isMobile }) => isMobile, "Writes run once, on desktop, so two devices do not edit the same product at the same time.");

  test("a price edit shows at once online and in store mode", async ({ page, context }) => {
    const original = await productPrice(LAMP.sku);
    await signIn(page, `/admin/products/${LAMP.id}`);
    const price = page.getByLabel("Prix de vente (DH)");

    // Validation: a crossed-out price must be higher; the typed values stay.
    await price.fill("649");
    await page.getByLabel("Prix barré (DH, facultatif)").fill("600");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Le prix barré doit être supérieur au prix de vente.")).toBeVisible();
    await expect(price).toHaveValue("649");
    expect(await productPrice(LAMP.sku)).toBe(original);

    await page.getByLabel("Prix barré (DH, facultatif)").fill("");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Modifications enregistrées" })).toBeVisible();
    expect(await productPrice(LAMP.sku)).toBe(64_900);

    try {
      const shop = await context.newPage();
      await shop.goto(`/products/${LAMP.slug}`);
      await expect(shop.locator("main")).toContainText("649");
      await shop.goto(`/q/${demoQrCode(LAMP.sku)}`);
      await expect(shop.getByRole("region", { name: "Mode magasin" })).toBeVisible();
      await expect(shop.locator("main")).toContainText("649");
      await shop.close();
    } finally {
      await price.fill(String(original / 100));
      await page.getByRole("button", { name: "Enregistrer" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Modifications enregistrées" })).toBeVisible();
    }
  });

  test("a write after the session ended changes nothing and says so, keeping what was typed", async ({ page, context }) => {
    const before = await productPrice(LAMP.sku);
    await signIn(page, `/admin/products/${LAMP.id}`);
    await page.getByLabel("Prix de vente (DH)").fill("1");
    await context.clearCookies(); // session expired (or a form replayed without one)
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Votre session a expiré" })).toBeVisible();
    await expect(page.getByLabel("Prix de vente (DH)")).toHaveValue("1");
    expect(await productPrice(LAMP.sku)).toBe(before);
    // One-click actions send back to the login page.
    await page.goto(`/admin/products/${LAMP.id}`);
    await expect(page).toHaveURL(/\/admin\/login\?suite=/);
  });

  test("labels: create, scan, deactivate, remap, download, print", async ({ page, context, request }) => {
    await signIn(page, "/admin/qr");
    await page.getByLabel("Nouvelle étiquette pour le produit").fill("bc-9999");
    await page.getByRole("button", { name: "Créer l'étiquette" }).click();
    await expect(page.getByText("Aucun produit avec la référence BC-9999.")).toBeVisible();
    await page.getByLabel("Nouvelle étiquette pour le produit").fill(LAMP.sku);
    await page.getByRole("button", { name: "Créer l'étiquette" }).click();
    const created = page.getByText(/Étiquette [0-9A-Z]{6} créée pour Suspension en rotin/);
    await expect(created).toBeVisible();
    const code = (await created.textContent())!.match(/Étiquette ([0-9A-Z]{6})/)![1];
    try {
      const shop = await context.newPage();
      await shop.goto(`/q/${code}`);
      await expect(shop).toHaveURL(new RegExp(`/products/${LAMP.slug}\\?mode=store&qr=${code}`));

      await page.goto(`/admin/qr?q=${code}`);
      await expect(page.getByText("1 scan", { exact: false })).toBeVisible();
      await page.getByRole("button", { name: `Désactiver l'étiquette ${code}` }).click();
      await expect(page.getByRole("button", { name: `Réactiver l'étiquette ${code}` })).toBeVisible();
      await shop.goto(`/q/${code}`);
      await expect(shop.getByText("Cette étiquette n'est plus active")).toBeVisible();

      await page.getByRole("button", { name: `Réactiver l'étiquette ${code}` }).click();
      await page.locator("summary", { hasText: "Réaffecter à un autre produit" }).click();
      await page.getByLabel("Référence du nouveau produit").fill("BC-0034");
      await page.getByRole("button", { name: "Réaffecter" }).click();
      await expect(page.getByText(`L'étiquette ${code} ouvre maintenant Réfrigérateur 2 portes 450 L No Frost.`)).toBeVisible();
      await shop.goto(`/q/${code}`);
      await expect(shop).toHaveURL(/\/products\/refrigerateur-2-portes-450l-no-frost\?mode=store/);
      await shop.close();

      const svg = await page.request.get(`/admin/qr/${code}/svg`);
      expect(svg.headers()["content-type"]).toContain("image/svg+xml");
      expect(await svg.text()).toContain("<svg");
      const png = await page.request.get(`/admin/qr/${code}/png`);
      expect(png.headers()["content-type"]).toBe("image/png");
      expect((await png.body()).subarray(1, 4).toString()).toBe("PNG");
      // Without the session the image is refused.
      expect((await request.get(`/admin/qr/${code}/png`, { maxRedirects: 0 })).status()).toBe(307);

      await page.goto(`/admin/qr/imprimer?q=${code}`);
      await expect(page.getByRole("heading", { name: "1 étiquette à imprimer" })).toBeVisible();
      await expect(page.locator("main")).toContainText(code);
    } finally {
      await deleteLabel(code);
    }
  });

  test("orders: the list shows demo orders newest first, finds them by reference, name or phone, and shows their details", async ({ page }) => {
    const reference = `DEMO-T${(process.pid % 100000).toString(36).toUpperCase()}`;
    await insertDemoOrder({ reference, name: "Salma Testeuse", phone: "0612345678", fulfillment: "DELIVERY", city: "Agadir", address: "12 rue des Essais" });
    try {
      await signIn(page, "/admin/commandes");
      await expect(page.getByRole("heading", { level: 1, name: "Commandes de démonstration" })).toBeVisible();
      for (const query of [reference, "salma test", "06 12 34 56", "+212 6 12 34 56 78"]) {
        await page.getByLabel("Rechercher").fill(query);
        await page.getByRole("button", { name: "Rechercher" }).click();
        const order = page.getByRole("listitem").filter({ hasText: reference });
        await expect(order, query).toHaveCount(1);
      }
      const order = page.getByRole("listitem").filter({ hasText: reference });
      await expect(order).toContainText("Livraison");
      await expect(order).toContainText("2 articles");
      await order.getByText("Voir le détail").click();
      await expect(order.getByRole("table")).toContainText("Réfrigérateur 2 portes 450 L No Frost");
      await expect(order.getByRole("table")).toContainText("BC-0034");
      await expect(order).toContainText("06 12 34 56 78");
      await expect(order).toContainText("12 rue des Essais, Agadir");
      // A page number past the end shows the last page, not an empty list.
      await page.goto(`/admin/commandes?q=${encodeURIComponent(reference)}&page=7`);
      await expect(page.getByRole("listitem").filter({ hasText: reference })).toHaveCount(1);
      // A search that matches nothing says so.
      await page.getByLabel("Rechercher").fill("ZZZ-INCONNU");
      await page.getByRole("button", { name: "Rechercher" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Aucune commande ne correspond" })).toBeVisible();
    } finally {
      await deleteOrder(reference);
    }
  });

  test("seller requests: the queue shows a store-mode request, and marking it handled moves it", async ({ page, browser }) => {
    // A shopper in store mode, on a device of their own.
    const shopper = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `203.0.113.${(process.pid % 200) + 30}` } });
    const phone = await shopper.newPage();
    await phone.goto(`/q/${demoQrCode(LAMP.sku)}`);
    await expect(phone.getByRole("heading", { level: 1, name: LAMP.title })).toBeVisible();
    const ask = phone.getByRole("button", { name: "Demander un vendeur" });
    await ask.evaluate((el) => new Promise<void>((resolve) => {
      const check = () => (Object.keys(el).some((k) => k.startsWith("__reactProps")) ? resolve() : setTimeout(check, 50));
      check();
    }));
    await ask.click();
    await phone.getByRole("dialog", { name: "Demander un vendeur" }).getByRole("button", { name: "Envoyer la demande" }).click();
    await expect(phone.getByRole("status").filter({ hasText: "Demande ajoutée" })).toBeVisible();
    await shopper.close();

    await signIn(page, "/admin/demandes");
    await expect(page.getByRole("heading", { level: 1, name: "Demandes de vendeur" })).toBeVisible();
    const pending = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: LAMP.title }) });
    await expect(pending.first()).toContainText(LAMP.sku);
    const before = await pending.count();
    await pending.first().getByRole("button", { name: /Marquer comme traitée/ }).click();
    await expect(pending).toHaveCount(before - 1);
    await expect(page.getByRole("heading", { name: "Traitées récemment" })).toBeVisible();
  });
});
