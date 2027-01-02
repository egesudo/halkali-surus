// Fotograftan olculen binalarin yukseklikleri, iceri cekilen zemin katlari, kapi ve vitrinleri. Cizim: elle/binalar.ts.
import { DOGU, ELLE, koseden, SOKAK } from "../../../ortak/elle";
import type { Nokta } from "../../../ortak/geo";
import type { Aciklik } from "../plan";
import { meydanPlani } from "./meydan/plan";

export type Yon = "k" | "g" | "d" | "b";
/** Dis yonu sokak eksenine gore en yakin yone baglar: k kuzey, g guney, d dogu, b bati. */
export const yonu = (d: Nokta): Yon => {
  const s = d[0] * SOKAK[0] + d[1] * SOKAK[1],
    e = d[0] * DOGU[0] + d[1] * DOGU[1];
  return Math.abs(s) > Math.abs(e) ? (s > 0 ? "k" : "g") : e > 0 ? "d" : "b";
};
export interface ElleOlcu {
  /** Zemin kat kotunun okundugu yer (s, e) ve ona eklenen pay, m. */ kot: [s: number, e: number, pay: number];
  kat: number;
  /** Birinci kat dosemesinin ustu; kat yuksekligi; catinin alti, m. */ zeminH: number;
  katH: number;
  h: number;
  /** Zemin katin cikmanin altinda iceri cekilmesi, m. */ iceri: Partial<Record<Yon, number>>;
  /** Cephe boyunca m, k: kose; ters ise oteki uctan olculur; esik: kapinin alti. */ acik: [
    yon: Yon,
    tur: "vitrin" | "giris",
    m0: number,
    m1: number,
    esik?: number,
  ][];
  /** Vitrin camlarinin alti ve ustu. */ vitrin?: [number, number];
}
/** Cephe boyunca olculen kose: o yone disaridan bakinca sagda kalan uctan baslayanlar ters. */
export const TERS: Record<keyof typeof ELLE, Partial<Record<Yon, boolean>>> = {
  can: { b: true, k: true },
  sok: { k: true },
  kule: { d: true },
  sari: { g: true },
  beyaz: {},
};
export const OLCU: Record<keyof typeof ELLE, ElleOlcu> = {
  can: {
    kot: [22, 5, 0.02],
    kat: 4,
    zeminH: 3.6,
    katH: 3.05,
    h: 12.75,
    iceri: { b: 0.9, g: 0.9, k: 0.9 },
    acik: [
      ["b", "vitrin", 7.6, 10.1],
      ["b", "vitrin", 3.9, 7.4],
      ["b", "giris", 15, 16.6],
    ],
    vitrin: [0.12, 2.72],
  },
  sok: {
    kot: [-12, 5, 0.05],
    kat: 4,
    zeminH: 4.6,
    katH: 2.95,
    h: 13.45,
    iceri: {},
    acik: [
      ["b", "vitrin", 4.2, 8.6],
      ["b", "giris", 14.6, 16.2],
    ],
    vitrin: [0.05, 3.7],
  },
  kule: {
    kot: [-12, -12, 0.1],
    kat: 12,
    zeminH: 4.3,
    katH: 2.95,
    h: 36.75,
    iceri: { k: 0.35, d: 0.8 },
    acik: [
      ["k", "vitrin", 1.3, 5],
      ["d", "giris", 9.5, 11.1, -1.5],
    ],
    vitrin: [0.9, 3.2],
  },
  sari: { kot: [45, -20, 0.55], kat: 4, zeminH: 3, katH: 3.05, h: 12.15, iceri: { d: 1 }, acik: [["g", "giris", 12.9, 14.3]] },
  beyaz: { kot: [14, -30, 0.1], kat: 3, zeminH: 3, katH: 3, h: 9.4, iceri: {}, acik: [["g", "giris", 16, 17.6]] },
};
const ADLAR = new Map<number, keyof typeof ELLE>(Object.entries(ELLE).map(([k, v]) => [v, k as keyof typeof ELLE]));
export const elleAdi = (kimlik: number) => ADLAR.get(kimlik);

export interface EllePlani extends Pick<ElleOlcu, "kat" | "zeminH" | "h"> {
  kot0: number;
  dukkan: boolean;
  iceri(d: Nokta): number;
  /** d: dis yon, L: cephe boyu, a: disaridan bakinca sol kose. */ acikliklar(d: Nokta, L: number, a: Nokta): Aciklik[];
}
export function ellePlani(kimlik: number, arazi: (x: number, z: number) => number): EllePlani | undefined {
  const ad = elleAdi(kimlik);
  if (!ad) return meydanPlani(kimlik, arazi);
  const o = OLCU[ad],
    [s, e, pay] = o.kot;
  return {
    kat: o.kat,
    zeminH: o.zeminH,
    h: o.h,
    kot0: arazi(...koseden(s, e)) + pay,
    dukkan: !!o.vitrin,
    iceri: (d) => o.iceri[yonu(d)] ?? 0,
    acikliklar(d, L) {
      const y = yonu(d),
        ters = TERS[ad][y];
      return o.acik
        .filter((q) => q[0] === y)
        .map(([, t, m0, m1, esik = 0]): Aciklik => {
          const [x0, x1] = ters ? [L - m1, L - m0] : [m0, m1];
          return { t, x0, x1, y0: t === "vitrin" ? o.vitrin![0] : esik, y1: t === "vitrin" ? o.vitrin![1] : esik + 2.4, kat: 0 };
        })
        .sort((a, b) => a.x0 - b.x0);
    },
  };
}
