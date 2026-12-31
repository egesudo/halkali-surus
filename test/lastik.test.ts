import { expect, test } from "vitest";
import { lastikKuvveti } from "../src/oyun/fizik/lastik";
const N = 3300;
test("kuvvet yuke ve tutunmaya baglidir, surtunme cemberini asmaz", () => {
  for (const a of [-0.6, -0.1, 0, 0.05, 0.3])
    for (const k of [-1, -0.08, 0, 0.1, 2]) {
      const [x, y] = lastikKuvveti(N, a, k, 0.95);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(N * 0.95 * 1.001);
    }
  expect(lastikKuvveti(0, 0.1, 0.1, 0.95)).toEqual([0, 0]);
  expect(Math.hypot(...lastikKuvveti(N, 0, 0, 0.95))).toBe(0);
});
test("yon: kuvvet kaymaya karsi; tepe 5-9 derecede, sonra azalir", () => {
  expect(lastikKuvveti(N, 0.05, 0, 0.95)[1]).toBeLessThan(0);
  expect(lastikKuvveti(N, 0, 0.05, 0.95)[0]).toBeGreaterThan(0);
  let tepe = 0,
    en = 0;
  for (let a = 0; a < 0.6; a += 0.002) {
    const f = -lastikKuvveti(N, a, 0, 0.95)[1];
    if (f > en) {
      en = f;
      tepe = a;
    }
  }
  expect((tepe * 180) / Math.PI).toBeGreaterThan(5);
  expect((tepe * 180) / Math.PI).toBeLessThan(9);
  const kayan = -lastikKuvveti(N, 0.6, 0, 0.95)[1];
  expect(kayan).toBeLessThan(en * 0.95);
  expect(kayan).toBeGreaterThan(en * 0.75);
});
test("fren sirasinda yanal kuvvet azalir; agir yukte tutunma katsayisi duser", () => {
  expect(Math.abs(lastikKuvveti(N, 0.08, -0.15, 0.95)[1])).toBeLessThan(Math.abs(lastikKuvveti(N, 0.08, 0, 0.95)[1]) * 0.75);
  const t = (n: number) => -lastikKuvveti(n, 0.13, 0, 0.95)[1] / n;
  expect(t(6000)).toBeLessThan(t(3000));
});
