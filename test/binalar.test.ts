import { expect, test } from "vitest";
import { binaKur, bosDuzeltme } from "../araclar/binalar";
import type { Ham, Oge } from "../araclar/oku";
const b = (kimlik: number, etiket: Record<string, string>, x = 0, k = 12): Oge => ({
  kimlik,
  etiket: { building: "yes", ...etiket },
  dugum: [],
  p: [
    [x, 0],
    [x + k, 0],
    [x + k, k],
    [x, k],
  ],
});
const ham = (...binalar: Oge[]): Ham => ({
  binalar,
  yollar: [],
  raylar: [],
  alanlar: [],
  noktalar: [],
  sinirlar: [],
  atlanan: {},
});
test("yukseklik sirasi: height, kat, komsu, tahmin", () => {
  const s = binaKur(ham(b(1, { height: "14 m" }), b(2, { "building:levels": "5" }, 20)), bosDuzeltme);
  expect(s.map((q) => q.h)).toEqual([14, 15.8]);
  expect(s.every((q) => q.gercek)).toBe(true);
  const k = binaKur(
    ham(
      b(1, { "building:levels": "4" }, 20),
      b(2, { "building:levels": "5" }, 40),
      b(3, { "building:levels": "9" }, 60),
      b(4, {}),
    ),
    bosDuzeltme,
  );
  expect(k[3].h).toBe(15.8);
  expect(k[3].gercek).toBe(false);
  const t = Array.from({ length: 40 }, (_, i) => binaKur(ham(b(100 + i, {})), bosDuzeltme)[0].h);
  expect(new Set(t)).toEqual(new Set([12.8, 15.8, 18.8]));
  expect(binaKur(ham(b(100, {})), bosDuzeltme)[0].h).toBe(t[0]);
});
test("yeralti yapisi cizilmez, sundurma ve giris kapisi alti acik", () => {
  const s = binaKur(
    ham(
      b(1, { location: "underground" }),
      b(2, { building: "yes", layer: "-2" }),
      b(3, { building: "roof", layer: "1" }),
      b(4, { building: "gate" }),
    ),
    bosDuzeltme,
  );
  expect(s.map((q) => [q.kimlik, q.taban])).toEqual([
    [3, 4.5],
    [4, 4.5],
  ]);
  expect(s[0].h).toBeCloseTo(5.3);
  expect(s[1].h).toBeCloseTo(5.3);
});
test("tur, yon ve duzeltmeler", () => {
  const h = ham(b(1, { building: "mosque" }), b(2, { building: "warehouse" }), b(3, {}), b(4, {}));
  const s = binaKur(h, { ...bosDuzeltme, silBina: [3], ustGecit: [4] });
  expect(s.map((q) => q.tur)).toEqual(["cami", "sanayi", "konut"]);
  expect(s[2].taban).toBe(4.5);
  expect(s[0].taban).toBe(0);
});
test("bina turu: etiket, bulundugu alan, en son buyukluk", () => {
  const buyuk = 55; // 3025 m2
  const tur = (etiket: Record<string, string>, k = buyuk, alan?: Record<string, string>) => {
    const h = ham(b(1, etiket, 0, k));
    if (alan) h.alanlar.push({ ...b(2, {}, -50, 200), etiket: alan });
    return binaKur(h, bosDuzeltme)[0].tur;
  };
  expect(tur({ amenity: "library" })).toBe("kamu");
  expect(tur({ amenity: "townhall" })).toBe("kamu");
  expect(tur({ building: "dormitory" })).toBe("konut");
  expect(tur({ building: "apartments" })).toBe("konut");
  expect(tur({ building: "industrial" })).toBe("sanayi");
  expect(tur({ building: "industrial", office: "company" }, 15)).toBe("sanayi");
  expect(tur({})).toBe("kamu");
  expect(tur({}, buyuk, { landuse: "industrial" })).toBe("sanayi");
  expect(tur({}, 14)).toBe("konut");
  expect(tur({}, 14, { amenity: "school" })).toBe("kamu");
  expect(tur({ building: "residential" }, 14, { amenity: "university" })).toBe("konut");
});
