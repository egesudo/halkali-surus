import { expect, test } from "@playwright/test";
// Oyuncu el kaldirir, taksi durur, biner, gider ve iner.
test("taksiye el kaldirilir, binilir, inilir", async ({ page }) => {
  test.skip(test.info().project.name === "telefon");
  test.setTimeout(240_000);
  const hata: string[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  await page.goto("/?debug&kalite=dusuk&hava=acik&saat=11");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = () => (window as any).__oyun;
  await page.waitForFunction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    () => ((o) => o?.b?.trafik && o.b.cizer && o.b.kisi)((window as any).__oyun),
    null,
    { timeout: 120_000 },
  );
  const sonuc = await page.evaluate(async (w) => {
    const o = (0, eval)(`(${w})`)(),
      t = o.b.trafik.t,
      G = [1214, -890];
    o.r.setAnimationLoop(null);
    o.git(...G);
    for (let i = 0; i < 220; i++) {
      o.ilerlet(0.02);
      await new Promise((r) => setTimeout(r, 6));
    }
    if (o.oy.arac) o.girdi.olay("bin");
    o.ilerlet(0.1);
    t.sayi = 0;
    const p = { x: 0, y: 0, z: 0 };
    for (const i of t.yakinSeritler(...G)) {
      const h = t.serit[i];
      if (h.boy < 60 || t.ag.s[i].s > 3) continue;
      for (let u = 40; u < h.boy - 12; u += 4)
        for (const w of [3, 4]) {
          h.yer(u, p);
          const f = h.yon(u),
            x = p.x - Math.cos(f) * w,
            z = p.z + Math.sin(f) * w;
          if (o.cevre.asfaltta(x, z) || !o.oy.bosMu(x, z, o.cevre.yukseklik(x, z))) continue;
          o.oy.yuruyen.yerlestir(new o.THREE.Vector3(x, o.cevre.yukseklik(x, z) + 0.1, z));
          o.ilerlet(0.1);
          const a = t.koy("taksi", i, u - 22, 6);
          if (!a) continue;
          a.tut = true;
          for (let k = 0; k < 12; k++) o.ilerlet(0.02);
          const iz = [o.b.yolculuk.oneri()];
          o.girdi.olay("bin");
          for (let k = 0; k < 900 && o.b.yolculuk.yakinda !== a; k++) o.ilerlet(0.02);
          iz.push(o.b.yolculuk.oneri());
          o.girdi.olay("bin");
          for (let k = 0; k < 150; k++) o.ilerlet(0.02);
          const gitti = Math.hypot(o.oy.konum.x - x, o.oy.konum.z - z);
          iz.push(o.b.yolculuk.icinde);
          o.girdi.olay("bin");
          for (let k = 0; k < 4000 && o.b.yolculuk.oneri() !== "İn"; k++) o.ilerlet(0.02);
          o.girdi.olay("bin");
          for (let k = 0; k < 20; k++) o.ilerlet(0.02);
          const k = o.oy.konum;
          return { iz, gitti, icinde: o.b.yolculuk.icinde, kot: k.y - o.cevre.yukseklik(k.x, k.z), kisi: o.b.kisi.grup.visible };
        }
    }
    return null;
  }, w.toString());
  expect(sonuc?.iz).toEqual(["El kaldır: Taksi", "Taksiye bin", true]);
  expect(sonuc!.gitti).toBeGreaterThan(4);
  expect(sonuc!.icinde).toBe(false);
  expect(Math.abs(sonuc!.kot)).toBeLessThan(0.4);
  expect(hata).toEqual([]);
});
