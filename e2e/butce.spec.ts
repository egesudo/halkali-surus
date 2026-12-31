import { expect, test } from "@playwright/test";
// Sekiz yerde telefon butcesi; kopru, gece ve yagmur bir aradayken goruntu saglam.
interface O {
  git(x: number, z: number): void;
  ilerlet(sn: number): void;
  kare(): void;
  trafik(): unknown;
  insanlar(): unknown;
  oy: { konum: { x: number; y: number; z: number } };
  cevre: {
    hazir(x: number, z: number): boolean;
    akit(x: number, z: number, ms?: number): void;
    isler: unknown[];
    yolda: Map<string, number>;
  };
  r: import("three").WebGLRenderer;
}
const YERLER: [string, number, number][] = [
  ["baslangic", -447, -452],
  ["Halkali Meydan", 672, -1000],
  ["Merkez Parki", 607, -1149],
  ["Karadut guney", 1303, -839],
  ["Karadut orta", 1392, -1027],
  ["Karadut kuzey", 1415, -1168],
  ["orta", 300, 300],
  ["bati", -900, 200],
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
  await page.goto(`/?debug${ek}`);
  await page.waitForFunction(
    () => {
      const o = (window as unknown as { __oyun?: O }).__oyun;
      return !!o?.trafik() && !!o.insanlar();
    },
    null,
    { timeout: 80_000 },
  );
};
for (const yari of [0, 1])
  test(`telefon butcesi ${yari + 1}/2`, async ({ page }, bilgi) => {
    test.skip(bilgi.project.name === "masaustu");
    await ac(page, yari ? "&saat=21.5&hava=yagmurlu" : "&saat=11&hava=acik");
    for (const [ad, x, z] of YERLER.filter((_, i) => i % 2 === yari)) {
      const [cagri, ucgen] = (await page.evaluate(`(${git.toString()})(${x},${z})`)) as [number, number];
      console.log(ad, cagri, ucgen);
      expect(cagri, ad).toBeLessThan(330);
      expect(ucgen, ad).toBeLessThan(900_000);
    }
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
        if (v < 1) s += 1 / 14400;
      }
    }
    return [t, s, n];
  });
  console.log("kopru gece yagmur", ort, siyah, kare);
  expect(ort).toBeGreaterThan(20);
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
