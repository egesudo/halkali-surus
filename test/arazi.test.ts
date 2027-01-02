import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { araziKur, demOku, izgaraAlan, parcaArazi, type AraziSonucu } from "../araclar/arazi";
import { zeminGirdisi } from "../araclar/girdi";
import { ACIKLIK, caprazlar, SURULEBILIR, type Yol } from "../araclar/yollar";
import { Arazi, araziCoz, araziYaz, KENAR } from "@/ortak/arazi";
import type { Parca, Temel } from "@/ortak/bicim";
import { icinde, uzaklik, type Nokta } from "@/ortak/geo";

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
  let n = 0;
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
      if (s > 0.33) kotu.push(`${q[i].map(Math.round)} ${s.toFixed(2)}`);
    }
  }
  console.log("tabliye", n, kotu.length, kotu.slice(0, 8).join(" | "));
  expect(n).toBeGreaterThan(1500);
  expect(kotu).toEqual([]);
}, 120_000);
test("yol kenarinda dik toprak yok: sev en cok 1'e 1", () => {
  const al = izgaraAlan(s.alan),
    H = 2.5,
    gor = new Set<string>(),
    dik = new Map<string, number>();
  let n = 0,
    say = 0;
  for (const y of s.yollar) {
    if (y.sinif > SURULEBILIR) continue;
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]],
        L = uzaklik(a, b);
      if (L < 0.5 || Math.abs(y.y[i]) > 3) continue;
      const [ux, uz] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      for (let t = 0; t < L; t += 2)
        for (let w = -y.g / 2 - 6; w <= y.g / 2 + 6; w += 1.25) {
          const X = Math.floor((a[0] + ux * t - uz * w) / H) * H,
            Z = Math.floor((a[1] + uz * t + ux * w) / H) * H,
            ad = `${X},${Z}`;
          if (gor.has(ad)) continue;
          gor.add(ad);
          n++;
          const e = Math.hypot(al(X + H, Z + 1) - al(X, Z + 1), al(X + 1, Z + H) - al(X + 1, Z)) / H;
          if (e <= 1) continue;
          say++;
          const k = `${Math.round(X / 40) * 40},${Math.round(Z / 40) * 40}`;
          dik.set(k, Math.max(dik.get(k) ?? 0, e));
        }
    }
  }
  console.log("sev", n, say, dik.size, [...dik].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, e]) => `${k}=${e.toFixed(1)}`).join(" ")); // prettier-ignore
  expect(n).toBeGreaterThan(400_000);
  expect(say).toBeLessThan(n * 0.0001);
  // Son incelemede cirkin duran yerler: yan yana iki yolun arasi
  for (const [x, z] of [
    [998, -352],
    [818, -312],
  ])
    for (let u = -8; u <= 8; u += 2)
      for (let v = -8; v <= 8; v += 2) {
        const e = Math.hypot(al(x + u + H, z + v) - al(x + u, z + v), al(x + u, z + v + H) - al(x + u, z + v)) / H;
        expect(e, `${x + u},${z + v}`).toBeLessThan(0.62);
      }
}, 120_000);

test("su yuzeyi: gol duz, dere yumusak egimli; kiyida dalgalanmaz", () => {
  const al = izgaraAlan(s.alan);
  let n = 0;
  for (const { t, p } of g.yuzey) {
    if (t !== "su") continue;
    const X = p.map((q) => q[0]),
      Z = p.map((q) => q[1]);
    for (let x = Math.ceil(Math.max(-1500, Math.min(...X)) / 5) * 5; x <= Math.min(1500, Math.max(...X)); x += 5)
      for (let z = Math.ceil(Math.max(-1200, Math.min(...Z)) / 5) * 5; z <= Math.min(1200, Math.max(...Z)); z += 5) {
        // Kiyidan 4 m icerisi: yol kiyiya binse de su orada kendi kotundadir
        if (![0, 1, 2, 3, 4].every((i) => icinde([x + (i % 2 ? (i - 2) * 4 : 0), z + (i && i % 2 === 0 ? (i - 3) * 4 : 0)], p)))
          continue;
        const yol = g.yollar.some((y) =>
          y.p.some((b, i) => {
            const a = y.p[Math.max(0, i - 1)],
              [dx, dz] = [b[0] - a[0], b[1] - a[1]],
              t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 20;
          }),
        );
        if (yol) continue;
        n++;
        const e = Math.hypot(al(x + 2.5, z) - al(x - 2.5, z), al(x, z + 2.5) - al(x, z - 2.5)) / 5;
        expect(e, `${x},${z}`).toBeLessThan(0.25);
      }
  }
  expect(n).toBeGreaterThan(200);
}, 120_000);
