import * as THREE from "three";
import { expect, test } from "vitest";
import type { BinaKaydi, BinaTuru } from "../src/ortak/bicim";
import { SINIFLAR, sinifNo, type Sinif } from "../src/ortak/sinif";
import { duvarKodu, yakinParcala, yuzBoyasi } from "../src/oyun/dunya/bina";
import { agirlikli, gorunum, KAPLAMA, KURALLAR } from "../src/oyun/dunya/cephe/kural";
import { binaPlani } from "../src/oyun/dunya/plan";
const TUR: Partial<Record<Sinif, BinaTuru>> = {
  okul: "kamu",
  universite: "kamu",
  hastane: "kamu",
  isMerkezi: "kamu",
  carsi: "kamu",
  sanayi: "sanayi",
  cami: "cami",
};
const bina = (s: Sinif, i: number, h = 15.8, w = 22, d = 14, ek: Partial<BinaKaydi> = {}): BinaKaydi => ({
  i,
  t: TUR[s] ?? "konut",
  c: sinifNo(s),
  p: [0, 0, w, 0, w, d, 0, d].map((v) => Math.round(v * 10)),
  h: Math.round(h * 10),
  ...ek,
});
const sokak = (_x: number, z: number) => (z > 17 ? 0.05 : 0.15),
  plan = (b: BinaKaydi) => binaPlani([b], sokak)[0];
test("her sinifta aciklik bolmenin ve katin icinde, ust uste binmez", () => {
  for (const s of SINIFLAR)
    for (const [h, w, d] of [
      [15.8, 22, 14],
      [3.2, 9, 7],
      [2.5, 6, 5],
      [6.8, 60, 31],
      [99, 26, 26],
      [12.8, 11, 2.9],
    ])
      for (let i = 1; i < 12; i++) {
        const p = plan(bina(s, i * 31, h, w, d));
        expect(p.sinif).toBe(s);
        for (const c of p.cepheler) {
          const l = [...c.acikliklar].sort((a, b) => a.kat - b.kat || a.x0 - b.x0);
          l.forEach((a, j) => {
            expect(a.x0).toBeGreaterThan(0);
            expect(a.x1).toBeLessThan(c.L);
            expect(a.x1 - a.x0).toBeGreaterThan(0.3);
            expect(a.y1).toBeGreaterThan(a.y0);
            expect(a.y1).toBeLessThan(p.h - 0.1);
            if (j && l[j - 1].kat === a.kat) expect(a.x0).toBeGreaterThanOrEqual(l[j - 1].x1 - 1e-6);
          });
        }
      }
});
test("balkon yalniz konutta; fabrika tek hacimli ve genis kapili", () => {
  for (const s of ["okul", "hastane", "isMerkezi", "universite", "carsi", "sanayi", "cami", "tekKat"] as const)
    for (let i = 0; i < 20; i++) expect(plan(bina(s, i)).cepheler.flatMap((c) => c.balkonlar)).toHaveLength(0);
  const f = plan(bina("sanayi", 4, 7.5, 60, 31));
  expect(f.kat).toBe(1);
  expect(f.cepheler.flatMap((c) => c.acikliklar).some((a) => a.t === "fabrika")).toBe(true);
  expect(plan(bina("yeniApartman", 8)).cepheler.flatMap((c) => c.balkonlar).length).toBeGreaterThan(0);
});
test("sinif kat sayisini degistirmez", () => {
  for (const s of SINIFLAR.filter((q) => q !== "sanayi"))
    for (let k = 2; k < 16; k++) expect(plan(bina(s, k, k * 3 + 0.8)).kat).toBe(k);
});
test("ayni sitenin bloklari ayni renkte ve duzende", () => {
  const a = plan(bina("site", 11, 30, 22, 14, { g: 5 })),
    b = plan(bina("site", 987, 30, 22, 14, { g: 5 }));
  expect([b.renk, b.vurgu, b.kaplama, b.yas, b.cati]).toEqual([a.renk, a.vurgu, a.kaplama, a.yas, a.cati]);
  expect(b.cepheler.map((c) => c.balkonlar.length)).toEqual(a.cepheler.map((c) => c.balkonlar.length));
});
test("eskime sinifa uyar: yeni binada boyasiz yuz ve yama yok, eskilerin bir kisminda var", () => {
  let boyasiz = 0;
  for (let i = 0; i < 200; i++) {
    for (const s of ["yeniApartman", "site", "hastane"] as const) {
      const p = plan(bina(s, i));
      expect(p.yas).toBe(0);
      expect(p.cepheler.some((c) => c.boyasiz)).toBe(false);
    }
    const e = plan(bina("eskiApartman", i));
    expect(e.cepheler.filter((c) => c.tur === "sokak").some((c) => c.boyasiz)).toBe(false);
    if (e.cepheler.some((c) => c.boyasiz)) boyasiz++;
  }
  expect(boyasiz).toBeGreaterThan(30);
  expect(boyasiz).toBeLessThan(110);
});
test("kaplama kodu duvarin u degerinden geri okunur", () => {
  for (const k of Object.values(KAPLAMA))
    for (const y of [0, 1, 2]) {
      const u = Math.floor((duvarKodu(k, y) + 100 / 2.4) / 128);
      expect([u % 16, Math.floor(u / 16)]).toEqual([k, y]);
    }
  const p = plan(bina("eskiApartman", 3)),
    c = { ...p.cepheler[0], boyasiz: 2 as const };
  expect(Math.floor(yuzBoyasi(p, c).kod / 128) % 16).toBe(KAPLAMA.tugla);
});
test("yakin gorunum her sinifta bozuk sayi ve cephe disina tasan ek uretmez", () => {
  for (const s of SINIFLAR)
    for (const [h, w] of [
      [15.8, 22],
      [2.6, 7],
      [60, 30],
    ]) {
      const p = plan(bina(s, 77, h, w, 14)),
        y = yakinParcala([p]);
      expect(y.siva.k.every(Number.isFinite)).toBe(true);
      const v = new THREE.Vector3();
      for (const { m } of y.T.values())
        for (const x of m) {
          expect(x.elements.every(Number.isFinite)).toBe(true);
          v.setFromMatrixPosition(x);
          expect(v.x).toBeGreaterThan(-4);
          expect(v.x).toBeLessThan(w + 4);
          expect(v.y).toBeLessThan(h + 8);
        }
    }
});
test("kural tablosu tam: agirliklar ve renkler bos degil", () => {
  for (const s of SINIFLAR) {
    const R = KURALLAR[s];
    expect(R.renk.length && R.vurgu.length && R.cerceve.length && R.kaplama.length).toBeGreaterThan(0);
    expect(Object.values(KAPLAMA)).toContain(gorunum(9, s).kaplama);
  }
  expect(
    agirlikli(
      [
        ["a", 1],
        ["b", 3],
      ],
      0.2,
    ),
  ).toBe("a");
  expect(
    agirlikli(
      [
        ["a", 1],
        ["b", 3],
      ],
      0.3,
    ),
  ).toBe("b");
});
