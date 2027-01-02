// Meydan hattinin binalari: mavi camli ofis blogu, yanindaki is yeri, metro santiyesinin yonetim binasi, okul ve kose kafesi. Olculer fotograflardan.
import type { Nokta } from "../../../../ortak/geo";
import type { MeydanAdi } from "../../../../ortak/meydan";
import type { BinaPlani } from "../../plan";
import { panolu, sivali, type Kaplama, type V3, type Yapi, type Yuz } from "../yuz";
import { cami } from "./cami";
import { ayna, govde, otele, renk, sacak, tabla, yuvarlak, yuzAB } from "./cizim";

const dip = (p: BinaPlani) => -Math.max(0.5, ...p.cepheler.map((c) => c.alt.bosluk)) - 0.6;

/** Serit pencere: mavi cam, ince kayitlar, yatay bolme. */
function serit(b: Yuz, m0: number, m1: number, y0: number, y1: number, cam: number, kayit: number, ara: number, no: number) {
  const n = Math.max(1, Math.round((m1 - m0) / ara)),
    w = (m1 - m0) / n;
  for (let i = 0; i < n; i++) ayna(b, m0 + i * w, m0 + (i + 1) * w, y0, y1, -0.1, cam, no + i);
  b.kutu(m0, m1, y0 - 0.02, y0 + 0.05, -0.12, 0.05, kayit);
  b.kutu(m0, m1, y1 - 0.05, y1 + 0.02, -0.12, 0.03, kayit);
  b.kutu(m0, m1, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.62 + 0.05, -0.1, -0.04, kayit);
  for (let i = 0; i <= n; i++) b.kutu(m0 + i * w - 0.03, m0 + i * w + 0.03, y0, y1, -0.1, -0.03, kayit);
}

const MAVI: Nokta[] = [
  [897.5, -893.7],
  [895.6, -859.6],
  [919.3, -859.7],
  [918, -889],
  [906.3, -894.2],
];
function mavi(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    Z = 4.1,
    K = 3.5,
    U = 18.1,
    pano = panolu(0xf1f3f4, 1.5, 1.16),
    CAM = 0x2f62b8,
    KOYU = 0x2c4a7e,
    SERIT = 0x1f3fa6;
  MAVI.forEach((a, i) => {
    const b = yuzAB(y, a, MAVI[(i + 1) % MAVI.length], F),
      // Kosedeki bos pano bolumu caddeye bakan uzun yuzun guney ucunda
      [s0, s1] = i === 0 ? [1.2, 26.6] : i === 1 ? [1.1, b.L - 3.1] : [0.9, b.L - 0.9],
      zemin = i === 0 ? [2.6, 24.8] : [1.8, b.L - 3],
      n = Math.max(1, Math.round((zemin[1] - zemin[0]) / 3.7)),
      delik = [
        ...[0, 1, 2, 3].map((f) => ({ m0: s0, m1: s1, y0: Z + f * K + 0.95, y1: Z + f * K + 2.75, derin: 0.12 })),
        ...Array.from({ length: n }, (_, j) => {
          const w = (zemin[1] - zemin[0]) / n;
          return { m0: zemin[0] + j * w + 0.45, m1: zemin[0] + (j + 1) * w - 0.45, y0: 0.9, y1: 3.1, derin: 0.12 };
        }),
      ];
    b.yuz(0, b.L, D, 0, sivali(0x8d9195, 1));
    b.duvar(0, b.L, 0, U, pano, delik);
    delik.forEach((d, j) => serit(b, d.m0, d.m1, d.y0, d.y1, j < 4 ? CAM : KOYU, 0xdfe5ea, j < 4 ? 1.55 : 1.4, i * 200 + j * 24));
    // Seritlerin iki ucundaki boydan boya mavi fitiller
    if (i < 2) for (const m of [s0 - 0.5, s1 + 0.06]) b.kutu(m, m + 0.44, Z + 0.35, U, 0, 0.14, SERIT);
    b.kutu(0, b.L, Z - 0.05, Z + 0.06, 0, 0.05, 0xc9ced1);
  });
  sacak(y, MAVI, U - 0.02, U + 1.25, 0.55, F, 0xeff1f2);
  tabla(y, otele(MAVI, 0.1), U + 0.5, F, 0x9a9c9d);
  const b = yuzAB(y, MAVI[0], MAVI[1], F);
  // Cadde tarafindaki kapi: cam kanatlar ve sacak
  b.kutu(26.95, 29.6, 0, 3.1, 0, 0.06, 0x39424b);
  ayna(b, 27.05, 29.5, 0.05, 3, 0.07, KOYU, 7);
  b.kutu(28.24, 28.31, 0.05, 3, 0.07, 0.12, 0xdfe5ea);
  b.kutu(26.6, 29.95, 3.15, 3.35, 0, 1.5, 0xe9ecee);
  b.kutu(26.95, 29.6, D, 0.02, 0, 1.4, 0xa9abab);
  // Cati: asansor kulesi ve klima sanziman kutulari
  for (const [m, o, w, d, h] of [
    [20, -9, 6, 5, 3],
    [9, -7, 2.4, 2, 1.7],
    [12.5, -7.4, 2.4, 2, 1.7],
    [27, -12, 2.4, 2, 1.7],
  ])
    b.kutu(m, m + w, U + 0.5, U + 0.5 + h, o - d, o, 0xb9bcbd);
  if (D < -1.4)
    // Alcalan guney ucunda bodrum menfezleri
    for (const m of [24, 27.5, 31]) b.kutu(m, m + 1.6, -1, -0.45, 0, 0.03, 0x3a4046);
}

const FIT: Nokta[] = [
  [881, -935],
  [872, -911.5],
  [897, -901.6],
  [906, -925],
];
function fit(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    Z = 4.5,
    K = 3.55,
    U = Z + 3 * K,
    beyaz = panolu(0xeceded, 1.4, 1.2),
    CAM = 0x6f8796;
  FIT.forEach((a, i) => {
    const b = yuzAB(y, a, FIT[(i + 1) % 4], F);
    b.yuz(0, b.L, D, 0.3, sivali(0x77797a, 1));
    if (i > 1) {
      // Arka ve yan: sade pencereler
      const n = Math.round(b.L / 3.4),
        l = [0, 1, 2, 3].flatMap((f) =>
          Array.from({ length: n }, (_, j) => {
            const m = ((j + 0.5) * b.L) / n,
              t = f ? Z + (f - 1) * K : 0.2;
            return { m0: m - 0.8, m1: m + 0.8, y0: t + 0.95, y1: t + 2.45 };
          }),
        );
      b.duvar(0, b.L, 0.3, U, sivali(0xd9d8d2, 1), l);
      for (const d of l) b.pencere(d.m0, d.m1, d.y0, d.y1, { renk: 0xe4e6e5 });
      return;
    }
    // Zemin: koyu cerceveli dukkan camlari
    const n = Math.round(b.L / 4.5),
      w = b.L / n;
    b.yuz(0, b.L, 0.3, Z, sivali(0x23252a, 0), -0.35);
    for (let j = 0; j < n; j++) {
      const m = j * w;
      b.kutu(m, m + 0.55, D, Z, -0.4, 0.06, 0xd7d8d6);
      b.camEkle(m + 0.8, m + w - 0.25, 0.45, 3.1, -0.3, j % 2 ? "eczane" : "nalbur");
      b.kutu(m + 0.55, m + w, 0.3, 0.45, -0.4, -0.2, 0x2d2f33);
      b.kutu(m + w / 2 + 0.25, m + w / 2 + 0.33, 0.45, 3.1, -0.3, -0.22, 0x2d2f33);
    }
    b.kutu(0, b.L, 3.15, 4.15, -0.35, 0.16, 0x15130f);
    // Ust katlar: beyaz dikmeler arasinda boydan cam, dosemede egimli pano
    b.yuz(0, b.L, Z, U, beyaz);
    for (let j = 0; j < n; j++) {
      const m0 = j * w + 0.5,
        m1 = (j + 1) * w - 0.1,
        genis = j % 3 !== 2;
      for (let f = 0; f < 3; f++) {
        const t = Z + f * K;
        if (genis) {
          for (let q = 0; q < 3; q++)
            ayna(
              b,
              m0 + ((m1 - m0) * q) / 3,
              m0 + ((m1 - m0) * (q + 1)) / 3,
              t + 0.15,
              t + K - 0.05,
              0.12,
              CAM,
              i * 90 + j * 9 + f * 3 + q,
            );
          for (let q = 0; q <= 3; q++)
            b.kutu(m0 + ((m1 - m0) * q) / 3 - 0.03, m0 + ((m1 - m0) * q) / 3 + 0.03, t, t + K, 0.1, 0.18, 0x59636b);
          b.kutu(m0, m1, t + 1, t + 1.06, 0.1, 0.17, 0x59636b);
          b.kutu(m0, m1, t - 0.08, t + 0.15, 0.1, 0.2, 0xc4c9cb);
        } else {
          ayna(b, m0 + 0.5, m1 - 0.5, t + 1, t + 2.6, 0.03, CAM, 400 + i * 90 + j * 9 + f);
          b.kutu(m0 + 0.42, m1 - 0.42, t + 0.9, t + 1, 0, 0.1, 0xb9bec0);
          b.kutu(m0 + 0.42, m1 - 0.42, t + 2.6, t + 2.68, 0, 0.1, 0xb9bec0);
        }
      }
      b.kutu(j * w, j * w + 0.5, Z, U, 0, 0.24, 0xe6e8e8);
    }
    b.kutu(b.L - 0.25, b.L, Z, U, 0, 0.24, 0xe6e8e8);
  });
  const b = yuzAB(y, FIT[1], FIT[2], F);
  b.levha("fit", 2.2, 7.4, 3.2, 4.1, 0.17);
  b.levha("fit", 14.4, 19.6, 3.2, 4.1, 0.17);
  b.kutu(8.6, 13.2, 4.7, 6.1, 0.18, 0.3, 0xeef3f8);
  b.levha("dis", 8.65, 13.15, 4.74, 6.06, 0.31);
  sacak(y, FIT, U, U + 0.4, 0.45, F, 0xe9ebeb);
  tabla(y, FIT, U + 0.25, F, 0x97999a);
  // Terasin cam korkulugu ve geri cekilmis kati
  FIT.slice(0, 2).forEach((_, i) => {
    const k = yuzAB(y, FIT[i], FIT[i + 1], F);
    k.saydamDik(0.2, k.L - 0.2, U + 0.4, U + 1.4, 0.1);
    k.kutu(0.2, k.L - 0.2, U + 1.4, U + 1.46, 0.07, 0.13, 0x8f979c);
  });
  const ic = otele(FIT, -4);
  govde(y, ic, U + 0.2, U + 3.1, F, sivali(0xd5d6d3, 0));
  sacak(y, ic, U + 3, U + 3.25, 0.5, F, 0x3b4046);
  tabla(y, ic, U + 3.2, F, 0x8f9192);
  for (const i of [0, 1]) {
    const k = yuzAB(y, ic[i], ic[i + 1], F);
    serit(k, 0.5, k.L - 0.5, U + 0.5, U + 2.8, CAM, 0x59636b, 1.6, 700 + i * 30);
  }
}

const SANTIYE: Nokta[] = [
  [838, -784.2],
  [851.2, -786.8],
  [843.6, -826.4],
  [830.4, -823.9],
];
/** Uc katli konteyner yapi: turkuaz celik iskelet, beyaz paneller, guney ucunda dis merdiven. */
function santiye(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    TUR = 0x2b9c9b,
    K = 2.8,
    U = 3 * K,
    panel: Kaplama = panolu(0xeef0ee, 2.45, 2.8);
  SANTIYE.forEach((a, i) => {
    const b = yuzAB(y, a, SANTIYE[(i + 1) % 4], F),
      n = Math.round(b.L / 2.45),
      w = b.L / n,
      uzun = i % 2 === 1;
    b.yuz(0, b.L, D, 0, sivali(0xa5a29a, 1));
    b.yuz(0, b.L, 0, U, panel);
    for (let f = 0; f <= 3; f++) b.kutu(0, b.L, Math.max(0, f * K - 0.16), f * K + 0.06, 0, 0.08, TUR);
    for (let j = 0; j <= n; j += uzun ? 2 : 3) {
      const m = Math.min(b.L - 0.1, Math.max(0.1, j * w));
      b.kutu(m - 0.1, m + 0.1, 0, U, 0, 0.1, TUR);
    }
    for (let f = 0; f < 3; f++)
      for (let j = 0; j < n; j++) {
        const m = (j + 0.5) * w,
          t = f * K;
        // Her panelin ustunde sari menfez
        b.kutu(m - 0.17, m + 0.17, t + 2.3, t + 2.46, 0, 0.06, 0xcdb46a);
        if (!uzun) continue;
        b.kutu(m - 0.55, m + 0.55, t + 0.95, t + 2.05, 0, 0.05, 0xf7f8f7);
        ayna(b, m - 0.48, m + 0.48, t + 1.02, t + 1.98, 0.055, 0x6c8492, i * 100 + f * 20 + j);
        b.kutu(m - 0.025, m + 0.025, t + 1.02, t + 1.98, 0.05, 0.08, 0xf7f8f7);
        if ((j * 7 + f * 3) % 5 === 0) b.kutu(m + 0.62, m + 1.12, t + 0.3, t + 0.75, 0, 0.3, 0xd9dbd8);
      }
  });
  // Alcak besik cati: sac ortu, sacakli
  const g = yuzAB(y, SANTIYE[0], SANTIYE[1], F),
    L = yuzAB(y, SANTIYE[1], SANTIYE[2], F).L,
    c = renk(0xf1f3f2),
    R = 1.25,
    T = 0.45,
    o0 = 0.5,
    o1 = -L - 0.5;
  for (const [m0, m1, k] of [
    [-T, g.L / 2, -1],
    [g.L / 2, g.L + T, 1],
  ]) {
    const h = (m: number) => U + 0.1 + R * (1 - Math.abs(m - g.L / 2) / (g.L / 2)),
      n: V3 = [k * 0.18, 0.98, 0];
    g.dort(
      y.parca,
      [
        [m0, h(m0), o0],
        [m1, h(m1), o0],
        [m1, h(m1), o1],
        [m0, h(m0), o1],
      ],
      n,
      c,
    );
    g.dort(
      y.parca,
      [
        [m0, h(m0) - 0.14, o0],
        [m1, h(m1) - 0.14, o0],
        [m1, h(m1), o0],
        [m0, h(m0), o0],
      ],
      [0, 0, 1],
      c,
    );
  }
  for (const [o, n] of [
    [0.02, 1],
    [-L - 0.02, -1],
  ])
    g.dort(
      y.siva,
      [
        [0, U, o],
        [g.L, U, o],
        [g.L / 2, U + R, o],
        [g.L / 2, U + R, o],
      ],
      [0, 0, n],
      c,
      [0, 1, 2, 2].map((i): Nokta => [panel.kod + i, 1]),
    );
  // Dis merdiven: iki kollu, sahanlikli, egik sacakli
  const X0 = 1.3,
    X1 = 7.4,
    O = 2.5,
    boru = (q: V3[], r = 0.045) => g.boru(q, r, TUR);
  for (const m of [X0, X1])
    for (const o of [0.15, O])
      boru(
        [
          [m, D, o],
          [m, U + 0.9 - (o > 1 ? 0.35 : 0), o],
        ],
        0.06,
      );
  for (let f = 1; f < 3; f++) {
    const t = f * K;
    g.kutu(X0, X1, t - 0.1, t, 0, 1.15, 0x6a7376);
    g.kutu(X0, X0 + 1.2, t - K / 2 - 0.08, t - K / 2, 1.1, O, 0x6a7376);
    for (const h of [0.55, 1.05])
      boru(
        [
          [X0, t + h, 1.15],
          [X1 - 1.4, t + h, 1.15],
        ],
        0.025,
      );
    // Alt kol ve ust kol
    for (const [m0, m1, h0, o] of [
      [X1 - 0.3, X0 + 1.1, t - K, 2.05],
      [X0 + 1.1, X1 - 1.3, t - K / 2, 1.45],
    ]) {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const a = m0 + ((m1 - m0) * i) / n,
          b = m0 + ((m1 - m0) * (i + 1)) / n,
          h = h0 + ((K / 2) * (i + 1)) / n;
        g.kutu(Math.min(a, b), Math.max(a, b), h - 0.05, h, o - 0.5, o + 0.1, 0x6a7376);
      }
      boru(
        [
          [m0, h0, o + 0.14],
          [m1, h0 + K / 2, o + 0.14],
        ],
        0.06,
      );
      boru(
        [
          [m0, h0 + 1, o + 0.14],
          [m1, h0 + K / 2 + 1, o + 0.14],
        ],
        0.03,
      );
    }
    // Kat kapisi
    g.kutu(X1 - 1.15, X1 - 0.25, t, t + 2.05, 0, 0.06, 0xd7dbda);
  }
  g.kutu(X1 - 1.15, X1 - 0.25, 0, 2.05, 0, 0.06, 0xd7dbda);
  g.dort(
    y.parca,
    [
      [X0 - 0.2, U + 1.05, 0.05],
      [X1 + 0.2, U + 1.05, 0.05],
      [X1 + 0.2, U + 0.55, O + 0.25],
      [X0 - 0.2, U + 0.55, O + 0.25],
    ],
    [0, 0.97, 0.2],
    c,
  );
}

const OKUL: Nokta[] = [
    [877.7, -1003.7],
    [862.2, -964.1],
    [881.7, -956.4],
    [897.7, -996.9],
    [882.3, -1007.1],
  ],
  OKUL_EK: Nokta[] = [
    [859.4, -951.9],
    [850.2, -933.7],
    [862.1, -927.7],
    [871.4, -945.9],
  ];
/** Kiremit kaplamali kirma cati: dort kose, mahya uzun eksende. */
function kirma(y: Yapi, p: Nokta[], h: number, R: number, kot: number, besik: boolean, r: number) {
  const ort = (a: Nokta, b: Nokta): Nokta => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    q = otele(p, 0.7),
    kisa = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) < Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]),
    [a, b, c, d] = kisa ? q : [q[1], q[2], q[3], q[0]],
    [A, B] = [ort(a, b), ort(c, d)],
    en = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
    L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    k = besik ? 0 : en / L,
    M: Nokta = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k],
    N: Nokta = [B[0] + (A[0] - B[0]) * k, B[1] + (A[1] - B[1]) * k],
    u = yuzAB(y, [0, 0], [1, 0], kot),
    v = ([x, z]: Nokta, t: number): V3 => [x, t, z],
    yuz = (l: [V3, V3, V3, V3]) => {
      const [e, f] = [l[1].map((s, i) => s - l[0][i]), l[2].map((s, i) => s - l[0][i])],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        s = (n[1] < 0 ? -1 : 1) / (Math.hypot(...n) || 1);
      u.dort(y.parca, l, [n[0] * s, n[1] * s, n[2] * s], renk(r));
    };
  yuz([v(b, h), v(c, h), v(N, h + R), v(M, h + R)]);
  yuz([v(d, h), v(a, h), v(M, h + R), v(N, h + R)]);
  if (!besik) {
    yuz([v(a, h), v(b, h), v(M, h + R), v(M, h + R)]);
    yuz([v(c, h), v(d, h), v(N, h + R), v(N, h + R)]);
  }
  return { a, b, c, d };
}
const KIREMIT = 0x9a5138;
/** Okul penceresi: beyaz dogramali, ikili; altinda renkli pano. */
function okulPencere(b: Yuz, l: { m0: number; m1: number; y0: number; y1: number }[]) {
  for (const d of l) b.pencere(d.m0, d.m1, d.y0, d.y1, { renk: 0xeef0ef, kanat: 3, ustGoz: 0.32 });
}
function okul(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    K = 3.45,
    U = 4 * K + 0.5,
    KREM = sivali(0xd6c8b2, 1),
    PEMBE = sivali(0xb89486, 1);
  OKUL.forEach((a, i) => {
    const b = yuzAB(y, a, OKUL[(i + 1) % OKUL.length], F),
      yatay = (m0: number, m1: number, ara: number, w: number) => {
        const n = Math.max(1, Math.round((m1 - m0) / ara));
        return [0, 1, 2, 3].flatMap((f) =>
          Array.from({ length: n }, (_, j) => {
            const m = m0 + ((j + 0.5) * (m1 - m0)) / n;
            return { m0: m - w / 2, m1: m + w / 2, y0: f * K + 1.1, y1: f * K + 2.95 };
          }),
        );
      },
      // Caddeye bakan dar yuzde: solda bayrak, ortada pencereler, sagda ahsap renkli pano
      l = i === 1 ? yatay(8, 15.2, 2.5, 1.7) : i > 2 && b.L < 20 ? yatay(1, b.L - 1, 4.4, 1.9) : yatay(0.8, b.L - 0.8, 3.1, 1.9);
    b.yuz(0, b.L, D, 0.9, sivali(0x8d8579, 1));
    b.duvar(0, b.L, 0.9, U, KREM, l);
    okulPencere(b, l);
    if (i === 1) {
      b.kutu(0.5, 7.4, 3.2, 13.6, 0, 0.08, 0x9a0d16);
      b.levha("bayrak", 0.55, 7.35, 3.25, 13.55, 0.09);
      b.kutu(15.8, 20.3, 4.3, U, 0, 0.1, sivali(0xc08f5c, 0));
      b.kutu(15.8, 20.3, 0.9, 4.3, 0, 0.06, sivali(0xa87a6c, 1));
      // Ogrenci girisi ve sacagi
      b.kutu(9.4, 13.8, 2.95, 3.2, 0, 2.2, 0xe5e2da);
      for (const m of [9.6, 13.5]) b.kutu(m, m + 0.16, D, 2.95, 1.95, 2.1, 0xc9c5bb);
      b.kutu(10, 13.2, -0.5, 0.1, 0, 2.2, 0xb5b1a7);
      b.kutu(10.4, 12.8, 0.1, 2.5, 0, 0.07, 0x3d4f5c);
    } else
      // Kat araliginda pembe sivali dikey bantlar
      for (let m = 0.15; m < b.L - 0.5; m += 12.4) b.kutu(m, m + 0.5, 0.9, U, 0, 0.1, PEMBE);
    for (let f = 1; f < 4; f++) b.kutu(0, i === 1 ? 0.5 : b.L, f * K + 0.12, f * K + 0.3, 0, 0.05, 0xb89486);
  });
  sacak(y, OKUL, U - 0.02, U + 0.22, 0.65, F, 0xe6e1d6);
  kirma(y, [OKUL[0], OKUL[1], OKUL[2], OKUL[3]], U + 0.2, 3, F, false, KIREMIT);
  tabla(y, OKUL, U + 0.15, F, 0x9c7a68);
  const b = yuzAB(y, OKUL[1], OKUL[2], F);
  b.kutu(9.5, 11.5, U + 1, U + 3.9, -6.5, -5.5, 0xa86a50);
}
function okulEk(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    K = 3.35,
    U = 4 * K + 0.3,
    SEFTALI = 0xd39f78;
  OKUL_EK.forEach((a, i) => {
    const b = yuzAB(y, a, OKUL_EK[(i + 1) % 4], F),
      kalkan = i % 2 === 1,
      n = kalkan ? 1 : 5,
      l = [0, 1, 2, 3].flatMap((f) =>
        Array.from({ length: n }, (_, j) => {
          const m = kalkan ? b.L * 0.46 : ((j + 0.5) * b.L) / n;
          return { m0: m - 0.95, m1: m + 0.95, y0: f * K + 1.15, y1: f * K + 2.75 };
        }),
      );
    b.yuz(0, b.L, D, 0.8, sivali(0x8d8579, 1));
    // Alt iki kat koyu seftali, ustu acik
    b.duvar(0, b.L, 0.8, 2 * K, sivali(0xc48a66, 1), l);
    b.duvar(0, b.L, 2 * K, U, sivali(SEFTALI, 1), l);
    okulPencere(b, l);
    b.kutu(0, b.L, 2 * K - 0.1, 2 * K + 0.1, 0, 0.06, 0xe0b692);
    if (kalkan)
      b.dort(
        y.siva,
        [
          [0, U, 0],
          [b.L, U, 0],
          [b.L / 2, U + 2.5, 0],
          [b.L / 2, U + 2.5, 0],
        ],
        [0, 0, 1],
        renk(SEFTALI),
        [0, 1, 2, 2].map((q): Nokta => [sivali(0, 1).kod + q, 1]),
      );
    b.boru(
      [
        [b.L - 0.25, 0, 0.08],
        [b.L - 0.25, U, 0.08],
      ],
      0.05,
      0xb9b5aa,
    );
  });
  const { a, b, c, d } = kirma(y, OKUL_EK, U, 2.75, F, true, KIREMIT);
  // Kalkan duvarinin ustundeki cati alni
  for (const [e, f] of [
    [a, b],
    [c, d],
  ]) {
    const q = yuzAB(y, e, f, F);
    q.boru(
      [
        [0, U, 0],
        [q.L / 2, U + 2.75, 0],
        [q.L, U, 0],
      ],
      0.13,
      0x7c6a5c,
    );
  }
}

const KAFE: Nokta[] = [
  [870, -849.5],
  [874.2, -836.5],
  [880.9, -834.4],
  [876.7, -847.4],
];
function kafe(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    D = dip(p),
    SIYAH = 0x1e2226,
    H = 3.5;
  KAFE.forEach((a, i) => {
    const b = yuzAB(y, a, KAFE[(i + 1) % 4], F);
    b.yuz(0, b.L, D, 0.02, sivali(0x8f8c84, 1));
    if (i === 2) return b.yuz(0, b.L, 0, H, sivali(0xbdb9af, 1));
    const n = Math.max(1, Math.round(b.L / 3.4)),
      w = b.L / n;
    b.kutu(0, b.L, 0, 0.55, -0.1, 0.05, 0x1f3a38);
    b.kutu(0, b.L, 2.75, H, -0.1, 0.1, SIYAH);
    for (let j = 0; j < n; j++) {
      b.camEkle(j * w + 0.12, (j + 1) * w - 0.12, 0.55, 2.75, -0.04, "pastane");
      b.kutu(j * w - (j ? 0.1 : 0), j * w + 0.12, 0, H, -0.1, 0.1, SIYAH);
      b.kutu(j * w, (j + 1) * w, 2.1, 2.16, -0.04, 0.05, SIYAH);
    }
    b.kutu(b.L - 0.14, b.L, 0, H, -0.1, 0.1, SIYAH);
  });
  tabla(y, KAFE, H, F, 0xd9dad8);
  sacak(y, KAFE, H - 0.25, H + 0.12, 0.25, F, SIYAH);
  // On yuz: tente, kapi ve catinin ustundeki kirmizi yazi
  const b = yuzAB(y, KAFE[0], KAFE[1], F);
  for (const [m0, m1] of [
    [0.3, 6.6],
    [6.9, 13.4],
  ]) {
    const c = renk(0xd6d7d8);
    b.dort(
      y.parca,
      [
        [m0, 2.95, 0.1],
        [m1, 2.95, 0.1],
        [m1, 2.55, 1.9],
        [m0, 2.55, 1.9],
      ],
      [0, 0.97, 0.22],
      c,
    );
    b.kutu(m0, m1, 2.3, 2.56, 1.87, 1.92, 0xb2b5b8);
    for (const m of [m0 + 0.2, m1 - 0.2])
      b.boru(
        [
          [m, 2.5, 0.1],
          [m, 2.55, 1.85],
        ],
        0.025,
        0x50565a,
      );
  }
  b.kutu(5.9, 7.1, 0, 2.2, 0.02, 0.09, 0x2d3338);
  for (const m of [4, 7.2, 10.4])
    b.boru(
      [
        [m, H, -0.3],
        [m, H + 1.5, -0.3],
      ],
      0.04,
      0x8b8f92,
    );
  b.levha("tadim", 2.7, 11.6, H + 0.15, H + 1.95, -0.22);
  yuvarlak(
    y,
    [876, -841],
    F,
    [
      [H, 0.3],
      [H + 1.1, 0.3],
      [H + 1.12, 0.45],
      [H + 1.3, 0.1],
    ],
    10,
    0xa9adaf,
  );
}
const CIZ: Record<MeydanAdi, (y: Yapi, p: BinaPlani) => void> = { cami, mavi, fit, santiye, okul, okulEk, kafe };
export const meydanBina = (ad: MeydanAdi, y: Yapi, p: BinaPlani) => CIZ[ad](y, p);
