// Bina siniflarinin cephe kurallari: olcu, pencere, balkon, kaplama, renk ve eskime. Yalniz sayi; cizim bina.ts ve ek.ts'te.
import { sabitRastgele } from "../../../ortak/geo";
import { tohum, type Sinif } from "../../../ortak/sinif";

export type BalkonTuru = "demir" | "duvar" | "kapali" | "cam" | "camli";
/** Duvar kaplamasi; malzeme.ts ayni sayilari okur. */
export const KAPLAMA = { duz: 0, derz: 1, btb: 2, tas: 3, dokuk: 4, yalitim: 5, sac: 6, tugla: 7, pano: 8 } as const;
type Agirlik<T> = [T, number][];
export interface CepheKurali {
  /** Bir bolmenin hedef eni; gercek en 0,4 m dar, 0,6 m genis olabilir. */ bolme: number;
  zeminH: number;
  /** Bu boya kadar tek hacim: ara kat yok. */ hol?: number;
  /** [en, alt, ust] kat tabanindan; en sifirdan kucukse bolmeden o kadar dar. */ pencere: [number, number, number];
  /** Sokak yuzunde bazi binalarda daha genis pencere. */ genis?: number;
  zemin: [number, number, number];
  balkon?: { tur: Agirlik<BalkonTuru>; kapali: number; arka: number };
  /** Ust katlarin sokaga cikma olasiligi. */ cikma: number;
  kiremit: number;
  kaplama: Agirlik<number>;
  renk: number[];
  vurgu: number[];
  cerceve: number[];
  /** Kat dosemesinde bant olasiligi. */ bant: number;
  /** Yan ve arka yuzun boyasiz kalma olasiligi. */ boyasiz: number;
  /** En az ve en cok eskime, 0 yeni, 2 eski. */ yas: [number, number];
  /** Uzaktan gorunen cephe resimleri, uzak-cephe.ts sirasi; alcak, orta, yuksek. */ uzak: [number[], number[], number[]];
}
const K = KAPLAMA,
  BEYAZ = 0xffffff,
  ANTRASIT = 0x565b60,
  KAHVE = 0x7d5a40;
/** Apartmanlarin ortak renkleri. */
const ESKI = [
  0xe9dfc8, 0xe3bfa6, 0xe8d9a8, 0xe8e5dd, 0xd6c8ad, 0xc9d3c0, 0xc3ced6, 0xcdcbc5, 0xcf9d80, 0xdccbb8, 0xe6d3bd, 0xb9b2a4,
];
const VURGU = [0x9b5f45, 0x8a7a63, 0xb98a4f, 0x7c8790, 0xf0ece2, 0x6f7f6a, 0xa8483a, 0xe9e4d8];
const eski: CepheKurali = {
  bolme: 3.2,
  zeminH: 3.4,
  pencere: [1.4, 0.92, 2.3],
  genis: 1.95,
  zemin: [1.35, 1.15, 2.4],
  balkon: {
    tur: [
      ["demir", 0.55],
      ["duvar", 0.45],
    ],
    kapali: 0.3,
    arka: 0.6,
  },
  cikma: 1,
  kiremit: 0.72,
  kaplama: [
    [K.derz, 0.22],
    [K.btb, 0.22],
    [K.tas, 0.14],
    [K.duz, 0.26],
    [K.dokuk, 0.16],
  ],
  renk: ESKI,
  vurgu: VURGU,
  cerceve: [BEYAZ, BEYAZ, BEYAZ, BEYAZ, KAHVE],
  bant: 0.6,
  boyasiz: 0.34,
  yas: [1, 2],
  uzak: [
    [1, 5, 1, 5, 3],
    [1, 3, 5, 1, 3],
    [3, 1, 3],
  ],
};
const kurum: CepheKurali = {
  ...eski,
  balkon: undefined,
  genis: undefined,
  cikma: 0,
  kiremit: 0,
  bant: 0,
  boyasiz: 0,
  yas: [0, 1],
  cerceve: [BEYAZ],
  uzak: [[6], [6], [6]],
};
export const KURALLAR: Record<Sinif, CepheKurali> = {
  eskiApartman: eski,
  yeniApartman: {
    ...eski,
    pencere: [1.75, 0.6, 2.3],
    genis: 2.2,
    balkon: {
      tur: [
        ["cam", 0.75],
        ["demir", 0.25],
      ],
      kapali: 0.4,
      arka: 0.5,
    },
    kiremit: 0.45,
    kaplama: [
      [K.yalitim, 0.68],
      [K.derz, 0.16],
      [K.tas, 0.16],
    ],
    renk: [0xefece4, 0xe4e0d6, 0xd9d4ca, 0xcfd0ce, 0xe7dccb, 0xb9bbbb, 0xf1eee8, 0xd3c6b2],
    vurgu: [0x5d6266, 0x8a5b3e, 0x6e4b35, 0x7b7f82, 0xa98a62, 0x4f5b66],
    cerceve: [BEYAZ, ANTRASIT, ANTRASIT, KAHVE],
    bant: 0.2,
    boyasiz: 0,
    yas: [0, 0],
    uzak: [[0, 1, 0], [0, 1, 0], [0]],
  },
  topluKonut: {
    ...eski,
    pencere: [1.5, 0.92, 2.25],
    genis: undefined,
    zemin: [1.5, 1.05, 2.35],
    balkon: {
      tur: [
        ["duvar", 0.65],
        ["demir", 0.35],
      ],
      kapali: 0.36,
      arka: 0.8,
    },
    cikma: 0,
    kiremit: 0.5,
    kaplama: [
      [K.duz, 0.6],
      [K.derz, 0.4],
    ],
    renk: [0xeadfc6, 0xe9e2d2, 0xe6d2ae, 0xdfd9cc, 0xe8cfb6],
    vurgu: [0xc0693f, 0xa9503a, 0x4f7897, 0x7d8f63, 0xd09a4c, 0x8b6a52],
    cerceve: [BEYAZ],
    bant: 0.4,
    boyasiz: 0,
    yas: [0, 1],
    uzak: [
      [0, 3],
      [0, 3],
      [3, 0],
    ],
  },
  site: {
    ...eski,
    bolme: 3.5,
    zeminH: 3.8,
    pencere: [2.3, 0.35, 2.4],
    genis: undefined,
    zemin: [2.2, 0.6, 2.7],
    balkon: {
      tur: [
        ["cam", 0.7],
        ["duvar", 0.3],
      ],
      kapali: 0.16,
      arka: 0.8,
    },
    cikma: 0,
    kiremit: 0.15,
    kaplama: [
      [K.yalitim, 0.5],
      [K.pano, 0.3],
      [K.tas, 0.2],
    ],
    renk: [0xe9e6df, 0xdcd7cd, 0xcfcac1, 0xe6dfd0, 0xc9ccce, 0xd8cdbb],
    vurgu: [0x6b4a37, 0x4d545b, 0x8a6a4a, 0x59656e, 0x93583d],
    cerceve: [ANTRASIT, ANTRASIT, BEYAZ, KAHVE],
    bant: 0,
    boyasiz: 0,
    yas: [0, 0],
    uzak: [[0], [0, 2], [2, 0, 2]],
  },
  carsi: {
    ...kurum,
    bolme: 3.6,
    zeminH: 4,
    pencere: [-0.5, 0.5, 2.45],
    zemin: [-0.4, 0.3, 3],
    kaplama: [
      [K.pano, 0.6],
      [K.tas, 0.4],
    ],
    renk: [0xd9d5cb, 0xc7c8c6, 0xe0d8c8, 0xb8b4aa],
    vurgu: [0x8f3a2f, 0x2f5d7c, 0x4b6b4c, 0x5a5f64],
    cerceve: [ANTRASIT],
    uzak: [[4], [4], [2, 4]],
  },
  isMerkezi: {
    ...kurum,
    zeminH: 4.2,
    pencere: [-0.14, 0.3, 2.55],
    zemin: [-0.14, 0.1, 3.4],
    kaplama: [
      [K.pano, 0.8],
      [K.tas, 0.2],
    ],
    renk: [0xb9bdbf, 0xcfd1d0, 0x8f979d, 0xd8d3c8, 0xa7a59e],
    vurgu: [0x3d454c, 0x5b6268, 0x2f4a63, 0x6b5442],
    cerceve: [ANTRASIT],
    uzak: [[4], [4, 2], [2, 2, 4]],
  },
  okul: {
    ...kurum,
    zeminH: 3.6,
    pencere: [-0.75, 0.95, 2.4],
    zemin: [-0.9, 1.1, 2.7],
    kaplama: [
      [K.duz, 0.7],
      [K.derz, 0.3],
    ],
    renk: [0xefe3c0, 0xeee9dc, 0xf0d9b0, 0xe4e6de],
    vurgu: [0xb5543a, 0x3f6f9c, 0xd08f35, 0x5b8a5a],
  },
  universite: {
    ...kurum,
    zeminH: 3.8,
    pencere: [1.5, 0.45, 2.45],
    zemin: [1.7, 0.5, 3],
    kaplama: [
      [K.tas, 0.7],
      [K.derz, 0.3],
    ],
    renk: [0xd9cdb4, 0xe2d8c4, 0xcfc4ae],
    vurgu: [0xb9a684, 0xa88f6c, 0x8d7a60],
    cerceve: [ANTRASIT, KAHVE],
  },
  hastane: {
    ...kurum,
    zeminH: 4,
    pencere: [-0.35, 0.95, 2.3],
    zemin: [-0.35, 0.5, 3.1],
    kaplama: [
      [K.pano, 0.8],
      [K.yalitim, 0.2],
    ],
    renk: [0xeef0ef, 0xe4e8e8, 0xdfe3df],
    vurgu: [0x2f7f8a, 0x3a6ea0, 0x9b2f35],
    yas: [0, 0],
    cerceve: [ANTRASIT, BEYAZ],
    uzak: [[4], [4], [4]],
  },
  cami: { ...kurum, kaplama: [[K.tas, 1]], renk: [0xd8ceb8], uzak: [[0], [0], [0]] },
  sanayi: {
    ...kurum,
    bolme: 4.4,
    hol: 9.6,
    pencere: [-0.7, 1, 2.2],
    zemin: [-0.7, -1.7, -0.6],
    kaplama: [
      [K.sac, 0.75],
      [K.duz, 0.25],
    ],
    renk: [0xbfc4c6, 0xd6d4cc, 0x9fb0bd, 0xc9c2b2, 0xaab3a6],
    vurgu: [0x3e6185, 0x8a3f34, 0x4a5257, 0x3f6a55],
    cerceve: [ANTRASIT, BEYAZ],
    yas: [0, 2],
    uzak: [[7], [7], [7]],
  },
  tekKat: {
    ...eski,
    zeminH: 3.1,
    pencere: [1.2, 0.95, 2.15],
    genis: undefined,
    zemin: [1.2, 1, 2.2],
    balkon: undefined,
    cikma: 0,
    kiremit: 0.88,
    kaplama: [
      [K.duz, 0.7],
      [K.dokuk, 0.3],
    ],
    renk: [0xf0ece0, 0xe7dcc0, 0xbfd3c4, 0xe6c3b4, 0xbccfdd, 0xe9d79c, 0xd9d4c8],
    cerceve: [BEYAZ, KAHVE, KAHVE],
    bant: 0,
    boyasiz: 0.3,
    yas: [1, 2],
    uzak: [[5], [5], [5]],
  },
};
/** Agirlikli secim; r 0..1. */
export function agirlikli<T>(l: Agirlik<T>, r: number): T {
  let t = r * l.reduce((a, q) => a + q[1], 0);
  for (const [v, a] of l) if ((t -= a) < 0) return v;
  return l[l.length - 1][0];
}
const sec = (l: number[], r: number) => l[Math.floor(r * l.length)];
/** Binanin ana rengi: uzaktaki siluet de ayni rengi kullanir. */
export const binaRengi = (i: number, s: Sinif = "eskiApartman", g = 0) => sec(KURALLAR[s].renk, sabitRastgele(tohum(i, g), 5));
export interface Gorunum {
  renk: number;
  vurgu: number;
  cerceve: number;
  kaplama: number;
  /** 0 yeni, 1 orta, 2 eski. */ yas: number;
}
export function gorunum(i: number, s: Sinif, g = 0): Gorunum {
  const R = KURALLAR[s],
    r = (t: number) => sabitRastgele(tohum(i, g), t);
  return {
    renk: binaRengi(i, s, g),
    vurgu: sec(R.vurgu, r(6)),
    cerceve: sec(R.cerceve, r(9)),
    kaplama: agirlikli(R.kaplama, r(10)),
    yas: R.yas[0] + Math.floor(r(11) * (R.yas[1] - R.yas[0] + 1)),
  };
}
