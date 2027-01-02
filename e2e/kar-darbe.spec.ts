import { expect, test } from "@playwright/test";
// Karda iz kalir, yazin iz sistemi kapali durur; duvara vuran aractan parca kopar, R tamir eder.
/* eslint-disable @typescript-eslint/no-explicit-any */
const ac = async (page: any, sorgu: string) => {
  const hata: string[] = [];
  page.on("pageerror", (e: Error) => hata.push(e.message));
  page.on("console", (m: any) => m.type() === "error" && hata.push(m.text()));
  await page.goto(`/?debug&kalite=yuksek&saat=11${sorgu}`);
  await page.waitForFunction(
    () => {
      const o = (window as any).__oyun;
      return !!o?.trafik() && !!o.cizer() && !!o.insanlar();
    },
    null,
    { timeout: 90_000 },
  );
  await page.evaluate(async () => {
    const o = (window as any).__oyun,
      [x, z] = [672, -1000];
    o.r.setAnimationLoop(null);
    o.git(x, z);
    const t = performance.now();
    while (performance.now() - t < 20_000 && !o.cevre.tamam(x, z)) {
      o.cevre.akit(x, z, 40);
      await new Promise((r) => setTimeout(r, 4));
    }
  });
  return hata;
};
test("karda teker izi kalir ve izde tutus artar; yazin iz sistemi kapalidir", async ({ page }) => {
  test.setTimeout(150_000);
  const hata = await ac(page, "&mevsim=kis&hava=karli");
  const kar = () => page.evaluate(() => void Object.assign((window as any).__oyun.hava, { ortu: 1, kar: 0, buz: 0 }));
  await kar();
  await page.keyboard.down("KeyW");
  const s = await page.evaluate(() => {
    const o = (window as any).__oyun,
      a = o.arac,
      e = o.b.ezik,
      tutus: number[][] = [];
    for (let i = 0; i < 14; i++) {
      Object.assign(o.hava, { ortu: 1, kar: 0, buz: 0 });
      o.ilerlet(0.25);
      if (i > 8) tutus.push(a.tekerler.map((t: any) => t.tutus));
    }
    const y = a.yon,
      geri = (u: number, w: number) =>
        e.oku(a.konum.x - Math.sin(y) * u + Math.cos(y) * w, a.konum.z - Math.cos(y) * u - Math.sin(y) * w);
    o.r.info.reset();
    o.ciz();
    return { iz: [geri(4, 0.79), geri(4, -0.79)], tutus, cizim: o.r.info.render.calls, hiz: a.hizKmh };
  });
  await page.keyboard.up("KeyW");
  expect(s.hiz).toBeGreaterThan(8);
  expect(Math.min(...s.iz)).toBeGreaterThan(0.9);
  const ort = (k: number[]) => s.tutus.reduce((t, q) => t + k.reduce((a, i) => a + q[i], 0) / k.length, 0) / s.tutus.length;
  // Arka tekerler on tekerlerin actigi izde doner
  expect(ort([2, 3])).toBeGreaterThan(ort([0, 1]) + 0.05);
  expect(s.cizim).toBeLessThan(700);
  // Kar eriyince sistem birakilir
  const kapali = await page.evaluate(() => {
    const o = (window as any).__oyun;
    o.hava.ortu = 0;
    o.ilerlet(0.1);
    return [o.b.ezik.acik, o.b.ezik.n];
  });
  expect(kapali).toEqual([false, 0]);
  expect(hata).toEqual([]);
});
test("duvara ust uste vuran aractan parca kopar, parcalar kalkar, R aracini onarir", async ({ page }) => {
  test.setTimeout(150_000);
  const hata = await ac(page, "&mevsim=yaz&hava=acik");
  const s = await page.evaluate(() => {
    const o = (window as any).__oyun,
      a = o.arac,
      kopan: string[] = [];
    o.b.olaylar.dinle("parcaKoptu", (q: any) => kopan.push(q.parca));
    for (let i = 0; i < 3; i++) {
      const d = o.fizik.kutu(a.konum.x + Math.sin(a.yon) * 5, a.konum.y + 0.6, a.konum.z + Math.cos(a.yon) * 5, 1, 1.6, 1);
      o.ilerlet(0.02);
      a.hizVer(11);
      o.ilerlet(0.5);
      o.fizik.sil(d);
    }
    o.ciz();
    return { kopan, maske: o.oy.kimlik.hasar.kopan, ezik: o.b.ezik.acik, cizim: o.r.info.render.calls };
  });
  expect(s.kopan).toContain("onTampon");
  expect(s.kopan).toContain("kaput");
  expect(s.maske & 0b101).toBe(0b101);
  expect(s.ezik).toBe(false);
  await page.keyboard.press("KeyR");
  const son = await page.evaluate(() => {
    const o = (window as any).__oyun;
    o.ilerlet(1);
    o.ciz();
    return [o.oy.kimlik.hasar.kopan, o.oy.kimlik.hasar.izler.length];
  });
  expect(son).toEqual([0, 0]);
  expect(hata).toEqual([]);
});
