// Yayanin isi: kisi turu, saat ve gune gore nereye gider, hangi kapidan cikar, sokakta ne kadar gorunur. Yalniz hesap.
import type { YayaTuru } from "./ag";

export type Rol = "ogrenci" | "calisan" | "yasli" | "esnaf" | "cocuklu";
/** Ugranan yerin cinsi. */
export type Cins =
  "ev" | "okul" | "is" | "saglik" | "cami" | "kahve" | "lokanta" | "firin" | "market" | "dukkan" | "park" | "durak";
type Pay = Partial<Record<Cins, number>>;

/** Dukkan turunun adi (ortak/dukkan.ts) -> cins. */
export const DUKKAN_CINSI: Record<string, Cins> = {
  market: "market",
  bakkal: "market",
  manav: "market",
  kasap: "market",
  kuruyemis: "market",
  tekel: "market",
  firin: "firin",
  pastane: "firin",
  cay: "kahve",
  kafe: "kahve",
  lokanta: "lokanta",
  doner: "lokanta",
  eczane: "saglik",
};
/** Kapali dukkana girilmez: cins -> [acilis, kapanis]. */
const ACIK: Partial<Record<Cins, [number, number]>> = {
  okul: [7.5, 17],
  is: [7, 20],
  kahve: [7, 24],
  lokanta: [10, 23.5],
  firin: [6, 22.5],
  market: [7.5, 23],
  dukkan: [9, 20.5],
  park: [7, 22],
};
export const acikMi = (c: Cins, saat: number) => {
  const a = ACIK[c];
  return !a || (saat >= a[0] && saat < a[1]);
};
const arada = (s: number, a: number, b: number) => s >= a && s < b;
/** Gun 0 pazar, 6 cumartesi. */
export const haftaSonu = (gun: number) => gun % 7 === 0 || gun % 7 === 6;
/** Okula giris ve okuldan cikis kalabaligi. */
export const okulGirisi = (saat: number, gun: number) => !haftaSonu(gun) && arada(saat, 7.8, 8.9);
export const okulCikisi = (saat: number, gun: number) => !haftaSonu(gun) && arada(saat, 14.8, 16);
export const cumaVakti = (saat: number, gun: number) => gun % 7 === 5 && arada(saat, 12.3, 14);

/** Kalabaliktaki sirasina ve bedenine gore sabit kisi turu. */
export function rolu(i: number, tur: YayaTuru, cocukla: boolean): Rol {
  if (tur === "cocuk") return "ogrenci";
  if (cocukla) return "cocuklu";
  if (tur === "yasli") return "yasli";
  return i % 10 === 1 || i % 10 === 5 ? "esnaf" : "calisan";
}

function paylar(rol: Rol, s: number, gun: number): Pay {
  const son = haftaSonu(gun),
    p: Pay = { park: 0.4, dukkan: 0.6, market: 0.6 };
  if (rol === "ogrenci") {
    if (okulGirisi(s, gun)) return { okul: 9, firin: 0.6 };
    if (okulCikisi(s, gun)) return { ev: 3, park: 2, firin: 1.4, durak: 1.2, market: 0.8 };
    if (!son && arada(s, 8.9, 14.8)) return { okul: 3, park: 0.3 };
    return { park: 3, firin: 1, market: 0.7, ev: s > 19 ? 4 : 0.8 };
  }
  if (cumaVakti(s, gun) && rol !== "cocuklu") return { cami: rol === "yasli" ? 9 : 4, lokanta: 1 };
  if (rol === "yasli") {
    if (arada(s, 5, 7)) return { cami: 3, firin: 3, park: 1 };
    if (s > 21) return { ev: 4 };
    return {
      kahve: 2.6,
      park: 3,
      cami: arada(s, 12.5, 14) || arada(s, 16, 20) ? 1.6 : 0.5,
      market: 0.8,
      firin: 0.6,
      saglik: 0.7,
      ev: 0.6,
    };
  }
  if (rol === "esnaf") {
    if (arada(s, 7, 10)) return { dukkan: 4, market: 3, firin: 1 };
    if (s > 20) return { ev: 4, durak: 1 };
    return { dukkan: 2.4, market: 2, kahve: 1.4, lokanta: arada(s, 12, 14) ? 3 : 0.4, is: 0.6 };
  }
  if (rol === "cocuklu") {
    if (okulGirisi(s, gun) || okulCikisi(s, gun)) return { okul: 4, ev: 1, firin: 1 };
    if (s > 20.5) return { ev: 4 };
    return { park: 3, market: 2, firin: 1, dukkan: 1.2, saglik: 0.5, ev: 0.6 };
  }
  // Calisan
  if (!son) {
    if (arada(s, 6, 9.5)) return { durak: 5, is: 3, firin: 1.6 };
    if (arada(s, 12, 14)) return { lokanta: 5, kahve: 1, market: 0.6, is: 1 };
    if (arada(s, 17, 20.5)) return { ev: 4, market: 2.2, firin: 1.8, durak: 1, dukkan: 0.6 };
    if (arada(s, 9.5, 17)) return { is: 2, durak: 1, kahve: 1, dukkan: 0.8, saglik: 0.5 };
  } else Object.assign(p, { park: 1.6, kahve: 1.5, dukkan: 2, market: 1.5, lokanta: 1, firin: 0.8, durak: 0.8, ev: 0.5 });
  if (s > 20.5 || s < 6) return { ev: 4, kahve: 1, durak: 0.8 };
  return p;
}
/** Cins sirasina gore agirlikli secim; kapali yere gidilmez, bos kalirsa gezinir. */
export function niyetSec(rol: Rol, saat: number, gun: number, r: number): Cins | undefined {
  const l = (Object.entries(paylar(rol, saat, gun)) as [Cins, number][]).filter(([c, v]) => v > 0 && acikMi(c, saat));
  let t = r * l.reduce((a, q) => a + q[1], 0);
  return l.find((q) => (t -= q[1]) < 0)?.[0] ?? l.at(-1)?.[0];
}
/** Bu saatte bu cins kapidan cikanlarin payi: sabah evden, ogleden sonra okuldan. */
export function kaynakPayi(c: Cins, rol: Rol, saat: number, gun: number): number {
  if (!acikMi(c, saat) && c !== "okul") return 0;
  if (c === "okul") return okulCikisi(saat, gun) && (rol === "ogrenci" || rol === "cocuklu") ? 12 : 0;
  if (c === "ev") return arada(saat, 5.5, 10) ? 4 : saat > 21 || saat < 5.5 ? 0.6 : 1.4;
  if (c === "is") return arada(saat, 17, 19.5) ? 4 : 0.5;
  return 1;
}
/** Kisi turunun bu saatte sokakta gorunme payi, 0..1. */
export function rolPayi(rol: Rol, saat: number, gun: number): number {
  if (rol === "ogrenci" || rol === "cocuklu") {
    if (arada(saat, 7.3, 9) || okulCikisi(saat, gun)) return 1;
    if (saat < 7.3 || saat > 21.5) return 0;
    return haftaSonu(gun) || saat > 16 ? 0.9 : 0.45;
  }
  if (rol === "yasli") return saat < 5 || saat > 22.5 ? 0.05 : arada(saat, 9, 19) ? 1 : 0.6;
  if (rol === "esnaf") return saat < 6 || saat > 22.5 ? 0.15 : 0.85;
  return saat < 5.5 ? 0.35 : 0.9;
}
