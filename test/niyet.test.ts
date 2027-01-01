import { expect, test } from "vitest";
import { acikMi, kaynakPayi, niyetSec, rolPayi, rolu, type Cins, type Rol } from "../src/oyun/yaya/niyet";

/** 400 secimde her cinsin payi. */
const pay = (rol: Rol, saat: number, gun: number) => {
  const m = new Map<Cins | undefined, number>();
  for (let i = 0; i < 400; i++) {
    const c = niyetSec(rol, saat, gun, (i + 0.5) / 400);
    m.set(c, (m.get(c) ?? 0) + 1 / 400);
  }
  return (c: Cins) => m.get(c) ?? 0;
};
test("sabah ogrenci okula, calisan duraga ve ise; aksam eve", () => {
  expect(pay("ogrenci", 8.3, 2)("okul")).toBeGreaterThan(0.8);
  const s = pay("calisan", 8, 2);
  expect(s("durak") + s("is")).toBeGreaterThan(0.6);
  expect(pay("calisan", 18.5, 2)("ev")).toBeGreaterThan(0.3);
  // Hafta sonu okul yok
  expect(pay("ogrenci", 8.3, 6)("okul")).toBe(0);
  expect(pay("ogrenci", 15.5, 0)("okul")).toBe(0);
});
test("cuma oglesi camiye; baska gun ayni saatte daha seyrek", () => {
  expect(pay("yasli", 13, 5)("cami")).toBeGreaterThan(0.8);
  expect(pay("yasli", 13, 4)("cami")).toBeLessThan(0.3);
});
test("kapali yere gidilmez, her saatte gecerli bir secim vardir", () => {
  for (const rol of ["ogrenci", "calisan", "yasli", "esnaf", "cocuklu"] as const)
    for (let gun = 0; gun < 7; gun++)
      for (let s = 0; s < 24; s += 0.5)
        for (const r of [0, 0.3, 0.7, 0.999]) {
          const c = niyetSec(rol, s, gun, r);
          if (c) expect(acikMi(c, s), `${rol} ${gun} ${s} ${c}`).toBe(true);
        }
});
test("gece cocuk yoktur; ogleden sonra okul kapisindan ogrenci cikar", () => {
  expect(rolPayi("ogrenci", 23, 3)).toBe(0);
  expect(rolPayi("ogrenci", 15.5, 3)).toBe(1);
  expect(kaynakPayi("okul", "ogrenci", 15.5, 3)).toBeGreaterThan(5);
  expect(kaynakPayi("okul", "ogrenci", 11, 3)).toBe(0);
  expect(rolu(8, "cocuk", false)).toBe("ogrenci");
  expect(rolu(0, "yetiskin", true)).toBe("cocuklu");
});
