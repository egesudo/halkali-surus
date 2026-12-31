import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
// Aksilikler: baglam kopmasi, kapali depo, gec gelen harita, yuksek yol.
interface O {
  r: import("three").WebGLRenderer;
  oy: { konum: { x: number; y: number; z: number }; arac: object | null; degis(): string | undefined };
  girdi: { olay(o: string): void };
  git(x: number, z: number): void;
  ilerlet(sn: number): void;
  insanlar(): unknown;
  cevre: { hazir(x: number, z: number): boolean; akit(x: number, z: number, ms?: number): void };
}
const o = <T>(p: Page, f: (o: O) => T) => p.evaluate(`(${f.toString()})(window.__oyun)`) as Promise<T>,
  hazir = (p: Page) => expect(p.getByText("km/s")).toBeVisible({ timeout: 80_000 }),
  dur = (p: Page) => o(p, (q) => q.r.setAnimationLoop(null));
test.beforeEach(({}, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
});

test("kopan ekran baglami oyunu kaldigi yerden yeniden kurar", async ({ page }) => {
  await page.goto("/?debug&trafiksiz&kalite=dusuk");
  await hazir(page);
  await dur(page);
  await o(page, (q) => {
    q.git(300, 300);
    (window as unknown as { eski: unknown }).eski = q;
  });
  const a = await o(page, (q) => ({ x: q.oy.konum.x, z: q.oy.konum.z }));
  await o(page, (q) => q.r.forceContextLoss());
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const w = window as unknown as { eski: unknown; __oyun: unknown };
          return w.eski !== w.__oyun;
        }),
      { timeout: 60_000 },
    )
    .toBe(true);
  await hazir(page);
  const b = await o(page, (q) => ({ x: q.oy.konum.x, z: q.oy.konum.z }));
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(15);
});
test("depo kapaliyken kalite secimi yine gecerlidir", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("kapali");
      },
    });
  });
  await page.goto("/?debug&trafiksiz");
  await hazir(page);
  await dur(page);
  await page.getByRole("button", { name: "Ayarlar" }).first().click();
  await page.getByRole("radio", { name: "Düşük" }).check();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await hazir(page);
  await dur(page);
  await page.getByRole("button", { name: "Ayarlar" }).first().click();
  await expect(page.getByRole("radio", { name: "Düşük" })).toBeChecked();
});
test("harita gec gelirse sonradan belirir", async ({ page }) => {
  let birak = () => {};
  const kapi = new Promise<void>((c) => (birak = c));
  await page.route("**/harita/kroki.json", async (r) => {
    await kapi;
    await r.continue();
  });
  await page.goto("/?trafiksiz&kalite=dusuk");
  await hazir(page);
  await page.keyboard.press("KeyN");
  await page.waitForTimeout(400);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  birak();
  await expect(page.getByRole("button", { name: "Haritayı aç" })).toBeVisible({ timeout: 20_000 });
});
test("kopruye gidilir, yola donulur ve orada inilir: hep koprunun ustunde", async ({ page }) => {
  const ag = JSON.parse(readFileSync("public/harita/trafik.json", "utf8")) as { s: { p: number[]; y?: number[] }[] },
    l = ag.s.flatMap((h) => (h.y ?? []).map((y, i) => [h.p[i * 2] / 10, h.p[i * 2 + 1] / 10, y / 10])).filter((q) => q[2] > 4.7),
    yerler = [0, 0.5, 0.95].map((t) => l[Math.floor(t * l.length)]);
  await page.goto("/?debug&trafiksiz&kalite=dusuk");
  await hazir(page);
  await dur(page);
  await page.waitForTimeout(1500);
  const otur = () =>
      expect
        .poll(
          () =>
            o(page, (q) => {
              const k = q.oy.konum;
              for (let i = 0; i < 12; i++) q.cevre.akit(k.x, k.z, 5);
              return q.cevre.hazir(k.x, k.z);
            }),
          { timeout: 30_000 },
        )
        .toBe(true),
    kot = () => o(page, (q) => q.oy.konum.y);
  for (const [x, z, y] of yerler) {
    await page.evaluate(([a, b]) => (window as unknown as { __oyun: O }).__oyun.git(a, b), [x, z]);
    await otur();
    await o(page, (q) => q.ilerlet(1));
    expect(Math.abs((await kot()) - y)).toBeLessThan(1.2);
    await o(page, (q) => {
      q.girdi.olay("duzelt");
      q.ilerlet(1);
    });
    expect(Math.abs((await kot()) - y)).toBeLessThan(1.5);
    expect(await o(page, (q) => q.oy.degis())).toBeFalsy();
    await o(page, (q) => q.ilerlet(0.5));
    expect(Math.abs((await kot()) - y)).toBeLessThan(1.8);
    await o(page, (q) => {
      q.girdi.olay("duzelt");
      q.ilerlet(1);
    });
    expect(Math.abs((await kot()) - y)).toBeLessThan(2);
    await page.evaluate(([a, b]) => (window as unknown as { __oyun: O }).__oyun.git(a, b), [x, z]);
    await o(page, (q) => q.ilerlet(1));
    expect(Math.abs((await kot()) - y)).toBeLessThan(1.2);
    if (!(await o(page, (q) => !!q.oy.arac))) {
      await o(page, (q) => q.oy.degis());
      if (!(await o(page, (q) => !!q.oy.arac))) return;
    }
  }
});
