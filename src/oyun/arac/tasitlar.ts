// Butun tasitlarin gorunum ve fizik ayarlari tek tabloda. Olculer modellerle ayni: +z on, +x sol, yer y = 0.
import type { TasitAyari, TekerAyari } from "../fizik/arac";
import type { Kokpit } from "./surucu";
import type { KameraAyari } from "../kamera";
import { PARCALAR, type ParcaAdi } from "./hasar";

export type TasitAdi =
  "sedan" | "taksi" | "hatchback" | "minibus" | "otobus" | "kamyonet" | "motosiklet" | "deville" | "ambulans";
export interface TasitTanimi {
  ad: string;
  model: string;
  ayar: TasitAyari;
  /** Renk ve sokakta gorulme agirligi. */ renkler: [renk: number, agirlik: number][];
  olcu: { en: number; boy: number; yuk: number };
  /** Carpinca kopabilen, modelde ayrilmis parcalar. */ parcalar?: readonly ParcaAdi[];
  /** Takip kamerasinin uzakligi ve bakis yuksekligi. */ kamera: KameraAyari;
  /** Kemikli surucunun tutundugu yerler; yoksa modele kaynasmis surucu kalir. */ kokpit?: Kokpit;
  /** Surucunun indigi kapi: govdeye gore. */ kapi: [x: number, z: number];
}

/** Sedan ve hatchback: ayni ic duzen, baska olcu. */
const kokpit = (x: number, y: number, z: number, bel: number): Kokpit => ({
  kalca: [x, y, z],
  sirt: 0.1,
  direksiyon: { yer: [x, bel, 0.46], egim: 0, r: 0.185 },
  vites: [0.02, y + 0.12, 0.42],
  pedal: {
    gaz: { yer: [x - 0.12, 0.44, 0.92], egim: 0.85 },
    fren: { yer: [x + 0.02, 0.46, 0.9], egim: 0.95 },
    sol: { yer: [x + 0.16, 0.45, 0.9], egim: 0.9 },
  },
});
/** Dort teker; yaylar duran yukte yaklasik `cokme` metre sikisir. */
function dort(
  x: number,
  on: number,
  arka: number,
  r: number,
  kutle: number,
  mz: number,
  o: { cekis: "on" | "arka"; cokme?: number; denge?: [number, number]; sonum?: number; frenOn?: number },
): TekerAyari[] {
  const L = on - arka,
    c = o.cokme ?? 0.1,
    f = o.frenOn ?? 0.33,
    [d1, d2] = o.denge ?? [14000, 10000];
  return [
    [x, on],
    [-x, on],
    [x, arka],
    [-x, arka],
  ].map(([tx, z], i) => {
    const one = i < 2,
      yuk = (kutle * 9.81 * (one ? mz - arka : on - mz)) / L / 2,
      yay = yuk / c,
      s = 2 * Math.sqrt(yay * (yuk / 9.81)) * (o.sonum ?? 0.33);
    return {
      x: tx,
      z,
      r,
      yay,
      sikisma: s * 0.85,
      acilma: s * 1.15,
      denge: one ? d1 : d2,
      cekis: (o.cekis === "on") === one,
      doner: one,
      frenPayi: one ? f : 0.5 - f,
    };
  });
}
const OZEL: [number, number][] = [
  [0xe9eaea, 34],
  [0x8d9296, 18],
  [0x4b4f54, 14],
  [0x17191b, 12],
  [0xb9bcbd, 8],
  [0x7d1a1d, 6],
  [0x23406b, 6],
  [0x5d6b58, 2],
  [0x9a7b55, 2],
];
const BENZIN: [number, number][] = [
  [800, 95],
  [1500, 128],
  [2500, 148],
  [3800, 160],
  [4800, 156],
  [5600, 143],
  [6300, 118],
  [6800, 0],
];
const sedan: TasitAyari = {
  kutle: 1320,
  agirlikMerkezi: [0, 0.52, 0.16],
  govde: [1.76, 0.8, 4.4, 0.72, 0],
  eylemsizlik: [2000, 2250, 520],
  tekerler: dort(0.775, 1.37, -1.27, 0.318, 1320, 0.16, { cekis: "on" }),
  tork: BENZIN,
  vitesler: [3.75, 2.05, 1.37, 1.02, 0.82],
  sonOran: 3.7,
  geri: 3.5,
  fren: 7000,
  havaDirenci: 0.42,
  maksAci: 0.6,
  tutunma: 0.95,
};
export const TASITLAR: Record<TasitAdi, TasitTanimi> = {
  // Oyuncunun ana araci: V8, uc ileri otomatik, arkadan cekis, yumusak yay, dort kampana fren
  deville: {
    ad: "1964 Cadillac DeVille",
    model: "deville",
    renkler: [[0x0d4450, 1]],
    olcu: { en: 2.02, boy: 5.72, yuk: 1.42 },
    parcalar: PARCALAR,
    kamera: { uzak: 7.1, yuk: 1.5, goz: [1.2, 0.02], ic: [0.4, 1.28, -0.02] },
    kapi: [1.5, 0.0],
    kokpit: {
      kalca: [0.4, 0.56, 0.02],
      sirt: 0.08,
      direksiyon: { yer: [0.4, 0.94, 0.37], egim: (24 * Math.PI) / 180, r: 0.198 },
      kadran: { yer: [0.4, 0.93, 0.53], egim: 0.35, en: 0.44, boy: 0.066 },
      vites: [0.2, 0.972, 0.409],
      aynalar: [
        { yer: [0, 1.312, 0.483], en: 0.198, boy: 0.04, bakis: [0.1, -0.02, -1], bombe: 1.75 },
        { yer: [0.91, 1.045, 0.546], en: 0.104, boy: 0.064, bakis: [0.13, -0.05, -1], bombe: 1.9, parca: "solAyna" },
        { yer: [-0.91, 1.045, 0.546], en: 0.104, boy: 0.064, bakis: [-0.1, -0.05, -1], bombe: 2.6, parca: "sagAyna" },
      ],
      pedal: {
        gaz: { yer: [0.255, 0.58, 0.94], egim: 0.82 },
        fren: { yer: [0.42, 0.61, 0.91], egim: 0.97 },
        sol: { yer: [0.6, 0.57, 0.92], egim: 0.8 },
      },
    },
    ayar: {
      kutle: 2100,
      agirlikMerkezi: [0, 0.54, 0.34],
      govde: [1.96, 0.72, 5.55, 0.68, -0.02],
      eylemsizlik: [5300, 5700, 980],
      tekerler: dort(0.79, 1.95, -1.34, 0.345, 2100, 0.34, {
        cekis: "arka",
        cokme: 0.15,
        denge: [4500, 1500],
        sonum: 0.36,
        frenOn: 0.31,
      }),
      tork: [
        [600, 390],
        [1200, 460],
        [2000, 510],
        [2900, 530],
        [3600, 495],
        [4400, 405],
        [5000, 290],
        [5400, 0],
      ],
      vitesler: [2.48, 1.48, 1],
      sonOran: 2.94,
      // Gercegi 2,08; geri hizi sokakta sakin kalsin diye kisa
      geri: 3.8,
      fren: 10600,
      havaDirenci: 0.62,
      maksAci: 0.64,
      tutunma: 0.87,
      atalet: 1.6,
      devirler: { rolanti: 550, kesici: 5000, kalkis: 1800, yukari: [1900, 2700], asagi: [900, 1500], ara: 0.4 },
    },
  },
  sedan: {
    ad: "Sedan",
    model: "sedan",
    ayar: sedan,
    renkler: OZEL,
    olcu: { en: 1.8, boy: 4.6, yuk: 1.46 },
    kamera: { uzak: 6.2, yuk: 1.5, goz: [1.22, 0.55] },
    kapi: [1.35, 0.25],
    kokpit: kokpit(0.343, 0.57, 0.06, 0.92),
  },
  taksi: {
    ad: "Taksi",
    model: "sedan",
    ayar: sedan,
    renkler: [[0xf2b705, 1]],
    olcu: { en: 1.8, boy: 4.6, yuk: 1.62 },
    kamera: { uzak: 6.2, yuk: 1.5, goz: [1.22, 0.55] },
    kapi: [1.35, 0.25],
    kokpit: kokpit(0.343, 0.57, 0.06, 0.92),
  },
  hatchback: {
    ad: "Hatchback",
    model: "hatchback",
    renkler: OZEL,
    olcu: { en: 1.76, boy: 4.03, yuk: 1.51 },
    kamera: { uzak: 5.8, yuk: 1.5, goz: [1.26, 0.6] },
    kapi: [1.32, 0.25],
    kokpit: kokpit(0.333, 0.6, 0.06, 0.95),
    ayar: {
      kutle: 1160,
      agirlikMerkezi: [0, 0.54, 0.14],
      govde: [1.72, 0.82, 3.9, 0.74, 0.03],
      eylemsizlik: [1500, 1700, 450],
      tekerler: dort(0.765, 1.27, -1.24, 0.31, 1160, 0.14, { cekis: "on", denge: [11000, 9000] }),
      tork: [
        [800, 78],
        [1500, 112],
        [2500, 128],
        [3800, 134],
        [5000, 126],
        [6000, 104],
        [6600, 0],
      ],
      vitesler: [3.75, 2.05, 1.32, 0.97, 0.78],
      sonOran: 3.8,
      geri: 3.5,
      fren: 6150,
      havaDirenci: 0.42,
      maksAci: 0.6,
      tutunma: 0.94,
    },
  },
  minibus: {
    ad: "Minibüs",
    model: "minibus",
    renkler: [[0x5fb4d6, 1]],
    olcu: { en: 2.0, boy: 6.1, yuk: 2.6 },
    kamera: { uzak: 9, yuk: 2.5, goz: [1.75, 2.2] },
    kapi: [1.6, 1.2],
    ayar: {
      kutle: 3300,
      agirlikMerkezi: [0, 0.86, 0.05],
      govde: [1.94, 1.9, 5.95, 1.42, 0],
      eylemsizlik: [9500, 10200, 2700],
      tekerler: dort(0.87, 1.95, -1.65, 0.35, 3300, 0.05, { cekis: "arka", denge: [52000, 38000], sonum: 0.4, frenOn: 0.3 }),
      tork: [
        [600, 170],
        [1200, 290],
        [1600, 340],
        [2600, 335],
        [3400, 285],
        [4000, 210],
        [4400, 0],
      ],
      vitesler: [4.6, 2.5, 1.55, 1.1, 0.84],
      sonOran: 3.9,
      geri: 4.4,
      fren: 16500,
      havaDirenci: 1.1,
      maksAci: 0.66,
      tutunma: 0.88,
      atalet: 3,
      devirler: { rolanti: 750, kesici: 4200, kalkis: 1000, yukari: [1900, 1500], asagi: [1000, 700], ara: 0.35 },
    },
  },
  ambulans: {
    ad: "Ambulans",
    model: "minibus",
    renkler: [[0xf4f4f2, 1]],
    olcu: { en: 2.0, boy: 6.1, yuk: 2.75 },
    kamera: { uzak: 9, yuk: 2.5, goz: [1.75, 2.2] },
    kapi: [1.6, 1.2],
    get ayar(): TasitAyari {
      return TASITLAR.minibus.ayar;
    },
  },
  otobus: {
    ad: "Belediye otobüsü",
    model: "otobus",
    renkler: [
      [0x2a8f95, 3],
      [0xd8dcdc, 1],
    ],
    olcu: { en: 2.55, boy: 12, yuk: 3.25 },
    kamera: { uzak: 14.5, yuk: 3.4, goz: [1.9, 6.1] },
    kapi: [-2.1, 4.66],
    ayar: {
      kutle: 13200,
      agirlikMerkezi: [0, 1.0, -0.55],
      govde: [2.5, 2.3, 11.8, 1.62, 0],
      eylemsizlik: [152000, 158000, 19000],
      tekerler: dort(1.12, 3.25, -2.65, 0.48, 13200, -0.55, {
        cekis: "arka",
        cokme: 0.13,
        denge: [10000, 40000],
        sonum: 0.42,
        frenOn: 0.24,
      }),
      tork: [
        [450, 560],
        [1000, 980],
        [1400, 1000],
        [1800, 950],
        [2200, 760],
        [2500, 0],
      ],
      vitesler: [3.45, 2.0, 1.42, 1.0, 0.83],
      sonOran: 6.2,
      geri: 3.4,
      fren: 52000,
      havaDirenci: 3.4,
      maksAci: 0.69,
      tutunma: 0.82,
      atalet: 16,
      devirler: { rolanti: 550, kesici: 2400, kalkis: 700, yukari: [1200, 800], asagi: [700, 300], ara: 0.5 },
    },
  },
  kamyonet: {
    ad: "Kamyonet",
    model: "kamyonet",
    renkler: [
      [0xe4e5e2, 5],
      [0x2f5d9b, 2],
      [0xa6242a, 1],
      [0x3f7a56, 1],
    ],
    olcu: { en: 1.9, boy: 5.2, yuk: 2.12 },
    kamera: { uzak: 7.6, yuk: 2.1, goz: [1.62, 2.2] },
    kapi: [1.45, 1.5],
    ayar: {
      kutle: 2150,
      agirlikMerkezi: [0, 0.68, 0.35],
      govde: [1.84, 0.9, 5.1, 0.92, 0],
      eylemsizlik: [4700, 5000, 1150],
      tekerler: dort(0.76, 1.62, -1.42, 0.33, 2150, 0.35, { cekis: "arka", denge: [24000, 15000], sonum: 0.36, frenOn: 0.32 }),
      tork: [
        [600, 110],
        [1300, 190],
        [1800, 225],
        [2800, 220],
        [3500, 185],
        [4200, 125],
        [4600, 0],
      ],
      vitesler: [4.3, 2.35, 1.47, 1.0, 0.8],
      sonOran: 3.9,
      geri: 4.1,
      fren: 10800,
      havaDirenci: 0.95,
      maksAci: 0.62,
      tutunma: 0.89,
      atalet: 2,
      devirler: { rolanti: 800, kesici: 4400, kalkis: 1000, yukari: [2000, 1700], asagi: [1050, 800], ara: 0.32 },
    },
  },
  motosiklet: {
    ad: "Motosiklet",
    model: "motosiklet",
    renkler: [
      [0xb3222a, 3],
      [0x1b1d1f, 3],
      [0x1f4b8f, 2],
    ],
    olcu: { en: 0.8, boy: 1.95, yuk: 1.75 },
    kamera: { uzak: 4.4, yuk: 1.35, goz: [1.42, 0.35] },
    kapi: [0.85, -0.1],
    ayar: {
      kutle: 215,
      agirlikMerkezi: [0, 0.62, -0.02],
      govde: [0.5, 1.0, 1.75, 0.86, -0.04],
      eylemsizlik: [32, 28, 16],
      tekerler: [
        { x: 0, z: 0.66, r: 0.3, yay: 10500, sikisma: 620, acilma: 900, denge: 0, cekis: false, doner: true, frenPayi: 0.62 },
        { x: 0, z: -0.62, r: 0.3, yay: 11200, sikisma: 660, acilma: 950, denge: 0, cekis: true, doner: false, frenPayi: 0.38 },
      ],
      tork: [
        [1200, 5],
        [4000, 9],
        [6500, 10.8],
        [8000, 10.2],
        [9500, 8],
        [10500, 0],
      ],
      vitesler: [2.77, 1.88, 1.45, 1.17, 1.0],
      sonOran: 10.2,
      geri: 2.6,
      fren: 860,
      havaDirenci: 0.36,
      maksAci: 0.58,
      tutunma: 0.95,
      atalet: 0.45,
      yatma: 0.75,
      devirler: { rolanti: 1400, kesici: 10200, kalkis: 3600, yukari: [4800, 4200], asagi: [3000, 2600], ara: 0.18 },
    },
  },
};
/** Agirliga gore secim; r: 0–1. */
export function sec<T>(l: [T, number][], r: number): T {
  let t = l.reduce((a, [, w]) => a + w, 0) * r;
  for (const [v, w] of l) if ((t -= w) < 0) return v;
  return l[l.length - 1][0];
}
