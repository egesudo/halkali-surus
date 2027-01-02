// Mehmet Akif Camii: olculer fotograflardan, taban cizgisi OSM'den. Avlulu kuzey bolumu, iki serefeli iki minare, buyuk kubbeli harim, sadirvan.
import * as THREE from "three";
import type { Nokta } from "../../../../ortak/geo";
import type { BinaPlani } from "../../plan";
import { sivali, type Yapi, type Yuz } from "../yuz";
import {
  ayna,
  govde,
  kemerBant,
  kemerli,
  kemerPencere,
  kemerYuz,
  kubbe,
  KURSUN,
  mermer,
  pano,
  sacak,
  tabla,
  yuvarlak,
  yuzAB,
} from "./cizim";

const KB: Nokta = [875.4, -828.9],
  GB: Nokta = [888.9, -807.2],
  KD: Nokta = [902.8, -842.6],
  D: Nokta = [916.2, -816.9],
  AVLU: Nokta[] = [
    [884.2, -825.7],
    [892.5, -809.4],
    [905.5, -815.9],
    [897.2, -832.2],
  ],
  M1: Nokta[] = [GB, [887.4, -801.5], [891.3, -793.4], [896, -793], [899, -798.5], [895, -808.5]],
  M2: Nokta[] = [[921.4, -807.1], [921.4, -810.9], D, [911.5, -814.6], [915.6, -806]],
  HARIM: Nokta[] = [
    [896, -793],
    [903.2, -780],
    [912.8, -785.4],
    [920.9, -787.8],
    [929.4, -792.6],
    [921.4, -807.1],
    [905.5, -815.9],
    [892.5, -809.4],
  ],
  MIHRAP: Nokta[] = [
    [912.8, -785.4],
    [916.3, -779],
    [923.6, -783],
    [920.9, -787.8],
  ],
  /** Harimin ekseni: T kibleye, S doguya. */ T: Nokta = [0.485, 0.875],
  S: Nokta = [0.875, -0.485],
  C: Nokta = [909.3, -800],
  BEYAZ = 0xf2f0ea,
  SOVE = 0xe2dfd6,
  KOYU = 0x454c50,
  AHSAP = 0x7a4826;
const yer = (s: number, t: number): Nokta => [C[0] + S[0] * s + T[0] * t, C[1] + S[1] * s + T[1] * t];
export const SADIRVAN: Nokta = [879.9, -809.6];

/** Kahverengi dogramali pencere; kafes: dovme demir kafesli. */
function pencere(b: Yuz, m: number, y: number, w: number, h: number, kafes: boolean, no = 0) {
  if (kafes) b.levha("kafes", m - w / 2, m + w / 2, y, y + h, 0.02);
  else ayna(b, m - w / 2, m + w / 2, y, y + h, 0.02, 0x54717f, no);
  const K = (a: number, c: number, d: number, e: number, o: number, r: number) => b.kutu(a, c, d, e, 0, o, r);
  K(m - w / 2 - 0.16, m + w / 2 + 0.16, y + h, y + h + 0.16, 0.09, SOVE);
  K(m - w / 2 - 0.22, m + w / 2 + 0.22, y - 0.14, y, 0.15, SOVE);
  for (const q of [-1, 1]) {
    const x = m + (q * w) / 2;
    K(Math.min(x, x + q * 0.16), Math.max(x, x + q * 0.16), y, y + h, 0.09, SOVE);
    K(Math.min(x, x - q * 0.09), Math.max(x, x - q * 0.09), y, y + h, 0.07, AHSAP);
  }
  K(m - w / 2, m + w / 2, y, y + 0.08, 0.07, AHSAP);
  K(m - w / 2, m + w / 2, y + h - 0.08, y + h, 0.07, AHSAP);
  if (!kafes) for (const q of [-1, 1]) K(m + (q * w) / 6 - 0.035, m + (q * w) / 6 + 0.035, y, y + h, 0.06, AHSAP);
}
const petek = (b: Yuz, m: number, y: number, w: number, h: number) => {
  b.levha("petek", m - w / 2, m + w / 2, y, y + h, 0.02);
  kemerBant(b, kemerli(m, y, w, h, 1, 10), 0.1, 0, 0.08, SOVE);
};
function klima(b: Yuz, m: number, y: number) {
  b.kutu(m - 0.42, m + 0.42, y, y + 0.58, 0.05, 0.36, 0xdcdedb);
  b.disk(m - 0.1, y + 0.29, 0.37, 0.22, [0, 0, 1], 0x5f6668);
}
function minare(y: Yapi, o: Nokta, kot: number, taban: Nokta[], h: number) {
  // Cokgen kaide ustte yuvarlaga doner
  const n = 24,
    r = 1.62,
    ust = 15.2,
    kesis = (a: number): Nokta => {
      const d: Nokta = [Math.cos(a), Math.sin(a)];
      let e = Infinity;
      taban.forEach((p, i) => {
        const q = taban[(i + 1) % taban.length],
          v: Nokta = [q[0] - p[0], q[1] - p[1]],
          k = d[0] * v[1] - d[1] * v[0];
        if (Math.abs(k) < 1e-9) return;
        const w: Nokta = [p[0] - o[0], p[1] - o[1]],
          t = (w[0] * v[1] - w[1] * v[0]) / k,
          u = (w[0] * d[1] - w[1] * d[0]) / k;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) e = Math.min(e, t);
      });
      return [o[0] + d[0] * e, o[1] + d[1] * e];
    },
    kose = taban.map((p) => Math.atan2(p[1] - o[1], p[0] - o[0])),
    aci = [...Array.from({ length: n }, (_, i) => -Math.PI + (i / n) * Math.PI * 2), ...kose].sort((a, b) => a - b),
    tas = mermer(BEYAZ);
  aci.forEach((a, i) => {
    const b = i + 1 < aci.length ? aci[i + 1] : aci[0] + Math.PI * 2;
    if (b - a < 1e-3) return;
    const [p, q] = [kesis(a), kesis(b)],
      P = [p[0], kot + h, p[1]],
      Q = [q[0], kot + h, q[1]],
      R = [o[0] + Math.cos(b) * r, kot + ust, o[1] + Math.sin(b) * r],
      U = [o[0] + Math.cos(a) * r, kot + ust, o[1] + Math.sin(a) * r],
      [e, f] = [
        [P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]],
        [U[0] - P[0], U[1] - P[1], U[2] - P[2]],
      ],
      N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      L = Math.hypot(...N) || 1,
      uv = (x: number, v: number) => [tas.kod + 4 + x, v / 2.4];
    y.siva.dortgen(
      [Q, P, U, R],
      N.map((v) => v / L),
      [uv(1, h), uv(0, h), uv(0, ust), uv(1, ust)],
      renkB,
    );
  });
  const serefe = (h0: number): [number, number][] => [
    [h0, r * 0.98],
    [h0 + 0.35, r * 1.08],
    [h0 + 0.36, r * 1.2],
    [h0 + 0.75, r * 1.22],
    [h0 + 0.76, r * 1.38],
    [h0 + 1.15, r * 1.4],
    [h0 + 1.16, r * 1.58],
    [h0 + 1.45, r * 1.6],
  ];
  yuvarlak(
    y,
    o,
    kot,
    [
      [ust, r],
      [ust + 0.4, r * 1.07],
      [ust + 0.6, r],
      [31, r * 0.98],
    ],
    n,
    tas,
  );
  for (const h0 of [31, 38.6]) {
    yuvarlak(y, o, kot, serefe(h0), n, SOVE);
    yuvarlak(
      y,
      o,
      kot,
      [
        [h0 + 1.45, r * 1.6],
        [h0 + 2.5, r * 1.6],
        [h0 + 2.52, r * 1.52],
        [h0 + 1.46, r * 1.5],
      ],
      n,
      BEYAZ,
    );
    yuvarlak(
      y,
      o,
      kot,
      [
        [h0 + 1.45, r * 1.6],
        [h0 + 1.46, r * 0.8],
      ],
      n,
      SOVE,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        b = yuzAB(
          y,
          [o[0] + Math.cos(a + 0.2) * r * 1.6, o[1] + Math.sin(a + 0.2) * r * 1.6],
          [o[0] + Math.cos(a) * r * 1.6, o[1] + Math.sin(a) * r * 1.6],
          kot,
        );
      b.kutu(0, b.L, h0 + 1.6, h0 + 2.35, 0, 0.05, SOVE);
    }
  }
  yuvarlak(
    y,
    o,
    kot,
    [
      [32.4, r * 0.95],
      [38.6, r * 0.94],
    ],
    n,
    tas,
  );
  yuvarlak(
    y,
    o,
    kot,
    [
      [40, r * 0.84],
      [45, r * 0.82],
      [45.1, r * 1.02],
      [45.5, r * 1.04],
    ],
    n,
    tas,
  );
  yuvarlak(
    y,
    o,
    kot,
    [
      [45.5, r * 1.06],
      [46.4, r * 0.9],
      [52.6, 0.1],
    ],
    n,
    KURSUN,
  );
  yuvarlak(
    y,
    o,
    kot,
    [
      [52.5, 0.12],
      [52.8, 0.22],
      [53.1, 0.1],
      [53.4, 0.16],
      [53.7, 0.05],
      [54.5, 0.02],
    ],
    8,
    0xc79a3a,
  );
}
const renkB = new THREE.Color(BEYAZ);

export function cami(y: Yapi, p: BinaPlani) {
  const F = p.kot0,
    DIP = -Math.max(1, ...p.cepheler.map((c) => c.alt.bosluk)) - 0.8,
    siva = sivali(BEYAZ, 0),
    tas = mermer(BEYAZ),
    H = 6.4,
    KANAT = 19.6;
  // 1. Avlunun cadde yuzu: bes goz, ortada yuksek tac kapi
  const b = yuzAB(y, KB, GB, F);
  b.yuz(0, b.L, DIP, 0.35, mermer(0xcfcbc1, 1));
  b.yuz(0, KANAT, 0.35, H, siva);
  for (const m of [2.1, 5.9, 13.9, 17.7]) {
    kemerBant(b, kemerli(m, 2.4, 3, 3.3, 0.9, 12), 0.1, 0, 0.05, 0xeceae3);
    kemerPencere(b, m, 3.7, 0.95, 1.35, AHSAP, SOVE);
    pencere(b, m, 0.55, 1.15, 1.75, true);
  }
  klima(b, 5.9, 2.75);
  klima(b, 13.9, 2.75);
  b.kutu(7.9, 11.9, 0.35, 7.25, 0, 0.14, siva);
  b.kutu(7.7, 12.1, 7.25, 7.42, 0, 0.42, KOYU);
  b.kutu(8.3, 11.5, 5.75, 6.35, 0.14, 0.24, 0x0d0e10);
  b.levha("led", 8.35, 11.45, 5.82, 6.28, 0.25);
  {
    const q = b,
      o = 0.14;
    kemerYuz(q, kemerli(9.9, 4.05, 1, 1.4), o + 0.012, 0x27333c);
    kemerBant(q, kemerli(9.9, 4.05, 1, 1.4), 0.13, o, o + 0.07, SOVE);
    kemerBant(q, kemerli(9.9, 4.05, 0.86, 1.33), 0.07, o, o + 0.05, AHSAP);
    q.kutu(9.87, 9.93, 4.05, 5.4, o, o + 0.05, AHSAP);
    q.kutu(8.5, 11.3, 2.95, 3.72, o, o + 0.06, 0xd8dcde);
    q.levha("camiAd", 8.55, 11.25, 2.99, 3.68, o + 0.07);
    // Cift kanatli, demir kafesli kapi
    q.levha("kafes", 8.75, 9.88, 0.12, 2.6, o + 0.03);
    q.levha("kafes", 9.92, 11.05, 0.12, 2.6, o + 0.03);
    for (const m of [8.66, 9.86, 11.05]) q.kutu(m, m + 0.1, 0.05, 2.72, o, o + 0.1, AHSAP);
    q.kutu(8.66, 11.15, 2.6, 2.74, o, o + 0.1, AHSAP);
    q.kutu(8.3, 11.5, -0.4, 0.06, o, o + 1, 0xcfcbc1);
  }
  b.levha("hat1", 7.0 - 0.3, 7.0 + 0.3, 5.1, 5.7, 0.03);
  b.levha("hat2", 12.8 - 0.3, 12.8 + 0.3, 5.1, 5.7, 0.03);
  b.kutu(0, 7.7, H, H + 0.16, 0, 0.34, KOYU);
  b.kutu(12.1, KANAT, H, H + 0.16, 0, 0.34, KOYU);
  // 2. Minareye bitisen yuksek kanat: genis kemerli pencere
  const [W0, W1] = [b.P(KANAT, 0, 0), b.P(KANAT, 0, -7)].map((q): Nokta => [q[0], q[2]]),
    W2: Nokta = [895, -808.5];
  b.yuz(KANAT, b.L, 0.35, 10.1, siva);
  govde(y, [W2, W1, W0], H, 10.1, F, siva, true);
  kemerPencere(b, 22.6, 6.3, 4.3, 2.6, AHSAP, SOVE, 0.85, 4);
  pencere(b, 21.4, 0.6, 1.2, 1.9, true);
  tabla(y, [W0, GB, W2, W1], 10.1, F, KURSUN);
  sacak(y, [W2, W1, W0, GB], 10.0, 10.18, 0.45, F, KOYU, true);
  const kanat: Nokta = [(W0[0] + GB[0] + W1[0] + W2[0]) / 4, (W0[1] + GB[1] + W1[1] + W2[1]) / 4];
  yuvarlak(
    y,
    kanat,
    F,
    [
      [10.1, 2.3],
      [10.7, 2.3],
      [10.72, 2.42],
      [10.9, 2.42],
    ],
    16,
    SOVE,
  );
  kubbe(y, kanat, F + 10.9, 2.3, 0.72, 20, 12);
  // 3. Kuzey ve dogu yuzleri, avlu icine bakan revak
  for (const [a, c, n] of [
    [KD, KB, 7],
    [D, KD, 7],
  ] as const) {
    const q = yuzAB(y, a, c, F);
    q.yuz(0, q.L, DIP, 0.35, mermer(0xcfcbc1, 1));
    q.yuz(0, q.L, 0.35, H, siva);
    for (let i = 0; i < n; i++) {
      const m = ((i + 0.5) * q.L) / n;
      kemerBant(q, kemerli(m, 2.4, 3, 3.3, 0.9, 10), 0.1, 0, 0.05, 0xeceae3);
      kemerPencere(q, m, 3.7, 0.95, 1.35, AHSAP, SOVE);
      pencere(q, m, 0.7, 1.15, 1.6, true);
    }
    q.kutu(0, q.L, H, H + 0.16, 0, 0.34, KOYU);
  }
  tabla(y, AVLU, 0.04, F, mermer(0xd9d5ca));
  for (let i = 0; i < 4; i++) {
    const q = yuzAB(y, AVLU[(i + 1) % 4], AVLU[i], F),
      n = Math.round(q.L / 3.6);
    q.yuz(0, q.L, 0, H, siva);
    for (let j = 0; j < n; j++) {
      const k = kemerli(((j + 0.5) * q.L) / n, 0.04, q.L / n - 0.7, 4.6, 1, 10);
      kemerYuz(q, k, 0.015, 0x4a4540);
      kemerBant(q, k, 0.18, 0, 0.1, SOVE);
    }
    q.kutu(0, q.L, H, H + 0.14, 0, 0.3, KOYU);
  }
  // Revak damlari ve kucuk kubbeler
  for (const d of [
    [KB, GB, AVLU[1], AVLU[0]],
    [KB, AVLU[0], AVLU[3], KD],
    [KD, AVLU[3], AVLU[2], D],
  ] as Nokta[][])
    tabla(y, d, H, F, KURSUN);
  const kucuk = (a: Nokta, c: Nokta, n: number, atla: number[] = []) => {
    for (let i = 0; i < n; i++) {
      if (atla.includes(i)) continue;
      const t = (i + 0.5) / n,
        o: Nokta = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t],
        k = i === 2 && n === 6 ? 0.55 : 0;
      yuvarlak(
        y,
        o,
        F,
        [
          [H, 1.78],
          [H + 0.75 + k, 1.78],
          [H + 0.77 + k, 1.95],
          [H + 0.9 + k, 1.95],
        ],
        8,
        KOYU + 0x181818,
      );
      kubbe(y, o, F + H + 0.85 + k, 1.75, 0.8, 16, 8, 0.85);
    }
  };
  const ort = (a: Nokta, c: Nokta): Nokta => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  kucuk(ort(KB, AVLU[0]), ort(GB, AVLU[1]), 6, [5]);
  kucuk(ort(KB, AVLU[0]), ort(KD, AVLU[3]), 7, [0, 6]);
  kucuk(ort(KD, AVLU[3]), ort(D, AVLU[2]), 6);
  // 4. Minare kaideleri ve minareler
  for (const [t, o] of [
    [M1, [892.3, -800.4]],
    [M2, [917.6, -810.8]],
  ] as [Nokta[], Nokta][]) {
    govde(y, t, DIP, 10.5, F, tas);
    sacak(y, t, 10.4, 10.62, 0.3, F, SOVE);
    minare(y, o, F, t, 10.6);
  }
  const k1 = yuzAB(y, M1[0], M1[1], F),
    k2 = yuzAB(y, M1[1], M1[2], F);
  k1.kutu(1.1, 4.8, 7.15, 8.25, 0, 0.07, 0xd8dcde);
  k1.levha("camiAd", 1.15, 4.75, 7.2, 8.2, 0.08);
  for (const [q, m] of [
    [k1, 1.9],
    [k1, 4.1],
    [k2, 2.3],
    [k2, 4.6],
    [k2, 6.9],
  ] as const) {
    q.kutu(m - 0.86, m + 0.86, 1.5, 4.2, 0, 0.05, 0x77897a);
    q.levha("karo", m - 0.84, m + 0.84, 1.53, 4.17, 0.06);
  }
  // 5. Harim: kat kat pencere, yanlarda buyuk kemerli alinlik
  const E = 13.6;
  HARIM.forEach((a, i) => {
    const c = HARIM[(i + 1) % HARIM.length],
      q = yuzAB(y, a, c, F),
      gizli = i === 5 || i === 7 || i === 6;
    q.yuz(0, q.L, gizli ? 5 : DIP, E, tas);
    if (gizli) return;
    q.kutu(0, q.L, -0.15, 0.2, 0, 0.14, SOVE);
    const n = i === 0 ? 3 : i === 4 ? 3 : q.L > 8.5 ? 2 : 0;
    for (let j = 0; j < n; j++) {
      const m = ((j + 0.5) * q.L) / n;
      pencere(q, m, 1.1, 1.7, 2.1, true);
      pencere(q, m, 5.5, 1.8, 2, false, i * 7 + j);
      petek(q, m, 9.2, 1.6, 2.2);
      if (DIP < -3.2) pencere(q, m, -2.6, 1.5, 1.4, true);
    }
    for (const h of [4.55, 8.5]) q.kutu(0, q.L, h, h + 0.14, 0, 0.08, SOVE);
  });
  sacak(y, HARIM, E - 0.1, E + 0.14, 0.5, F, KOYU);
  tabla(y, HARIM, E + 0.1, F, KURSUN);
  govde(y, MIHRAP, DIP, 9.4, F, tas, true);
  sacak(y, MIHRAP, 9.3, 9.5, 0.35, F, KOYU, true);
  tabla(y, MIHRAP, 9.45, F, KURSUN);
  // Merkez kup, dort yarim kubbe, kose kuleleri, kasnak ve buyuk kubbe
  const Q = 9.4,
    kup = [yer(-Q, -Q), yer(-Q, Q), yer(Q, Q), yer(Q, -Q)];
  govde(y, kup, E, 18.4, F, tas);
  sacak(y, kup, 18.3, 18.5, 0.35, F, KOYU);
  tabla(y, kup, 18.45, F, KURSUN);
  kup.forEach((a, i) => {
    const q = yuzAB(y, a, kup[(i + 1) % 4], F),
      on = 2.9;
    // Alinlik: duvardan one cikan basik kemer, ustu kursun
    const k = kemerli(q.L / 2, E, 13.6, 4.6, 0.62, 16);
    kemerYuz(q, k, on, tas);
    for (let j = 1; j < k.length; j++) {
      const [A, B] = [k[j - 1], k[j]],
        L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      q.dort(
        y.parca,
        [
          [...A, 0],
          [...B, 0],
          [...B, on + 0.25],
          [...A, on + 0.25],
        ],
        [-(B[1] - A[1]) / L, (B[0] - A[0]) / L, 0],
        kursun,
      );
    }
    kemerBant(q, k, 0.28, on, on + 0.28, KOYU);
    for (const m of [-3.6, 0, 3.6]) {
      const o = q.P(q.L / 2 + m, 0, on),
        r = yuzAB(y, [o[0] - q.c.u[0], o[2] - q.c.u[1]], [o[0] + q.c.u[0], o[2] + q.c.u[1]], F);
      petek(r, 1, E + 0.7, 1.4, m ? 2.1 : 2.8);
    }
  });
  for (const [s, t] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const o = yer(s * (Q + 0.2), t * (Q + 0.2)),
      k = yer(s * 11.6, t * 11.6);
    yuvarlak(
      y,
      o,
      F,
      [
        [E, 1.45],
        [20.4, 1.45],
        [20.42, 1.68],
        [20.7, 1.68],
      ],
      12,
      tas,
    );
    kubbe(y, o, F + 20.7, 1.5, 1, 14, 0, 0.9);
    yuvarlak(
      y,
      k,
      F,
      [
        [E, 2.5],
        [E + 0.9, 2.5],
        [E + 0.92, 2.7],
        [E + 1.1, 2.7],
      ],
      16,
      SOVE,
    );
    kubbe(y, k, F + E + 1.1, 2.45, 0.8, 18, 10, 0.9);
  }
  const R = 9.1;
  yuvarlak(
    y,
    C,
    F,
    [
      [18.4, R + 0.35],
      [18.9, R + 0.35],
      [18.92, R],
      [22, R],
      [22.02, R + 0.35],
      [22.35, R + 0.38],
    ],
    40,
    tas,
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      w = 0.1,
      q = yuzAB(
        y,
        [C[0] + Math.cos(a + w) * (R + 0.02), C[1] + Math.sin(a + w) * (R + 0.02)],
        [C[0] + Math.cos(a - w) * (R + 0.02), C[1] + Math.sin(a - w) * (R + 0.02)],
        F,
      );
    petek(q, q.L / 2, 19.3, 1.15, 2.2);
  }
  kubbe(y, C, F + 22.3, R + 0.1, 0.94, 48, 32, 2.6);
}
const kursun = new THREE.Color(KURSUN);

/** Cadde tarafindaki sekizgen sadirvan. */
export function sadirvan(y: Yapi, kot: number) {
  const o = SADIRVAN,
    halka = (r: number, n = 8, k = Math.PI / 8): Nokta[] =>
      Array.from({ length: n }, (_, i): Nokta => {
        const a = k - (i / n) * Math.PI * 2;
        return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r];
      });
  const ic = halka(3);
  tabla(y, halka(3.6), 0.14, kot, mermer(0xd9d5ca));
  govde(y, halka(3.6), -0.4, 0.14, kot, 0xcfcbc1);
  for (const q of ic) {
    yuvarlak(
      y,
      q,
      kot,
      [
        [0.14, 0.26],
        [0.4, 0.26],
        [0.42, 0.19],
        [2.1, 0.17],
        [2.12, 0.27],
        [2.4, 0.27],
      ],
      12,
      BEYAZ,
    );
  }
  ic.forEach((a, i) => {
    const b = yuzAB(y, a, ic[(i + 1) % 8], kot),
      k = kemerli(b.L / 2, 2.35, b.L - 0.5, 0.95, 0.8, 10);
    // Kemer ustu duvari: kemer cizgisiyle sacak arasi
    for (const o2 of [0.16, -0.16])
      for (let j = 1; j < k.length; j++) {
        const [A, B] = [k[j - 1], k[j]];
        if (B[0] - A[0] > 1e-4)
          b.dort(
            y.parca,
            [
              [...A, o2],
              [...B, o2],
              [B[0], 3.75, o2],
              [A[0], 3.75, o2],
            ],
            [0, 0, Math.sign(o2)],
            beyaz,
          );
      }
    for (const m of [0, b.L - 0.25]) b.kutu(m, m + 0.25, 2.35, 3.75, -0.16, 0.16, BEYAZ);
    kemerBant(b, k, 0.07, -0.16, 0.2, SOVE);
  });
  // Genis sacakli cati: alti beyaz, ustu kursun
  yuvarlak(
    y,
    o,
    kot,
    [
      [3.72, 0.2],
      [3.7, 3.1],
      [3.62, 4.9],
    ].reverse() as [number, number][],
    32,
    BEYAZ,
  );
  yuvarlak(
    y,
    o,
    kot,
    [
      [3.62, 4.92],
      [3.78, 4.94],
      [3.8, 4.85],
      [4.35, 2.9],
      [4.5, 2.45],
    ],
    32,
    KURSUN,
  );
  yuvarlak(
    y,
    o,
    kot,
    [
      [4.4, 2.35],
      [5, 2.35],
      [5.02, 2.5],
      [5.15, 2.5],
    ],
    8,
    KOYU + 0x181818,
  );
  kubbe(y, o, kot + 5.1, 2.3, 0.72, 24, 16, 1);
  // Mermer tekne, musluklar ve oturaklar
  yuvarlak(
    y,
    o,
    kot,
    [
      [0.14, 1.15],
      [1.15, 1.15],
      [1.17, 1.28],
      [1.3, 1.28],
      [1.31, 0.9],
      [1.05, 0.1],
    ],
    16,
    0xdedbd2,
  );
  halka(1.3).forEach((q, i) => {
    yuvarlak(
      y,
      q,
      kot,
      [
        [0.72, 0.03],
        [0.8, 0.035],
      ],
      6,
      0xb89b4e,
    );
    const s = halka(1.95)[i];
    yuvarlak(
      y,
      s,
      kot,
      [
        [0.14, 0.2],
        [0.55, 0.2],
        [0.56, 0.02],
      ],
      10,
      0xd2cec3,
    );
  });
}
const beyaz = new THREE.Color(BEYAZ);
/** Cami onundeki alcak mermer duvar ve demir parmaklik. */
export function camiCiti(y: Yapi, kot: (q: Nokta) => number) {
  const b = yuzAB(y, KB, GB, 0),
    l: [number, number][] = [
      [22.6, 11],
      [25.6, 10],
      [27.6, 5.5],
    ],
    w = l.map(([m, o]): Nokta => {
      const q = b.P(m, 0, o);
      return [q[0], q[2]];
    });
  const parca: [Nokta, Nokta][] = [
    [w[1], w[0]],
    [w[2], w[1]],
  ];
  for (const [a, c] of parca) {
    const q = yuzAB(y, c, a, Math.min(kot(a), kot(c)));
    q.kutu(0, q.L, -0.4, 0.42, -0.12, 0.12, 0xd6d2c7);
    pano(q, "demir", 0, q.L, 0.42, 1.5, 0, 1.1);
  }
  return parca;
}
