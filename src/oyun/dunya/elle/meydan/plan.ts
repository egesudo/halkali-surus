// Meydan hattinin binalarinin oturma kotu, yuksekligi ve kapilari. Cizim: binalar.ts, cami.ts.
import type { Nokta } from "../../../../ortak/geo";
import { MEYDAN, type MeydanAdi } from "../../../../ortak/meydan";
import type { EllePlani } from "../plan";

interface Olcu {
  /** Zeminin okundugu yer ya da dogrudan kot; pay, m. */ kot: [x: number, z: number, pay: number] | number;
  kat: number;
  zeminH: number;
  h: number;
  /** Kapi: cephenin baslangic kosesi (disaridan bakinca sol), cephe boyunca m. */ kapi?: [kose: Nokta, m0: number, m1: number];
}
export const MEYDAN_OLCU: Record<MeydanAdi, Olcu> = {
  cami: { kot: 108.85, kat: 2, zeminH: 6.4, h: 13.6 },
  mavi: { kot: [894.6, -866.4, 0.12], kat: 5, zeminH: 4.1, h: 19.3, kapi: [[897.5, -893.7], 27.05, 29.5] },
  fit: { kot: [884, -905.2, 0.15], kat: 4, zeminH: 4.5, h: 15.5, kapi: [[872, -911.5], 1, 4] },
  santiye: { kot: [844, -783.8, 0.15], kat: 3, zeminH: 2.8, h: 9.6, kapi: [[838, -784.2], 6.25, 7.15] },
  okul: { kot: [873, -958, 0.3], kat: 4, zeminH: 3.45, h: 14.3, kapi: [[862.2, -964.1], 10.4, 12.8] },
  okulEk: { kot: [853.5, -943.5, 0.3], kat: 4, zeminH: 3.35, h: 13.7 },
  kafe: { kot: [871.3, -842.9, 0.08], kat: 1, zeminH: 3.5, h: 3.62, kapi: [[870, -849.5], 5.9, 7.1] },
};
const ADLAR = new Map<number, MeydanAdi>(Object.entries(MEYDAN).map(([k, v]) => [v, k as MeydanAdi]));
export const meydanAdi = (kimlik: number) => ADLAR.get(kimlik);
export function meydanPlani(kimlik: number, arazi: (x: number, z: number) => number): EllePlani | undefined {
  const ad = meydanAdi(kimlik);
  if (!ad) return;
  const { kot, kapi, ...o } = MEYDAN_OLCU[ad];
  return {
    ...o,
    kot0: typeof kot === "number" ? kot : arazi(kot[0], kot[1]) + kot[2],
    dukkan: false,
    iceri: () => 0,
    acikliklar: (_d, _L, a) =>
      kapi && Math.hypot(a[0] - kapi[0][0], a[1] - kapi[0][1]) < 0.6
        ? [{ t: "giris", x0: kapi[1], x1: kapi[2], y0: 0, y1: 2.4, kat: 0 }]
        : [],
  };
}
