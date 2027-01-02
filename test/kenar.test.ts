import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { Arazi } from "../src/ortak/arazi";
import { noktalar, type Parca, type Temel } from "../src/ortak/bicim";
import { sinirda } from "../src/ortak/geo";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { Trafik } from "../src/oyun/trafik/trafik";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
test("rampa ve koprude aracin sigacagi korkuluksuz kenar kalmaz", async () => {
  await FizikDunya.hazirla();
  const temel = oku<Temel>("temel"),
    kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
    arazi = new Arazi(temel.kaba),
    adlar = temel.parcalar.filter((ad) => oku<Parca>(ad).y.some((y) => y.y && y.s <= 5)),
    f = new FizikDunya();
  for (const ad of temel.parcalar) arazi.ekle(ad, oku<Parca>(ad).e);
  for (const ad of adlar) {
    const { yuzey } = await kurucu.kur(ad);
    if (yuzey.sira.length) f.yuzey(yuzey.kose, yuzey.sira);
  }
  f.adim();
  const isin = (x: number, y: number, z: number, dx: number, dy: number, dz: number, b: number) =>
    f.isin({ x, y, z }, { x: dx, y: dy, z: dz }, b)?.u;
  let n = 0;
  const acik: string[] = [];
  for (const ad of adlar)
    for (const y of oku<Parca>(ad).y) {
      if (!y.y || y.s > 5) continue;
      const p = noktalar(y.p),
        w = y.g / 20;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        for (let t = 0.02; t < L; t += 0.5) {
          const h = (y.y[i - 1] + ((y.y[i] - y.y[i - 1]) * t) / L) / 10,
            c: [number, number] = [a[0] + d[0] * t, a[1] + d[1] * t];
          if (h < 0.8 || !sinirda(c, -8)) continue;
          const H = arazi.oku(...c) + h;
          for (const s of [-1, 1]) {
            n++;
            const o = [-d[1] * s, d[0] * s];
            // Aracin yarim eni kadar iki yandan da bakilir: dar centik sayilmaz
            if (
              [0, 0.8, -0.8].some((m) => isin(c[0] + d[0] * m, H + 0.45, c[1] + d[1] * m, o[0], 0, o[1], w + 1.7) !== undefined)
            )
              continue;
            const duser = [0.7, 1.1, 1.6].some(
              (e) => (isin(c[0] + o[0] * (w + e), H + 0.5, c[1] + o[1] * (w + e), 0, -1, 0, 6) ?? 6) > 1.2,
            );
            if (duser) acik.push(`${(c[0] + o[0] * w).toFixed(0)},${(c[1] + o[1] * w).toFixed(0)}`);
          }
        }
      }
    }
  // Korkuluk seridin ustune tasmaz: serit boyunca, eksenin yarim metre iki yanindan
  const trafik = new Trafik(oku<ConstructorParameters<typeof Trafik>[0]>("trafik"), 0, 1),
    kesik = new Set<string>();
  let adim = 0;
  for (const h of [...trafik.serit, ...trafik.ag.k.flatMap((_, i) => trafik.donusler(i))]) {
    const [a, b] = [0, 0].map(() => ({ x: 0, y: 0, z: 0 }));
    for (let u = 0; u + 1 <= h.boy; u++) {
      h.yer(u, a);
      h.yer(u + 1, b);
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      if (Math.abs(a.y) < 0.3 || L < 0.05) continue;
      adim++;
      const [dx, dz] = [(b.x - a.x) / L, (b.z - a.z) / L],
        // Donus egrisinin kotu iki ucundan duz gecer, arac ise yolun gercek yuzeyine basar
        ust = arazi.oku(a.x, a.z) + a.y + 1.8,
        Y = ust - (isin(a.x, ust, a.z, 0, -1, 0, 3) ?? 1.8) + 0.6;
      if ([-0.5, 0, 0.5].some((m) => isin(a.x - dz * m, Y, a.z + dx * m, dx, 0, dz, L) !== undefined))
        kesik.add(`${a.x.toFixed(0)},${a.z.toFixed(0)}`);
    }
  }
  console.log(
    "kenar",
    n,
    "acik",
    acik.length,
    [...new Set(acik)].join(" "),
    "| serit",
    adim,
    "kesik",
    kesik.size,
    [...kesik].join(" "),
  );
  expect(n).toBeGreaterThan(20_000);
  // Once 226 idi; kalanlar baglanti yerlerinde birer ikiser olcumluk
  expect(acik.length).toBeLessThan(8);
  expect(adim).toBeGreaterThan(4000);
  expect(kesik.size).toBeLessThan(6);
  f.kapat();
}, 90_000);
