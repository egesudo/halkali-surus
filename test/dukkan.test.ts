import { expect, test } from "vitest";
import { binaKur, bosDuzeltme } from "../araclar/binalar";
import type { Ham, Oge } from "../araclar/oku";
import { APARTMANLAR, osmTuru, TABELALAR, tabelaSec, TURLER } from "../src/ortak/dukkan";

const sira = (ad: string) => TURLER.findIndex((t) => t.ad === ad);
test("en az 20 tur, her birinde en az 3 ayri ad; numara bir bayta sigar", () => {
  expect(TURLER.length).toBeGreaterThanOrEqual(20);
  for (const t of TURLER) expect(t.tabela.length).toBeGreaterThanOrEqual(3);
  expect(new Set(TABELALAR.map((q) => q[0])).size).toBe(TABELALAR.length);
  expect(TABELALAR.length).toBeLessThan(256);
  expect(new Set(APARTMANLAR).size).toBe(APARTMANLAR.length);
  // Turkce buyuk harf: noktasiz I yerine i kalmis ya da tersi olmasin
  for (const [ad] of TABELALAR) expect(ad.split("|")[0]).toBe(ad.split("|")[0].toLocaleUpperCase("tr"));
});
test("bilinmeyen turde yan yana ayni tur gelmez, oto servis cikmaz; bilinen tur korunur", () => {
  for (let i = 0; i < 400; i++) {
    const once = i % 22,
      t = TABELALAR[tabelaSec((i + 0.5) / 400, (i * 0.37) % 1, undefined, once)][2];
    expect(t).not.toBe(once);
    expect(["tamir", "yikama"]).not.toContain(TURLER[t].ad);
    expect(TABELALAR[tabelaSec(0.3, i / 400, sira("eczane"), sira("eczane"))][2]).toBe(sira("eczane"));
  }
});
test("haritadaki eczane, icinde ya da 9 m yakinindaki binaya eczane tabelasi verir", () => {
  const bina = (kimlik: number, x: number, e = {}): Oge => ({
      kimlik,
      etiket: { building: "yes", ...e },
      dugum: [],
      p: [
        [x, 0],
        [x + 12, 0],
        [x + 12, 12],
        [x, 12],
      ],
    }),
    nokta = (kimlik: number, x: number, z: number, etiket: Record<string, string>): Oge => ({
      kimlik,
      etiket,
      dugum: [kimlik],
      p: [[x, z]],
    }),
    h: Ham = {
      binalar: [bina(1, 0), bina(2, 40), bina(3, 80, { shop: "butcher" }), bina(4, 120)],
      yollar: [],
      raylar: [],
      alanlar: [],
      noktalar: [
        nokta(9, 6, 6, { amenity: "pharmacy" }),
        nokta(10, 46, -5, { shop: "bakery" }),
        nokta(11, 126, -14, { shop: "bakery" }),
      ],
      sinirlar: [],
      atlanan: {},
    },
    s = binaKur(h, bosDuzeltme);
  expect(s.map((q) => q.yerler.map((y) => y.tur))).toEqual([[sira("eczane")], [sira("firin")], [sira("kasap")], []]);
  expect(s.map((q) => q.dukkan)).toEqual([true, true, true, false]);
  expect(osmTuru({ amenity: "bank" })).toBeUndefined();
});
