import { expect, test } from "vitest";
import { binaKur, bosDuzeltme } from "../araclar/binalar";
import type { Ham } from "../araclar/oku";
import { kapiAc } from "../araclar/zemin";
import type { Nokta } from "../src/ortak/geo";
import { cizgiKur, icKenar, meydanKur } from "../src/oyun/dunya/cizgi";

test("bahce duvari kapi bosluklariyla bolunur", () => {
  const l = kapiAc(
    [
      [0, 0],
      [30, 0],
    ],
    () => 8,
    2.4,
  );
  expect(l.map((p) => [p[0][0], p.at(-1)![0]].map((v) => Math.round(v * 10) / 10))).toEqual([
    [0, 8],
    [10.4, 18.4],
    [20.8, 28.8],
  ]);
});
test("cizgi duvari iki yanli cizilir ve carpisir", () => {
  const s = cizgiKur(
    [
      [1, 0, 0, 1000, 0],
      [0, 0, 500, 1000, 500],
    ],
    250,
    -250,
    () => 0.12,
  );
  expect(s.tas).toHaveLength(4);
  expect(s.duvar.s).toHaveLength(12);
  const y = s.duvar.k.filter((_, i) => i % 3 === 1);
  expect(Math.max(...y)).toBeCloseTo(2.42, 2);
  expect(s.duvar.k[0]).toBe(250);
});
const kare: Nokta[] = [
  [0, 0],
  [30, 0],
  [30, 30],
  [0, 30],
];
test("meydan esyasi alanin icinde kalir ve ust uste binmez", () => {
  for (const p of [kare, [...kare].reverse()]) {
    expect(icKenar(p, 2.4, 5.5).length).toBeGreaterThan(12);
    const s = meydanKur(
      p,
      () => 0.12,
      () => true,
    );
    expect(s.agac.length).toBeGreaterThan(4);
    expect(s.engeller.every((e) => e.x > 1.4 && e.x < 28.6 && e.z > 1.4 && e.z < 28.6)).toBe(true);
    for (const [i, a] of s.engeller.entries())
      for (const b of s.engeller.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r - 0.01);
  }
  // Haritada yaya alani olan meydana havuz ve saat eklenmez
  const y = meydanKur(
    kare,
    () => 0,
    () => true,
    true,
  );
  expect(y.su).toEqual([]);
  expect(y.engeller.some((e) => e.h === 4 || e.r > 2)).toBe(false);
  expect(y.agac.length).toBeGreaterThan(4);
});
test("carsi bolgesinde caddeye bakan bina dukkandir, arkadaki degil", () => {
  const b = (kimlik: number, z: number) => ({
    kimlik,
    etiket: { building: "yes" },
    dugum: [],
    p: [
      [0, z],
      [14, z],
      [14, z + 14],
      [0, z + 14],
    ] as Nokta[],
  });
  const h = {
    binalar: [b(1, 8), b(2, 60)],
    yollar: [
      {
        kimlik: 9,
        etiket: { highway: "primary" },
        dugum: [],
        p: [
          [-200, 0],
          [200, 0],
        ],
      },
    ],
    raylar: [],
    alanlar: [],
    noktalar: [],
    sinirlar: [],
    atlanan: {},
  } as unknown as Ham;
  expect(binaKur(h, bosDuzeltme).map((q) => q.dukkan)).toEqual([false, false]);
  expect(binaKur(h, bosDuzeltme, [{ p: [0, 0], r: 100 }]).map((q) => q.dukkan)).toEqual([true, false]);
});
