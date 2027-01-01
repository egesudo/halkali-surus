// Acik isletme verisi: eslemeler gecerli, kayitlar alanin icinde, kisisel alan yok.
import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { TURLER } from "../src/ortak/dukkan";
import { izdusur, sinirda } from "../src/ortak/geo";

type Kayit = [string, string, string, number, number, number, string, number];
const oku = (d: string) => readFileSync(`veri/${d}.json`, "utf8"),
  turler = new Set(TURLER.map((t) => t.ad));
test("esleme tablosundaki her tur oyunda var", () => {
  const t = JSON.parse(oku("yer-turleri")) as { kategori: Record<string, string[]>; ad: [string, string][] };
  for (const k of [...Object.keys(t.kategori), ...t.ad.map((q) => q[1])]) expect(turler).toContain(k);
});
test("en az 700 yer; hepsi alanda ve bilinen turde, telefon ya da adres yok, zincirler isaretli", () => {
  const ham = oku("yerler"),
    y = (JSON.parse(ham) as { yerler: Kayit[] }).yerler;
  expect(y.length).toBeGreaterThan(700);
  expect(new Set(y.map((q) => q[0])).size).toBe(y.length);
  for (const [, ad, tur, enlem, boylam, guven] of y) {
    expect(turler).toContain(tur);
    expect(sinirda(izdusur(enlem, boylam))).toBe(true);
    expect(guven).toBeGreaterThanOrEqual(0.7);
    expect(ad).not.toMatch(/@|https?:|www\.|\+90|0?5\d{2} ?\d{3}|Ä|Å/);
  }
  const zincir = y.filter((q) => /^(a101|şok|migros|bim|starbucks|vodafone)\b/i.test(q[1]));
  expect(zincir.length).toBeGreaterThan(20);
  expect(zincir.filter((q) => !q[7])).toEqual([]);
  expect(y.find((q) => /pastahan/i.test(q[1]) && q[2] === "pastane")).toBeTruthy();
});
