// Kullanicinin secimleri; yalniz bu cihazda saklanir.
import { HAVA_ADLARI, type HavaSecimi } from "./hava";
import { MEVSIM_ADLARI, mevsimHali, type MevsimSecimi } from "./mevsim";
import type { Basamak } from "./goruntu/kalite";
export interface Ayar {
  kalite: "oto" | Basamak;
  /** 0..1 */ ses: number;
  /** Son saat; yoksa sabah. */ saat?: number;
  akis: boolean;
  hava: HavaSecimi;
  mevsim: MevsimSecimi;
  /** ABS, cekis ve savrulma onleyici. */ yardim: boolean;
  vites: "oto" | "elle";
  /** Trafik ve yaya kalabaligi. */ yogunluk: Yogunluk;
  /** Kare hizi ve ekran karti yazisi. */ gosterge: boolean;
  /** Iceriden bakarken calisan dikiz aynalari. */ ayna: boolean;
}
export type Yogunluk = "sakin" | "normal" | "yogun";
export const YOGUNLUK: Record<Yogunluk, { ad: string; k: number }> = {
  sakin: { ad: "Sakin", k: 0.5 },
  normal: { ad: "Normal", k: 1 },
  yogun: { ad: "Yoğun", k: 1.45 },
};
export const ILK_AYAR: Ayar = {
  kalite: "oto",
  ses: 0.8,
  akis: true,
  hava: "oto",
  mevsim: "oto",
  yardim: true,
  vites: "oto",
  yogunluk: "normal",
  gosterge: false,
  ayna: true,
};
/** Kar yalniz kisin yagar: karli hava secilince mevsim kisa gecer, baska mevsim secilince hava otomatige doner. */
export function havaMevsim(a: Pick<Ayar, "hava" | "mevsim">, y: Partial<Ayar>, bugun?: Date): Partial<Ayar> {
  const s = { ...a, ...y };
  if (s.hava !== "karli" || mevsimHali(s.mevsim, bugun).kar > 0) return y;
  return y.mevsim ? { ...y, hava: "oto" } : { ...y, mevsim: "kis" };
}
const YER = "halkali-ayar";
/** Bozuk ya da eksik kayit ilk degerlere doner. */
export function ayarCoz(m: string | null): Ayar {
  try {
    const v = JSON.parse(m ?? "{}") as Partial<Ayar>,
      s = (x: unknown, a: number, b: number) => (typeof x === "number" && x >= a && x <= b ? x : undefined);
    return {
      kalite: ["oto", "yuksek", "orta", "dusuk"].includes(v?.kalite as string) ? v.kalite! : ILK_AYAR.kalite,
      ses: s(v?.ses, 0, 1) ?? ILK_AYAR.ses,
      saat: s(v?.saat, 0, 24),
      akis: typeof v?.akis === "boolean" ? v.akis : true,
      hava: typeof v?.hava === "string" && Object.hasOwn(HAVA_ADLARI, v.hava) ? v.hava : "oto",
      mevsim: typeof v?.mevsim === "string" && Object.hasOwn(MEVSIM_ADLARI, v.mevsim) ? v.mevsim : "oto",
      yardim: v?.yardim !== false,
      vites: v?.vites === "elle" ? "elle" : "oto",
      yogunluk: typeof v?.yogunluk === "string" && Object.hasOwn(YOGUNLUK, v.yogunluk) ? v.yogunluk : "normal",
      gosterge: v?.gosterge === true,
      ayna: v?.ayna !== false,
    };
  } catch {
    return { ...ILK_AYAR };
  }
}
// Gizli pencerede ya da kapali depoda kayit atlanir, oyun surer.
export const ayarOku = (): Ayar => {
  try {
    return ayarCoz(localStorage.getItem(YER));
  } catch {
    return { ...ILK_AYAR };
  }
};
export const ayarYaz = (a: Ayar) => {
  try {
    localStorage.setItem(YER, JSON.stringify(a));
  } catch {}
};
