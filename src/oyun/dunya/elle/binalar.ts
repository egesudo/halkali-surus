// 1. Karadut Sokagi - Arifbey Caddesi kavsagindaki bes bina: olculer sokak fotograflarindan, cizim koddan.
import * as THREE from "three";
import type { ELLE } from "../../../ortak/elle";
import type { Nokta } from "../../../ortak/geo";
import type { BinaPlani } from "../plan";
import { elleAdi, OLCU, TERS, yonu, type Yon } from "./plan";
import { panolu, sivali, Yapi, yay, Yuz, type Delik, type DukkanAdi, type Kaplama, type PencereSecimi, type V3 } from "./yuz";

type Ad = keyof typeof ELLE;
/** Dort yonun yuzleri, kat kotlari ve zeminin acikta kalan boslugu. */
interface Is {
  y: Yapi;
  p: BinaPlani;
  f: Record<Yon, Yuz>;
  /** n. katin dosemesi; 1 ilk kat. */ F: (n: number) => number;
  bosluk: Record<Yon, number>;
}
const PVC = 0xe9eae8,
  KROM = 0xc4c8cb,
  KOYU = 0x25282b,
  CAMKOYU = 0x1f2c3c;

/** Binanin dis cizgisi verilen yuzun ekseninde; pay kadar disari (eksi: iceri) tasir. */
function halka(i: Is, b: Yuz, pay: number): Nokta[] {
  const C = i.p.cepheler;
  return C.map((c, j) => {
    const o = C[(j + C.length - 1) % C.length],
      k = o.d[0] * c.d[1] - o.d[1] * c.d[0],
      p = c.a[0] * o.d[0] + c.a[1] * o.d[1] + pay,
      q = c.a[0] * c.d[0] + c.a[1] * c.d[1] + pay;
    return b.yerel([(p * c.d[1] - q * o.d[1]) / k, (o.d[0] * q - c.d[0] * p) / k]);
  });
}
/** Dort koseli kirma cati. */
function kirma(b: Yuz, h: Nokta[], y0: number, kalk: number, renk: THREE.Color) {
  const u = (a: Nokta, c: Nokta) => Math.hypot(a[0] - c[0], a[1] - c[1]),
    [p, q, r, s] = u(h[0], h[1]) < u(h[1], h[2]) ? h : [h[1], h[2], h[3], h[0]],
    ort = (a: Nokta, c: Nokta): Nokta => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2],
    [A, B] = [ort(p, q), ort(r, s)],
    L = u(A, B),
    y = u(p, q) / 2,
    ic = (a: Nokta, c: Nokta): V3 => [a[0] + ((c[0] - a[0]) * y) / L, y0 + kalk, a[1] + ((c[1] - a[1]) * y) / L],
    [R, S] = [ic(A, B), ic(B, A)],
    v = ([m, o]: Nokta): V3 => [m, y0, o],
    yuz = (a: V3, c: V3, d: V3, e: V3) => {
      const x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        z = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        n: V3 = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]],
        k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n);
      b.dort(b.y.parca, [a, c, d, e], [n[0] * k, n[1] * k, n[2] * k], renk);
    };
  yuz(v(p), v(q), R, R);
  yuz(v(q), v(r), S, R);
  yuz(v(r), v(s), S, S);
  yuz(v(s), v(p), R, S);
}
/** Besik cati: mahya kisa kenarlarin ortasindan gecer. */
function besik(b: Yuz, h: Nokta[], y0: number, kalk: number, renk: THREE.Color) {
  const u = (a: Nokta, c: Nokta) => Math.hypot(a[0] - c[0], a[1] - c[1]),
    [p, q, r, s] = u(h[0], h[1]) < u(h[1], h[2]) ? h : [h[1], h[2], h[3], h[0]],
    ust = (a: Nokta, c: Nokta): V3 => [(a[0] + c[0]) / 2, y0 + kalk, (a[1] + c[1]) / 2],
    [A, B] = [ust(p, q), ust(r, s)],
    v = ([m, o]: Nokta): V3 => [m, y0, o],
    ort = [(A[0] + B[0]) / 2, (A[2] + B[2]) / 2];
  for (const [a, c, d, e] of [
    [v(q), v(r), B, A],
    [v(s), v(p), A, B],
  ]) {
    const n = [(a[0] + c[0]) / 2 - ort[0], (a[2] + c[2]) / 2 - ort[1]],
      L = Math.hypot(...n),
      E = Math.hypot(kalk, L);
    b.dort(b.y.parca, [a, c, d, e], [(n[0] / L) * (kalk / E), L / E, (n[1] / L) * (kalk / E)], renk);
  }
}
/** Disaridan acikta kalan alt duvar; derin bosluk bodrum penceresi alir. */
function alt(i: Is, yon: Yon, m0: number, m1: number, k: Kaplama, o: number, pencere?: (b: Yuz, y: number) => Delik[]) {
  const b = i.f[yon],
    d = i.bosluk[yon] + 0.5,
    l = pencere && i.bosluk[yon] > 2 ? pencere(b, -2.9) : [];
  b.duvar(m0, m1, -d, 0, k, l, o);
  return l;
}
/** Duz yuz: esit araliklı pencereler. Sokaktan gorunmeyen yanlar icin. */
function sade(
  i: Is,
  yon: Yon,
  k: Kaplama,
  s: PencereSecimi,
  en = 1.5,
  ara = 3.4,
  [m0, m1] = [0, i.f[yon].L],
  ic = 0,
  y0 = i.p.zeminH,
) {
  const b = i.f[yon],
    n = Math.max(1, Math.floor((m1 - m0) / ara)),
    l: Delik[] = [];
  for (let f = ic ? 1 : 0; f < i.p.kat; f++)
    for (let j = 0; j < n; j++) {
      const m = m0 + ((j + 0.5) * (m1 - m0)) / n,
        y = f ? i.F(f) : 0;
      l.push({ m0: m - en / 2, m1: m + en / 2, y0: y + 0.95, y1: y + 2.35 });
    }
  b.duvar(m0, m1, ic ? y0 : 0, i.p.h, k, l);
  for (const d of l) b.pencere(d.m0, d.m1, d.y0, d.y1, s);
}
/** Yatay borulu korkuluk, dikmeleriyle. */
function korkuluk(b: Yuz, p: Nokta[], y0: number, y1: number, n: number, renk: number, r = 0.022) {
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    b.boru(
      p.map(([m, o]) => [m, y, o]),
      i === n ? r * 1.4 : r * 0.7,
      renk,
    );
  }
  for (const [m, o] of p)
    b.boru(
      [
        [m, y0 - 0.06, o],
        [m, y1, o],
      ],
      r,
      renk,
    );
}
/** Dik cubuklu Fransiz balkonu korkulugu. */
function cubuklu(b: Yuz, m0: number, m1: number, y0: number, y1: number, o: number, renk: number, ara = 0.16) {
  b.kutu(m0, m1, y1 - 0.05, y1, 0, o, renk);
  b.kutu(m0, m1, y0, y0 + 0.03, o - 0.03, o, renk);
  b.kutu(m0, m1, y1 - 0.2, y1 - 0.18, o - 0.03, o, renk);
  const n = Math.round((m1 - m0) / ara);
  for (let i = 0; i <= n; i++) {
    const m = m0 + ((m1 - m0) * i) / n;
    b.boru(
      [
        [m, y0, o - 0.015],
        [m, y1, o - 0.015],
      ],
      0.009,
      renk,
    );
  }
}
/** Tek tuk harf harf kabartma yerine, duvardan ayrik yazi. */
const yazi = (b: Yuz, ad: Parameters<Yuz["levha"]>[0], m: number, y: number, w: number, h: number, o = 0.05) =>
  b.levha(ad, m - w / 2, m + w / 2, y - h / 2, y + h / 2, o);
/** Klima dis unitesi: kutu, izgara halkasi, konsol. */
function klima(b: Yuz, m: number, y: number, o = 0) {
  b.kutu(m - 0.42, m + 0.42, y, y + 0.58, o + 0.08, o + 0.4, 0xe4e4e0);
  b.kutu(m - 0.3, m + 0.14, y + 0.07, y + 0.51, o + 0.38, o + 0.41, 0x54585a);
  b.kutu(m - 0.22, m + 0.06, y + 0.15, y + 0.43, o + 0.4, o + 0.415, 0x2c2f31);
  for (const d of [-0.3, 0.3]) b.kutu(m + d - 0.02, m + d + 0.02, y - 0.05, y, o, o + 0.38, 0x8c8f90);
}
/** Inen kepenk: her lamelin kendi ust yuzu. */
function kepenk(b: Yuz, m0: number, m1: number, y0: number, y1: number, o: number, renk = 0xcbb58c) {
  b.kutu(m0 - 0.08, m1 + 0.08, y1 - 0.32, y1, o - 0.05, o + 0.16, 0xcfc3a4);
  const n = Math.round((y1 - 0.32 - y0) / 0.16),
    h = (y1 - 0.32 - y0) / n;
  for (let i = 0; i < n; i++) b.kutu(m0, m1, y0 + i * h + 0.018, y0 + (i + 1) * h, o - 0.06, o, renk);
  b.yuz(m0, m1, y0, y1, sivali(0xa3926c), o - 0.055);
  for (const m of [m0 - 0.05, m1 - 0.03]) b.kutu(m, m + 0.08, y0, y1, o - 0.05, o + 0.05, 0xbfb08c);
}
/** Dogramali buyuk vitrin; arkasinda derinlikli oda goruntusu. */
function vitrin(
  b: Yuz,
  m0: number,
  m1: number,
  y0: number,
  y1: number,
  o: number,
  renk: number,
  goz: number,
  tur: DukkanAdi,
  kayit = 0,
) {
  b.camEkle(m0, m1, y0, y1, o - 0.1, tur);
  const K = (a: number, c: number, d: number, e: number) => b.kutu(a, c, d, e, o - 0.1, o - 0.02, renk);
  K(m0, m1, y0, y0 + 0.08);
  K(m0, m1, y1 - 0.08, y1);
  for (let i = 0; i <= goz; i++) {
    const m = m0 + 0.035 + ((m1 - m0 - 0.07) * i) / goz;
    K(m - 0.035, m + 0.035, y0, y1);
  }
  if (kayit) K(m0, m1, kayit - 0.04, kayit + 0.04);
}

/** Can Apartmani: krem kompozit pano, kiremit renkli dikmeler, kavisli Fransiz balkonlar, koseyi saran gri balkon. */
function can(i: Is) {
  const { f, F, p } = i,
    KREM = panolu(0xebe3d2, 2.1, 1.0167),
    KREM2 = sivali(0xebe4d5, 0),
    KIREMIT = panolu(0x9a6a50, 3, 1.5),
    GRI = panolu(0x696968, 0.95, 3),
    KAHVE = panolu(0x564437, 1.4, 3),
    AHSAP = 0x7c5540,
    TAS = 0xe9e7e0,
    ALT = 3.3,
    UST = p.h,
    ic = 0.9;
  type Oge = ["S" | "F" | "W" | "B", number, number];
  // Batidaki dizilis ortadaki yaziya gore bakisimlidir; L = 45,7
  const bati: Oge[] = [
      ["S", 6.7, 7.3],
      ["F", 7.3, 9.4],
      ["S", 9.4, 10],
      ["W", 11.55, 13.85],
      ["B", 14.8, 20],
      ["S", 20.9, 21.5],
      ["F", 21.5, 23.6],
      ["S", 23.6, 24.2],
      ["S", 26.7, 27.3],
      ["F", 27.3, 29.4],
      ["S", 29.4, 30],
      ["B", 30.6, 35.5],
      ["W", 36.5, 38.8],
      ["S", 40.2, 40.8],
      ["F", 40.8, 42.9],
      ["S", 42.9, 43.5],
    ],
    yan: Oge[] = [
      ["S", 3.2, 3.8],
      ["F", 3.8, 5.6],
      ["S", 5.6, 6.2],
      ["W", 7.85, 9.95],
      ["S", 10.5, 11.15],
      ["B", 11.15, 15],
      ["S", 15, 15.65],
      ["W", 16.4, 18.4],
      ["S", 19.2, 19.8],
      ["F", 19.8, 21.6],
      ["S", 21.6, 22.2],
    ],
    dizi = (yon: Yon, l: Oge[], oyuk0: number, oyuk1: number, harf: number) => {
      const b = f[yon],
        delik: Delik[] = [];
      for (let n = 1; n < 4; n++) {
        const k = F(n);
        for (const [t, a, c] of l) {
          if (t === "F") delik.push({ m0: a, m1: c, y0: k - 0.05, y1: k + 2.72, derin: 0.18 });
          if (t === "W") delik.push({ m0: a + 0.2, m1: c - 0.2, y0: k + 1.06, y1: k + 2.52, derin: 0.16 });
          if (t === "B") delik.push({ m0: a, m1: c, y0: k - 0.1, y1: k + 2.72, derin: 1.25 });
        }
      }
      b.duvar(oyuk0, b.L - oyuk1, ALT, UST, KREM, delik);
      for (const [t, a, c] of l) {
        if (t === "S") {
          b.kutu(a, c, ALT - 0.08, UST, 0, 0.2, KIREMIT);
          continue;
        }
        for (let n = 1; n < 4; n++) {
          const k = F(n);
          if (t === "W") {
            // Genis kiremit rengi soveli pencere
            const Y0 = k + 0.86,
              Y1 = k + 2.72;
            b.kutu(a, c, Y1 - 0.2, Y1, 0, 0.1, 0x9a6a50);
            b.kutu(a, c, Y0, Y0 + 0.2, 0, 0.1, 0x9a6a50);
            b.kutu(a, a + 0.2, Y0 + 0.2, Y1 - 0.2, 0, 0.1, 0x9a6a50);
            b.kutu(c - 0.2, c, Y0 + 0.2, Y1 - 0.2, 0, 0.1, 0x9a6a50);
            b.pencere(a + 0.2, c - 0.2, k + 1.06, k + 2.52, { renk: AHSAP, kanat: 3, kalin: 0.08, derin: 0.16 });
          } else if (t === "F") {
            b.kutu(a, c, k + 2.25, k + 2.72, -0.18, -0.05, 0x3f4246);
            b.pencere(a, c, k, k + 2.25, { renk: AHSAP, kanat: 3, kalin: 0.08, derin: 0.18, ustGoz: 0.2 });
            const e = yay(a, c, 0.5);
            b.serit(e, k - 0.42, k + 0.36, 0.1, TAS);
            b.plak([...e, [c, -0.18], [a, -0.18]], k + 0.1, true, 0xb9b5aa);
            b.plak(e, k - 0.42, false, TAS);
            korkuluk(b, yay(a + 0.03, c - 0.03, 0.44, 6), k + 0.44, k + 1.28, 4, KROM, 0.02);
          } else {
            // Girintili balkon: ic duvarlar delik yan yuzlerinden gelir; arkada kapi ve pencere
            const o = -1.25,
              w = c - a;
            b.duvar(a, c, k - 0.1, k + 2.72, KREM2, [{ m0: a + 0.5, m1: a + 0.5 + Math.min(2.6, w - 1), y0: k, y1: k + 2.2 }], o);
            b.pencere(a + 0.5, a + 0.5 + Math.min(2.6, w - 1), k, k + 2.2, { renk: AHSAP, kanat: 3 }, o);
            const on: Nokta[] = [
              [a + 0.02, 0],
              [a + 0.02, 0.62],
              [c - 0.02, 0.62],
              [c - 0.02, 0],
            ];
            b.serit(on, k - 0.5, k + 0.45, 0.08, GRI);
            b.plak([[a, o], ...on, [c, o]], k - 0.5, false, TAS);
            b.plak([[a, o], ...on, [c, o]], k + 0.02, true, 0xa8a49a);
            // Kimi kat katlanir camla kapali
            if ((n + Math.round(a)) % 3) {
              const g = Math.round(w / 0.7);
              b.camEkle(a + 0.05, c - 0.05, k + 0.5, k + 2.66, 0.55);
              for (let j = 0; j <= g; j++) {
                const m = a + 0.05 + ((w - 0.1) * j) / g;
                b.kutu(m - 0.015, m + 0.015, k + 0.5, k + 2.66, 0.53, 0.58, 0x3a4048);
              }
              b.kutu(a, c, k + 2.6, k + 2.72, 0, 0.62, TAS);
              for (const q of [a, c]) b.kutu(q - 0.02, q + 0.02, k + 0.5, k + 2.66, 0, 0.6, CAMKOYU);
            }
            korkuluk(
              b,
              [
                [a + 0.05, 0.6],
                [(a + c) / 2, 0.6],
                [c - 0.05, 0.6],
              ],
              k + 0.55,
              k + 0.95,
              2,
              KROM,
              0.02,
            );
          }
        }
      }
      if (harf) yazi(b, "canIns", harf, F(1) + 3.95, 0.62, 4.6, 0.06);
      // Panolar arasindaki kat cizgisinde ince koyu derz
      b.kutu(0, b.L, UST - 0.03, UST + 0.02, 0, 0.02, KOYU);
    };
  dizi("b", bati, 3, 1.9, 25.45);
  dizi("g", yan, 2, 0, 6.85);
  dizi(
    "k",
    [
      ["S", 5.2, 5.8],
      ["F", 5.8, 7.9],
      ["S", 7.9, 8.5],
      ["W", 10, 12.2],
      ["B", 13.4, 17.4],
      ["W", 18.6, 20.8],
    ],
    3,
    0,
    0,
  );
  sade(i, "d", KREM2, { renk: PVC }, 1.5, 3.4);
  // Kose balkonlari: iki cepheye birden acik oyuk, pahli gri pano
  const kose = (b: Yuz, en: number, boy: number) => {
    for (let n = 1; n < 4; n++) {
      const k = F(n),
        kat: Nokta[] = [
          [-0.95, -boy],
          [-0.95, 0.35],
          [-0.35, 0.95],
          [en - 0.1, 0.95],
          [en - 0.1, 0],
        ];
      b.duvar(0, en, k - 0.35, k + 2.72, KREM2, [{ m0: 0.25, m1: 1.15, y0: k, y1: k + 2.1 }], -boy);
      b.pencere(0.25, 1.15, k, k + 2.1, { renk: PVC, kanat: 1 }, -boy);
      // Oyugun obur ic duvari
      b.dort(
        b.y.siva,
        [
          [en, k - 0.35, 0],
          [en, k - 0.35, -boy],
          [en, k + 2.72, -boy],
          [en, k + 2.72, 0],
        ],
        [-1, 0, 0],
        beyazimsi,
        [
          [8, 0],
          [9, 0],
          [9, 1],
          [8, 1],
        ],
      );
      b.plak([...kat, [en, 0], [en, -boy]], k + 0.02, true, 0xa8a49a);
      b.plak([...kat, [en, 0], [en, -boy]], k - 0.5, false, TAS);
      b.serit(kat, k - 0.5, k + 0.45, 0.08, GRI);
      korkuluk(
        b,
        kat.map(([m, o]): Nokta => [m * 0.97, o * 0.97]),
        k + 0.52,
        k + 0.9,
        2,
        KROM,
        0.022,
      );
      // Yuvarlak tavan lambasi
      b.kutu(0.3, 0.7, k - 0.56, k - 0.5, -0.3, 0.1, 0xf1e9cf);
    }
    b.plak(
      [
        [0, 0],
        [en, 0],
        [en, -boy],
        [0, -boy],
      ],
      UST,
      false,
      TAS,
    );
    b.yuz(0, en, UST - 0.35, UST, KREM, 0);
    b.dort(
      b.y.siva,
      [
        [0, UST - 0.35, 0],
        [0, UST - 0.35, -boy],
        [0, UST, -boy],
        [0, UST, 0],
      ],
      [-1, 0, 0],
      beyazimsi,
      [
        [8, 0],
        [9, 0],
        [9, 1],
        [8, 1],
      ],
    );
  };
  kose(f.g, 2, 3);
  kose(f.k, 3, 1.9);
  // Cikmanin alti ve genis sacak
  const g = f.g,
    W = f.b.L;
  g.plak(halka(i, g, 0), ALT, false, TAS);
  g.plak(halka(i, g, 0.75), UST, false, TAS);
  for (const yon of ["b", "g", "k", "d"] as Yon[]) {
    const b = f[yon];
    b.kutu(-0.75, b.L + 0.75, UST, UST + 0.34, 0.1, 0.78, 0xdedbd0);
    b.kutu(-0.77, b.L + 0.77, UST + 0.34, UST + 0.4, 0.1, 0.82, 0x4a4c4f);
  }
  g.plak(halka(i, g, 0.3), UST + 0.38, true, 0x8b887f);
  // Geri cekilmis cati kati
  for (const [yon, a, c] of [
    ["b", 5, W - 5],
    ["g", 4, g.L - 4],
  ] as const) {
    const b = f[yon],
      l: Delik[] = [];
    for (let m = a + 1.5; m + 2.2 < c; m += 4.2) l.push({ m0: m, m1: m + 1.9, y0: UST + 0.9, y1: UST + 2.1 });
    b.duvar(a, c, UST + 0.3, UST + 2.5, KREM2, l, yon === "b" ? -4 : -5);
    for (const d of l) b.pencere(d.m0, d.m1, d.y0, d.y1, { renk: AHSAP, kanat: 2 }, yon === "b" ? -4 : -5);
  }
  for (const yon of ["k", "d"] as const) f[yon].duvar(4, f[yon].L - 4, UST + 0.3, UST + 2.5, KREM2, [], yon === "k" ? -5 : -4);
  g.plak(halka(i, g, -3.6), UST + 2.52, true, 0x77564a);
  g.plak(halka(i, g, -3.6), UST + 2.5, false, TAS);

  g.levha("adArifbey", 0.1, 0.8, F(1) - 0.2, F(1) + 0.08, 0.96);
  f.b.levha("adKaradut", 0.3, 1, F(1) - 0.2, F(1) + 0.08, 0.96);
  // Zemin kat, bati (sokak) yuzu: pastane, giris, kepenkli dukkanlar
  const b = f.b,
    o = -ic,
    zemin = sivali(0xcfc8b6);
  b.duvar(
    ic,
    b.L - ic,
    0,
    ALT,
    zemin,
    [
      { m0: 1.1, m1: 3.7, y0: 0.55, y1: 2.72, derin: 0 },
      { m0: 3.9, m1: 7.4, y0: 0, y1: 2.72, derin: 0 },
      { m0: 7.6, m1: 10.1, y0: 0.12, y1: 2.72, derin: 0 },
      { m0: 10.75, m1: 14.1, y0: 0.35, y1: 2.72, derin: 0 },
      { m0: 15, m1: 16.6, y0: 0, y1: 2.4, derin: 0.35 },
      { m0: 17.5, m1: 22.9, y0: 0, y1: 2.9, derin: 0 },
      { m0: 24.4, m1: 29, y0: 0, y1: 2.9, derin: 0 },
      { m0: 29.8, m1: 32.9, y0: 0, y1: 2.9, derin: 0 },
      { m0: 33.9, m1: 35.5, y0: 0, y1: 2.4, derin: 0.35 },
      { m0: 37, m1: 44.4, y0: 0, y1: 2.9, derin: 0 },
    ],
    o,
  );
  // Siyah alinlik pastane boyunca, kahve alinlik girislerde
  b.kutu(ic, 14.3, 2.72, ALT, o, o + 0.12, 0x1d1c1e);
  // Kose vitrini: koyu cam, yiyecek afisleri
  vitrin(b, 1.1, 3.7, 0.55, 2.72, o, 0x2b2624, 2, "pastane");
  b.levha("afis", 1.15, 2.05, 0.6, 2.6, o + 0.02);
  // Iceri girilen bolum: dogramalar; kapi gozu acik
  for (const m of [3.93, 5.07, 6.2, 7.37]) b.kutu(m - 0.03, m + 0.03, 0, 2.72, o - 0.12, o - 0.04, 0x3a3430);
  b.kutu(3.9, 7.4, 2.66, 2.72, o - 0.12, o - 0.04, 0x3a3430);
  b.kutu(3.9, 5.07, 2.24, 2.3, o - 0.12, o - 0.04, 0x3a3430);
  b.kutu(5.07, 7.4, 0, 0.2, o - 0.12, o - 0.04, 0x3a3430);
  b.saydamDik(5.1, 7.34, 0.2, 2.66, o - 0.08);
  // Doner tezgahinin cami: ustte ve sagda yuvarlak yemek resimleri, altta lacivert pano
  for (const m of [7.63, 10.07]) b.kutu(m - 0.04, m + 0.04, 0, 2.72, o - 0.12, o + 0.02, 0xd9d6cc);
  b.kutu(7.6, 10.1, 0, 0.14, o - 0.12, o + 0.03, 0xcfcabd);
  b.saydamDik(7.67, 10.03, 0.14, 2.7, o - 0.06);
  b.levha("yemek", 7.68, 10.02, 2.02, 2.7, o - 0.05);
  b.levha("yemekDik", 7.68, 8.02, 0.9, 2.02, o - 0.05);
  b.levha("kart", 7.68, 8.5, 0.16, 0.88, o - 0.05);
  b.levha("doner", 8.5, 10.02, 0.16, 0.92, o - 0.05);
  // Hediyelik cikolata vitrini
  for (const m of [10.45]) b.kutu(m - 0.3, m + 0.3, 0, 2.72, o, o + 0.06, 0xd8d3c6);
  vitrin(b, 10.75, 14.1, 0.35, 2.72, o, 0xd9d6cc, 2, "pastane");
  b.levha("hediyelik", 11.1, 13.4, 0.5, 1.22, o + 0.01);
  // Apartman girisleri: kahve kaplama, altin yazi
  for (const [a, c] of [
    [14.3, 17.3],
    [33.1, 36.5],
  ]) {
    b.kutu(a, a + 0.68, 0, 2.72, o, o + 0.14, KAHVE);
    b.kutu(c - 0.68, c, 0, 2.72, o, o + 0.14, KAHVE);
    b.kutu(a, c, 2.72, ALT, o, o + 0.18, KAHVE);
    b.levha("can", (a + c) / 2 - 1.3, (a + c) / 2 + 1.3, 2.8, 3.2, o + 0.19);
    const m = (a + c) / 2;
    b.pencere(m - 0.8, m + 0.8, 0, 2.4, { renk: 0x2b211c, kanat: 2, derin: 0.35, ustGoz: 0.16 }, o);
    for (const d of [-0.1, 0.1])
      b.boru(
        [
          [m + d, 0.9, o - 0.2],
          [m + d, 1.5, o - 0.2],
        ],
        0.02,
        KROM,
      );
  }
  // Ikinci girisin saydam sundurmasi
  b.saydam(
    [
      [33.2, 2.75, o + 0.1],
      [36.4, 2.75, o + 0.1],
      [36.4, 2.55, o + 1.2],
      [33.2, 2.55, o + 1.2],
    ],
    [0, 1, 0.15],
  );
  for (const m of [33.2, 34.8, 36.4])
    b.boru(
      [
        [m, 2.74, o],
        [m, 2.54, o + 1.2],
      ],
      0.025,
      0x3c3f42,
    );
  kepenk(b, 17.5, 22.9, 0, 2.9, o);
  kepenk(b, 24.4, 29, 0, 2.9, o);
  kepenk(b, 29.8, 32.9, 0, 2.9, o, 0xb9b4a6);
  kepenk(b, 37, 44.4, 0, 2.9, o);
  b.levha("kirmiziP", 31, 31.5, 1.35, 2.1, o + 0.02);
  const ayak = (b: Yuz, a: number, c: number) => {
    b.kutu(a, c, 0, ALT, o, o + 0.08, KAHVE);
    for (const y of [1, 2.05]) b.kutu(a - 0.01, c + 0.01, y, y + 0.08, o, o + 0.1, 0xe5e1d6);
  };
  ayak(b, 23, 24.3);
  ayak(b, 29.08, 29.72);
  ayak(b, 44.5, b.L - ic);

  // Guney (Arifbey) yuzu: kose afisleri, CAVUSOGULLARI alinligi
  g.duvar(
    ic,
    g.L,
    0,
    ALT,
    zemin,
    [
      { m0: 1.95, m1: 6.3, y0: 0.5, y1: 2.72, derin: 0 },
      { m0: 6.9, m1: 12.3, y0: 0.5, y1: 2.72, derin: 0 },
      { m0: 14.5, m1: 19, y0: 0.5, y1: 2.72, derin: 0 },
    ],
    o,
  );
  g.kutu(ic - 0.1, 6.4, 2.72, ALT, o, o + 0.12, 0x1d1c1e);
  g.kutu(6.4, 13, 2.66, ALT, o, o + 0.2, 0x4a2a1c);
  g.levha("cavus", 6.7, 12.7, 2.72, 3.24, o + 0.21);
  g.kutu(13, g.L, 2.72, ALT, o, o + 0.12, KAHVE);
  g.levha("afis", ic + 0.05, 1.9, 0.35, 2.66, o + 0.03);
  vitrin(g, 1.95, 6.3, 0.5, 2.72, o, 0x2b2624, 3, "pastane");
  vitrin(g, 6.9, 12.3, 0.5, 2.72, o, 0x2b2624, 4, "pastane");
  vitrin(g, 14.5, 19, 0.5, 2.72, o, 0x2b2624, 3, "pastane");
  // Camlarin altinda pembe desenli pano
  for (const [a, c] of [
    [1.95, 6.3],
    [6.9, 12.3],
  ])
    for (let m = a; m < c - 0.1; m += (c - a) / 6)
      g.kutu(m + 0.02, m + (c - a) / 6 - 0.02, 0.5, 0.92, o, o + 0.03, Math.round(m * 7) % 2 ? 0xc79aa6 : 0xa87f92);
  // Portakal dilimi bicimli yuvarlak tabela koseden sarkar
  for (const [d, n] of [
    [0.06, 1],
    [-0.06, -1],
  ])
    g.levhaDort(
      "dilim",
      [
        [0.35, 2.05, 0.25 + d],
        [1.35, 2.05, 0.25 + d],
        [1.35, 3.05, 0.25 + d],
        [0.35, 3.05, 0.25 + d],
      ],
      [0, 0, n],
    );
  g.boru(
    [
      [0.85, 3, 0.25],
      [0.85, ALT, 0.25],
    ],
    0.03,
    KOYU,
  );

  // Kuzey yuzu: kahve alinlik, genis cam; altinda aciga cikan bodrum
  const q = f.k;
  q.duvar(
    ic,
    q.L,
    0,
    ALT,
    zemin,
    [
      { m0: 2, m1: 6.6, y0: 0.25, y1: 2.72, derin: 0 },
      { m0: 8, m1: 12.4, y0: 0.25, y1: 2.72, derin: 0 },
    ],
    o,
  );
  q.kutu(ic, q.L, 2.72, ALT, o, o + 0.1, KAHVE);
  ayak(q, ic, 1.9);
  vitrin(q, 2, 6.6, 0.25, 2.72, o, 0xd9d6cc, 1, "pastane");
  vitrin(q, 8, 12.4, 0.25, 2.72, o, 0x6d3a33, 2, "pastane");
  q.levha("perde", 8.1, 12.3, 0.4, 2.6, o + 0.01);
  const bod = sivali(0xdedad0, 2);
  for (const yon of ["b", "g", "k", "d"] as Yon[]) {
    const dd = alt(
      i,
      yon,
      yon === "d" ? 0 : ic - 0.02,
      f[yon].L - (yon === "d" ? 0 : yon === "b" ? ic - 0.02 : 0),
      bod,
      yon === "d" ? 0 : o,
      (b, y) => {
        const l: Delik[] = [];
        for (let m = 4; m + 1.2 < b.L; m += 4.5) l.push({ m0: m, m1: m + 1.1, y0: y + 1.3, y1: y + 2.1 });
        return l;
      },
    );
    for (const d of dd) f[yon].pencere(d.m0, d.m1, d.y0, d.y1, { renk: PVC, kanat: 1 }, yon === "d" ? 0 : o);
  }
}

/** Asgun Yapi: bej siva, ahsap rengi dograma, camli kose balkonlari; altinda Sok market. */
function sok(i: Is) {
  const { f, F, p } = i,
    BEJ = sivali(0xdccdaa, 1),
    KOYUBEJ = sivali(0xb0a78f, 1),
    AHSAP = 0x6c4a3a,
    KIRMIZI = 0xc2202a,
    SARI = 0xf6ab12,
    UST = p.h;
  const k = f.k,
    b = f.b,
    camli = (y: Yuz, a: number, c: number, kat: number, o: number) => {
      const g = Math.round((c - a) / 0.72);
      y.camEkle(a, c, kat + 0.85, kat + 2.6, o);
      for (let j = 0; j <= g; j++) {
        const m = a + ((c - a) * j) / g;
        y.kutu(m - 0.02, m + 0.02, kat + 0.85, kat + 2.6, o - 0.02, o + 0.03, 0x39424c);
      }
      y.kutu(a, c, kat + 2.56, kat + 2.68, o - 0.02, o + 0.04, PVC);
      y.kutu(a, c, kat + 0.8, kat + 0.9, o - 0.02, o + 0.04, PVC);
      korkuluk(
        y,
        [
          [a, o + 0.13],
          [(a + c) / 2, o + 0.13],
          [c, o + 0.13],
        ],
        kat + 0.62,
        kat + 0.95,
        3,
        PVC,
        0.018,
      );
    };
  // Kuzey (Arifbey) yuzu
  const PEN: [number, number][] = [
      [3.25, 4.65],
      [5.9, 7.35],
      [8.55, 9.95],
      [11.4, 12.85],
      [17.1, 18.6],
      [20.6, 22.1],
      [23.6, 25.1],
    ],
    l: Delik[] = [];
  for (let n = 1; n < 4; n++) for (const [a, c] of PEN) l.push({ m0: a, m1: c, y0: F(n) + 1.12, y1: F(n) + 2.52 });
  k.duvar(3, k.L, p.zeminH - 0.05, UST, BEJ, l);
  for (const d of l) {
    k.pencere(d.m0, d.m1, d.y0, d.y1, { renk: AHSAP, kanat: 2, kalin: 0.085 });
    k.kutu(d.m0 - 0.06, d.m1 + 0.06, d.y0 - 0.06, d.y0, 0, 0.07, 0xc9c3b6);
  }
  yazi(k, "asgun", 15.1, F(2) + 1.1, 0.62, 4.9, 0.06);
  for (const m of [10.5, 13.5]) klima(k, m, F(3) + 0.55);
  // Yagmur inisi
  k.boru(
    [
      [3.08, 4.6, 0.07],
      [3.08, UST, 0.07],
    ],
    0.05,
    0x9a968d,
  );
  // Kose: iki yuzu de camla kapali balkon
  for (const [y, son] of [
    [k, 3],
    [b, 3],
  ] as const)
    for (let n = 1; n < 4; n++) {
      const q = F(n);
      y.yuz(0, son, q - 0.05, q + 0.8, KOYUBEJ, 0);
      camli(y, 0.03, son - 0.03, q, -0.02);
      y.yuz(0, son, q + 2.68, q + 2.9, KOYUBEJ, 0);
    }
  // Bati (Karadut) yuzu: balkonlar ve pencereler
  const lb: Delik[] = [];
  for (let n = 1; n < 4; n++)
    for (const [a, c] of [
      [4, 5.5],
      [6.7, 8.2],
      [12.6, 14.1],
      [15.3, 16.8],
    ])
      lb.push({ m0: a, m1: c, y0: F(n) + 1.12, y1: F(n) + 2.52 });
  b.duvar(3, b.L, p.zeminH - 0.05, UST, BEJ, lb);
  for (const d of lb) {
    b.pencere(d.m0, d.m1, d.y0, d.y1, { renk: AHSAP, kanat: 2, kalin: 0.085 });
    b.kutu(d.m0 - 0.06, d.m1 + 0.06, d.y0 - 0.06, d.y0, 0, 0.07, 0xc9c3b6);
  }
  for (let n = 1; n < 4; n++) {
    const q = F(n),
      on: Nokta[] = [
        [8.9, 0],
        [8.9, 1.1],
        [12, 1.1],
        [12, 0],
      ];
    b.serit(on, q - 0.15, q + 0.8, 0.1, KOYUBEJ);
    b.plak(on, q - 0.15, false, 0xcfcabd);
    b.plak(on, q + 0.02, true, 0x9b978d);
    camli(b, 8.95, 11.95, q, 1.02);
    b.kutu(8.9, 12, q + 2.66, q + 2.78, 0, 1.1, 0xb7b0a2);
    klima(b, 3.5, q + 0.3);
  }
  sade(i, "g", BEJ, { renk: AHSAP }, 1.45, 3.3);
  sade(i, "d", BEJ, { renk: AHSAP }, 1.45, 3.3);
  // Egik alinli genis sacak
  for (const yon of ["k", "b", "g", "d"] as Yon[]) {
    const y = f[yon];
    y.kutu(-0.35, y.L + 0.35, UST, UST + 0.8, 0, 0.36, 0x8f8676);
    y.kutu(-0.39, y.L + 0.39, UST + 0.8, UST + 0.88, 0, 0.4, 0x6f685c);
  }
  k.plak(halka(i, k, 0), UST + 0.6, true, 0x87837a);
  k.boru(
    [
      [0.3, UST + 1.3, -0.3],
      [5, UST + 1.3, -0.3],
      [5, UST + 0.8, -0.3],
    ],
    0.025,
    KROM,
  );
  k.boru(
    [
      [0.3, UST + 0.8, -0.3],
      [0.3, UST + 1.3, -0.3],
      [0.3, UST + 1.3, -6],
    ],
    0.025,
    KROM,
  );

  // Market: sari alinlik iki yuzde, kirmizi dogramali camlar
  const Z = p.zeminH;
  k.duvar(0, k.L, 0, Z, BEJ, [
    { m0: 2.05, m1: 6.95, y0: 1, y1: 3.95, derin: 0 },
    { m0: 7.5, m1: 12, y0: 1, y1: 4.25, derin: 0 },
    { m0: 12.9, m1: 18.6, y0: 0, y1: 4.35, derin: 0 },
  ]);
  const goz = (a: number, c: number, y1: number) => {
    vitrin(k, a, c, 1, y1, 0.02, KIRMIZI, 2, "market", 3.3);
    // Ust gozler koyu, aralarindan raf isigi gorunur
  };
  goz(2.05, 6.95, 3.95);
  goz(7.5, 12, 4.25);
  k.levha("guvenilir", 2.15, 4.45, 1.07, 3.25, 0.03);
  k.levha("hesapli", 4.55, 6.85, 1.07, 3.25, 0.03);
  k.levha("taze", 7.6, 9.7, 1.07, 3.25, 0.03);
  k.levha("sokPano", 9.8, 11.9, 1.07, 3.25, 0.03);
  k.kutu(-0.28, 8.1, 3.82, 4.58, 0, 0.28, SARI);
  k.kutu(8.15, 9.75, 3.7, 4.6, 0.02, 0.1, 0xa6a5a1);
  yazi(k, "sok", 5.05, 4.35, 2.2, 1.18, 0.34);
  // Garaj girintisi
  k.duvar(12.9, 18.6, 0, 4.35, KOYUBEJ, [{ m0: 13.6, m1: 16.6, y0: 0, y1: 2.9, derin: 0.05 }], -0.6);
  kepenk(k, 13.6, 16.6, 0, 2.9, -0.62, 0xbdb294);
  for (const [m, n] of [
    [12.9, 1],
    [18.6, -1],
  ])
    k.dort(
      k.y.siva,
      [
        [m, 0, 0],
        [m, 0, -0.6],
        [m, 4.35, -0.6],
        [m, 4.35, 0],
      ],
      [n, 0, 0],
      bejimsi,
      [
        [8, 0],
        [9, 0],
        [9, 2],
        [8, 2],
      ],
    );
  k.plak(
    [
      [12.9, 0],
      [18.6, 0],
      [18.6, -0.6],
      [12.9, -0.6],
    ],
    4.35,
    false,
    0x8b8377,
  );
  // Kafesli klima ve duvar izgarasi
  k.kutu(2.15, 3.05, 0.35, 1.05, 0.15, 0.55, 0xd8d8d4);
  k.kutu(2.3, 2.85, 0.42, 0.98, 0.55, 0.57, 0x3a3d3f);
  for (const m of [1.85, 2.5, 3.2])
    k.boru(
      [
        [m, 0, 0.8],
        [m, 1.35, 0.8],
        [m, 1.35, 0],
      ],
      0.014,
      KOYU,
    );
  for (const y of [0.15, 0.55, 0.95, 1.35])
    k.boru(
      [
        [1.85, y, 0.8],
        [3.2, y, 0.8],
      ],
      0.01,
      KOYU,
    );
  k.kutu(9.2, 10.1, 0.2, 0.6, 0, 0.04, 0x8f8a80);
  // Karadut yuzu: kirmizi kapi takimi
  b.duvar(0, b.L, 0, Z, BEJ, [
    { m0: 0.5, m1: 3.9, y0: 0.35, y1: 3.8, derin: 0 },
    { m0: 4.2, m1: 8.6, y0: 0.05, y1: 3.8, derin: 0 },
    { m0: 8.9, m1: 12.2, y0: 0.35, y1: 3.8, derin: 0 },
    { m0: 14.6, m1: 16.2, y0: 0, y1: 2.4, derin: 0.3 },
  ]);
  vitrin(b, 0.5, 3.9, 0.35, 3.8, 0.02, KIRMIZI, 3, "market", 2.6);
  vitrin(b, 4.2, 8.6, 0.05, 3.8, 0.02, KIRMIZI, 4, "market", 2.45);
  vitrin(b, 8.9, 12.2, 0.35, 3.8, 0.02, KIRMIZI, 3, "market", 2.6);
  for (const m of [6.25, 6.55])
    b.boru(
      [
        [m, 0.8, 0.06],
        [m, 1.5, 0.06],
      ],
      0.02,
      PVC,
    );
  b.levha("hesapli", 9, 10.5, 0.45, 2.2, 0.03);
  b.kutu(-0.28, 12.6, 3.82, 4.58, 0, 0.28, SARI);
  yazi(b, "sok", 6.4, 4.35, 2.2, 1.18, 0.34);
  b.pencere(14.6, 16.2, 0, 2.4, { renk: 0x3b2b22, kanat: 2, derin: 0.3 });
  b.kutu(14.2, 16.6, 2.5, 2.62, 0, 0.9, 0x6f685c);
  for (const yon of ["k", "b", "g", "d"] as Yon[]) {
    const dd = alt(i, yon, 0, f[yon].L, KOYUBEJ, 0, (q, y) => {
      const l: Delik[] = [];
      for (let m = 13; m + 1.3 < q.L; m += 3.6) l.push({ m0: m, m1: m + 1.3, y0: y + 1.1, y1: y + 2.3 });
      return l;
    });
    for (const d of dd) f[yon].pencere(d.m0, d.m1, d.y0, d.y1, { renk: AHSAP });
  }
}

/** Kavsagin guneybatisindaki kule: bordo pano, acik gri dikmeler, acik kose balkonu. */
function kule(i: Is) {
  const { f, F, p } = i,
    BORDO = panolu(0x6d544b, 1.25, 0.7375),
    BEYAZ = panolu(0xdcd8ce, 9, 0.7375),
    ACIK = panolu(0xb9b8b3, 9, 0.7375),
    MAVI = panolu(0x59616c, 1.25, 0.7375),
    DOG = 0x2e3236,
    A = p.zeminH - 0.1,
    UST = p.h,
    KAT = p.kat - 1;
  type Serit = [tur: "b" | "B" | "A" | "P", m0: number, m1: number, pencere?: [number, number, "F" | "W"]];
  const ciz = (yon: Yon, l: Serit[], ters = false) => {
    const b = f[yon];
    for (const [t, a0, c0, w] of l) {
      const [a, c] = ters ? [b.L - c0, b.L - a0] : [a0, c0],
        W = w && ((ters ? [b.L - w[1], b.L - w[0], w[2]] : w) as [number, number, "F" | "W"]);
      // P: acik gri dikme disari cikar; B beyaz serit; b bordo; A: mavi gri
      const k = t === "b" ? BORDO : t === "B" ? BEYAZ : t === "A" ? MAVI : ACIK;
      if (t === "P") {
        b.kutu(a, c, A, UST, 0, 0.45, ACIK);
        continue;
      }
      if (t === "B") {
        b.kutu(a, c, A, UST, 0, 0.1, BEYAZ);
        continue;
      }
      const d: Delik[] = [];
      if (W)
        for (let n = 1; n <= KAT; n++) d.push({ m0: W[0], m1: W[1], y0: F(n) + (W[2] === "F" ? 0.25 : 0.85), y1: F(n) + 2.35 });
      b.duvar(a, c, A, UST, k, d);
      if (W)
        for (const q of d) {
          b.pencere(q.m0, q.m1, q.y0, q.y1, { renk: DOG, kanat: W[2] === "F" ? 3 : 1, kalin: 0.06 });
          if (W[2] === "F") cubuklu(b, q.m0 - 0.05, q.m1 + 0.05, q.y0 - 0.02, q.y0 + 0.85, 0.16, 0x23262a);
          else {
            // Beyaz sove
            b.kutu(q.m0 - 0.1, q.m0, q.y0 - 0.1, q.y1 + 0.1, 0, 0.07, 0xdad7cf);
            b.kutu(q.m1, q.m1 + 0.1, q.y0 - 0.1, q.y1 + 0.1, 0, 0.07, 0xdad7cf);
            b.kutu(q.m0, q.m1, q.y1, q.y1 + 0.1, 0, 0.07, 0xdad7cf);
            b.kutu(q.m0, q.m1, q.y0 - 0.1, q.y0, 0, 0.09, 0xdad7cf);
          }
        }
    }
  };
  /** Dikmeler arasinda geri cekilmis balkon sutunu. */
  const oyuk = (yon: Yon, a: number, c: number, on: Kaplama, sira: number) => {
    const b = f[yon];
    for (let n = 1; n <= KAT; n++) {
      const k = F(n),
        cam = (n + sira) % 4 !== 0;
      b.yuz(a, c, k - 0.2, k + 0.85, on, 0.12);
      b.plak(
        [
          [a, 0.12],
          [c, 0.12],
          [c, -1],
          [a, -1],
        ],
        k - 0.2,
        false,
        0xc9c6be,
      );
      b.plak(
        [
          [a, 0.12],
          [c, 0.12],
          [c, 0],
          [a, 0],
        ],
        k + 0.85,
        true,
        0xdad7cf,
      );
      if (cam) {
        b.camEkle(a, c, k + 0.85, k + 2.75, 0.02);
        for (let j = 0; j <= 2; j++) {
          const m = a + 0.02 + ((c - a - 0.04) * j) / 2;
          b.kutu(m - 0.02, m + 0.02, k + 0.85, k + 2.75, 0, 0.06, DOG);
        }
      } else {
        b.duvar(a, c, k, k + 2.75, BEYAZ, [{ m0: a + 0.15, m1: a + 0.95, y0: k, y1: k + 2.1 }], -1);
        b.pencere(a + 0.15, a + 0.95, k, k + 2.1, { renk: DOG, kanat: 1 }, -1);
      }
      korkuluk(
        b,
        [
          [a + 0.04, 0.1],
          [c - 0.04, 0.1],
        ],
        k + 0.9,
        k + 1.15,
        1,
        0x3a3e42,
        0.016,
      );
    }
  };
  // Kuzey (Arifbey) yuzu, kose sagdan sola degil soldan: 0 kuzeydogu kosesi
  ciz("k", [
    ["B", 0, 0.7],
    ["b", 0.7, 2.25],
    ["B", 2.25, 2.5],
    ["b", 2.5, 4.55, [2.6, 4.45, "F"]],
    ["B", 4.55, 4.85],
    ["b", 4.85, 8.2, [7.1, 7.95, "W"]],
    ["P", 8.2, 9.5],
    ["P", 10.95, 11.75],
    ["b", 11.75, 13.4, [12, 12.8, "W"]],
    ["P", 13.4, 14.2],
    ["P", 15.7, 17],
    ["b", 17, 19.25, [17.5, 18.85, "F"]],
    ["B", 19.25, 19.96],
  ]);
  oyuk("k", 9.5, 10.95, ACIK, 0);
  oyuk("k", 14.2, 15.7, ACIK, 2);
  // Dogu (Karadut) yuzu: 0 kuzeydogu kosesi
  const d = f.d;
  ciz("d", [
    ["B", 5.25, 6.6],
    ["b", 6.6, 9.9, [7.4, 9, "F"]],
    ["B", 9.9, 11.1],
    ["B", 14.5, 15.3],
    ["b", 15.3, 18.1, [15.9, 17.1, "W"]],
    ["B", 18.1, 18.9],
    ["A", 18.9, 22.4, [19.7, 21.6, "F"]],
    ["B", 22.4, 22.9],
    ["b", 22.9, 26.6, [24, 25.4, "W"]],
    ["B", 26.6, 27.2],
    ["b", 27.2, d.L, [27.8, 29.2, "F"]],
  ]);
  oyuk("d", 11.1, 14.5, MAVI, 1);
  // Koseden sarkan genis balkonlar: bordo pano, ust katlarda cam
  for (let n = 1; n <= KAT; n++) {
    const k = F(n),
      a = 0.35,
      c = 5.2,
      on: Nokta[] = [
        [a, 0],
        [a, 1.3],
        [c, 1.3],
        [c, 0],
      ];
    d.duvar(0, 5.25, k - 0.1, k + 2.85, BEYAZ, [
      { m0: 1.6, m1: 2.5, y0: k, y1: k + 2.1 },
      { m0: 3.1, m1: 4.5, y0: k + 0.9, y1: k + 2.1 },
    ]);
    d.pencere(1.6, 2.5, k, k + 2.1, { renk: DOG, kanat: 1 });
    d.pencere(3.1, 4.5, k + 0.9, k + 2.1, { renk: DOG, kanat: 2 });
    d.serit(on, k - 0.12, k + 0.85, 0.08, BORDO);
    d.plak(on, k - 0.12, false, 0xd9d6ce);
    d.plak(on, k + 0.02, true, 0xa5a29a);
    d.kutu(2.6, 2.9, k - 0.17, k - 0.12, 0.5, 0.8, 0xf1e9cf);
    if (n === 5 || n === 6 || n === 8) {
      const g = 7;
      d.camEkle(a + 0.05, c - 0.05, k + 0.9, k + 2.72, 1.22);
      for (let j = 0; j <= g; j++) {
        const m = a + 0.05 + ((c - a - 0.1) * j) / g;
        d.kutu(m - 0.015, m + 0.015, k + 0.9, k + 2.72, 1.2, 1.26, 0x39404a);
      }
      f.k.camEkle(-1.25, -0.03, k + 0.9, k + 2.72, -0.4);
    }
    korkuluk(
      d,
      [
        [a + 0.03, 0.05],
        [a + 0.03, 1.27],
        [(a + c) / 2, 1.27],
        [c - 0.03, 1.27],
        [c - 0.03, 0.05],
      ],
      k + 0.92,
      k + 1.16,
      1,
      0x4b4f54,
      0.02,
    );
  }
  // Gorunmeyen iki yuz ayni pano duzeniyle
  for (const yon of ["b", "g"] as const) {
    const L = f[yon].L,
      u = L / Math.round(L / 6.6),
      l: Serit[] = [];
    for (let m = 0; m < L - 0.1; m += u)
      l.push(["B", m, m + 0.7], ["b", m + 0.7, m + u - 1.2, [m + 1.6, m + 3.1, "F"]], ["P", m + u - 1.2, m + u]);
    ciz(yon, l);
  }
  // Uc katta bir beyaz kat seridi
  for (const yon of ["k", "d", "b", "g"] as Yon[])
    for (const n of [4, 7, 10]) f[yon].kutu(yon === "d" ? 5.25 : 0, f[yon].L, F(n) - 0.34, F(n) - 0.06, 0, 0.13, 0xd6d3cb);
  // Cati: koyu geri cekilmis kat ve sacak
  const k = f.k;
  k.plak(halka(i, k, 0), A, false, 0xc9c6be);
  for (const yon of ["k", "d", "b", "g"] as Yon[]) {
    const b = f[yon];
    b.kutu(0, b.L, UST, UST + 1, -0.2, 0.14, 0xd6d3cb);
    const l: Delik[] = [];
    for (let m = 3.5; m + 2.4 < b.L - 2; m += 4) l.push({ m0: m, m1: m + 2, y0: UST + 0.9, y1: UST + 2.3 });
    b.duvar(2, b.L - 2, UST, UST + 2.9, panolu(0x3b3f45, 1.25, 0.74), l, -2);
    for (const q of l) b.pencere(q.m0, q.m1, q.y0, q.y1, { renk: DOG, kanat: 2 }, -2);
    b.kutu(1.5, b.L - 1.5, UST + 2.9, UST + 3.15, -2.2, -1.5, 0x2b2e33);
  }
  k.plak(halka(i, k, 0), UST + 0.05, true, 0x85827a);
  k.plak(halka(i, k, -0.6), UST + 3.13, true, 0x4a4c50);

  // Zemin kat, kuzey: koyu alinlik, mavi yazili dekorasyon vitrini
  const TUGLA = panolu(0x65493e, 0.8, 0.5),
    ok = -(OLCU.kule.iceri.k ?? 0),
    od = -(OLCU.kule.iceri.d ?? 0),
    Z = p.zeminH;
  k.duvar(
    0.8,
    k.L,
    0,
    A,
    TUGLA,
    [
      { m0: 1.3, m1: 5, y0: 0.9, y1: 3.2, derin: 0 },
      { m0: 6.1, m1: 9.6, y0: 0.9, y1: 3.2, derin: 0 },
      { m0: 11.2, m1: 14.6, y0: 1.75, y1: 3.2, derin: 0 },
    ],
    ok,
  );
  // Sokak batiya dogru yukselir: son camin alti daha yuksekte
  for (const [a, c, y0] of [
    [1.3, 5, 0.9],
    [6.1, 9.6, 0.9],
    [11.2, 14.6, 1.75],
  ]) {
    vitrin(k, a, c, y0, 3.2, ok, 0xc9ccce, 2, "nalbur");
    if (y0 < 1) k.levha("mez", a + 0.05, c - 0.05, 0.96, 3.14, ok + 0.01);
  }
  k.kutu(0.6, k.L, 3.35, A, ok, 0.06, 0x24262a);
  k.levha("saglikli", -1, 2.3, Z - 0.02, Z + 1.2, 0.14);
  // Dogu: yol zemin kattan 1,5 m asagida, dukkan camlari kaldirima iner
  const bos: Delik[] = [
    { m0: 1.3, m1: 4.8, y0: -0.95, y1: 2.5, derin: 0 },
    { m0: 5.6, m1: 8.8, y0: -1.1, y1: 2.5, derin: 0 },
    { m0: 9.5, m1: 11.1, y0: -1.5, y1: 0.9, derin: 0.3 },
    { m0: 12.2, m1: 16.4, y0: -1.1, y1: 2.5, derin: 0 },
    { m0: 17.4, m1: 21.6, y0: -1.2, y1: 2.5, derin: 0 },
    { m0: 22.6, m1: 26.8, y0: -1.3, y1: 2.5, derin: 0 },
  ];
  d.duvar(0.35, d.L, -i.bosluk.d - 0.5, A, TUGLA, bos, od);
  for (const q of bos)
    if (q.derin) d.pencere(q.m0, q.m1, q.y0, q.y1, { renk: 0x2b2624, kanat: 2, derin: 0.3, ustGoz: 0.16 }, od);
    else vitrin(d, q.m0, q.m1, q.y0, q.y1, od, 0x3a3d40, 3, "nalbur", 1.3);
  d.kutu(0.35, d.L, 3.3, A, od, od + 0.25, 0x2b2c2f);
  d.kutu(0.5, 5.4, 2.55, 4, 1.05, 1.12, 0x8d6332);
  d.levha("dekor", 0.5, 5.4, 2.55, 4, 1.14);
  for (const yon of ["b", "g"] as const) sadeZemin(f[yon], TUGLA, A);
  for (const yon of ["k", "b", "g"] as Yon[]) alt(i, yon, 0, f[yon].L, TUGLA, yon === "k" ? ok : 0);
}
function sadeZemin(b: Yuz, k: Kaplama, h: number) {
  const l: Delik[] = [];
  for (let m = 2; m + 1.8 < b.L; m += 4) l.push({ m0: m, m1: m + 1.6, y0: 1.2, y1: 2.7 });
  b.duvar(0, b.L, 0, h, k, l);
  for (const q of l) b.pencere(q.m0, q.m1, q.y0, q.y1, { renk: 0x2e3236 });
}

/** Sari apartman: yoldan asagida bodrum, demirli pencereler, beyaz dograma, catida ahsap camli oda. */
function sari(i: Is) {
  const { f, F, p } = i,
    KREM = sivali(0xead298, 1),
    OKR = sivali(0xd6a04a, 1),
    UST = p.h,
    Z = p.zeminH,
    g = f.g,
    d = f.d,
    sove = (b: Yuz, q: Delik, o = 0) => {
      const r = 0xefe6cd;
      b.kutu(q.m0 - 0.13, q.m0, q.y0 - 0.1, q.y1 + 0.13, o, o + 0.05, r);
      b.kutu(q.m1, q.m1 + 0.13, q.y0 - 0.1, q.y1 + 0.13, o, o + 0.05, r);
      b.kutu(q.m0, q.m1, q.y1, q.y1 + 0.13, o, o + 0.05, r);
      b.kutu(q.m0 - 0.18, q.m1 + 0.18, q.y0 - 0.1, q.y0, o, o + 0.09, r);
    },
    parmak = (b: Yuz, q: Delik, o = 0) => {
      const n = Math.round((q.m1 - q.m0) / 0.15);
      for (let j = 0; j <= n; j++) {
        const m = q.m0 + ((q.m1 - q.m0) * j) / n;
        b.boru(
          [
            [m, q.y0, o + 0.05],
            [m, q.y1, o + 0.05],
          ],
          0.01,
          0xd9d6cc,
        );
      }
      for (const t of [0.05, 0.5, 0.95]) {
        const y = q.y0 + (q.y1 - q.y0) * t;
        b.boru(
          [
            [q.m0, y, o + 0.05],
            [q.m1, y, o + 0.05],
          ],
          0.012,
          0xd9d6cc,
        );
      }
    };
  // Guney yuzu: bos arsaya bakar. [pencere] ve [balkon] kose uzakliklari
  const PG: [number, number][] = [
      [1.5, 3.1],
      [4, 5.5],
      [10.6, 12.5],
      [13.6, 15.7],
      [20.9, 22.8],
      [25, 26.6],
    ],
    BG: [number, number][] = [
      [6.6, 9.7],
      [16.5, 19.6],
      [23.1, 24.8],
    ],
    l: Delik[] = [];
  for (let n = 1; n < 4; n++) {
    for (const [a, c] of PG) l.push({ m0: a, m1: c, y0: F(n) + 1, y1: F(n) + 2.4 });
    for (const [a, c] of BG) l.push({ m0: a, m1: c, y0: F(n), y1: F(n) + 2.7, derin: 1.1 });
  }
  const orta = F(1) + 1.45;
  g.duvar(0, g.L, Z, orta, OKR, l);
  g.duvar(0, g.L, orta, UST, KREM, l);
  l.forEach((q) => {
    const balkon = q.y1 - q.y0 > 2.5;
    if (!balkon) {
      g.pencere(q.m0, q.m1, q.y0, q.y1, { renk: PVC, kanat: 2 });
      sove(g, q);
      return;
    }
    const k = q.y0;
    g.duvar(q.m0, q.m1, k, k + 2.7, k < F(2) ? OKR : KREM, [{ m0: q.m0 + 0.4, m1: q.m1 - 0.4, y0: k, y1: k + 2.15 }], -1.1);
    g.pencere(q.m0 + 0.4, q.m1 - 0.4, k, k + 2.15, { renk: PVC, kanat: 2 }, -1.1);
    const on: Nokta[] = [
      [q.m0 - 0.15, 0],
      [q.m0 - 0.15, 0.55],
      [q.m1 + 0.15, 0.55],
      [q.m1 + 0.15, 0],
    ];
    g.serit(on, k - 0.2, k + 0.12, 0.1, 0xe9e2cf);
    g.plak([...on, [q.m1, -1.1], [q.m0, -1.1]], k - 0.2, false, 0xe9e2cf);
    g.plak([...on, [q.m1, -1.1], [q.m0, -1.1]], k + 0.04, true, 0xb7b0a0);
    // Kimi cam, kimi beyaz parapet
    if (q.m0 < 10) {
      g.serit(on, k + 0.12, k + 0.8, 0.02, 0x9fb3a8);
    } else g.serit(on, k + 0.12, k + 0.85, 0.08, 0xefeae0);
    korkuluk(g, on, k + 0.86, k + 1, 1, KROM, 0.018);
  });
  const lz: Delik[] = [
    { m0: 2, m1: 3.5, y0: 1, y1: 2.2 },
    { m0: 5.2, m1: 6.7, y0: 1, y1: 2.2 },
    { m0: 9, m1: 10.5, y0: 1, y1: 2.2 },
    { m0: 12.9, m1: 14.3, y0: 0, y1: 2.3, derin: 0.25 },
    { m0: 16.6, m1: 18.1, y0: 1, y1: 2.2 },
    { m0: 21, m1: 22.5, y0: 1, y1: 2.2 },
  ];
  g.duvar(0, g.L, 0, Z, OKR, lz);
  for (const q of lz)
    if (q.derin) g.pencere(q.m0, q.m1, q.y0, q.y1, { renk: 0x2b2624, kanat: 2, derin: 0.25 });
    else {
      g.pencere(q.m0, q.m1, q.y0, q.y1, { renk: PVC });
      parmak(g, q);
    }
  // Dogu (sokak) yuzu: butunuyle okr; zemin kat ve bodrum iceride
  const FD: [number, number][] = [
      [1.3, 2.5],
      [20.6, 21.9],
    ],
    PD: [number, number][] = [
      [4.8, 6.9],
      [9, 11.4],
      [16.8, 18.6],
      [24, 26.2],
      [28.3, 30.2],
    ],
    ld: Delik[] = [];
  for (let n = 1; n < 4; n++) {
    for (const [a, c] of FD) ld.push({ m0: a, m1: c, y0: F(n) + 0.05, y1: F(n) + 2.35 });
    for (const [a, c] of PD) ld.push({ m0: a, m1: c, y0: F(n) + 0.95, y1: F(n) + 2.4 });
  }
  const ic = OLCU.sari.iceri.d ?? 0;
  d.duvar(0, d.L, Z, UST, OKR, ld);
  for (const q of ld) {
    d.pencere(q.m0, q.m1, q.y0, q.y1, { renk: PVC, kanat: 2 });
    sove(d, q);
    if (q.y1 - q.y0 > 2)
      korkuluk(
        d,
        [
          [q.m0 - 0.1, 0.02],
          [q.m0 - 0.1, 0.3],
          [q.m1 + 0.1, 0.3],
          [q.m1 + 0.1, 0.02],
        ],
        q.y0 + 0.1,
        q.y0 + 0.95,
        4,
        KROM,
        0.016,
      );
  }
  for (let n = 1; n < 4; n++) {
    const k = F(n),
      on: Nokta[] = [
        [12.6, 0],
        [12.6, 1],
        [15.6, 1],
        [15.6, 0],
      ];
    d.plak(on, k - 0.15, false, 0xe9e2cf);
    d.plak(on, k + 0.03, true, 0xb7b0a0);
    d.serit(on, k - 0.15, k + 0.1, 0.1, 0xe9e2cf);
    korkuluk(d, on, k + 0.15, k + 1, 5, PVC, 0.018);
    klima(d, 8, k + 0.4);
  }
  d.plak(
    [
      [0, 0],
      [d.L, 0],
      [d.L, -ic],
      [0, -ic],
    ],
    Z,
    false,
    0xdcb873,
  );
  const dz: Delik[] = [];
  for (let m = 1.8; m + 2 < d.L; m += 3.9) dz.push({ m0: m, m1: m + 1.9, y0: 0.75, y1: 2.35 });
  d.duvar(0, d.L, 0, Z, OKR, dz, -ic);
  for (const q of dz) {
    d.pencere(q.m0, q.m1, q.y0, q.y1, { renk: PVC }, -ic);
    parmak(d, q, -ic);
  }
  const B = (b: Yuz, y: number) => {
    const l: Delik[] = [];
    for (let m = 1.5; m + 2 < b.L; m += 3.9) l.push({ m0: m, m1: m + 1.9, y0: y + 0.35, y1: y + 2.1 });
    return l;
  };
  for (const yon of ["d", "g", "k", "b"] as Yon[]) {
    const o = yon === "d" ? -ic : 0;
    for (const q of alt(i, yon, 0, f[yon].L, OKR, o, B)) {
      f[yon].pencere(q.m0, q.m1, q.y0, q.y1, { renk: PVC }, o);
      parmak(f[yon], q, o);
    }
  }
  sade(i, "k", KREM, { renk: PVC });
  sade(i, "b", KREM, { renk: PVC });
  // Sacak, kiremit kirma cati ve camli cati odasi
  g.plak(halka(i, g, 0.6), UST, false, 0xe9e2cf);
  for (const yon of ["g", "d", "k", "b"] as Yon[]) f[yon].kutu(-0.6, f[yon].L + 0.6, UST, UST + 0.22, 0, 0.62, 0xe9e2cf);
  kirma(g, halka(i, g, 0.6), UST + 0.22, 2.1, kiremitRengi);
  // Cati odasi: guneye bakan camli ahsap kutu
  const [a0, a1, y1] = [8.6, 14.2, UST + 2.9];
  g.kutu(a0, a1, UST + 0.2, UST + 1, -6, -0.6, KREM);
  for (const q of [0, 1, 2, 3, 4]) {
    const x = a0 + 0.08 + ((a1 - a0 - 0.16) * q) / 4;
    g.kutu(x - 0.06, x + 0.06, UST + 1, y1, -0.75, -0.6, 0x6b4128);
  }
  g.camEkle(a0, a1, UST + 1, y1, -0.7);
  g.kutu(a0, a0 + 0.1, UST + 1, y1, -6, -0.7, 0x6b4128);
  g.kutu(a1 - 0.1, a1, UST + 1, y1, -6, -0.7, 0x6b4128);
  g.kutu(a0 - 0.5, a1 + 0.5, y1, y1 + 0.18, -6.4, 0, 0x6b4128);
  g.kutu(20, 20.8, UST, UST + 3, -5, -4.2, 0xcfc4ab);
}

/** Beyaz duvarli bina: arsaya bakan dogu yuzu bastan asagi penceresiz. */
function beyaz(i: Is) {
  const { f, p } = i,
    BEYAZ = sivali(0xd2d1cc, 1),
    d = f.d,
    UST = p.h,
    R = UST + 2.6,
    L = d.L;
  d.yuz(0, L, -i.bosluk.d - 0.5, UST, BEYAZ);
  d.dort(
    d.y.siva,
    [
      [0, UST, 0],
      [L, UST, 0],
      [L / 2, R, 0],
      [L / 2, R, 0],
    ],
    [0, 0, 1],
    beyazimsi,
    [
      [8, 4],
      [8 + L / 2.4, 4],
      [8 + L / 4.8, 5],
      [8 + L / 4.8, 5],
    ],
  );
  // Kuzey ucta yagmur inisi, egik sac kapak
  d.boru(
    [
      [L - 0.12, -i.bosluk.d, 0.07],
      [L - 0.12, UST, 0.07],
    ],
    0.05,
    0xb9bab7,
  );
  d.boru(
    [
      [-0.2, UST - 0.06, 0.04],
      [L / 2, R + 0.04, 0.04],
      [L + 0.2, UST - 0.06, 0.04],
    ],
    0.06,
    0x8f9294,
  );
  for (const yon of ["g", "k", "b"] as Yon[]) {
    sade(i, yon, sivali(0xcfc8b8, 1), { renk: PVC }, 1.5, 3.6);
    alt(i, yon, 0, f[yon].L, sivali(0xa7a196, 1), 0);
  }
  besik(d, halka(i, d, 0.35), UST - 0.1, R - UST + 0.14, kiremitRengi);
}

const beyazimsi = new THREE.Color(0xe6e3da),
  bejimsi = new THREE.Color(0x8b8377),
  kiremitRengi = new THREE.Color(0x85584a);
const CIZ: Record<Ad, (i: Is) => void> = { can, sok, kule, sari, beyaz };

/** Elle modellenen binalari yapiya cizer. */
export function elleBinalar(planlar: BinaPlani[], y: Yapi) {
  for (const p of planlar) {
    const ad = p.elle && elleAdi(p.i);
    if (!ad) continue;
    const f = {} as Record<Yon, Yuz>,
      bosluk = {} as Record<Yon, number>;
    for (const c of p.cepheler) {
      const yon = yonu(c.d);
      f[yon] = new Yuz(y, c, p.kot0, TERS[ad][yon]);
      bosluk[yon] = c.alt.bosluk;
    }
    CIZ[ad]({ y, p, f, bosluk, F: (n) => p.zeminH + (n - 1) * p.katH });
  }
}
