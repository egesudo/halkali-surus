// Hangi dukkanin onunde ne durur: butun kurallar tek tabloda. Yer, vitrinin ortasindan ve cepheden uzakliktan hesaplanir.
import { TURLER } from "../../ortak/dukkan";
import { sabitRastgele } from "../../ortak/geo";
import type { Dukkan } from "./dukkanlar";
import { nesneOlcu, type NesneAdi } from "./nesne";

export type OnEsya = NesneAdi | "kasa" | "masa" | "ayak" | "semaver";
/** o: cepheden orta noktaya, m; pay: bu dukkanda bulunma olasiligi. */
type Kural = [ad: OnEsya, o: number, pay: number];
const OLCU: Record<"kasa" | "masa" | "ayak" | "semaver", { r: number; h: number }> = {
  kasa: { r: 0.45, h: 0.9 },
  masa: { r: 0.4, h: 0.8 },
  ayak: { r: 0.3, h: 1 },
  semaver: { r: 0.45, h: 0.8 },
};
/** Tur adi (ortak/dukkan.ts) -> sirayla denenen esya. Her vitrinin onune en cok bir tane konur; duvara asilanlar sayilmaz. */
export const ESYA_KURALI: Record<string, Kural[]> = {
  market: [
    ["kasa", 0.55, 0.7],
    ["dondurma", 0.45, 0.6],
    ["damacana", 0.35, 0.5],
  ],
  bakkal: [
    ["ekmeklik", 0.35, 0.8],
    ["damacana", 0.35, 0.7],
    ["gazetelik", 0.35, 0.6],
    ["dondurma", 0.45, 0.5],
  ],
  firin: [
    ["ekmeklik", 0.35, 0.6],
    ["ayak", 1.15, 0.4],
  ],
  kasap: [["ayak", 1.15, 0.5]],
  manav: [
    ["tezgah", 0.6, 1],
    ["tezgah", 0.6, 0.9],
    ["kasa", 0.55, 0.9],
  ],
  eczane: [["ayak", 1.15, 0.15]],
  berber: [
    ["berber", 0, 0.9],
    ["tabureler", 1.1, 0.25],
  ],
  kuafor: [["ayak", 1.15, 0.5]],
  cay: [
    ["masa", 1.05, 1],
    ["semaver", 0.6, 0.85],
    ["tabureler", 1.15, 0.9],
    ["masa", 1.05, 0.7],
  ],
  lokanta: [
    ["ayak", 1.15, 0.6],
    ["masa", 1.05, 0.5],
  ],
  doner: [
    ["masa", 1.05, 0.6],
    ["ayak", 1.15, 0.6],
  ],
  pastane: [
    ["masa", 1.05, 0.7],
    ["ayak", 1.15, 0.4],
    ["masa", 1.05, 0.5],
  ],
  kafe: [
    ["masa", 1.05, 0.9],
    ["masa", 1.05, 0.7],
    ["ayak", 1.15, 0.5],
  ],
  kirtasiye: [
    ["sepet", 0.5, 0.8],
    ["gazetelik", 0.35, 0.5],
  ],
  telefon: [["ayak", 1.15, 0.5]],
  tekel: [
    ["dondurma", 0.45, 0.5],
    ["gazetelik", 0.35, 0.5],
    ["damacana", 0.35, 0.3],
  ],
  petshop: [["cuval", 0.45, 0.8]],
  emlak: [["ayak", 1.15, 0.6]],
  terzi: [["aski", 0.5, 0.35]],
  giyim: [
    ["aski", 0.5, 0.8],
    ["sepet", 0.5, 0.3],
  ],
  nalbur: [
    ["merdiven", 0.5, 0.9],
    ["cicek", 0.45, 0.2],
    ["cuval", 0.45, 0.4],
  ],
  kuruyemis: [
    ["cuval", 0.45, 0.6],
    ["ayak", 1.15, 0.4],
  ],
  tamir: [["lastik", 0.45, 0.7]],
  yikama: [["lastik", 0.45, 0.35]],
};
export interface Konan {
  ad: OnEsya;
  /** Cephe boyunca, m. */ x: number;
  /** Cepheden, m. */ o: number;
  r: number;
  h: number;
}
/** Kapi, vitrinin sag ucundaki bu genislik: onu bos kalir. */
const KAPI = 0.95;
/** Dukkanin onunde duracak esya; kapisi acik kalir. */
export function onEsyasi(bina: number, d: Dukkan): Konan[] {
  const l: Konan[] = [],
    K = ESYA_KURALI[TURLER[d.tur].ad] ?? [],
    r = (t: number) => sabitRastgele(bina, 900 + d.cephe * 61 + Math.round(d.x0 * 3) + t * 17);
  // Duvara asilan berber diregi sayilmaz; kalan kurallar vitrinlerin onune sirayla dagilir
  let x = d.x0 + 0.15;
  const son = d.x1 - KAPI;
  K.forEach(([ad, o, pay], i) => {
    if (r(i) >= pay) return;
    if (ad === "berber") {
      l.push({ ad, x: d.x1 + 0.17, o: 0.03, r: 0, h: 0 });
      return;
    }
    const q = ad in OLCU ? OLCU[ad as keyof typeof OLCU] : nesneOlcu(ad as NesneAdi),
      yari = ad === "kasa" ? 0.9 : ad === "masa" ? 0.8 : q.r;
    if (x + 2 * yari > son + (o > 0.9 ? KAPI * 0.5 : 0)) return;
    l.push({ ad, x: x + yari, o, ...q });
    x += 2 * yari + 0.15;
  });
  return l;
}
