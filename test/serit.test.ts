import { expect, test } from "vitest";
import { kenar } from "../src/oyun/dunya/serit";
import { uzaklik, type Nokta } from "../src/ortak/geo";
test("duz yolda kenar yarim en uzakta", () => {
  const [l, r] = kenar(
    [
      [0, 0],
      [10, 0],
      [20, 0],
    ],
    6,
  );
  expect(l).toEqual([
    [0, -3],
    [10, -3],
    [20, -3],
  ]);
  expect(r).toEqual([
    [0, 3],
    [10, 3],
    [20, 3],
  ]);
});
test("parca ek yerinde noktalar birebir ayni", () => {
  const p: Nokta[] = [
      [0, 0],
      [10, 2],
      [18, 9],
      [30, 9],
    ],
    a = kenar(p.slice(0, 3), 7, undefined, p[3]),
    b = kenar(p.slice(2), 7, p[1]);
  expect(a[0].at(-1)).toEqual(b[0][0]);
  expect(a[1].at(-1)).toEqual(b[1][0]);
});
test("sivri donus sinirli, ust uste noktalar bozmaz", () => {
  const p: Nokta[] = [
      [0, 0],
      [10, 0],
      [10, 0],
      [0, 1],
    ],
    k = kenar(p, 6);
  for (const y of k)
    y.forEach((q, i) => {
      expect(uzaklik(q, p[i])).toBeLessThanOrEqual(3 * 1.8 + 1e-9);
      expect(q.every(Number.isFinite)).toBe(true);
    });
});
