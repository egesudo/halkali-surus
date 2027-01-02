// Fotograftan olculen kavsak: bina izleri, yol adi ve zemin haritadakinin yerine gecer (veri/elle.json).
import { readFileSync } from "node:fs";
import { koseden } from "../src/ortak/elle";
import type { Nokta } from "../src/ortak/geo";
import type { Oge } from "./oku";
import type { Yuzey } from "./zemin";

interface ElleVerisi {
  izler: Record<string, [number, number][]>;
  adlar: Record<string, string>;
  zemin: { t: "kaldirim" | "asfalt" | "arsa"; p: [number, number][] }[];
}
export const elleOku = (dosya = "veri/elle.json") => JSON.parse(readFileSync(dosya, "utf8")) as ElleVerisi;
const cevir = (l: [number, number][]): Nokta[] => l.map(([s, e]) => koseden(s, e));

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
