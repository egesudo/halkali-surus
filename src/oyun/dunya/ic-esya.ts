// Dukkan iclerinin esyasi: masa, tezgah, raf, koltuk. Yerel eksen: ayak yerde, +z kullananin durdugu yana bakar.
// Her esya ucgen listesi doner; isik sonradan koselere pisirilir (ic-mekan.ts).
import * as THREE from "three";
import { B, boya, dizi, H, K, S, Y } from "./nesne";

type G = THREE.BufferGeometry;
export interface IcBicim {
  f: (t: (n: number) => number) => G[];
  /** Camlari ayri cizilir. */ cam?: () => G[];
  /** Carpisma kutusu: en, derinlik, yukseklik; yoksa engel degildir. */ kutu?: [number, number, number];
}
const CEVIZ = 0x6b4226,
  MESE = 0xa97844,
  MERMER = 0xdedad0,
  KROM = 0xb9bdbf,
  KOYU = 0x2c2a28,
  KREM = 0xe9dfc8,
  URUN = [0xb5342c, 0xd9a63b, 0x3f7f4c, 0x2f619a, 0xe8e2d2, 0xcb6a35, 0x7e8d3d, 0x8f3d60, 0x4c6a78, 0xf0c93a];
const sec = <T>(l: readonly T[], t: number): T => l[Math.min(l.length - 1, Math.floor(t * l.length))];
/** Ince belli bardak ve tabagi. */
export const cayBardagi = (x: number, y: number, z: number): G[] => [
  S(0.052, 0.05, 0.008, x, y, z, 0xf2f0ea, 12),
  boya(
    new THREE.LatheGeometry(
      [
        [0, 0.01],
        [0.021, 0.01],
        [0.026, 0.035],
        [0.019, 0.055],
        [0.0225, 0.07],
        [0, 0.07],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      10,
    ).translate(x, y, z),
    0x8e2a10,
  ),
  boya(
    new THREE.LatheGeometry(
      [
        [0.0225, 0.07],
        [0.028, 0.088],
        [0.0265, 0.088],
        [0.02, 0.07],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      10,
    ).translate(x, y, z),
    0xdfe6e6,
  ),
];
const pasta = (x: number, y: number, z: number, r: number, govde: number, ust: number): G[] => [
  S(r * 1.12, r * 1.12, 0.008, x, y, z, 0xd8c48c, 16),
  S(r, r, 0.09, x, y + 0.008, z, govde, 18),
  S(r * 0.985, r, 0.014, x, y + 0.098, z, ust, 18),
  ...dizi(7, (i) =>
    Y(r * 0.13, x + r * 0.72 * Math.cos(i * 0.9), y + 0.122, z + r * 0.72 * Math.sin(i * 0.9), i % 2 ? 0xb9222b : 0xf6efe2),
  ),
];
const tepsi = (x: number, y: number, z: number, renk: number, t: (n: number) => number): G[] => [
  K(0.44, 0.018, 0.34, x, y, z, 0xc2c5c6),
  ...dizi(20, (i) =>
    K(
      0.07,
      0.028 + t(i) * 0.012,
      0.06,
      x - 0.17 + (i % 5) * 0.085,
      y + 0.018,
      z - 0.12 + Math.floor(i / 5) * 0.08,
      new THREE.Color(renk).multiplyScalar(0.8 + t(i + 9) * 0.35).getHex(),
    ),
  ),
];
const ayaklar = (w: number, d: number, h: number, renk: number, r = 0.022) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => S(r, r * 0.8, h, (a * w) / 2, 0, (b * d) / 2, renk, 8)));
const sandalye = (renk: number, minder: number): G[] => [
  ...ayaklar(0.36, 0.36, 0.45, renk, 0.02),
  K(0.42, 0.035, 0.42, 0, 0.44, 0, renk),
  K(0.38, 0.04, 0.38, 0, 0.475, 0, minder),
  ...[-0.18, 0.18].map((x) => B([x, 0.45, -0.19], [x, 0.92, -0.25], 0.018, renk, 8)),
  K(0.4, 0.1, 0.025, 0, 0.82, -0.235, renk, -0.12),
  K(0.4, 0.05, 0.02, 0, 0.66, -0.215, renk, -0.12),
];
const raf = (w: number, kat: number, h: number, d: number, renk: number): G[] => [
  K(w, h, 0.03, 0, 0, -d / 2 + 0.015, renk),
  ...[-1, 1].map((a) => K(0.03, h, d, (a * (w - 0.03)) / 2, 0, 0, renk)),
  ...dizi(kat + 1, (i) => K(w - 0.05, 0.028, d - 0.02, 0, 0.08 + (i * (h - 0.12)) / kat, 0.005, renk)),
];
/** Rafa yan yana urun: ayni urun ucer beser durur. */
function urunler(w: number, kat: number, h: number, d: number, t: (n: number) => number): G[] {
  const l: G[] = [],
    ara = (h - 0.12) / kat;
  for (let k = 0; k < kat; k++) {
    const y = 0.11 + k * ara;
    let x = -w / 2 + 0.06,
      n = k * 37;
    while (x < w / 2 - 0.1) {
      const z = t(n++),
        en = 0.055 + t(n++) * 0.09,
        boy = Math.min(ara - 0.06, 0.1 + t(n++) * 0.2),
        renk = sec(URUN, t(n++)),
        adet = 2 + Math.floor(t(n++) * 4);
      for (let i = 0; i < adet && x + en < w / 2 - 0.04; i++, x += en + 0.008) {
        if (z < 0.34)
          l.push(
            S(en * 0.42, en * 0.42, boy, x + en / 2, y, 0.05, renk, 9),
            S(en * 0.2, en * 0.3, 0.03, x + en / 2, y + boy, 0.05, 0xe7e3d8, 8),
          );
        else
          l.push(
            K(en, boy, d * 0.5, x + en / 2, y, 0.05, renk),
            K(en * 0.8, boy * 0.28, 0.004, x + en / 2, y + boy * 0.42, 0.05 + d * 0.25, 0xf3eedf),
          );
      }
      x += 0.02;
    }
    l.push(K(w - 0.06, 0.035, 0.006, 0, y - 0.03, d / 2, 0xf4efe0));
  }
  return l;
}

const TEZGAH = 2.6;
export const IC_ESYA = {
  /** Mermer ustlu, tek ayakli pastane masasi. */
  masa: {
    kutu: [0.66, 0.66, 0.75],
    f: () => [
      S(0.34, 0.34, 0.03, 0, 0.72, 0, MERMER, 24),
      S(0.345, 0.345, 0.014, 0, 0.709, 0, CEVIZ, 24),
      S(0.032, 0.032, 0.7, 0, 0.015, 0, KOYU, 10),
      S(0.05, 0.22, 0.03, 0, 0, 0, KOYU, 20),
      S(0.035, 0.03, 0.07, 0.02, 0.75, 0.05, 0xf0ece0, 10),
      K(0.07, 0.1, 0.05, -0.06, 0.75, -0.02, 0xd8d3c4),
    ],
  },
  /** Ortulu kare masa: lokanta. */
  ortulu: {
    kutu: [0.82, 0.82, 0.76],
    f: (t) => [
      ...ayaklar(0.62, 0.62, 0.72, CEVIZ, 0.025),
      K(0.78, 0.03, 0.78, 0, 0.72, 0, 0xb02a2e),
      ...[0, 1, 2, 3].map((i) =>
        boya(new THREE.BoxGeometry(0.78, 0.2, 0.006).translate(0, 0.645, 0.392).rotateY((i * Math.PI) / 2), 0xa5262a),
      ),
      boya(new THREE.BoxGeometry(0.62, 0.006, 0.62).rotateY(Math.PI / 4).translate(0, 0.752, 0), 0xf3eee2),
      K(0.17, 0.05, 0.11, 0.02, 0.757, 0.02, 0x9a6a36),
      ...dizi(3, (i) => K(0.045, 0.05, 0.09, -0.03 + i * 0.05, 0.787, 0.02, 0xd9a765)),
      S(0.03, 0.03, 0.09, -0.2, 0.757, 0.16, 0xe9e6dd, 10),
      S(0.035, 0.035, 0.17, 0.22, 0.757, -0.17, 0xbcd3da, 10),
      ...(t(1) < 0.6
        ? [S(0.11, 0.08, 0.02, -0.12, 0.757, -0.2, 0xf4f2ec, 18), S(0.08, 0.08, 0.012, -0.12, 0.77, -0.2, 0xb5592a, 16)]
        : []),
    ],
  },
  /** Cay ocagi masasi: yesil ortu, ustunde cay ve tavla. */
  okey: {
    kutu: [0.78, 0.78, 0.76],
    f: (t) => [
      ...ayaklar(0.6, 0.6, 0.72, MESE, 0.026),
      K(0.76, 0.035, 0.76, 0, 0.715, 0, MESE),
      K(0.68, 0.006, 0.68, 0, 0.75, 0, 0x2f6b46),
      ...cayBardagi(0.24, 0.756, 0.2),
      ...cayBardagi(-0.25, 0.756, -0.18),
      ...(t(2) < 0.55
        ? [
            K(0.44, 0.025, 0.24, 0, 0.756, -0.02, 0x5c3317),
            K(0.44, 0.02, 0.24, 0, 0.77, -0.145, 0x5c3317, -1.35),
            ...dizi(12, (i) =>
              S(0.014, 0.014, 0.008, -0.17 + (i % 6) * 0.068, 0.781, i < 6 ? -0.09 : 0.06, i % 3 ? 0xf0e8d5 : 0x1e1a17, 10),
            ),
          ]
        : [S(0.06, 0.05, 0.02, 0.02, 0.756, 0, 0x8d9699, 14)]),
    ],
  },
  sandalye: { kutu: [0.4, 0.4, 0.5], f: () => sandalye(CEVIZ, 0x8e3b34) },
  sandalye2: { kutu: [0.4, 0.4, 0.5], f: () => sandalye(0x3a2b21, 0x4d6a58) },
  tabure: {
    kutu: [0.3, 0.3, 0.45],
    f: () => [
      ...ayaklar(0.24, 0.24, 0.42, CEVIZ, 0.016),
      K(0.3, 0.03, 0.3, 0, 0.42, 0, MESE),
      K(0.27, 0.012, 0.27, 0, 0.45, 0, 0xc9a25c),
    ],
  },
  /** Camli pasta dolabi. */
  pastaTezgahi: {
    kutu: [TEZGAH, 0.78, 1.28],
    f: (t) => {
      const l: G[] = [
        K(TEZGAH, 0.34, 0.74, 0, 0.06, 0, 0x6a4630),
        K(TEZGAH + 0.02, 0.06, 0.7, 0, 0, 0, KOYU),
        K(TEZGAH, 0.03, 0.74, 0, 0.4, 0, KROM),
        K(TEZGAH, 0.035, 0.46, 0, 1.24, -0.14, MERMER),
        K(TEZGAH, 0.84, 0.02, 0, 0.42, -0.36, KREM),
        ...[-1, 1].map((a) => K(0.03, 0.84, 0.03, (a * (TEZGAH - 0.03)) / 2, 0.42, 0.34, KROM)),
        K(TEZGAH - 0.06, 0.012, 0.5, 0, 0.8, -0.08, 0xcfd8da),
        K(TEZGAH - 0.1, 0.02, 0.03, 0, 1.21, 0.06, 0xfff4d8),
      ];
      for (let i = 0; i < 6; i++)
        l.push(
          ...pasta(
            -1.06 + i * 0.425,
            0.43,
            0.04,
            0.15 + t(i) * 0.02,
            sec([0xf3e7d0, 0x5a2f1d, 0xeab8b4, 0xe3c56c], t(i + 20)),
            sec([0x3a1d12, 0xf8f1e4, 0xc63a4c, 0xe9cf8f], t(i + 31)),
          ),
        );
      for (let i = 0; i < 5; i++)
        l.push(
          ...tepsi(-1.03 + i * 0.515, 0.812, -0.06, sec([0xc98635, 0xa86a2c, 0xd9a65a, 0x7d4522], t(i + 50)), (n) =>
            t(i * 40 + n + 60),
          ),
        );
      l.push(
        // Terazi, yazar kasa, seker kavanozlari
        K(0.3, 0.1, 0.26, 0.95, 1.275, -0.14, 0x33373a),
        K(0.26, 0.12, 0.05, 0.95, 1.37, -0.2, 0x202427, 0.3),
        K(0.32, 0.05, 0.28, 0.45, 1.275, -0.14, 0xd6d8d8),
        K(0.28, 0.012, 0.26, 0.45, 1.33, -0.14, KROM),
        ...[-1, -0.78, -0.56].flatMap((x, i) => [
          S(0.07, 0.07, 0.17, x, 1.275, -0.16, [0xd35d73, 0xe8c24f, 0x86b35c][i], 14),
          S(0.055, 0.075, 0.03, x, 1.445, -0.16, 0xb23a30, 14),
        ]),
      );
      return l;
    },
    cam: () => [
      K(TEZGAH - 0.05, 0.84, 0.008, 0, 0.42, 0.355, 0xffffff, -0.06),
      ...[-1, 1].map((a) => K(0.008, 0.82, 0.66, (a * (TEZGAH - 0.01)) / 2, 0.42, 0, 0xffffff)),
    ],
  },
  /** Sicak yemek tezgahi. */
  benmari: {
    kutu: [TEZGAH, 0.8, 1.3],
    f: (t) => [
      K(TEZGAH, 0.86, 0.76, 0, 0.04, 0, 0xbfc3c4),
      K(TEZGAH - 0.1, 0.5, 0.01, 0, 0.2, 0.385, 0x9c2d2a),
      K(TEZGAH, 0.03, 0.78, 0, 0.9, 0, KROM),
      ...dizi(6, (i) => {
        const x = -1.05 + i * 0.42,
          renk = [0xb4431f, 0xc58a2e, 0x6e7f33, 0xe9dcae, 0x8c3418, 0xd6b25a][i];
        return [
          K(0.38, 0.012, 0.5, x, 0.93, 0.02, 0x8e9496),
          K(0.34, 0.02, 0.46, x, 0.935, 0.02, renk),
          ...dizi(9, (j) =>
            Y(
              0.03 + t(i * 9 + j) * 0.02,
              x - 0.11 + (j % 3) * 0.11,
              0.955,
              -0.12 + Math.floor(j / 3) * 0.14,
              new THREE.Color(renk).multiplyScalar(0.7 + t(j + i) * 0.7).getHex(),
              0.5,
            ),
          ),
        ];
      }).flat(),
      ...[-1, 1].map((a) => K(0.03, 0.42, 0.03, (a * (TEZGAH - 0.04)) / 2, 0.93, 0.34, KROM)),
      K(TEZGAH, 0.025, 0.34, 0, 1.33, 0.2, KROM),
      ...dizi(9, (i) => S(0.12, 0.09, 0.012, -0.9 + (i % 3) * 0.02, 1.355 + i * 0.013, 0.2, 0xf4f2ec, 18)),
      K(TEZGAH - 0.2, 0.02, 0.04, 0, 1.31, 0.1, 0xffd9a0),
    ],
    cam: () => [K(TEZGAH - 0.05, 0.38, 0.008, 0, 0.94, 0.37, 0xffffff)],
  },
  /** Cay ocagi: kazan, demlikler, bardak rafi. */
  ocak: {
    kutu: [1.9, 0.66, 1.05],
    f: () => [
      K(1.9, 0.94, 0.62, 0, 0, 0, CEVIZ),
      K(1.84, 0.76, 0.01, 0, 0.1, 0.312, MESE),
      K(1.96, 0.04, 0.68, 0, 0.94, 0, MERMER),
      S(0.19, 0.19, 0.5, -0.62, 0.98, -0.08, 0xc7cbcc, 20),
      S(0.05, 0.19, 0.09, -0.62, 1.48, -0.08, 0xaeb3b5, 20),
      S(0.02, 0.02, 0.07, -0.62, 1.1, 0.12, 0xb08a3a, 8),
      ...[-0.28, -0.02].flatMap((x) => [
        S(0.09, 0.1, 0.13, x, 0.98, -0.08, 0xd4d7d8, 16),
        S(0.05, 0.075, 0.1, x, 1.11, -0.08, 0xf0efe9, 16),
        B([x + 0.06, 1.15, -0.08], [x + 0.16, 1.2, -0.08], 0.012, 0xf0efe9),
        H(0.045, 0.008, x - 0.1, 1.16, -0.08, KOYU, false, 12),
      ]),
      ...dizi(12, (i) => cayBardagi(0.26 + (i % 6) * 0.11, 0.98, -0.18 + Math.floor(i / 6) * 0.12)).flat(),
      S(0.12, 0.1, 0.02, 0.6, 0.98, 0.18, 0xc9ccce, 18),
      K(0.2, 0.11, 0.12, 0.84, 0.98, 0.2, 0xf1eee4),
    ],
  },
  /** Bakkal kasasi. */
  kasa: {
    kutu: [1.5, 0.62, 1],
    f: (t) => [
      K(1.5, 0.9, 0.58, 0, 0, 0, MESE),
      K(1.54, 0.035, 0.64, 0, 0.9, 0, CEVIZ),
      K(1.4, 0.7, 0.01, 0, 0.12, 0.295, 0xc7995c),
      K(0.34, 0.13, 0.32, 0.4, 0.935, -0.08, 0x6a7074),
      K(0.3, 0.17, 0.03, 0.4, 1.06, -0.2, 0x3a4046, 0.25),
      K(0.13, 0.02, 0.2, 0.08, 0.935, 0.08, 0x3a4246),
      ...dizi(24, (i) =>
        K(
          0.05,
          0.022,
          0.1,
          -0.62 + (i % 8) * 0.066,
          0.935 + Math.floor(i / 8) * 0.045,
          0.2 - Math.floor(i / 8) * 0.09,
          sec(URUN, t(i)),
        ),
      ),
      ...[-0.5, -0.3].map((x, i) => S(0.075, 0.075, 0.2, x, 0.935, -0.18, [0xe0b93f, 0xd05a6b][i], 14)),
    ],
  },
  raf: { kutu: [1.8, 0.42, 1.9], f: (t) => [...raf(1.8, 5, 2.05, 0.4, 0xd9d4c6), ...urunler(1.8, 5, 2.05, 0.4, t)] },
  /** Iki yuzlu orta raf. */
  gondol: {
    kutu: [1.8, 0.78, 1.4],
    f: (t) =>
      [0, 1].flatMap((i) =>
        [...raf(1.8, 3, 1.38, 0.38, 0xd9d4c6), ...urunler(1.8, 3, 1.38, 0.38, (n) => t(n + i * 400))].map((g) =>
          g.translate(0, 0, 0.19).rotateY(i * Math.PI),
        ),
      ),
  },
  /** Pastane duvar rafi: kutular, kavanozlar, tepsiler. */
  duvarRafi: {
    f: (t) => [
      ...raf(2.4, 4, 1.5, 0.34, CEVIZ).map((g) => g.translate(0, 0.95, 0)),
      ...dizi(4, (k) =>
        dizi(8, (i) => {
          const x = -1.02 + i * 0.29,
            y = 1.06 + k * 0.345;
          return t(k * 8 + i) < 0.5
            ? [
                K(0.24, 0.1, 0.2, x, y, 0.02, sec([0xf0e6d2, 0xb23a3e, 0xe6c25a], t(i + k))),
                K(0.245, 0.02, 0.03, x, y + 0.045, 0.02, 0xc7a14a),
                K(0.2, 0.09, 0.18, x, y + 0.1, 0.02, 0xf5efe2),
              ]
            : [
                S(0.07, 0.07, 0.16, x, y, 0.02, sec([0xa55b2a, 0xd9b25a, 0x7d3b2a, 0xe7d9b8], t(i * 3 + k)), 12),
                S(0.05, 0.075, 0.025, x, y + 0.16, 0.02, 0xc9a552, 12),
              ];
        }).flat(),
      ).flat(),
    ],
  },
  icecekDolabi: {
    kutu: [0.72, 0.66, 1.9],
    f: (t) => [
      K(0.7, 1.95, 0.03, 0, 0.05, -0.29, 0xe8ecec),
      ...[-1, 1].map((a) => K(0.04, 1.95, 0.62, a * 0.33, 0.05, 0, 0xd3d8d9)),
      K(0.7, 0.2, 0.62, 0, 1.8, 0, 0xb5342c),
      K(0.7, 0.14, 0.62, 0, 0, 0, KOYU),
      ...[-0.29, 0.29].map((x) => K(0.02, 1.62, 0.02, x, 0.16, -0.24, 0xffffff)),
      ...dizi(5, (k) => [
        K(0.6, 0.012, 0.5, 0, 0.22 + k * 0.31, 0, 0xc4cacb),
        ...dizi(12, (i) => {
          const r = sec([0xb5281f, 0x1f6a3c, 0xe07a1f, 0xe9eef0, 0x6b2a18, 0x2a5fa0], t(k * 2 + (i % 6 > 2 ? 1 : 0)));
          return S(0.03, 0.033, 0.17, -0.24 + (i % 6) * 0.096, 0.232 + k * 0.31, i < 6 ? 0.18 : 0.06, r, 8);
        }),
        ...dizi(6, (i) => S(0.012, 0.02, 0.05, -0.24 + i * 0.096, 0.402 + k * 0.31, 0.18, 0xf2f2ee, 7)),
      ]).flat(),
      K(0.02, 0.5, 0.03, 0.29, 0.8, 0.33, KROM),
    ],
    cam: () => [K(0.62, 1.64, 0.008, 0, 0.15, 0.31, 0xffffff)],
  },
  ekmekDolabi: {
    kutu: [0.9, 0.5, 1.5],
    f: () => [
      ...raf(0.9, 3, 1.5, 0.46, MESE),
      ...dizi(3, (k) =>
        dizi(7, (i) =>
          boya(
            new THREE.CapsuleGeometry(0.05, 0.2, 3, 8)
              .rotateX(Math.PI / 2)
              .rotateY(i % 2 ? 0.08 : -0.06)
              .translate(-0.34 + i * 0.112, 0.17 + k * 0.46, 0.03),
            i % 3 ? 0xcf9144 : 0xb87832,
          ),
        ),
      ).flat(),
    ],
  },
  /** Kasa kasa meyve sebze. */
  meyve: {
    kutu: [1.3, 0.7, 0.9],
    f: (t) =>
      dizi(6, (i) => {
        const x = -0.43 + (i % 3) * 0.43,
          ust = i < 3,
          y = ust ? 0.58 : 0.24,
          z = ust ? -0.15 : 0.18,
          renk = [0xc92d22, 0xe88a1e, 0xe7c832, 0x5d8f33, 0xa5432c, 0x8fb04a][i];
        return [
          K(0.4, 0.14, 0.34, x, y - 0.12, z, 0xb88a52),
          ...(ust ? [K(0.4, 0.46, 0.3, x, 0, z, 0x8b6539)] : []),
          ...dizi(20, (j) =>
            Y(0.042 + t(i * 20 + j) * 0.01, x - 0.15 + (j % 5) * 0.075, y + 0.035, z - 0.11 + Math.floor(j / 5) * 0.075, renk),
          ),
        ];
      }).flat(),
  },
  berberKoltugu: {
    kutu: [0.66, 0.74, 0.6],
    f: () => [
      S(0.26, 0.3, 0.05, 0, 0, 0, KROM, 24),
      S(0.05, 0.06, 0.34, 0, 0.05, 0, KROM, 14),
      K(0.54, 0.13, 0.52, 0, 0.4, 0.02, 0x7c1f22),
      K(0.52, 0.62, 0.11, 0, 0.52, -0.27, 0x7c1f22, -0.14),
      K(0.28, 0.16, 0.08, 0, 1.18, -0.36, 0x8a2629, -0.14),
      ...[-1, 1].flatMap((a) => [
        K(0.07, 0.05, 0.42, a * 0.31, 0.7, -0.02, 0x8a2629),
        B([a * 0.31, 0.45, 0.02], [a * 0.31, 0.7, 0.02], 0.016, KROM),
      ]),
      B([-0.16, 0.34, 0.26], [-0.14, 0.16, 0.48], 0.014, KROM),
      B([0.16, 0.34, 0.26], [0.14, 0.16, 0.48], 0.014, KROM),
      K(0.36, 0.02, 0.14, 0, 0.15, 0.5, KROM),
    ],
  },
  /** Ayna, onunde tezgah, siseler, firca. Ayna yuzeyi ayri desenle boyanir. */
  aynaTezgahi: {
    kutu: [1.5, 0.36, 0.9],
    f: (t) => [
      K(1.5, 0.05, 0.36, 0, 0.84, 0, MERMER),
      K(1.44, 0.24, 0.3, 0, 0.6, -0.02, CEVIZ),
      ...[-0.48, 0, 0.48].map((x) => S(0.014, 0.014, 0.02, x, 0.71, 0.135, 0xc9a552, 8).rotateX(0)),
      ...[
        [0, 1.04, 1.34, 0.03],
        [0, 2.12, 1.34, 0.03],
      ].map(([x, y, w, h]) => K(w, h, 0.035, x, y, -0.16, 0xc9a552)),
      ...[-1, 1].map((a) => K(0.03, 1.1, 0.035, a * 0.67, 1.04, -0.16, 0xc9a552)),
      ...dizi(9, (i) => [
        S(
          0.026,
          0.028,
          0.1 + t(i) * 0.09,
          -0.62 + i * 0.1,
          0.89,
          -0.06,
          sec([0x2e6fa0, 0xd8dfe0, 0x3f8a55, 0xe3b23a, 0xa33a3a, 0x23282a], t(i + 12)),
          10,
        ),
        S(0.012, 0.012, 0.04, -0.62 + i * 0.1, 0.99 + t(i) * 0.09, -0.06, 0xe9e7e0, 8),
      ]).flat(),
      S(0.045, 0.045, 0.16, 0.5, 0.89, -0.04, 0x9fc4d6, 14),
      ...dizi(4, (i) => B([0.49 + i * 0.008, 0.95, -0.04], [0.46 + i * 0.025, 1.12, -0.06], 0.005, KOYU)),
      K(0.24, 0.05, 0.16, 0.27, 0.89, 0.05, 0xf3f1ea),
    ],
  },
  /** Bekleme kanepesi. */
  kanepe: {
    kutu: [1.7, 0.66, 0.5],
    f: () => [
      K(1.7, 0.2, 0.6, 0, 0.1, 0.02, KOYU),
      ...[-0.56, 0, 0.56].flatMap((x) => [
        K(0.54, 0.15, 0.54, x, 0.29, 0.05, 0x5b3a2b),
        K(0.54, 0.44, 0.13, x, 0.42, -0.23, 0x5b3a2b, -0.12),
      ]),
      ...[-1, 1].map((a) => K(0.09, 0.4, 0.6, a * 0.84, 0.18, 0.02, 0x4a2e22)),
    ],
  },
  lavabo: {
    kutu: [0.6, 0.46, 0.9],
    f: () => [
      S(0.22, 0.14, 0.14, 0, 0.74, 0.02, 0xf3f2ee, 22),
      S(0.17, 0.17, 0.006, 0, 0.879, 0.02, 0xc9d3d4, 20),
      K(0.14, 0.74, 0.16, 0, 0, -0.06, 0xf0efea),
      B([0, 0.88, -0.13], [0, 1.06, -0.13], 0.014, KROM),
      B([0, 1.06, -0.13], [0, 1.04, 0], 0.012, KROM),
      K(0.22, 0.26, 0.1, 0.42, 1.2, -0.16, 0xe6e8e8),
    ],
  },
  televizyon: {
    f: () => [
      K(0.98, 0.58, 0.05, 0, 2.02, 0, 0x131517),
      K(0.92, 0.52, 0.006, 0, 2.05, 0.027, 0x3c6f95),
      K(0.92, 0.16, 0.007, 0, 2.05, 0.028, 0x3f7a3c),
      K(0.3, 0.05, 0.1, 0, 2.3, -0.06, KOYU),
    ],
  },
  tablo: {
    f: (t) => {
      const r = sec([0x7ba0b4, 0xc9a66a, 0x8ea06a, 0xb98a78], t(1));
      return [
        K(0.66, 0.5, 0.025, 0, 1.5, 0, 0x5b3a22),
        K(0.58, 0.42, 0.006, 0, 1.54, 0.014, 0xf2ecdd),
        K(0.48, 0.18, 0.006, 0, 1.72, 0.016, 0xaac7d6),
        K(0.48, 0.14, 0.006, 0, 1.58, 0.016, r),
        ...dizi(5, (i) => K(0.05, 0.07 + t(i + 3) * 0.1, 0.004, -0.18 + i * 0.09, 1.66, 0.02, 0x8b6f5b)),
        Y(0.03, 0.14, 1.85, 0.018, 0xf3dfa0, 1),
      ];
    },
  },
  saat: {
    f: () => [
      S(0.17, 0.17, 0.03, 0, 0, 0, KOYU, 24)
        .rotateX(Math.PI / 2)
        .translate(0, 2.25, 0.015),
      S(0.15, 0.15, 0.006, 0, 0, 0, 0xf6f3ea, 24)
        .rotateX(Math.PI / 2)
        .translate(0, 2.25, 0.044),
      K(0.012, 0.09, 0.004, 0, 2.25, 0.053, KOYU),
      K(0.07, 0.012, 0.004, 0.03, 2.245, 0.053, KOYU),
    ],
  },
  askilik: {
    f: () => [
      K(0.9, 0.09, 0.025, 0, 1.72, 0, CEVIZ),
      ...dizi(5, (i) => B([-0.36 + i * 0.18, 1.74, 0.01], [-0.36 + i * 0.18, 1.79, 0.08], 0.008, 0xc9a552)),
      K(0.34, 0.66, 0.1, -0.18, 1.1, 0.07, 0x3b4654),
      K(0.3, 0.6, 0.09, 0.2, 1.15, 0.07, 0x6e5a42),
    ],
  },
  saksi: {
    kutu: [0.36, 0.36, 0.9],
    f: (t) => [
      S(0.17, 0.12, 0.3, 0, 0, 0, 0xa65c3a, 16),
      S(0.15, 0.15, 0.01, 0, 0.29, 0, 0x3b2a1e, 14),
      ...dizi(16, (i) =>
        K(0.05, 0.5 + t(i) * 0.3, 0.008, 0, 0, 0, t(i + 8) < 0.5 ? 0x3f6e37 : 0x568a47)
          .rotateZ(0.16 + t(i + 3) * 0.4)
          .rotateY(i * 2.4)
          .translate(0, 0.28, 0),
      ),
    ],
  },
  /** Ayakkabilik: cami girisi. */
  ayakkabilik: {
    kutu: [1.8, 0.4, 1.3],
    f: (t) => [
      ...raf(1.8, 4, 1.35, 0.36, MESE),
      ...dizi(4, (k) =>
        dizi(6, (i) =>
          t(k * 6 + i) < 0.55
            ? [-0.055, 0.055].map((a) =>
                K(
                  0.085,
                  0.07,
                  0.24,
                  -0.72 + i * 0.29 + a,
                  0.11 + k * 0.31,
                  0.02,
                  sec([0x2a211c, 0x4b3020, 0x6a6c6e, 0x23324a], t(i * 5 + k)),
                ),
              )
            : [],
        ).flat(),
      ).flat(),
    ],
  },
  sarkit: {
    f: () => [
      B([0, 0, 0], [0, -0.42, 0], 0.006, KOYU, 5),
      S(0.05, 0.17, 0.13, 0, -0.55, 0, 0xc9a552, 20),
      Y(0.06, 0, -0.55, 0, 0xfff0c8),
    ],
  },
  panel: { f: () => [K(0.62, 0.02, 0.62, 0, -0.025, 0, 0xfffaf0), K(0.68, 0.014, 0.68, 0, -0.014, 0, 0xc9cccc)] },
} satisfies Record<string, IcBicim>;
export type IcEsya = keyof typeof IC_ESYA;
export const icBicim = (ad: IcEsya) => IC_ESYA[ad] as IcBicim;
/** Isik sacan parcalar: pisen isik bunlarda sabittir. */
export const ISIKLI = new Set<IcEsya>(["sarkit", "panel"]);
