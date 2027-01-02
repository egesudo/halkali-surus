// Meydan hattinin ortak cizim araclari: dunyada iki nokta arasina yuz, kemer, yuvarlak cisim, kubbe, cokgen govde.
import * as THREE from "three";
import type { Nokta } from "../../../../ortak/geo";
import { duvarKodu } from "../../bina";
import { KAPLAMA } from "../../cephe/kural";
import type { TumLevha } from "../levha";
import { Yuz, type Kaplama, type V3, type Yapi } from "../yuz";

export const renk = (r: number) => new THREE.Color(r);
const SIVA = 2.4;
/** a'dan b'ye duvar; disaridan bakinca a solda. */
export function yuzAB(y: Yapi, a: Nokta, b: Nokta, kot: number): Yuz {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    u: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  return new Yuz(y, { a, u, d: [-u[1], u[0]], L }, kot);
}
/** Cokgeni disari (eksi: iceri) kaydirir; kose yonu yuzAB ile ayni. */
export const otele = (p: Nokta[], pay: number): Nokta[] =>
  p.map((q, i) => {
    const a = p[(i + p.length - 1) % p.length],
      b = p[(i + 1) % p.length],
      n = ([x, z]: Nokta, [s, t]: Nokta): Nokta => {
        const L = Math.hypot(s - x, t - z) || 1;
        return [-(t - z) / L, (s - x) / L];
      },
      [e, f] = [n(a, q), n(q, b)],
      k = Math.max(0.35, 1 + e[0] * f[0] + e[1] * f[1]);
    return [q[0] + ((e[0] + f[0]) * pay) / k, q[1] + ((e[1] + f[1]) * pay) / k];
  });
/** Kapali cokgenin duvarlari. */
export function govde(y: Yapi, p: Nokta[], y0: number, y1: number, kot: number, k: Kaplama | number, acik = false) {
  for (let i = 0; i < p.length - (acik ? 1 : 0); i++) {
    const b = yuzAB(y, p[i], p[(i + 1) % p.length], kot);
    if (typeof k === "number") b.kutu(0, b.L, y0, y1, 0, 0, k);
    else b.yuz(0, b.L, y0, y1, k);
  }
}
/** Yatay cokgen yuzey, dunya noktalariyla. */
export function tabla(y: Yapi, p: Nokta[], h: number, kot: number, k: Kaplama | number, ust = true) {
  const b = new Yuz(y, { a: [0, 0], u: [1, 0], d: [0, 1], L: 0 }, kot);
  b.plak(p, h, ust, k);
}
/** Duvarin ustunden disari tasan sacak ya da silme: alti, alni ve ustu. */
export function sacak(y: Yapi, p: Nokta[], h0: number, h1: number, tasma: number, kot: number, r: number, acik = false) {
  const q = otele(p, tasma),
    c = renk(r),
    n = p.length,
    B = new Yuz(y, { a: [0, 0], u: [1, 0], d: [0, 1], L: 0 }, kot),
    v = (k: Nokta, h: number): V3 => [k[0], h, k[1]];
  for (let i = 0; i < n - (acik ? 1 : 0); i++) {
    const j = (i + 1) % n,
      L = Math.hypot(q[j][0] - q[i][0], q[j][1] - q[i][1]) || 1,
      d: V3 = [-(q[j][1] - q[i][1]) / L, 0, (q[j][0] - q[i][0]) / L];
    B.dort(y.parca, [v(q[i], h0), v(q[j], h0), v(q[j], h1), v(q[i], h1)], d, c);
    B.dort(y.parca, [v(p[i], h1), v(p[j], h1), v(q[j], h1), v(q[i], h1)], [0, 1, 0], c);
    B.dort(y.parca, [v(p[i], h0), v(p[j], h0), v(q[j], h0), v(q[i], h0)], [0, -1, 0], c);
  }
}
/** Duzgun isiklanan donel cisim; kesit [y, r] asagidan yukari. tas: duvar kaplamasiyla. */
export function yuvarlak(
  y: Yapi,
  o: Nokta,
  kot: number,
  l: [y: number, r: number][],
  n: number,
  r: number | Kaplama,
  [a0, a1] = [0, Math.PI * 2],
) {
  const tas = typeof r === "object",
    Y = tas ? y.siva : y.parca,
    c = renk(tas ? r.renk : r),
    nor = l.map((_, i) => {
      const a = l[Math.max(0, i - 1)],
        b = l[Math.min(l.length - 1, i + 1)],
        e = Math.hypot(b[0] - a[0], a[1] - b[1]) || 1;
      return [(b[0] - a[0]) / e, (a[1] - b[1]) / e];
    }),
    enR = Math.max(...l.map((q) => q[1]));
  for (let i = 1; i < l.length; i++) {
    // Keskin kosede (silme, balkon) normal o dilimin kendisinden gelir
    const e = Math.hypot(l[i][0] - l[i - 1][0], l[i - 1][1] - l[i][1]) || 1,
      kendi = [(l[i][0] - l[i - 1][0]) / e, (l[i - 1][1] - l[i][1]) / e],
      sec = (q: number[]) => (q[0] * kendi[0] + q[1] * kendi[1] > 0.86 ? q : kendi),
      [N0, N1] = [sec(nor[i - 1]), sec(nor[i])];
    for (let j = 0; j < n; j++) {
      const A = a0 + ((a1 - a0) * j) / n,
        B = a0 + ((a1 - a0) * (j + 1)) / n,
        k = (a: number, [h, q]: number[]) => [o[0] + Math.cos(a) * q, kot + h, o[1] + Math.sin(a) * q],
        v = (a: number, m: number[]) => [Math.cos(a) * m[0], m[1], Math.sin(a) * m[0]],
        t = (a: number, h: number) => (tas ? [r.kod + ((a - a0) * enR * r.en) / SIVA, (h * r.boy) / SIVA] : [0, 0]);
      Y.yumusak(
        [k(B, l[i - 1]), k(A, l[i - 1]), k(A, l[i]), k(B, l[i])],
        [v(B, N0), v(A, N0), v(A, N1), v(B, N1)],
        [t(B, l[i - 1][0]), t(A, l[i - 1][0]), t(A, l[i][0]), t(B, l[i][0])],
        c,
      );
    }
  }
}
export const KURSUN = 0xc9cfd2,
  ALTIN = 0xc79a3a;
/** Kursun kapli kubbe: dikis kaburgalari ve altin alem. */
export function kubbe(
  y: Yapi,
  o: Nokta,
  kot: number,
  R: number,
  oran = 0.95,
  n = 24,
  kaburga = 0,
  alem = Math.max(0.8, R * 0.26),
  yay: [number, number] = [0, Math.PI * 2],
) {
  const H = Math.max(4, Math.round(n / 3)),
    l = Array.from({ length: H + 1 }, (_, i): [number, number] => {
      const a = (i / H) * (Math.PI / 2);
      return [Math.sin(a) * R * oran, Math.cos(a) * R];
    });
  yuvarlak(y, o, kot, l, n, KURSUN, yay);
  const c = renk(0x9ba3a7);
  for (let i = 0; i < kaburga; i++) {
    const a = yay[0] + ((yay[1] - yay[0]) * (i + 0.5)) / kaburga,
      [x, z] = [Math.cos(a), Math.sin(a)],
      e = 0.035 + R * 0.004;
    for (let j = 1; j < H; j++) {
      const [p, q] = [l[j - 1], l[j]],
        k = ([h, r]: number[], s: number, d: number) => [
          o[0] + x * (r + d * (r / R)) - z * s * e,
          kot + h + d * (h / R / oran),
          o[1] + z * (r + d * (r / R)) + x * s * e,
        ],
        m = (p[1] + q[1]) / 2 / R,
        g = (p[0] + q[0]) / 2 / R;
      for (const s of [1, -1]) {
        const N = [-z * s * 0.8 + x * m * 0.6, g * 0.6, x * s * 0.8 + z * m * 0.6],
          kose = [k(p, s, 0), k(p, 0, 0.05), k(q, 0, 0.05), k(q, s, 0)];
        y.parca.dortgen(
          s < 0 ? kose : kose.reverse(),
          N,
          [
            [0, 0],
            [0, 0],
            [0, 0],
            [0, 0],
          ],
          c,
        );
      }
    }
  }
  if (alem)
    yuvarlak(
      y,
      o,
      kot + R * oran - 0.05,
      [
        [0, alem * 0.13],
        [alem * 0.16, alem * 0.05],
        [alem * 0.28, alem * 0.15],
        [alem * 0.42, alem * 0.05],
        [alem * 0.52, alem * 0.1],
        [alem * 0.63, alem * 0.03],
        [alem, 0.01],
      ],
      6,
      ALTIN,
    );
}
/** Kemer cizgisi: sol ayaktan sag ayaga; basik < 1 yayi alcaltir. */
export const kemerli = (m: number, y: number, w: number, h: number, basik = 1, n = 12): Nokta[] => [
  [m - w / 2, y],
  ...Array.from({ length: n + 1 }, (_, i): Nokta => {
    const a = Math.PI - (i / n) * Math.PI;
    return [m + (Math.cos(a) * w) / 2, y + h + (Math.sin(a) - 1) * (w / 2) * basik];
  }),
  [m + w / 2, y],
];
/** Kemer bicimli duz yuzey. */
export function kemerYuz(b: Yuz, p: Nokta[], o: number, r: number | Kaplama) {
  const tas = typeof r === "object",
    c = renk(tas ? r.renk : r),
    alt = p[0][1];
  for (let i = 1; i < p.length; i++) {
    const [[m0, h0], [m1, h1]] = [p[i - 1], p[i]];
    if (m1 - m0 < 1e-4) continue;
    const uv = tas
      ? [
          [m0, alt],
          [m1, alt],
          [m1, h1],
          [m0, h0],
        ].map(([m, h]): Nokta => [r.kod + ((m + 4) * r.en) / SIVA, (h * r.boy) / SIVA])
      : undefined;
    b.dort(
      tas ? b.y.siva : b.y.parca,
      [
        [m0, alt, o],
        [m1, alt, o],
        [m1, h1, o],
        [m0, h0, o],
      ],
      [0, 0, 1],
      c,
      uv,
    );
  }
}
/** Kemerin cevresinde disari tasan bant (sove) ya da ic yuzeyi (d0 > d1 degil): d0'dan d1'e derinlik, kalin: bandin eni. */
export function kemerBant(b: Yuz, p: Nokta[], kalin: number, d0: number, d1: number, r: number) {
  const c = renk(r),
    M = (p[0][0] + p.at(-1)![0]) / 2,
    dis = p.map(([m, h], i): Nokta => {
      const a = p[Math.max(0, i - 1)],
        e = p[Math.min(p.length - 1, i + 1)],
        L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      let n: Nokta = [-(e[1] - a[1]) / L, (e[0] - a[0]) / L];
      if (!i || i === p.length - 1) n = [m < M ? -1 : 1, 0];
      return [m + n[0] * kalin, h + n[1] * kalin];
    });
  for (let i = 1; i < p.length; i++) {
    const [a, e, f, g] = [p[i - 1], p[i], dis[i], dis[i - 1]],
      L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1,
      n: Nokta = [-(e[1] - a[1]) / L, (e[0] - a[0]) / L];
    b.dort(
      b.y.parca,
      [
        [...a, d1],
        [...e, d1],
        [...f, d1],
        [...g, d1],
      ],
      [0, 0, 1],
      c,
    );
    b.dort(
      b.y.parca,
      [
        [...g, d0],
        [...f, d0],
        [...f, d1],
        [...g, d1],
      ],
      [n[0], n[1], 0],
      c,
    );
    b.dort(
      b.y.parca,
      [
        [...a, d0],
        [...e, d0],
        [...e, d1],
        [...a, d1],
      ],
      [-n[0], -n[1], 0],
      c,
    );
  }
}
/** Kemerli pencere: koyu cam, dograma ve sove. */
export function kemerPencere(
  b: Yuz,
  m: number,
  y: number,
  w: number,
  h: number,
  dograma: number,
  sove: number,
  basik = 1,
  dikme = 1,
) {
  const p = kemerli(m, y, w, h, basik, 10);
  kemerYuz(b, p, 0.012, 0x27333c);
  kemerBant(b, p, 0.13, 0, 0.07, sove);
  kemerBant(b, kemerli(m, y, w - 0.14, h - 0.07, basik, 10), 0.07, 0.012, 0.05, dograma);
  const omuz = y + h - (w / 2) * basik;
  for (let i = 1; i <= dikme; i++) {
    const x = m - w / 2 + (w * i) / (dikme + 1),
      t = (2 * (x - m)) / w;
    b.kutu(x - 0.03, x + 0.03, y, omuz + Math.sqrt(Math.max(0, 1 - t * t)) * (w / 2) * basik - 0.04, 0.012, 0.05, dograma);
  }
  b.kutu(m - w / 2, m + w / 2, omuz - 0.03, omuz + 0.04, 0.012, 0.05, dograma);
  b.kutu(m - w / 2 - 0.2, m + w / 2 + 0.2, y - 0.12, y, 0, 0.14, sove);
}
/** Parlak renkli cam dilimi; no: gece isigini secen numara. */
export function ayna(b: Yuz, m0: number, m1: number, y0: number, y1: number, o: number, r: number, no: number) {
  b.dort(
    b.y.ayna,
    [
      [m0, y0, o],
      [m1, y0, o],
      [m1, y1, o],
      [m0, y1, o],
    ],
    [0, 0, 1],
    renk(r),
    [
      [no, 0],
      [no, 0],
      [no, 1],
      [no, 1],
    ],
  );
}
/** Iki yuzu de gorunen saydam delikli pano (parmaklik, tel): boyunca yinelenir. */
export function pano(b: Yuz, ad: TumLevha, m0: number, m1: number, y0: number, y1: number, o: number, en: number) {
  const n = Math.max(1, Math.round((m1 - m0) / en)),
    w = (m1 - m0) / n;
  for (let i = 0; i < n; i++)
    b.yaprak(ad, [m0 + (i + 0.5) * w, (y0 + y1) / 2, o], [w / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0.5, 0.86]);
}
export const mermer = (r: number, yas = 0): Kaplama => ({ renk: r, kod: duvarKodu(KAPLAMA.tas, yas), en: 1, boy: 1 });
