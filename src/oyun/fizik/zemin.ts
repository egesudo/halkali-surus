// Tekerin altindaki yuzey: tutus carpani ve yuvarlanma direnci.
export interface Zemin {
  /** Kuru asfalta gore tutus. */ tutus: number;
  /** Yuvarlanma direnci katsayisi. */ direnc: number;
}
/** Zemin sinifi: 0 kaplama ve tas, 1 asfalt, 2 cim ve toprak. */
export type ZeminSinifi = 0 | 1 | 2;
const KURU = [0.93, 1, 0.58],
  ISLAK = [0.66, 0.72, 0.42],
  DIRENC = [0.015, 0.012, 0.075],
  /** Ayni adimda dort teker ayri zemine basar; nesneler yeniden kullanilir. */
  HAVUZ: Zemin[] = [0, 1, 2].map(() => ({ tutus: 1, direnc: 0.012 }));
export const ASFALT: Zemin = { tutus: 1, direnc: 0.012 };
export function zeminTutusu(sinif: ZeminSinifi, islak: number): Zemin {
  const z = HAVUZ[sinif];
  z.tutus = KURU[sinif] + (ISLAK[sinif] - KURU[sinif]) * islak;
  z.direnc = DIRENC[sinif];
  return z;
}
