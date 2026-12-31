import { expect, test } from "vitest";
import { alan, icinde, izdusur, kendiniKeser, sabitRastgele, type Nokta } from "@/ortak/geo";
const kare: Nokta[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];
test("izdusum merkezde sifir, kuzey eksi z", () => {
  const m = izdusur(41.0265, 28.7805);
  expect(m[0]).toBeCloseTo(0, 6);
  expect(m[1]).toBeCloseTo(0, 6);
  expect(izdusur(41.0385, 28.7805)[1]).toBeCloseTo(-1332.6, 0);
  expect(izdusur(41.0265, 28.7985)[0]).toBeCloseTo(1511.5, 0);
});
test("alan isaretli, icinde ve kendini kesme", () => {
  expect(alan(kare)).toBe(100);
  expect(alan([...kare].reverse())).toBe(-100);
  expect(icinde([5, 5], kare)).toBe(true);
  expect(icinde([15, 5], kare)).toBe(false);
  expect(kendiniKeser(kare)).toBe(false);
  expect(
    kendiniKeser([
      [0, 0],
      [10, 10],
      [10, 0],
      [0, 10],
    ]),
  ).toBe(true);
});
test("sabitRastgele tekrarlanir ve dagilir", () => {
  expect(sabitRastgele(42)).toBe(sabitRastgele(42));
  expect(sabitRastgele(42, 1)).not.toBe(sabitRastgele(42));
  const v = Array.from({ length: 2000 }, (_, i) => sabitRastgele(i + 5e8));
  expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...v)).toBeLessThan(1);
  expect(v.reduce((a, b) => a + b) / v.length).toBeCloseTo(0.5, 1);
});
