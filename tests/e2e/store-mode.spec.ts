import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Page } from "@playwright/test";
import QRCode from "qrcode";
import { demoQrCode, RETIRED_DEMO_LABEL } from "../../src/lib/qr/demo-codes";
import { assistanceEventsFor, assistanceFor, productSlug, scansFor, setProductSlug, setProductStatus } from "./db";

const expect = baseExpect.configure({ timeout: 10_000 });
const FRIDGE = { sku: "BC-0034", slug: "refrigerateur-2-portes-450l-no-frost", title: "Réfrigérateur 2 portes 450 L No Frost" };
const code = demoQrCode(FRIDGE.sku);
const banner = (page: Page) => page.getByRole("region", { name: "Mode magasin" });

async function hydrated(page: Page, name: RegExp | string) {
  await page.getByRole("button", { name }).first().evaluate((el) => new Promise<void>((resolve) => {
    const check = () => (Object.keys(el).some((k) => k.startsWith("__reactProps")) ? resolve() : setTimeout(check, 50));
    check();
  }));
}

test("a label opens the product in store mode, on its canonical page", async ({ page }) => {
  await page.goto(`/q/${code.toLowerCase()}`);
  await expect(page).toHaveURL(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  await expect(banner(page)).toContainText("Mode magasin — Agadir");
  const panel = page.getByRole("region", { name: "En magasin à Agadir" });
  await expect(panel).toContainText("Zone indicative : Espace électroménager");
  await expect(panel).toContainText("non vérifié");
  await expect(panel.getByRole("link", { name: /Comparer avec/ }).first()).toHaveAttribute("href", /\/compare\?ids=p_bc0034,p_bc/);
  // One canonical product URL: the store parameters are never indexed separately.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/products/${FRIDGE.slug}$`));
});

test("the redirect is temporary, never cached, and records an anonymous scan", async ({ request }) => {
  const before = (await scansFor(code)).length;
  const res = await request.get(`/q/${code}`, { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers()["cache-control"]).toBe("no-store");
  expect(res.headers().location).toBe(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  const cookies = res.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie").map((h) => h.value);
  expect(cookies.some((c) => /^bc_store=agadir-tassila;.*HttpOnly/i.test(c))).toBe(true);
  expect(cookies.some((c) => /^bc_sid=[0-9a-f-]{36};.*Max-Age=1800/i.test(c))).toBe(true); // a session ends after 30 minutes without activity

  const events = await scansFor(code);
  expect(events.length).toBeGreaterThanOrEqual(before + 1);
  const e = events[0];
  expect(e).toMatchObject({ mode: "STORE", productId: "p_bc0034", meta: null });
  expect(e.sessionId).toMatch(/^[0-9a-f-]{36}$/);
  // Only these columns exist: no IP, user agent or fingerprint can be stored.
  expect(Object.keys(e).sort()).toEqual(["createdAt", "id", "meta", "mode", "productId", "qrId", "sessionId", "type"]);
});

test("store mode follows the visit, then switches back online keeping cart and favorites", async ({ page }) => {
  await page.goto(`/q/${code}`);
  await hydrated(page, "Ajouter au panier");
  await page.locator("main").getByRole("button", { name: "Ajouter au panier" }).click();
  await page.getByRole("button", { name: /Enregistrer/ }).first().click();

  // Browsing on: the banner stays, and other products show the store block.
  await page.goto("/categories/refrigerateurs");
  await expect(banner(page)).toBeVisible();
  await page.goto("/products/refrigerateur-retro-260l");
  await expect(page.getByRole("region", { name: "En magasin à Agadir" })).toBeVisible();

  await page.goto(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  await banner(page).getByRole("button", { name: /Passer en (mode en )?ligne/ }).click();
  await expect(page).toHaveURL(`/products/${FRIDGE.slug}`);
  await expect(banner(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "En magasin à Agadir" })).toHaveCount(0);
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: FRIDGE.title })).toBeVisible();
  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: FRIDGE.title }).first()).toBeVisible();
});

test("a direct link with ?mode=store stays online without a scan", async ({ page }) => {
  await page.goto(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  await expect(page.getByRole("heading", { level: 1, name: FRIDGE.title })).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "En magasin à Agadir" })).toHaveCount(0);
});

test("unknown, retired and malformed codes get a useful fallback", async ({ page }) => {
  await page.goto("/q/ZZZZZZ");
  await expect(page).toHaveURL("/scanner?etat=inconnu&code=ZZZZZZ");
  await expect(page.getByText("Ce code ne correspond à aucun produit")).toBeVisible();
  await page.getByRole("textbox", { name: "Rechercher un produit" }).fill("frigo");
  await page.getByRole("button", { name: "Rechercher", exact: true }).click();
  await expect(page).toHaveURL(/\/search\?q=frigo/);

  const retired = demoQrCode(RETIRED_DEMO_LABEL.sku, RETIRED_DEMO_LABEL.label);
  await page.goto(`/q/${retired}`);
  await expect(page.getByText("Cette étiquette n'est plus active")).toBeVisible();
  await expect(banner(page)).toHaveCount(0);

  await page.goto("/q/%3Cscript%3E");
  await expect(page).toHaveURL("/scanner?etat=inconnu");
});

// One test for both, as they change the same product: a renamed product keeps its label; a withdrawn one explains.
test("a renamed product keeps its printed label; a withdrawn one says the label is no longer active", async ({ page }) => {
  const original = await productSlug("BC-0064");
  try {
    await setProductSlug("BC-0064", "lampe-ceramique-renommee");
    await page.goto(`/q/${demoQrCode("BC-0064")}`);
    await expect(page).toHaveURL(/\/products\/lampe-ceramique-renommee\?mode=store/);

    await setProductStatus("BC-0064", "ARCHIVED");
    await page.goto(`/q/${demoQrCode("BC-0064")}`);
    await expect(page.getByText("Cette étiquette n'est plus active")).toBeVisible();
    await page.goto("/scanner");
    await hydrated(page, "Ouvrir la fiche");
    await page.getByRole("textbox", { name: "Référence ou code de l'étiquette" }).fill(demoQrCode("BC-0064"));
    await page.getByRole("button", { name: "Ouvrir la fiche" }).click();
    await expect(page.getByText("Cette étiquette n'est plus active")).toBeVisible();
  } finally {
    await setProductStatus("BC-0064", "ACTIVE");
    await setProductSlug("BC-0064", original);
  }
});

test("typing the label code works like a scan; a SKU opens the product online", async ({ page }) => {
  await page.goto("/scanner");
  await hydrated(page, "Ouvrir la fiche");
  await page.getByRole("textbox", { name: "Référence ou code de l'étiquette" }).fill(code.toLowerCase());
  await page.getByRole("button", { name: "Ouvrir la fiche" }).click();
  await expect(page).toHaveURL(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  const scans = await scansFor(code);
  expect(scans.some((e) => JSON.stringify(e.meta) === '{"via":"saisie"}')).toBe(true);
});

test.describe("in-page camera scanner", () => {
  test("opens the scanned label, never the scanned address", async ({ page }) => {
    await page.addInitScript(`
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ["qr_code"]; }
        async detect() { return [{ rawValue: "https://ailleurs.example/q/${code}" }]; }
      };
      navigator.mediaDevices.getUserMedia = async () => {
        const c = document.createElement("canvas"); c.width = 64; c.height = 64; c.getContext("2d").fillRect(0, 0, 64, 64);
        return c.captureStream(5);
      };
    `);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await expect(page).toHaveURL(`/products/${FRIDGE.slug}?mode=store&qr=${code}`);
  });

  test("explains a refused camera and an unrelated QR code", async ({ page }) => {
    await page.addInitScript(`
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ["qr_code"]; }
        async detect() { return [{ rawValue: "WIFI:S:boutique;T:WPA;P:x;;" }]; }
      };
      let calls = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        if (calls++ === 0) throw new DOMException("denied", "NotAllowedError");
        const c = document.createElement("canvas"); c.width = 64; c.height = 64; c.getContext("2d").fillRect(0, 0, 64, 64);
        return c.captureStream(5);
      };
    `);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await expect(page.locator("#contenu").getByRole("status")).toContainText("L'accès à la caméra a été refusé");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await expect(page.locator("#contenu").getByRole("status")).toContainText("n'est pas une étiquette Boncoin");
    await page.getByRole("button", { name: "Arrêter la caméra" }).click();
    await expect(page.getByRole("button", { name: "Scanner avec la caméra" })).toBeVisible();
  });

  test("stopping while the camera starts leaves it off", async ({ page }) => {
    await page.addInitScript(`
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ["qr_code"]; }
        async detect() { return []; }
      };
      navigator.mediaDevices.getUserMedia = async () => {
        await new Promise((r) => setTimeout(r, 800));
        const c = document.createElement("canvas"); c.width = 64; c.height = 64; c.getContext("2d").fillRect(0, 0, 64, 64);
        window.__lastStream = c.captureStream(5);
        return window.__lastStream;
      };
    `);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await page.getByRole("button", { name: "Arrêter la caméra" }).click();
    await page.waitForFunction("window.__lastStream !== undefined");
    await expect(page.getByRole("button", { name: "Scanner avec la caméra" })).toBeVisible();
    expect(await page.evaluate("window.__lastStream.getTracks().every((t) => t.readyState === 'ended')")).toBe(true);
    await expect(page.locator("video")).toBeHidden();
  });

  /** A "camera" filming a real printed QR code: a canvas stream showing the image, in a browser without BarcodeDetector (like Safari on iPhone). */
  async function filmQr(page: Page, text: string) {
    const image = await QRCode.toDataURL(text, { margin: 4, width: 360 });
    await page.addInitScript(`
      delete window.BarcodeDetector;
      navigator.mediaDevices.getUserMedia = async () => {
        const img = new Image();
        img.src = ${JSON.stringify(image)};
        await img.decode();
        const c = document.createElement("canvas"); c.width = 640; c.height = 480;
        const g = c.getContext("2d");
        const draw = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, 640, 480); g.drawImage(img, 140, 60); };
        draw(); setInterval(draw, 100);
        window.__lastStream = c.captureStream(10);
        return window.__lastStream;
      };
    `);
  }

  test("without native QR detection (Safari on iPhone), the page still reads a real label and opens it in store mode", async ({ page, baseURL }) => {
    await filmQr(page, `${baseURL}/q/${code}`);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await expect(page).toHaveURL(`/products/${FRIDGE.slug}?mode=store&qr=${code}`, { timeout: 15_000 });
    await expect(banner(page)).toBeVisible();
  });

  test("without native QR detection, an unrelated QR code is explained, and stopping releases the camera", async ({ page }) => {
    await filmQr(page, "WIFI:S:boutique;T:WPA;P:x;;");
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    await expect(page.locator("#contenu").getByRole("status")).toContainText("n'est pas une étiquette Boncoin", { timeout: 15_000 });
    await page.getByRole("button", { name: "Arrêter la caméra" }).click();
    expect(await page.evaluate("window.__lastStream.getTracks().every((t) => t.readyState === 'ended')")).toBe(true);
  });

  test("leaving the page releases a running camera and says so; a camera still starting is not cut short", async ({ page }) => {
    await page.addInitScript(`
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ["qr_code"]; }
        async detect() { return []; }
      };
      navigator.mediaDevices.getUserMedia = async () => {
        await new Promise((r) => setTimeout(r, 600));
        const c = document.createElement("canvas"); c.width = 64; c.height = 64; c.getContext("2d").fillRect(0, 0, 64, 64);
        window.__lastStream = c.captureStream(5);
        return window.__lastStream;
      };
      window.__hide = () => {
        Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
        Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
      };
    `);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    // Hidden while the camera is starting (permission prompt, app switch): the start goes on.
    await page.evaluate("window.__hide()");
    await expect(page.getByRole("button", { name: "Arrêter la caméra" })).toBeVisible();
    await expect(page.locator("#contenu").getByRole("status")).toContainText("Visez le QR code");
    // Hidden while scanning: the camera is released, and the page says how to resume.
    await page.evaluate("window.__hide()");
    await expect(page.locator("#contenu").getByRole("status")).toContainText("Caméra arrêtée en quittant la page");
    expect(await page.evaluate("window.__lastStream.getTracks().every((t) => t.readyState === 'ended')")).toBe(true);
    await expect(page.getByRole("button", { name: "Scanner avec la caméra" })).toBeVisible();
  });

  test("phones: starting the camera brings the preview to the middle of the screen", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "Phone layout");
    await page.addInitScript(`
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ["qr_code"]; }
        async detect() { return []; }
      };
      navigator.mediaDevices.getUserMedia = async () => {
        await new Promise((r) => setTimeout(r, 1500)); // the permission prompt
        const c = document.createElement("canvas"); c.width = 64; c.height = 64; c.getContext("2d").fillRect(0, 0, 64, 64);
        return c.captureStream(5);
      };
    `);
    await page.goto("/scanner");
    await hydrated(page, "Scanner avec la caméra");
    expect(await page.evaluate("scrollY")).toBe(0);
    await page.getByRole("button", { name: "Scanner avec la caméra" }).click();
    // Already in view while the camera is still starting, clear of the sticky header and the bottom bar.
    const frame = page.locator("video").locator("..");
    await expect
      .poll(async () => {
        const box = (await frame.boundingBox())!;
        const header = (await page.locator("header").first().boundingBox())!;
        const bar = (await page.getByRole("navigation", { name: "Navigation principale" }).boundingBox())!;
        return box.y >= header.y + header.height && box.y + box.height <= bar.y;
      })
      .toBe(true);
    await expect(page.getByRole("button", { name: "Arrêter la caméra" })).toBeVisible();
  });

  test("a browser without any camera API gets the phone camera and typing alternatives", async ({ page }) => {
    await page.addInitScript(`delete window.BarcodeDetector; Object.defineProperty(navigator, "mediaDevices", { value: undefined });`);
    await page.goto("/scanner");
    await expect(page.getByText("Ce navigateur ne donne pas accès à la caméra")).toBeVisible();
    await expect(page.getByRole("button", { name: "Scanner avec la caméra" })).toHaveCount(0);
  });
});

test.describe("demander un vendeur", () => {
  let address = 0;
  test.beforeEach(async ({ context }) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${((process.pid * 13 + ++address * 17) % 250) + 1}` });
  });

  test("is offered in store mode only", async ({ page }) => {
    await page.goto(`/products/${FRIDGE.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: FRIDGE.title })).toBeVisible();
    await expect(page.getByRole("button", { name: "Demander un vendeur" })).toHaveCount(0);
  });

  test("an explicit demo confirmation, one queued request, no duplicate", async ({ page, context }) => {
    await page.goto(`/q/${code}`);
    await hydrated(page, "Demander un vendeur");
    await page.getByRole("button", { name: "Demander un vendeur" }).click();
    const dialog = page.getByRole("dialog", { name: "Demander un vendeur" });
    await expect(dialog).toContainText(FRIDGE.title);
    await expect(dialog).toContainText("Aucun vendeur n'est réellement prévenu");
    const { violations } = await new AxeBuilder({ page }).include("#assistance-dialog").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.filter((v) => v.impact !== "minor").map((v) => v.id)).toEqual([]);

    // Cancelling sends nothing.
    await dialog.getByRole("button", { name: "Annuler" }).click();
    await expect(dialog).toBeHidden();
    const sid = (await context.cookies()).find((c) => c.name === "bc_sid")!.value;
    expect(await assistanceFor(sid)).toHaveLength(0);

    await page.getByRole("button", { name: "Demander un vendeur" }).click();
    await dialog.getByRole("button", { name: "Envoyer la demande" }).click();
    const status = page.getByRole("status").filter({ hasText: "file de démonstration" });
    await expect(status).toContainText("Demande ajoutée à");
    await expect(status).toContainText("Aucun vendeur n'est réellement prévenu");
    await expect(dialog).toBeHidden();

    // Asking again for the same product: told it is already queued, nothing duplicated.
    await page.getByRole("button", { name: "Demander un vendeur" }).click();
    await dialog.getByRole("button", { name: "Envoyer la demande" }).click();
    await expect(page.getByRole("status").filter({ hasText: "déjà dans la file" })).toBeVisible();
    const rows = await assistanceFor(sid);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ productId: "p_bc0034", status: "OPEN" });
    expect(await assistanceEventsFor(sid)).toBe(1);
  });
});

