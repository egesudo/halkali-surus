import { expect, test } from "vitest";
import { dikPay, gokPayi } from "../araclar/gok-pay";
import type { Bina } from "../araclar/binalar";
import type { Nokta } from "../src/ortak/geo";
const S = { x0: 0, z0: 0, x1: 200, z1: 200 },
  bina = (x0: number, z0: number, x1: number, z1: number, h: number): Bina =>
    ({
      p: [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ] as Nokta[],
      delik: [],
      taban: 0,
      h,
    }) as unknown as Bina,
  oku = (b: Bina[], x: number, z: number, kot = 20) => {
    const g = gokPayi(b, () => kot, S),
      q = (Math.floor(((z - g.yer[1]) / g.yer[3]) * g.boy) * g.en + Math.floor(((x - g.yer[0]) / g.yer[2]) * g.en)) * 4;
    return { kapali: g.v[q] / 255, x: (g.v[q + 1] - 128) / 127, z: (g.v[q + 2] - 128) / 127, tepe: g.v[q + 3] + g.yer[4] };
  };
test("acik alanda hicbir sey degismez", () => {
  const a = oku([], 100, 100);
  expect(a.kapali).toBeLessThan(0.01);
  expect(Math.hypot(a.x, a.z)).toBeLessThan(0.02);
  expect(dikPay(0)).toBe(1);
  expect(dikPay(Math.PI / 2)).toBeCloseTo(0, 6);
});
test("dar sokak genis sokaktan kapalidir; iki yan esitse yon yoktur", () => {
  const sokak = (g: number) => oku([bina(20, 20, 100 - g / 2, 180, 18), bina(100 + g / 2, 20, 180, 180, 18)], 101, 101);
  const dar = sokak(10),
    genis = sokak(40);
  expect(dar.kapali).toBeGreaterThan(0.6);
  expect(genis.kapali).toBeLessThan(dar.kapali - 0.2);
  expect(Math.abs(dar.z)).toBeLessThan(0.05);
  expect(dar.tepe).toBeCloseTo(38, -0.3);
});
test("tek yandaki duvar: acik yon duvardan uzaga bakar, bina ici disaridan dolar", () => {
  const b = [bina(20, 20, 90, 180, 18)],
    a = oku(b, 96, 100);
  expect(a.x).toBeGreaterThan(0.15);
  expect(Math.abs(a.z)).toBeLessThan(0.05);
  // Duvarin bir kare icinde de pay okunur, catinin degil
  expect(oku(b, 87, 100).kapali).toBeGreaterThan(0.2);
});
test("altindan yol gecen bina gogu kapatmaz", () => {
  expect(oku([{ ...bina(20, 20, 90, 180, 18), taban: 4.5 }], 96, 100).kapali).toBeLessThan(0.01);
});
