import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { binaKur, bosDuzeltme, type Bina } from "../araclar/binalar";
import { kutuda, oku, type Ham, type Oge } from "../araclar/oku";
import { caprazlar, genislik, yolKur, type Yol } from "../araclar/yollar";
import { icinde, uzaklik, type Nokta } from "@/ortak/geo";
const y = (kimlik: number, dugum: number[], p: Nokta[], etiket = {}): Oge => ({
  kimlik,
  etiket: { highway: "primary", ...etiket },
  dugum,
  p,
});
const ham = (...yollar: Oge[]): Ham => ({
  binalar: [],
  yollar,
  raylar: [],
  alanlar: [],
  noktalar: [],
  sinirlar: [],
  atlanan: {},
});
const enDik = (l: Yol[]) =>
  Math.max(
    ...l
      .filter((q) => q.sinif <= 5)
      .flatMap((q) =>
        q.p.slice(1).map((a, i) => {
          const d = uzaklik(a, q.p[i]);
          return d < 0.5 ? 0 : Math.abs(q.y[i + 1] - q.y[i]) / d;
        }),
      ),
  );
test("genislik", () => {
  expect(genislik({ highway: "residential" })).toBe(6);
  expect(genislik({ highway: "primary", lanes: "3" })).toBe(9.75);
  expect(genislik({ highway: "service", lanes: "1" })).toBe(3.5);
  expect(genislik({ highway: "primary_link" })).toBe(5);
});
test("kopru rampasi 75 metrede iner, dugum kotlari ortak", () => {
  const l = yolKur(
    ham(
      y(
        1,
        [1, 2],
        [
          [0, 0],
          [60, 0],
        ],
        { bridge: "yes", layer: "1" },
      ),
      y(
        2,
        [2, 3, 4, 5],
        [
          [60, 0],
          [97.5, 0],
          [135, 0],
          [300, 0],
        ],
      ),
    ),
    bosDuzeltme,
  );
  expect(l[0].y).toEqual([6, 6]);
  expect(l[1].y[0]).toBe(6);
  expect(l[1].y[1]).toBeCloseTo(3);
  expect(l[1].y[2]).toBeCloseTo(0);
  expect(l[1].y[3]).toBe(0);
  expect(enDik(l)).toBeLessThanOrEqual(0.08 + 1e-6);
});
test("ana yolun kenarina binen katilma kolu onunla ayni kotta gider, ayrilinca yumusak iner", () => {
  // Kopruden inen ana yola aciyla katilan kol; kolun oteki ucu yerdeki ara yola baglanir
  const l = yolKur(
      ham(
        y(
          1,
          [1, 2],
          [
            [-60, 0],
            [0, 0],
          ],
          { bridge: "yes", layer: "1", highway: "primary", lanes: "3" },
        ),
        y(
          2,
          [2, 3, 4],
          [
            [0, 0],
            [40, 0],
            [300, 0],
          ],
          { highway: "primary", lanes: "3" },
        ),
        y(
          3,
          [5, 6, 7, 3],
          [
            [-28, 14],
            [2, 10.5],
            [16, 6.5],
            [40, 0],
          ],
          { highway: "primary_link" },
        ),
        y(
          4,
          [8, 5],
          [
            [-120, 16],
            [-28, 14],
          ],
          { highway: "residential" },
        ),
      ),
      bosDuzeltme,
    ),
    [, ana, kol, ara] = l,
    anaKot = (x: number) => (x < 0 ? 6 : Math.max(0, 6 - 0.08 * x));
  kol.p.forEach(([x, z], i) => {
    if (z < (ana.g + kol.g) / 2 - 0.3) expect(Math.abs(kol.y[i] - anaKot(x)), `${x},${z}`).toBeLessThan(0.1);
  });
  expect(enDik(l)).toBeLessThanOrEqual(0.14);
  expect(ara.y[0]).toBe(0);
});
test("silYol yolu cikarir, otekilerin kotu durur", () => {
  const h = ham(
    y(
      1,
      [1, 2],
      [
        [0, 0],
        [60, 0],
      ],
    ),
    y(
      2,
      [2, 3],
      [
        [60, 0],
        [90, 0],
      ],
    ),
  );
  expect(yolKur(h, { ...bosDuzeltme, silYol: [2] }).map((q) => q.kimlik)).toEqual([1]);
});
test("yer dar: rampaya bagli yol koprunun altindan gecince aciklik korunur", () => {
  // 2, kopru ucundan ayrilip 55 m sonra ayni koprunun altindan gecer
  const l = yolKur(
    ham(
      y(
        1,
        [1, 2],
        [
          [-60, 0],
          [0, 0],
        ],
        { bridge: "yes", layer: "1" },
      ),
      y(
        2,
        [2, 3, 4],
        [
          [0, 0],
          [-20, 30],
          [-30, -60],
        ],
      ),
    ),
    bosDuzeltme,
  );
  const c = caprazlar(l);
  expect(c).toHaveLength(1);
  expect(c[0].fark).toBeGreaterThanOrEqual(4.35);
  expect(enDik(l)).toBeLessThanOrEqual(0.142);
});
let yollar: Yol[], binalar: Bina[];
beforeAll(() => {
  const h = oku("veri/ham"),
    d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
  yollar = yolKur(h, d);
  binalar = binaKur(h, d);
}, 60000);
test("gercek veri: capraz gecislerde aciklik ve egim", () => {
  const c = caprazlar(yollar).filter((q) => q.kotFarkli && kutuda(q.p));
  expect(c.length).toBeGreaterThan(5);
  expect(c.filter((q) => q.fark < 4.5 - 1e-6).map((q) => [q.a, q.b, q.p.map(Math.round), +q.fark.toFixed(2)])).toEqual([]);
  // Virajin icinde ana yola binen kol daha kisadir, onun kotunu izlerken biraz diklesir. Iki kopru arasina
  // sikisan birkac metrelik kollar kabaca dik baslar; arazi cozumu onlari yatirir (bkz. arazi.test: yol egimleri)
  const dik = yollar.filter((y) => enDik([y]) > 0.16);
  expect(dik.length).toBeLessThanOrEqual(6);
  for (const y of dik) {
    expect(y.sinif).toBe(3);
    expect(y.p.slice(1).reduce((t, p, i) => t + uzaklik(p, y.p[i]), 0)).toBeLessThan(80);
  }
});
test("gercek veri: ortak dugumde kot ayni", () => {
  const k = new Map<number, number>();
  let fark = 0;
  for (const q of yollar)
    if (q.sinif <= 5)
      q.dugum.forEach((i, j) => {
        if (k.has(i)) fark = Math.max(fark, Math.abs(k.get(i)! - q.y[j]));
        k.set(i, q.y[j]);
      });
  expect(fark).toBe(0);
});
test("gercek veri: yol ekseni binaya girmez", () => {
  const iz = new Map<string, Bina[]>(),
    H = 40;
  for (const b of binalar) {
    const xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1]);
    for (let i = Math.floor(Math.min(...xs) / H); i <= Math.max(...xs) / H; i++)
      for (let j = Math.floor(Math.min(...zs) / H); j <= Math.max(...zs) / H; j++) {
        const a = `${i},${j}`;
        iz.set(a, [...(iz.get(a) ?? []), b]);
      }
  }
  const s = new Map<string, number>();
  for (const q of yollar)
    if (q.sinif <= 5 && q.kot === 0)
      for (let i = 1; i < q.p.length; i++) {
        const a = q.p[i - 1],
          b = q.p[i],
          n = Math.max(1, Math.floor(uzaklik(a, b) / 5));
        for (let j = 0; j < n; j++) {
          const t: Nokta = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n];
          for (const v of iz.get(`${Math.floor(t[0] / H)},${Math.floor(t[1] / H)}`) ?? [])
            if (v.taban < 4 && icinde(t, v.p) && !v.delik.some((d) => icinde(t, d))) {
              const a2 = `${q.kimlik} s${q.sinif} -> ${v.kimlik}`;
              s.set(a2, (s.get(a2) ?? 0) + 1);
            }
        }
      }
  expect([...s]).toEqual([]);
});
