import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { araziKur, demOku, izgaraAlan, parcaArazi, type AraziSonucu } from "../araclar/arazi";
import { zeminGirdisi } from "../araclar/girdi";
import { ACIKLIK, caprazlar, SURULEBILIR, type Yol } from "../araclar/yollar";
import { Arazi, araziCoz, araziYaz, KENAR } from "@/ortak/arazi";
import type { Parca, Temel } from "@/ortak/bicim";
import { uzaklik, type Nokta } from "@/ortak/geo";

const yol = (kimlik: number, dugum: number[], p: Nokta[], y = p.map(() => 0), sinif = 4): Yol => ({
  kimlik,
  sinif,
  g: 6,
  kot: 0,
  tekYon: false,
  serit: 2,
  ad: "",
  dugum,
  p,
  y,
});
/** Her yolun mutlak boyuna egimi, 4 m'den uzun parcalarda. */
const egimler = (l: Yol[], h: (x: number, z: number) => number) =>
  l.flatMap((q) => {
    const s: { e: number; y: Yol; p: Nokta }[] = [];
    for (let i = 1; i < q.p.length; i++) {
      const L = uzaklik(q.p[i - 1], q.p[i]),
        n = Math.max(1, Math.round(L / 10));
      if (L < 4) continue;
      const k = (t: number) => {
        const x = q.p[i - 1][0] + (q.p[i][0] - q.p[i - 1][0]) * t,
          z = q.p[i - 1][1] + (q.p[i][1] - q.p[i - 1][1]) * t;
        return h(x, z) + q.y[i - 1] + (q.y[i] - q.y[i - 1]) * t;
      };
      for (let j = 0; j < n; j++) s.push({ e: (Math.abs(k((j + 1) / n) - k(j / n)) / L) * n, y: q, p: q.p[i] });
    }
    return s;
  });

test("yukseklik dizisi yazilip okununca cm'ye yuvarlanir", () => {
  const h = Array.from({ length: KENAR * KENAR }, (_, i) => 90 + Math.sin(i / 7) * 3);
  araziCoz(araziYaz(h)).forEach((v, i) => expect(Math.abs(v - h[i])).toBeLessThan(0.0051));
});
test("arazi: izgara aralarinda dogrusal, parca yoksa kaba alan, o da yoksa 0", () => {
  const a = new Arazi({ x0: -500, z0: -500, adim: 50, en: 21, h: Array(21 * 21).fill(300) });
  expect(a.oku(10, 10)).toBe(30);
  const h: number[] = [];
  for (let j = 0; j < KENAR; j++) for (let i = 0; i < KENAR; i++) h.push(i * 0.1 + j * 0.2);
  a.ekle("0_0", araziYaz(h));
  expect(a.oku(3.75, 5)).toBeCloseTo(0.15 + 0.4, 5);
  expect(a.egim(100, 100)[0]).toBeCloseTo(0.04, 3);
  expect(a.egim(100, 100)[1]).toBeCloseTo(0.08, 3);
  expect(new Arazi().oku(5, 5)).toBe(0);
  a.cikar("0_0");
  expect(a.oku(3.75, 5)).toBe(30);
});
test("dik arazide yol egim sinirina iner, enine duz kalir", () => {
  const dem = (x: number) => 20 * Math.tanh(x / 25);
  const s = araziKur(
    [
      yol(
        1,
        [1, 2, 3],
        [
          [-200, 0],
          [0, 0],
          [200, 0],
        ],
      ),
    ],
    { dem, raylar: [], duzler: [] },
  );
  expect(Math.max(...egimler(s.yollar, s.alan).map((q) => q.e))).toBeLessThan(0.21);
  for (const x of [-60, -10, 0, 25, 90]) expect(Math.abs(s.alan(x, 3) - s.alan(x, -3))).toBeLessThan(0.02);
  expect(s.alan(0, 80)).toBeCloseTo(0, 1);
});
test("vadi ustundeki kopru duz gecer, altindaki yola aciklik kalir", () => {
  const dem = (x: number) => -6 * Math.exp(-((x / 25) ** 2));
  const ust = yol(
      1,
      [1, 2, 3, 4],
      [
        [-200, 0],
        [-60, 0],
        [60, 0],
        [200, 0],
      ],
      [0, 6, 6, 0],
      1,
    ),
    alt = yol(
      2,
      [5, 6],
      [
        [1.3, -100],
        [1.3, 100],
      ],
    );
  ust.kot = 1;
  const s = araziKur([ust, alt], { dem, raylar: [], duzler: [] });
  expect(Math.max(...egimler(s.yollar, s.alan).map((q) => q.e))).toBeLessThan(0.121);
  const c = caprazlar(s.yollar);
  expect(c).toHaveLength(1);
  expect(c[0].fark).toBeGreaterThanOrEqual(ACIKLIK - 0.05);
});

let g: ReturnType<typeof zeminGirdisi>, s: AraziSonucu;
beforeAll(() => {
  g = zeminGirdisi();
  s = g.arazi;
}, 120000);
test("gercek yukseltiler: Meydan 119, Karadut 96, bati duzlugu alcak", () => {
  expect(Math.abs(s.alan(672, -1000) - 119)).toBeLessThan(4);
  expect(Math.abs(s.alan(1392, -1027) - 96)).toBeLessThan(4);
  expect(s.alan(-1300, -700)).toBeLessThan(15);
  expect(demOku()(672, -1000)).toBeGreaterThan(114);
});
test("yol egimleri sinirda", () => {
  const e = egimler(
      g.yollar.filter((y) => y.sinif <= SURULEBILIR),
      s.alan,
    ),
    asan = e.filter((q) => q.e > 0.25);
  expect(asan.map((q) => [q.y.kimlik, +q.e.toFixed(2), q.p.map(Math.round)])).toEqual([]);
  const ana = e.filter((q) => q.y.sinif <= 1 && q.y.y.every((h) => h === 0)).map((q) => q.e);
  expect(ana.sort((a, b) => a - b)[Math.floor(ana.length * 0.99)]).toBeLessThan(0.1);
});
test("farkli katli kesismede aciklik kalir", () => {
  const dar = caprazlar(g.yollar).filter((c) => c.kotFarkli && c.fark < ACIKLIK - 0.15);
  expect(dar.map((c) => [c.a, c.b, +c.fark.toFixed(2)])).toEqual([]);
});
test("yol enine duz", () => {
  const f: number[] = [];
  for (const y of g.yollar)
    if (y.sinif <= 4 && y.kot === 0 && y.y.every((h) => !h))
      for (let i = 1; i < y.p.length; i++) {
        const [a, b] = [y.p[i - 1], y.p[i]],
          L = uzaklik(a, b);
        if (L < 40) continue;
        const nx = -(b[1] - a[1]) / L,
          nz = (b[0] - a[0]) / L,
          x = (a[0] + b[0]) / 2,
          z = (a[1] + b[1]) / 2;
        f.push(Math.abs(s.alan(x + nx * 2.5, z + nz * 2.5) - s.alan(x - nx * 2.5, z - nz * 2.5)));
      }
  f.sort((a, b) => a - b);
  expect(f.length).toBeGreaterThan(300);
  expect(f[Math.floor(f.length * 0.97)]).toBeLessThan(0.06);
});
test.skipIf(!existsSync("public/harita/temel.json"))("harita dosyalari: komsu kenarlar ayni, kaba alan 700 m asar", () => {
  const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}`, "utf8")) as T,
    t = oku<Temel>("temel.json"),
    e = new Map(
      readdirSync("public/harita")
        .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
        .map((f) => [f.slice(0, -5), araziCoz(oku<Parca>(f).e!)]),
    );
  expect(e.size).toBe(t.parcalar.length);
  let n = 0;
  for (const [ad, h] of e) {
    expect(h.length).toBe(KENAR * KENAR);
    const [u, v] = ad.split("_").map(Number),
      d = e.get(`${u + 1}_${v}`),
      a = e.get(`${u}_${v + 1}`);
    for (let i = 0; i < KENAR; i++) {
      if (d) expect(h[i * KENAR + KENAR - 1]).toBe(d[i * KENAR]);
      if (a) expect(h[(KENAR - 1) * KENAR + i]).toBe(a[i]);
    }
    n += +!!d;
  }
  expect(n).toBeGreaterThan(100);
  expect(t.kaba.x0).toBeLessThan(-2100);
});

test("kopru tabliyesi altindaki yarigi izlemez: kisa aralikta egimi sicramaz", () => {
  const alan = izgaraAlan(s.alan),
    dosya = new Arazi(),
    kotu: string[] = [];
  dosya.ekle("-5_-2", parcaArazi(s.alan, "-5_-2"));
  for (const x of [-1240.3, -1100, -1003.7]) expect(alan(x, -317.2)).toBeCloseTo(dosya.oku(x, -317.2), 3);
  let n = 0,
    en = 0;
  for (const y of s.yollar) {
    if (y.sinif > SURULEBILIR || !y.y.some((h) => Math.abs(h) > 0.6)) continue;
    const l: number[] = [],
      q: Nokta[] = [];
    let kalan = 0;
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]],
        L = uzaklik(a, b);
      for (; kalan < L; kalan += 2) {
        const t = kalan / L,
          p: Nokta = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        // Yalniz yerden kopuk kisim
        const h = y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t;
        l.push(Math.abs(h) > 0.6 ? alan(...p) + h : NaN);
        q.push(p);
      }
      kalan -= L;
    }
    for (let i = 2; i < l.length; i++) {
      const s = Math.abs(l[i] - 2 * l[i - 1] + l[i - 2]);
      if (!(s >= 0)) continue;
      n++;
      en = Math.max(en, s);
      if (s > 0.25) kotu.push(`${q[i].map(Math.round)} ${s.toFixed(2)}`);
    }
  }
  console.log("tabliye", n, kotu.length, kotu.slice(0, 8).join(" | "));
  expect(n).toBeGreaterThan(1500);
  // Rampanin yere degdigi dort yerde en cok 20 cm'lik tumsek kaliyor
  expect(kotu.length).toBeLessThan(6);
  expect(en).toBeLessThan(0.42);
}, 120_000);
