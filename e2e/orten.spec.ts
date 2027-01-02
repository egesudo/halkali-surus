import { expect, test } from "@playwright/test";
// Binalarin ardinda kalani cizmemek resmi degistirmez: rastgele bakislarda orten acik ve kapaliyken ayni kare cekilir.
const YERLER: [number, number][][] = [
  [
    [1180, -1010],
    [-795, -761],
  ],
  [
    [672, -1000],
    [300, 300],
  ],
  [
    [1148, -950],
    [-447, -452],
  ],
  [
    [1377, -1022],
    [-120, -1165],
  ],
];
const HAVA = [
  "&mevsim=yaz&hava=acik&saat=11",
  "&mevsim=yaz&hava=acik&saat=18.8",
  "&mevsim=yaz&hava=yagmurlu&saat=21.5",
  "&mevsim=kis&hava=karli&saat=9",
];
interface Sonuc {
  yer: string;
  /** Acik ile kapali arasinda ve ust uste iki kapali kare arasinda farkli piksel. */ fark: number;
  gurultu: number;
  cizim: [number, number];
  ucgen: [number, number];
}
const bak = async ([yerler, tohum]: [[number, number][], number]): Promise<Sonuc[]> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = (window as any).__oyun,
    { r, k, s, cevre } = o,
    EN = 480,
    BOY = 270,
    rt = new o.THREE.WebGLRenderTarget(EN, BOY),
    resim = [0, 1, 2].map(() => new Uint8Array(EN * BOY * 4)),
    out: Sonuc[] = [];
  let t = tohum * 7919 + 1;
  const R = () => (t = (t * 16807) % 2147483647) / 2147483647;
  r.setAnimationLoop(null);
  const cek = (acik: boolean, D: Uint8Array) => {
    // Ruzgar saati ve sinyaller kareler arasinda oynamasin
    const saat = performance.now;
    performance.now = () => 90_000;
    try {
      cevre.orten.sec(acik);
      for (let i = 0; i < 3; i++) {
        cevre.ortenAdimi(k, 80);
        cevre.guncelle(k, 80, true);
      }
      o.sokak.guncelle(0);
      // Kalabalikta ayrinti cemberi daralir: iki karede de ayni kalsin
      o.cizer().yakinda = 0;
      o.cizer().sikma = 1;
      o.tasitlariCiz(1);
      r.setRenderTarget(rt);
      for (let i = 0; i < 2; i++) {
        r.shadowMap.needsUpdate = true;
        r.info.reset();
        r.render(s, k);
      }
      r.readRenderTargetPixels(rt, 0, 0, EN, BOY, D);
      r.setRenderTarget(null);
      return [r.info.render.calls, r.info.render.triangles] as [number, number];
    } finally {
      performance.now = saat;
    }
  };
  const fark = (A: Uint8Array, B: Uint8Array) => {
    let n = 0;
    for (let i = 0; i < A.length; i += 4)
      if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 24) n++;
    return n;
  };
  for (const [X, Z] of yerler) {
    o.serbest(false);
    o.git(X, Z);
    const bas = performance.now();
    while (performance.now() - bas < 15_000 && !cevre.tamam(X, Z)) {
      cevre.akit(X, Z, 40);
      await new Promise((c) => setTimeout(c, 4));
    }
    o.ilerlet(0.3);
    o.serbest(true);
    for (let i = 0; i < 5; i++) {
      let x = X,
        z = Z;
      for (let n = 0; n < 300; n++) {
        x = X + (R() - 0.5) * 260;
        z = Z + (R() - 0.5) * 260;
        if (!cevre.orten.icinde(x, z)) break;
      }
      const y = cevre.yukseklik(x, z) + (R() < 0.25 ? 4 + R() * 12 : 1.3 + R() * 2.5),
        yon = R() * 6.283,
        egim = (R() - 0.5) * 0.5;
      k.position.set(x, y, z);
      k.rotation.set(egim, yon, 0, "YXZ");
      k.updateMatrixWorld();
      cek(false, resim[0]);
      const a = cek(false, resim[1]),
        b = cek(true, resim[2]);
      out.push({
        yer: [x, y, z, yon, egim].map((q) => q.toFixed(2)).join(" "),
        fark: fark(resim[1], resim[2]),
        gurultu: fark(resim[0], resim[1]),
        cizim: [a[0], b[0]],
        ucgen: [a[1], b[1]],
      });
    }
  }
  return out;
};
for (const [i, yerler] of YERLER.entries())
  test(`binalarin ardini cizmemek resmi degistirmez ${i + 1}/4`, async ({ page }, bilgi) => {
    test.skip(bilgi.project.name === "telefon");
    const hatalar: string[] = [];
    page.on("pageerror", (e) => hatalar.push(e.message));
    await page.goto(`/?debug&kalite=yuksek${HAVA[i]}`);
    await page.waitForFunction(
      () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const o = (window as any).__oyun;
        return !!o?.trafik() && !!o.cizer() && !!o.insanlar();
      },
      null,
      { timeout: 80_000 },
    );
    const l = await page.evaluate(bak, [yerler, i + 1] as [[number, number][], number]);
    let once = 0,
      sonra = 0;
    for (const q of l) {
      console.log(q.yer, "fark", q.fark, "gurultu", q.gurultu, "cizim", q.cizim.join("->"), "ucgen", q.ucgen.join("->"));
      once += q.ucgen[0];
      sonra += q.ucgen[1];
      // 129 600 pikselin binde biri: ufuktaki golge kenarlari
      expect(q.fark, q.yer).toBeLessThan(130 + q.gurultu * 2);
    }
    expect(sonra).toBeLessThan(once * 0.9);
    expect(hatalar).toEqual([]);
  });
