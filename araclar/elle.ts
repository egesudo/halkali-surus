// Fotograftan olculen kavsak: bina izleri, yol adi ve zemin haritadakinin yerine gecer (veri/elle.json).
import { readFileSync } from "node:fs";
import { koseden } from "../src/ortak/elle";
import { MEYDAN_ALAN } from "../src/ortak/meydan";
import type { Nokta } from "../src/ortak/geo";
import type { Duzlem } from "./arazi";
import type { Oge } from "./oku";
import type { Yuzey } from "./zemin";

interface ElleVerisi {
  izler: Record<string, [number, number][]>;
  adlar: Record<string, string>;
  zemin: { t: "kaldirim" | "asfalt" | "arsa"; p: [number, number][] }[];
}
export const elleOku = (dosya = "veri/elle.json") => JSON.parse(readFileSync(dosya, "utf8")) as ElleVerisi;
const cevir = (l: [number, number][]): Nokta[] => l.map(([s, e]) => koseden(s, e));

type V3 = [x: number, z: number, kot: number];
interface MeydanVerisi {
  zemin: { t: "plaka" | "kaldirim" | "ada"; p: Nokta[] }[];
  duz: { p: Nokta[]; h: [V3, V3, V3]; yerine?: number }[];
  /** Uydu izinden gelen ama yerinde olmayan binalar. */ kaldir: number[];
  yeni: { kimlik: number; p: Nokta[]; etiket: Record<string, string> }[];
}
export const meydanOku = (dosya = "veri/meydan.json") => JSON.parse(readFileSync(dosya, "utf8")) as MeydanVerisi;
/** Meydan hattinin yeni binalarini listeye ekler, zemin yuzeylerini dondurur. */
export function meydanUygula(v: MeydanVerisi, binalar: Oge[], ekler: Oge[]): Yuzey[] {
  for (const k of v.kaldir) {
    const i = ekler.findIndex((q) => q.kimlik === k);
    if (i < 0) throw new Error(`meydan.json: kaldirilacak bina yok ${k}`);
    ekler.splice(i, 1);
  }
  for (const b of v.yeni) {
    if (binalar.some((q) => q.kimlik === b.kimlik)) throw new Error(`meydan.json: haritada olan kimlik ${b.kimlik}`);
    binalar.push({ tip: "way", kimlik: b.kimlik, etiket: b.etiket, dugum: [], p: b.p });
  }
  return [...v.zemin.map((z) => ({ t: z.t, p: z.p })), { t: "cizgisiz" as const, p: MEYDAN_ALAN }];
}
/** Elle verilen duzlukler: uc noktadan gecen duzlem. */
export const meydanDuzleri = (v: MeydanVerisi) =>
  v.duz.map(({ p, h: [a, b, c] }) => {
    const [x1, z1, h1] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      [x2, z2, h2] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      D = x1 * z2 - x2 * z1;
    return { p, duzlem: [a[0], a[1], a[2], (h1 * z2 - h2 * z1) / D, (x1 * h2 - x2 * h1) / D] as Duzlem };
  });

/** Izleri ve adlari yerinde degistirir; haritada olmayan kimlik hatadir, yoksa duzeltme sessizce kaybolur. */
export function elleUygula(v: ElleVerisi, binalar: Oge[], yollar: Oge[]): Yuzey[] {
  const bul = (l: Oge[], k: string) => {
    const o = l.find((q) => q.kimlik === Number(k));
    if (!o) throw new Error(`elle.json: haritada olmayan kimlik ${k}`);
    return o;
  };
  for (const [k, p] of Object.entries(v.izler)) {
    const o = bul(binalar, k);
    o.p = cevir(p);
    o.delik = undefined;
  }
  for (const [k, ad] of Object.entries(v.adlar)) {
    const o = bul(yollar, k);
    o.etiket = { ...o.etiket, name: ad };
  }
  return v.zemin.map((z) => ({ t: z.t, p: cevir(z.p) }));
}
