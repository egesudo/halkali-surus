import { expect, test, type Page } from "@playwright/test";
const ac = async (p: Page, q = "?debug&kalite=dusuk") => { await p.goto("/" + q); await expect(p.getByText("km/s")).toBeVisible({ timeout: 80_000 }); };
test("sayfa hatasiz acilir, dis istek yok, indirme siniri tutulur", async ({ page }, bilgi) => {
  const hata: string[] = [], dis: string[] = []; let boyut = 0; const isler: Promise<void>[] = [];
  page.on("pageerror", (e) => hata.push(e.message)); page.on("console", (m) => { if (m.type() === "error") hata.push(m.text()); });
  page.on("request", (r) => { if (!/^(http:\/\/localhost:4173|blob:|data:)/.test(r.url())) dis.push(r.url()); });
  page.on("requestfinished", (r) => { isler.push(r.sizes().then((s) => { boyut += s.responseBodySize; }).catch(() => {})); });
  await ac(page, bilgi.project.name === "telefon" ? "?debug" : "?debug&kalite=yuksek"); await Promise.all(isler);
  expect(await page.evaluate(() => (window as unknown as { __oyun: { dongu(): number } }).__oyun.dongu())).toBe(1);
  expect(hata).toEqual([]); expect(dis).toEqual([]); console.log(bilgi.project.name, (boyut / 1e6).toFixed(1), "MB", await page.getByText("kare/sn").textContent());
  const [cagri, ucgen] = await page.evaluate(() => { const r = (window as unknown as { __oyun: { r: { info: { render: { calls: number; triangles: number } } } } }).__oyun.r.info.render; return [r.calls, r.triangles]; });
  if (bilgi.project.name === "telefon") { expect(cagri).toBeLessThan(330); expect(ucgen).toBeLessThan(900_000); }
  expect(boyut).toBeLessThan(bilgi.project.name === "telefon" ? 15e6 : 30e6); expect(boyut).toBeGreaterThan(1e6);
  await expect(page.getByRole("link", { name: "© OpenStreetMap katkıcıları" })).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  await page.getByRole("button", { name: "Emeği geçenler" }).click(); await expect(page.getByText("CC BY 4.0")).toBeVisible();
});
test("inmeyen doku oyunu durdurmaz, sonradan gelir", async ({ page }) => {
  let n = 0; await page.route("**/doku/*/asfalt/renk.webp", (r) => (n++ < 2 ? r.fulfill({ status: 503 }) : r.continue())); await ac(page); await expect.poll(() => n, { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
});
test("harita gelmezse aciklama yazar", async ({ page }) => { await page.route("**/harita/temel.json", (r) => r.fulfill({ status: 503 })); await page.goto("/"); await expect(page.getByText("Harita açılamadı. Bağlantını kontrol edip sayfayı yenile.")).toBeVisible(); });
test("camdaki gunes parlamasi ekrani karartmaz", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon"); await ac(page, "?debug&kalite=yuksek");
  const orta = await page.evaluate(async () => { const o = (window as unknown as { __oyun: { k: import("three").PerspectiveCamera; r: import("three").WebGLRenderer; ciz(): void; serbest: boolean } }).__oyun; o.serbest = true; o.k.position.set(-430, 28, -430); o.k.lookAt(-450, 5, -500); o.k.updateMatrixWorld(); o.ciz(); const g = o.r.getContext(), p = new Uint8Array(4 * 400), w = g.drawingBufferWidth, h = g.drawingBufferHeight; let t = 0; for (const y of [0.3, 0.5, 0.7]) { g.readPixels((w - 400) >> 1, Math.floor(h * y), 400, 1, g.RGBA, g.UNSIGNED_BYTE, p); t += p.reduce((a, b) => a + b, 0) / p.length; } return t / 3; });
  expect(orta).toBeGreaterThan(90);
});
