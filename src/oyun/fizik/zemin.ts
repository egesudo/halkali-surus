// Tekerin altindaki yuzey: tutus carpani ve yuvarlanma direnci.
export interface Zemin {
  /** Kuru asfalta gore tutus. */ tutus: number;
  /** Yuvarlanma direnci katsayisi. */ direnc: number;
}
/** Zemin sinifi: 0 kaplama ve tas, 1 asfalt, 2 cim ve toprak. */
export type ZeminSinifi = 0 | 1 | 2;
const KURU = [0.93, 1, 0.58],
  ISLAK = [0.66, 0.72, 0.42],
  /** Yolda yer yer ezilmis kar; cimde tutmus kar. */ KAR = [0.44, 0.47, 0.34],
  BUZ = [0.2, 0.22, 0.3],
  DIRENC = [0.015, 0.012, 0.075],
  /** Ayni adimda dort teker ayri zemine basar; nesneler yeniden kullanilir. */
  HAVUZ: Zemin[] = [0, 1, 2].map(() => ({ tutus: 1, direnc: 0.012 }));
export const ASFALT: Zemin = { tutus: 1, direnc: 0.012 };
export function zeminTutusu(sinif: ZeminSinifi, islak: number, kar = 0, buz = 0): Zemin {
  const z = HAVUZ[sinif];
  z.tutus = KURU[sinif] + (ISLAK[sinif] - KURU[sinif]) * islak;
  z.tutus += (Math.min(z.tutus, KAR[sinif]) - z.tutus) * kar;
  z.tutus += (BUZ[sinif] - z.tutus) * 0.75 * buz;
  z.direnc = DIRENC[sinif] + 0.014 * kar;
  return z;
}
