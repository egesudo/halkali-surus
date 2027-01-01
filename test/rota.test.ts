import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Kroki, Temel } from "../src/ortak/bicim";
import { ara, type DizinKaydi } from "../src/ortak/dizin";
import { rotaBul, RotaIzi, sokakBulucu, tarif, yayaAgi, type Rota } from "../src/oyun/rota";
import type { TrafikAgi } from "../src/oyun/trafik/serit";

const oku = <T>(ad: string) => JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")) as T,
  ag = oku<TrafikAgi>("trafik"),
  dizin = oku<DizinKaydi[]>("dizin"),
  sokak = sokakBulucu(oku<Kroki>("kroki"), oku<Temel>("temel").adlar),
  saglam = (r: Rota) => {
    for (let i = 1; i < r.p.length; i++) {
      const u = Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]);
      expect(u).toBeLessThan(620);
      expect(r.u[i]).toBeGreaterThan(r.u[i - 1]);
    }
    for (const d of r.donus) expect(d.u).toBeLessThanOrEqual(r.u.at(-1)! + 3);
  };
/** 200 m'lik kare blok: 0 guneye, 1 doguya, 2 batiya; kavsakta iki donus. */
const s = (p: number[], b: number, u: number) => ({ p: p.map((v) => v * 10), s: 3, v: 10, g: 70, b, u, dur: 0 }),
  kucuk: TrafikAgi = {
    s: [s([0, 0, 0, 100], 0, 1), s([5, 105, 100, 105], 1, 2), s([-5, 105, -100, 105], 1, 3)],
    k: [
      { p: [0, 0], b: [], x: [] },
      {
        p: [0, 1000],
        b: [
          [0, 1, 90],
          [0, 2, -90],
        ],
        x: [],
      },
      { p: [0, 0], b: [], x: [] },
      { p: [0, 0], b: [], x: [] },
    ],
    c: [],
  };

test("guneye giderken dogu soldadir, bati sagdadir", () => {
  const a = rotaBul(kucuk, { x: 0, z: 10 }, { x: 80, z: 108 })!,
    b = rotaBul(kucuk, { x: 0, z: 10 }, { x: -80, z: 108 })!;
  expect(a.donus.map((d) => d.tur)).toEqual(["sol"]);
  expect(b.donus.map((d) => d.tur)).toEqual(["sag"]);
  expect(a.u.at(-1)!).toBeCloseTo(90 + Math.hypot(5, 5) + 75, 0);
});
test("ayni seritte geride kalan yere bu agda gidilemez, ileridekine dogrudan gidilir", () => {
  expect(rotaBul(kucuk, { x: 0, z: 50 }, { x: 0, z: 20 })).toBeUndefined();
  const r = rotaBul(kucuk, { x: 0, z: 20 }, { x: 0, z: 50 })!;
  expect(r.u.at(-1)).toBeCloseTo(30, 0);
  expect(r.donus).toEqual([]);
});
test("gercek ag: yer ciftlerinin hemen hepsi arasinda kopuksuz yol var, cabuk bulunur", () => {
  let bulunan = 0,
    n = 0,
    t = 0,
    enUzun = 0;
  for (let i = 0; i < 120; i++) {
    const a = dizin[(i * 397) % dizin.length],
      b = dizin[(i * 811 + 53) % dizin.length];
    if (Math.hypot(a[2] - b[2], a[3] - b[3]) < 80) continue;
    n++;
    const o = performance.now(),
      r = rotaBul(ag, { x: a[2], z: a[3] }, { x: b[2], z: b[3] }, sokak),
      ms = performance.now() - o;
    t += ms;
    enUzun = Math.max(enUzun, i ? ms : 0);
    if (!r) continue;
    bulunan++;
    saglam(r);
    // Kus ucusunun makul bir kati
    expect(r.u.at(-1)!).toBeLessThan(Math.hypot(a[2] - b[2], a[3] - b[3]) * 4 + 3000);
  }
  console.log({ n, bulunan, ortMs: +(t / n).toFixed(1), enUzun: +enUzun.toFixed(1) });
  expect(bulunan / n).toBeGreaterThan(0.95);
  expect(t / n).toBeLessThan(60);
});
test("meydandan pastaneye: son sokak 1. Karadut, iz kalan yolu azaltir, varinca biter", () => {
  const m = ara(dizin, "halkalı meydan", 0, 0)[0],
    c = ara(dizin, "çavuşoğulları", 0, 0)[0],
    r = rotaBul(ag, { x: m[2], z: m[3] }, { x: c[2], z: c[3] }, sokak)!;
  expect(r.donus.at(-1)!.ad).toContain("Karadut");
  const iz = new RotaIzi(r);
  let once = Infinity;
  for (const [x, z] of r.p.filter((_, i) => i % 5 === 0)) {
    const d = iz.guncelle(x + 1, z - 1);
    expect(d.kalan).toBeLessThanOrEqual(once + 3);
    expect(d.sapma).toBeLessThan(3);
    once = d.kalan;
  }
  const [x, z] = r.p.at(-1)!;
  expect(iz.guncelle(x, z).vardi).toBe(true);
  expect(new RotaIzi(r).guncelle(r.p[0][0] + 60, r.p[0][1] + 60).sapma).toBeGreaterThan(20);
  expect(new RotaIzi(r).oklar().length).toBe(9);
});
test("tarif yazisi", () => {
  expect(tarif({ kalan: 900, sapma: 0, vardi: false, siradaki: { tur: "sag", u: 246 } })).toBe("250 m sonra sağa dön");
  expect(tarif({ kalan: 1240, sapma: 0, vardi: false })).toBe("1,2 km düz");
  expect(tarif({ kalan: 90, sapma: 0, vardi: false, siradaki: { tur: "sol", u: 9 } })).toBe("Şimdi sola dön");
});

test("yuruyen tek yonlu yola ters de girer: yolu aractan kisa, kusucusundan cok uzun degil", () => {
  const y = yayaAgi(ag);
  let n = 0,
    kisa = 0;
  for (let i = 0; i < 40; i++) {
    const a = dizin[(i * 397) % dizin.length],
      b = dizin.find(
        (k, j) => j > i * 30 && Math.hypot(k[2] - a[2], k[3] - a[3]) > 150 && Math.hypot(k[2] - a[2], k[3] - a[3]) < 500,
      );
    if (!b) continue;
    const u = Math.hypot(b[2] - a[2], b[3] - a[3]),
      r = rotaBul(y, { x: a[2], z: a[3] }, { x: b[2], z: b[3] }, sokak);
    if (!r) continue;
    saglam(r);
    n++;
    if (r.u.at(-1)! < u * 2.2 + 120) kisa++;
  }
  expect(n).toBeGreaterThan(25);
  expect(kisa / n).toBeGreaterThan(0.85);
});
