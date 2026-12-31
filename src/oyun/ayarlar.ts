// Kullanicinin secimleri; yalniz bu cihazda saklanir.
import type { Basamak } from "./kalite";
export interface Ayar {
  kalite: "oto" | Basamak;
  /** 0..1 */ ses: number;
  /** Son saat; yoksa sabah. */ saat?: number;
  akis: boolean;
}
export const ILK_AYAR: Ayar = { kalite: "oto", ses: 0.8, akis: true };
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
