// Bina siniflari: harita araci yazar, cephe kurali okur. Sira dosya bicimidir, degismez; yenisi sona eklenir.
import type { BinaTuru } from "./bicim";

export const SINIFLAR = [
  ...(["eskiApartman", "yeniApartman", "topluKonut", "site", "carsi", "isMerkezi"] as const),
  ...(["okul", "universite", "hastane", "cami", "sanayi", "tekKat"] as const),
];
export type Sinif = (typeof SINIFLAR)[number];
export const sinifNo = (s: Sinif) => SINIFLAR.indexOf(s);
/** Sinifi yazmayan kaydin sinifi. */
export const VARSAYILAN: Record<BinaTuru, Sinif> = {
  konut: "eskiApartman",
  kamu: "isMerkezi",
  sanayi: "sanayi",
  cami: "cami",
};
export const sinifi = (t: BinaTuru, c?: number): Sinif => SINIFLAR[c ?? -1] ?? VARSAYILAN[t];
/** Ayni sitenin, kampusun bloklari ayni gorunur: gorunum tohumu grubun numarasidir. */
export const tohum = (i: number, g?: number) => (g ? 7_000_000 + g : i);
