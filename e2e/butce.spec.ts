import { expect, test } from "@playwright/test";
// On yerde masaustu butcesi; kopru, gece ve yagmur bir aradayken goruntu saglam.
interface O {
  git(x: number, z: number): void;
  ilerlet(sn: number): void;
  kare(): void;
  trafik(): unknown;
  insanlar(): unknown;
  oy: { konum: import("three").Vector3; arac?: { hizKmh: number } };
  girdi: { dokun(g: object): void; birak(): void };
  cevre: {
    arazi: { oku(x: number, z: number): number; egim(x: number, z: number): [number, number] };
    hazir(x: number, z: number): boolean;
    akit(x: number, z: number, ms?: number): void;
    isler: unknown[];
    yolda: Map<string, number>;
  };
  r: import("three").WebGLRenderer;
}
interface IcMekan {
  THREE: typeof import("three");
  girdi: { olay(ad: string): void };
  oy: { yuruyen?: { yerlestir(v: import("three").Vector3): void } };
  b: {
    cevre: { etkiYerleri(x: number, z: number, r: number): { x: number; y: number; z: number; tur: string; oda?: string }[] };
  };
}
const YERLER: [string, number, number][] = [
  ["Yunus Emre Caddesi", -447, -452],
  ["Kent Meydani", -120, -1165],
  ["Halkali Meydan", 672, -1000],
  ["Merkez Parki", 607, -1149],
  ["Karadut guney", 1303, -839],
  ["Karadut orta", 1392, -1027],
  ["Karadut kuzey", 1415, -1168],
  ["orta", 300, 300],
  ["bati", -900, 200],
  ["en dik sokak", -600, -1095],
  ["istasyon", -1130, 560],
];
const git = async (x: number, z: number) => {
  const o = (window as unknown as { __oyun: O }).__oyun;
  o.r.setAnimationLoop(null);
  o.git(x, z);
  const t = performance.now();
  let n = 0;
  while (performance.now() - t < 9000 && n < 12) {
    o.cevre.akit(x, z, 40);
    await new Promise((r) => setTimeout(r, 5));
    n = o.cevre.isler.length || [...o.cevre.yolda.values()].some((v) => v > 0) ? 0 : n + 1;
  }
  o.ilerlet(1.5);
  for (let i = 0; i < 3; i++) o.kare();
  return [o.r.info.render.calls, o.r.info.render.triangles, o.oy.konum.y] as const;
};
const ac = async (page: import("@playwright/test").Page, ek: string) => {
  await page.goto(`/?debug&mevsim=yaz${ek}`);
  await page.waitForFunction(
    () => {
      const o = (window as unknown as { __oyun?: O }).__oyun;
      return !!o?.trafik() && !!o.insanlar();
    },
    null,
    { timeout: 80_000 },
  );
};
const SINIR = { cagri: 700, ucgen: 4_000_000 };
// Yarisi gunduz, yarisi yagmurlu gece; yazilimla cizen sunucuda sureye sigsin diye dort parca
for (const parca of [0, 1, 2, 3])
  test(`masaustu butcesi ${parca + 1}/4`, async ({ page }, bilgi) => {
    test.skip(bilgi.project.name === "telefon");
    await ac(page, "&kalite=yuksek" + (parca % 2 ? "&saat=21.5&hava=yagmurlu" : "&saat=11&hava=acik"));
    for (const [ad, x, z] of YERLER.filter((_, i) => i % 4 === parca)) {
      const [cagri, ucgen, y] = (await page.evaluate(`(${git.toString()})(${x},${z})`)) as [number, number, number];
      console.log(ad, cagri, ucgen, y);
      expect(cagri, ad).toBeLessThan(SINIR.cagri);
      expect(ucgen, ad).toBeLessThan(SINIR.ucgen);
    }
  });
test("ic mekanlar butceye sigar", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "&kalite=yuksek&saat=20&hava=acik");
  for (const [ad, x, z] of [
    ["pastane", 1371, -978],
    ["cay ocagi", 757, -1091],
  ] as const) {
    await page.evaluate(`(${git.toString()})(${x},${z})`);
    const [cagri, ucgen, oda] = await page.evaluate(
      ([x, z]) => {
        const o = (window as unknown as { __oyun: O & IcMekan }).__oyun,
          y = o.b.cevre.etkiYerleri(x, z, 12).find((k) => k.oda && k.tur === "otur")!;
        if (o.oy.arac) o.girdi.olay("bin");
        o.ilerlet(0.2);
        o.oy.yuruyen!.yerlestir(new o.THREE.Vector3(y.x, y.y + 0.05, y.z));
        o.ilerlet(0.5);
        for (let i = 0; i < 3; i++) o.kare();
        return [o.r.info.render.calls, o.r.info.render.triangles, y.oda!] as const;
      },
      [x, z] as const,
    );
    console.log("ic", ad, cagri, ucgen, oda);
    expect(cagri, ad).toBeGreaterThan(20);
    expect(cagri, ad).toBeLessThan(SINIR.cagri);
    expect(ucgen, ad).toBeLessThan(SINIR.ucgen);
  }
});
test("en yogun ayar da butceye sigar", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await page.addInitScript(() => localStorage.setItem("halkali-ayar", JSON.stringify({ kalite: "yuksek", yogunluk: "yogun" })));
  await ac(page, "&kalite=yuksek&saat=18&hava=acik");
  for (const [ad, x, z] of YERLER.filter(([ad]) => ad === "bati" || ad === "Karadut orta")) {
    const [cagri, ucgen] = (await page.evaluate(`(${git.toString()})(${x},${z})`)) as [number, number, number];
    console.log("yogun", ad, cagri, ucgen);
    expect(cagri, ad).toBeLessThan(SINIR.cagri);
    expect(ucgen, ad).toBeLessThan(SINIR.ucgen);
  }
});
test("dik sokakta surus: arac yola basar, birakilinca durur", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "&kalite=dusuk&saat=11&hava=acik");
  await page.evaluate(`(${git.toString()})(-600,-1095)`);
  const s = await page.evaluate(() => {
    const o = (window as unknown as { __oyun: O }).__oyun,
      fark = () => o.oy.konum.y - o.cevre.arazi.oku(o.oy.konum.x, o.oy.konum.z),
      bas = o.oy.konum.clone();
    let en = 0;
    o.girdi.dokun({ gaz: 1 });
    for (let i = 0; i < 12; i++) {
      o.ilerlet(0.25);
      en = Math.max(en, Math.abs(fark()));
    }
    const yol = o.oy.konum.distanceTo(bas);
    o.girdi.dokun({ gaz: 0, fren: 1 });
    for (let i = 0; i < 16 && o.oy.arac!.hizKmh > 1; i++) o.ilerlet(0.25);
    o.girdi.birak();
    o.ilerlet(0.5);
    const dur = o.oy.konum.clone();
    o.ilerlet(2);
    return { en, yol, kay: o.oy.konum.distanceTo(dur), egim: Math.hypot(...o.cevre.arazi.egim(dur.x, dur.z)) };
  });
  console.log(JSON.stringify(s));
  expect(s.en).toBeLessThan(0.8);
  expect(s.yol).toBeGreaterThan(10);
  expect(s.kay).toBeLessThan(0.15);
});
test("kopru altinda gece yagmurda goruntu kararmaz, bozulmaz", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await ac(page, "&kalite=yuksek&saat=22&hava=yagmurlu");
  const ag = await page.evaluate(async () => {
    const a = (await (await fetch("harita/trafik.json")).json()) as { s: { p: number[]; y?: number[] }[] };
    const l = a.s
      .flatMap((h) => (h.y ?? []).map((y, i) => [h.p[i * 2] / 10, h.p[i * 2 + 1] / 10, y / 10]))
      .filter((q) => q[2] > 4.7);
    return l[l.length >> 1];
  });
  await page.evaluate(`(${git.toString()})(${ag[0]},${ag[1]})`);
  // Isinlanmadan sonra lamba isigi birkac karede hazirlanir
  const [ort, siyah, kare] = await page.evaluate(() => {
    const o = (window as unknown as { __oyun: O }).__oyun,
      c = document.createElement("canvas"),
      g = c.getContext("2d", { willReadFrequently: true })!;
    c.width = 160;
    c.height = 90;
    let t = 0,
      s = 1,
      n = 0;
    for (; n < 25 && s > 0.05; n++) {
      o.kare();
      g.drawImage(o.r.domElement, 0, 0, 160, 90);
      const d = g.getImageData(0, 0, 160, 90).data;
      t = s = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
        t += v / 14400;
        // Alt serit arabanin dibindeki lambasiz islak asfalttir, gercekten karanliktir
        if (v < 1 && i < 160 * 69 * 4) s += 1 / (160 * 69);
      }
    }
    return [t, s, n];
  });
  console.log("kopru gece yagmur", ort, siyah, kare);
  expect(ort).toBeGreaterThan(20);
  // Bozuk karede ekranin cogu siyah olur
  expect(siyah).toBeLessThan(0.05);
  expect(hatalar).toEqual([]);
});

for (const kalite of ["dusuk", "orta", "yuksek"])
  test(`${kalite} kalitede sehir gorunur, ekran karti hata vermez`, async ({ page }, bilgi) => {
    test.skip(bilgi.project.name === "telefon");
    const hatalar = new Set<string>();
    page.on("console", (m) => {
      if (/GL_INVALID|THREE\.|Shader/.test(m.text())) hatalar.add(m.text().slice(0, 200));
    });
    await ac(page, `&kalite=${kalite}&saat=11&hava=acik`);
    await page.evaluate(`(${git.toString()})(-447,-452)`);
    // Yolun ortasi: asfalt griye yakin, gokyuzu mavidir
    const fark = await page.evaluate(() => {
      const o = (window as unknown as { __oyun: O }).__oyun,
        c = document.createElement("canvas"),
        g = c.getContext("2d")!;
      o.kare();
      c.width = 160;
      c.height = 90;
      g.drawImage(o.r.domElement, 0, 0, 160, 90);
      const d = g.getImageData(0, 60, 160, 25).data;
      let t = 0;
      for (let i = 0; i < d.length; i += 4) t += d[i + 2] - d[i];
      return t / (d.length / 4);
    });
    console.log(kalite, "mavilik", fark);
    expect(fark).toBeLessThan(25);
    expect([...hatalar]).toEqual([]);
  });
