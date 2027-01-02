import { expect, test } from "vitest";
import { EzikHaritasi, KAR_BOY } from "../src/oyun/goruntu/kar-izi";
import { kirp, onundekiIz, SeritIzleri } from "../src/oyun/sistem/kar-izi";
import { Hat } from "../src/oyun/trafik/serit";

test("iz basilan yerde okunur, yaninda okunmaz; pencere disi 0", () => {
  const e = new EzikHaritasi();
  expect(e.acik).toBe(false);
  e.bas(0, 0, 1, 0, 0.1);
  expect(e.oku(0, 0)).toBe(0);
  expect(e.kaydir(101, 203)).toEqual([[76, 180, 124, 228]]);
  e.bas(100, 200, 104, 200, 0.11);
  expect(e.oku(102, 200)).toBe(1);
  expect(e.oku(102, 200.6)).toBe(0);
  expect(e.oku(150, 200)).toBe(0);
});
test("dikise gelen damga iki kenara birden yazilir; isinlanan teker cizgi birakmaz", () => {
  const e = new EzikHaritasi();
  e.kaydir(KAR_BOY, 20);
  e.bas(KAR_BOY - 0.5, 20, KAR_BOY + 0.5, 20, 0.11);
  expect(e.n).toBe(2);
  e.n = 0;
  e.bas(KAR_BOY - 15, 30, KAR_BOY + 10, 30, 0.11);
  expect(e.oku(KAR_BOY - 5, 30)).toBe(0);
  expect(e.oku(KAR_BOY + 10, 30)).toBe(1);
});
test("pencere kayinca ortak yerdeki iz kalir, yeni giren yer bos gelir", () => {
  const e = new EzikHaritasi();
  e.kaydir(0, 0);
  e.bas(-20, 1, -18, 1, 0.1);
  e.bas(10, 1, 12, 1, 0.1);
  expect(e.kaydir(8, 0)).toEqual([[24, -24, 32, 24]]);
  expect(e.oku(11, 1)).toBe(1);
  // (-20) cikti; ayni hucreye denk gelen (+28) bos
  expect(e.oku(-20 + KAR_BOY, 1)).toBe(0);
  expect(e.kaydir(8, 0)).toEqual([]);
  e.sifirla();
  expect(e.kaydir(8, 0)).toHaveLength(1);
  expect(e.oku(11, 1)).toBe(0);
});
test("yagan kar izi kapatir", () => {
  const e = new EzikHaritasi();
  e.kaydir(0, 0);
  e.bas(0, 0, 1, 0, 0.1, 0.5);
  e.kapan(60);
  expect(e.oku(0.5, 0)).toBeCloseTo(67 / 255, 2);
  e.kapan(200);
  expect(e.oku(0.5, 0)).toBe(0);
});
test("on teker kendi izini okumaz, arka teker on tekerin izini okur", () => {
  const e = new EzikHaritasi(),
    h = { x: 0, z: 8 };
  e.kaydir(0, 0);
  e.bas(0.1, -2, 0.1, 3, 0.11);
  expect(onundekiIz(e, 0.1, 3, h)).toBe(0);
  expect(onundekiIz(e, 0.1, 0, h)).toBe(1);
  expect(onundekiIz(e, 0.1, 3)).toBe(1);
});
test("seritte iki teker izi vardir, ortasi ezilmez; baska kottaki yol iz birakmaz", () => {
  const f = (...a: number[]) => new Float32Array(a),
    alt = new Hat(f(-40, 40), f(0, 0), f(0, 0), 14, "serit", 0),
    ust = new Hat(f(10, 10), f(-40, 40), f(6, 6), 14, "serit", 1),
    s = new SeritIzleri([alt, ust]),
    e = new EzikHaritasi();
  for (const d of e.kaydir(0, 0)) s.bas(e, d, 0);
  expect(e.oku(0, 0.74)).toBeCloseTo(0.62, 2);
  expect(e.oku(0, -0.74)).toBeCloseTo(0.62, 2);
  expect(e.oku(0, 0)).toBe(0);
  expect(e.oku(10.74, 10)).toBe(0);
  // Surerken giren dar seritlerde de iz kesilmez
  for (let x = 1; x <= 12; x++) for (const d of e.kaydir(x, 0)) s.bas(e, d, 0);
  for (let x = -11; x < 35; x += 0.5) expect(e.oku(x, 0.74)).toBeGreaterThan(0.5);
  expect(kirp(-10, 0, 10, 0, [0, -1, 5, 1])).toEqual([0, 0, 5, 0]);
  expect(kirp(-10, 3, 10, 3, [0, -1, 5, 1])).toBeUndefined();
});
