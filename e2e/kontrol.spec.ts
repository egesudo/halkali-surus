import { expect, test } from "@playwright/test";
import sharp from "sharp";
// Kalite kapisi: sabit bakislarda goruntu ne karanlik, ne patlak, ne soluk; renkler ayrisir.
type O = {
  r: import("three").WebGLRenderer;
  k: import("three").PerspectiveCamera;
  serbest(a: boolean): void;
  ciz(): void;
  git(x: number, z: number): void;
  ilerlet(sn: number): void;
  cevre: { arazi: { oku(x: number, z: number): number } };
};
const BAKIS = {
  cadde: [
    [-262, 2, -330],
    [-262, 2, -400],
  ],
  ara: [
    [-343, 1.8, -425],
    [-343.5, 2.2, -460],
  ],
  yol: [
    [-446.5, 1.1, -440],
    [-444, 0, -431],
  ],
  genis: [
    [-400, 34, -400],
    [-450, 0, -520],
  ],
} as const;
test("bakislar aydinlik, renkli ve karsit", async ({ page }) => {
  const hata: string[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  await page.goto("/?debug&kalite=orta&mevsim=ilkbahar");
  await expect(page.getByText("km/s")).toBeVisible({ timeout: 80_000 });
  // Bakislar Yunus Emre Caddesi'nde; oyun baska yerde basladigi icin once oraya gidilir
  await page.evaluate(async () => {
    const o = (window as unknown as { __oyun: O }).__oyun;
    o.r.setAnimationLoop(null);
    o.git(-447.4, -452);
    for (let i = 0; i < 300; i++) {
      o.ilerlet(0.02);
      await new Promise((r) => setTimeout(r, 6));
    }
  });
  await page.addStyleTag({ content: "main > *:not(canvas) { display: none !important; }" });
  for (const [ad, [a, b]] of Object.entries(BAKIS)) {
    await page.evaluate(
      ([a, b]) => {
        const o = (window as unknown as { __oyun: O }).__oyun;
        o.serbest(true);
        const h = o.cevre.arazi.oku;
        o.k.position.set(a[0], a[1] + h(a[0], a[2]), a[2]);
        o.k.lookAt(b[0], b[1] + h(b[0], b[2]), b[2]);
        o.k.updateMatrixWorld();
        o.ciz();
      },
      [a, b] as const,
    );
    const { data } = await sharp(await page.screenshot())
      .removeAlpha()
      .resize(200)
      .raw()
      .toBuffer({ resolveWithObject: true });
    let isik = 0,
      renk = 0,
      koyu = 0,
      patlak = 0;
    const n = data.length / 3;
    for (let i = 0; i < data.length; i += 3) {
      const l = 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2],
        u = Math.max(data[i], data[i + 1], data[i + 2]),
        d = Math.min(data[i], data[i + 1], data[i + 2]);
      isik += l;
      renk += u ? (u - d) / u : 0;
      if (l < 14) koyu++;
      if (d > 252) patlak++;
    }
    const s = { ad, isik: isik / n, renk: renk / n, koyu: koyu / n, patlak: patlak / n };
    console.log(JSON.stringify(s));
    expect(s.isik, ad).toBeGreaterThan(85);
    expect(s.isik, ad).toBeLessThan(195);
    expect(s.renk, ad).toBeGreaterThan(0.13);
    expect(s.koyu, ad).toBeLessThan(0.06);
    expect(s.patlak, ad).toBeLessThan(0.05);
  }
  expect(hata).toEqual([]);
});
