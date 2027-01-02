import { expect, test } from "vitest";
import { daralt, zeminKur } from "../araclar/zemin";
import type { Yol } from "../araclar/yollar";
import type { Bina } from "../araclar/binalar";
import { alan, icinde, type Nokta } from "../src/ortak/geo";
import type { ZeminKaydi, ZeminTuru } from "../src/ortak/bicim";

const yol = (kimlik: number, p: Nokta[], ek: Partial<Yol> = {}): Yol => ({
  kimlik,
  sinif: 4,
  g: 6,
  kot: 0,
  tekYon: false,
  serit: 2,
  ad: "",
  dugum: p.map((_, i) => kimlik * 10 + i),
  p,
  y: p.map(() => 0),
  ...ek,
});
const halka = (r: number[]): Nokta[] => {
  const s: Nokta[] = [];
  for (let i = 0; i < r.length; i += 3) s.push([r[i] / 100, r[i + 1] / 100]);
  return s;
};
const var_ = (z: ZeminKaydi[], m: ZeminTuru, q: Nokta) =>
  z.some((k) => k.m === m && icinde(q, halka(k.r[0])) && !k.r.slice(1).some((d) => icinde(q, halka(d))));
const alanlar = (z: ZeminKaydi[], ...m: ZeminTuru[]) =>
  z
    .filter((k) => m.includes(k.m))
    .reduce((t, k) => t + Math.abs(alan(halka(k.r[0]))) - k.r.slice(1).reduce((s, d) => s + Math.abs(alan(halka(d))), 0), 0);
const yollar = [
  yol(1, [
    [-50, 125],
    [125, 125],
  ]),
  yol(2, [
    [125, 125],
    [300, 125],
  ]),
  yol(3, [
    [125, 125],
    [125, 300],
  ]),
];
yollar[1].dugum[0] = yollar[2].dugum[0] = yollar[0].dugum[1];
const P = zeminKur(yollar, [], [], [[60, 125]]),
  z = P.get("0_0")!;

test("yuzeyler parcayi bosluksuz ve ust uste binmeden kaplar", () => {
  expect(alanlar(z.z, "asfalt", "bordur", "kaldirim", "plaka", "yaya", "avlu", "cim", "arsa", "dokme")).toBeCloseTo(62500, -2);
  expect(
    Math.abs(alanlar(z.z, "asfalt", "bordur", "kaldirim", "plaka", "yaya", "avlu", "cim", "arsa", "dokme") - 62500),
  ).toBeLessThan(5);
});
test("yol eni dogru; kaldirim yolun ustune tasmaz; kose yuvarlak", () => {
  expect(var_(z.z, "asfalt", [30, 127.9])).toBe(true);
  expect(var_(z.z, "asfalt", [30, 128.1])).toBe(false);
  expect(var_(z.z, "kaldirim", [30, 129])).toBe(true);
  for (const q of [
    [125, 125],
    [127, 126],
    [125, 140],
  ] as Nokta[]) {
    expect(var_(z.z, "kaldirim", q)).toBe(false);
    expect(var_(z.z, "bordur", q)).toBe(false);
  }
  expect(var_(z.z, "asfalt", [128.6, 128.6])).toBe(true);
  expect(var_(z.z, "asfalt", [131.5, 131.5])).toBe(false);
});
const kotlar = (m: ZeminTuru) =>
  z.z
    .filter((k) => k.m === m)
    .flatMap((k) => k.r.flatMap((r) => r.flatMap((_, i) => (i % 3 ? [] : [[r[i] / 100, r[i + 1] / 100, r[i + 2]] as const]))));
test("bombe %2; bordur 15 cm, gecitte 2 cm", () => {
  const a = kotlar("asfalt").filter((q) => q[0] < 40 && q[0] > 2);
  for (const q of kotlar("asfalt")) expect(q[2]).toBeGreaterThanOrEqual(0);
  expect(a.length === 0 || Math.max(...a.map((q) => q[2])) <= 60).toBe(true);
  expect(
    Math.max(
      ...kotlar("asfalt")
        .filter((q) => q[0] < 110)
        .map((q) => q[2]),
    ),
  ).toBeCloseTo(48, -1);
  const b = kotlar("bordur");
  expect(Math.max(...b.map((q) => q[2]))).toBe(150);
  const g = b.filter((q) => Math.abs(q[0] - 60) < 1.3 && Math.abs(q[1] - 125) < 4);
  expect(g.length).toBeGreaterThan(2);
  for (const q of g) expect(q[2]).toBe(20);
  expect(z.c).toHaveLength(1);
  expect(z.c[0].g).toBeCloseTo(600, -1);
  expect(z.k.length).toBeGreaterThan(0);
});
test("bina asfalti keser, kotlu yol zemine girmez, girdi ayniysa cikti ayni", () => {
  const b = {
    kimlik: 1,
    tur: "konut",
    p: [
      [20, 127],
      [40, 127],
      [40, 140],
      [20, 140],
    ] as Nokta[],
    delik: [],
    taban: 0,
    h: 10,
    gercek: false,
    dukkan: false,
    yerler: [],
    sinif: "eskiApartman",
    grup: 0,
  } as unknown as Bina;
  const q = zeminKur(
    [
      yollar[0],
      yol(
        9,
        [
          [60, 20],
          [60, 80],
        ],
        { y: [6, 6] },
      ),
    ],
    [b],
    [],
    [],
  ).get("0_0")!;
  expect(var_(q.z, "asfalt", [30, 127.2])).toBe(false);
  expect(var_(q.z, "asfalt", [60, 50])).toBe(false);
  expect(var_(q.z, "avlu", [30, 143])).toBe(true);
  expect(JSON.stringify([...zeminKur(yollar, [], [], [[60, 125]])])).toBe(JSON.stringify([...P]));
});
test("binaya yakin yol boydan boya daralir, en cok ucte bir", () => {
  const b = (z: number) =>
    ({
      kimlik: 1,
      tur: "konut",
      p: [
        [20, z],
        [40, z],
        [40, z + 10],
        [20, z + 10],
      ] as Nokta[],
      delik: [],
      taban: 0,
      h: 10,
    }) as unknown as Bina;
  expect(daralt([yollar[0]], [b(128.1)])[0].g).toBeCloseTo(4.6, 1);
  expect(daralt([yollar[0]], [b(126)])[0].g).toBeCloseTo(4, 1);
  expect(daralt([yollar[0]], [b(140)])[0].g).toBe(6);
});
test("sik dokuda bina araligi avludur, kaldirim kenarina bahce duvari gelir; dukkan onu acik kalir", () => {
  const b = (kimlik: number, x: number, dukkan = false): Bina =>
      ({
        kimlik,
        tur: "konut",
        p: [
          [x, 136],
          [x + 14, 136],
          [x + 14, 150],
          [x, 150],
        ],
        delik: [],
        taban: 0,
        h: 15,
        gercek: false,
        dukkan,
        yerler: [],
        sinif: "eskiApartman",
        grup: 0,
      }) as Bina,
    q = zeminKur(
      [
        yol(1, [
          [-50, 125],
          [300, 125],
        ]),
      ],
      [b(1, 40), b(2, 70), b(3, 150, true)],
      [],
      [],
    ).get("0_0")!;
  expect(var_(q.z, "avlu", [62, 143])).toBe(true);
  expect(var_(q.z, "arsa", [110, 143])).toBe(true);
  const duvar = q.w
    .filter((c) => c[0] === 0)
    .flatMap((c) =>
      c
        .slice(1)
        .filter((_, i) => i % 2 === 0)
        .map((x) => x / 100),
    );
  expect(duvar.length).toBeGreaterThan(0);
  expect(duvar.every((x) => x < 125 || x > 180)).toBe(true);
});

test("okul avlusu beton, site bahcesi cim; parmaklik alanin kenarinda, yolda ve binada degil, kapisi var", () => {
  const kare = (x: number, z: number, a: number): Nokta[] => [
      [x, z],
      [x + a, z],
      [x + a, z + a],
      [x, z + a],
    ],
    okul = { kimlik: 9, tur: "kamu", p: kare(40, 150, 20), delik: [], taban: 0, h: 12, yerler: [] } as unknown as Bina,
    q = zeminKur(
      [
        yol(1, [
          [-50, 125],
          [300, 125],
        ]),
      ],
      [okul],
      [
        { t: "sert", p: kare(20, 120, 80), cit: true },
        { t: "bakimli", p: kare(140, 140, 80), cit: true },
        { t: "yesil", p: kare(150, 150, 20) },
      ],
      [],
    ).get("0_0")!;
  expect(var_(q.z, "dokme", [90, 190])).toBe(true);
  expect(var_(q.z, "cim", [200, 200])).toBe(true);
  expect(var_(q.z, "arsa", [120, 200])).toBe(true);
  const cit = q.w.filter((c) => c[0] === 2).map((c) => halka2(c.slice(1)));
  expect(cit.length).toBeGreaterThan(4);
  const boy = cit.reduce((t, l) => t + l.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - l[i][0], b[1] - l[i][1]), 0), 0);
  expect(boy).toBeGreaterThan(400);
  expect(boy).toBeLessThan(610);
  for (const l of cit)
    for (const k of l) {
      expect(k[1] < 121 || k[1] > 129).toBe(true);
      expect(icinde(k, okul.p)).toBe(false);
    }
});
const halka2 = (r: number[]): Nokta[] => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 100, r[i * 2 + 1] / 100]);
