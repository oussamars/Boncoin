import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type BrowserContext, type Page } from "@playwright/test";
import "dotenv/config";
import { demoQrCode } from "../../src/lib/qr/demo-codes";
import { eventColumns, eventsForSession } from "./db";

const expect = baseExpect.configure({ timeout: 10_000 });
const MIRROR = { id: "p_bc0002", slug: "miroir-sur-pied-160" };
const SUN = { id: "p_bc0003", slug: "miroir-soleil-rotin-60" };

async function sessionId(context: BrowserContext) {
  return (await context.cookies()).find((c) => c.name === "bc_sid")?.value;
}

/** Events of this browser's session, once the beacons have arrived. */
async function eventsOf(context: BrowserContext, count: number) {
  let rows: Awaited<ReturnType<typeof eventsForSession>> = [];
  await expect
    .poll(async () => {
      const sid = await sessionId(context);
      rows = sid ? await eventsForSession(sid) : [];
      return rows.length;
    })
    .toBe(count);
  return rows.map((r) => ({ type: r.type, mode: r.mode, productId: r.productId, meta: r.meta }));
}

test("online visit: one view per product and 30 minutes, add to cart, comparison; anonymous session only", async ({ page, context }) => {
  await page.goto(`/products/${MIRROR.slug}`);
  expect(await eventsOf(context, 1)).toEqual([{ type: "PRODUCT_VIEW", mode: "ONLINE", productId: MIRROR.id, meta: null }]);
  const cookie = (await context.cookies()).find((c) => c.name === "bc_sid")!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.value).toMatch(/^[0-9a-f-]{36}$/);

  // Seen again in the same session: still one view.
  await page.reload();
  await page.locator("main").getByRole("button", { name: "Ajouter au panier" }).click();
  await eventsOf(context, 2);
  await page.goto(`/compare?ids=${MIRROR.id},${SUN.id}`);
  const rows = await eventsOf(context, 4);
  expect(rows.map((r) => `${r.type} ${r.productId}`).sort()).toEqual(
    [`ADD_TO_CART ${MIRROR.id}`, `COMPARE ${MIRROR.id}`, `COMPARE ${SUN.id}`, `PRODUCT_VIEW ${MIRROR.id}`].sort(),
  );
  // Nothing in the table can identify a person.
  expect(await eventColumns()).toEqual(["createdAt", "id", "meta", "mode", "productId", "qrId", "sessionId", "type"]);
});

test("a stray store cookie does not count a visit as in store", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "bc_store", value: "magasin-inconnu", url: baseURL! }]);
  await page.goto(`/products/${MIRROR.slug}`);
  expect((await eventsOf(context, 1))[0].mode).toBe("ONLINE");
});

test("a scanned visit is counted in store mode, in the same session as the scan", async ({ page, context }) => {
  await page.goto(`/q/${demoQrCode("BC-0034")}`);
  await expect(page.getByRole("region", { name: "Mode magasin" })).toBeVisible();
  const rows = await eventsOf(context, 2);
  expect(rows.map((r) => `${r.type} ${r.mode}`).sort()).toEqual(["PRODUCT_VIEW STORE", "QR_SCAN STORE"]);
});

test("the events endpoint accepts only known actions on products on sale", async ({ request }) => {
  const post = (data: unknown) => request.post("/api/events", { data });
  expect((await post({ type: "QR_SCAN", productIds: [MIRROR.id] })).status()).toBe(400); // scans are recorded by the server only
  expect((await post({ type: "PRODUCT_VIEW", productIds: [] })).status()).toBe(400);
  expect((await post({ type: "PRODUCT_VIEW", productIds: ["'; drop table"] })).status()).toBe(400);
  expect((await post({ type: "PRODUCT_VIEW", productIds: ["a", "b", "c", "d", "e"] })).status()).toBe(400);
  // Other sites cannot count views: plain-text bodies (no CORS preflight) and cross-site requests are refused.
  expect((await request.post("/api/events", { headers: { "content-type": "text/plain" }, data: JSON.stringify({ type: "PRODUCT_VIEW", productIds: [MIRROR.id] }) })).status()).toBe(415);
  expect((await request.post("/api/events", { headers: { "sec-fetch-site": "cross-site" }, data: { type: "PRODUCT_VIEW", productIds: [MIRROR.id] } })).status()).toBe(403);
  const unknown = await post({ type: "PRODUCT_VIEW", productIds: ["p_inexistant"] });
  expect(unknown.status()).toBe(204);
  const sid = unknown.headers()["set-cookie"]?.match(/bc_sid=([^;]+)/)?.[1];
  expect(await eventsForSession(sid!)).toEqual([]);
});

test.describe("dashboard", () => {
  const PASSWORD = process.env.ADMIN_PASSWORD ?? "";
  test.skip(PASSWORD.length < 12, "ADMIN_PASSWORD must be set in .env and seeded.");

  async function signIn(page: Page) {
    await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.18.0.${(process.pid % 200) + Math.floor(Math.random() * 50) + 1}` });
    await page.goto("/admin/analytics");
    await page.getByLabel("Adresse e-mail").fill((process.env.ADMIN_EMAIL || "admin@demo.local").toLowerCase());
    await page.getByLabel("Mot de passe").fill(PASSWORD);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/admin\/analytics$/);
  }

  test("shows real counts, events apart from sessions, by period", async ({ page }) => {
    // Something to count, from a fresh session.
    await page.goto(`/products/${SUN.slug}`);
    await eventsOf(page.context(), 1);
    await signIn(page);
    await expect(page.getByRole("heading", { level: 1, name: "Statistiques" })).toBeVisible();
    await expect(page.getByRole("link", { name: "7 jours" })).toHaveAttribute("aria-current", "page");
    const views = page.getByRole("listitem").filter({ hasText: "Fiches produit vues" });
    // Counts use French grouping past 999 ("1 076", with a narrow no-break space).
    const count = String.raw`\d{1,3}(?:[\s\u202f\u00a0]\d{3})*`;
    await expect(views).toContainText(new RegExp(`${count} sessions?`));
    await expect(views).toContainText(new RegExp(`En ligne ${count} · En magasin ${count}`));
    await expect(page.getByRole("table").first()).toContainText("Miroir soleil en rotin");
    await page.getByRole("link", { name: "24 heures" }).click();
    await expect(page).toHaveURL(/periode=24h/);
    await expect(page.getByRole("link", { name: "24 heures" })).toHaveAttribute("aria-current", "page");

    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.filter((v) => v.impact !== "minor").map((v) => v.id)).toEqual([]);

    // The reset needs an explicit confirmation (the deletion itself is not run here: other tests read events in parallel).
    await page.getByRole("button", { name: "Remettre les compteurs à zéro" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Cochez la case" })).toBeVisible();
  });

  test("is not reachable without a session", async ({ request }) => {
    const res = await request.get("/admin/analytics", { maxRedirects: 0 });
    expect(res.status()).toBe(307);
  });
});
