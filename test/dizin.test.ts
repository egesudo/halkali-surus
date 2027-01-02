import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { zincirMi } from "../araclar/yerler";
import { ara, DIZIN_TUR, kamuTur, type DizinKaydi } from "../src/ortak/dizin";
import { izdusur } from "../src/ortak/geo";
import { elleAlanda } from "../src/ortak/elle";

const d = JSON.parse(readFileSync("public/harita/dizin.json", "utf8")) as DizinKaydi[],
  ilk = (m: string, x = 1200, z = -900) => ara(d, m, x, z)[0];
test("arama: Turkce harf, ek ve buyukluk ayirmaz; bilinen yerler yerinde", () => {
  for (const m of ["cavusoglu", "ÇAVUŞOĞULLARI", "çavuşoğulları pastanesi"]) {
    expect(ilk(m)[0]).toBe("Çavuşoğulları Pastanesi");
    expect(DIZIN_TUR[ilk(m)[1]]).toBe("Pastane");
  }
  // Adresi 1. Karadut Sokagi: yer, sokaga bakan vitrinin onudur
  expect(Math.hypot(ilk("cavusoglu")[2] - 1370.5, ilk("cavusoglu")[3] + 978.5)).toBeLessThan(15);
  const [x, z] = izdusur(41.0357, 28.7885),
    m = ara(d, "halkalı meydan", 0, 0)[0];
  expect(m[0]).toBe("Halkalı Meydan");
  expect(Math.hypot(m[2] - x, m[3] - z)).toBeLessThan(15);
  expect(ara(d, "kent hast", 0, 0)[0][1]).toBe(kamuTur("Hastane"));
  expect(ilk("1. karadut")[0]).toContain("Karadut");
});
test("tur adiyla arayinca en yakin gelir; bos arama sonuc vermez", () => {
  const l = ara(d, "eczane", 1149, -973, 5);
  expect(l.length).toBe(5);
  expect(l.every((k) => DIZIN_TUR[k[1]] === "Eczane")).toBe(true);
  expect(ara(d, "  ", 0, 0)).toEqual([]);
  expect(ara(d, "olmayanyer", 0, 0)).toEqual([]);
});
test("dizinde zincir marka yok, her kaydin turu ve yeri var", () => {
  expect(d.length).toBeGreaterThan(1000);
  for (const [ad, t, x, z] of d) {
    expect(DIZIN_TUR[t], ad).toBeTruthy();
    expect(Number.isFinite(x + z)).toBe(true);
    // Gercek marka adi yalniz elle modellenen kavsakta durur
    if (t < 24) expect(zincirMi(ad) && !elleAlanda([x, z]), ad).toBe(false);
  }
});
