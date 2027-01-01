import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { izdusur } from "../src/ortak/geo";
// Oyun, OSM paketindeki ignede baslar: 1. Karadut Sokagi. Haritanin kaynagi hep gorunur.
/* eslint-disable @typescript-eslint/no-explicit-any */
test.use({ viewport: { width: 960, height: 600 } });
test("oyun ignenin oldugu sokakta, yolun ustunde baslar", async ({ page }) => {
  test.skip(test.info().project.name === "telefon");
  const hata: string[] = [],
    [boylam, enlem] = JSON.parse(readFileSync("veri/osm/map_anchor.geojson", "utf8")).features[0].geometry
      .coordinates as number[],
    igne = izdusur(enlem, boylam);
  page.on("pageerror", (e) => hata.push(e.message));
  page.on("console", (m) => m.type() === "error" && hata.push(m.text()));
  await page.goto("/?debug&kalite=dusuk&mevsim=ilkbahar&hava=acik&saat=11&trafiksiz");
  await page.waitForFunction(() => (window as any).__oyun?.b.rehber.dizin.length > 0, null, { timeout: 120_000 });
  const d = await page.evaluate(() => {
    const o = (window as any).__oyun,
      { x, z } = o.oy.konum;
    o.r.setAnimationLoop(null);
    o.ilerlet(1);
    return { x, z, sokak: o.cevre.sokakAdi(x, z), dusme: Math.abs(o.oy.konum.y - o.cevre.yukseklik(o.oy.konum.x, o.oy.konum.z)) };
  });
  expect(Math.hypot(d.x - igne[0], d.z - igne[1])).toBeLessThan(6);
  expect(d.sokak).toBe("1. Karadut Sokağı");
  expect(d.dusme).toBeLessThan(2);
  await expect(page.getByRole("link", { name: "© OpenStreetMap katkıcıları", exact: true })).toBeVisible();
  expect(hata).toEqual([]);
});
