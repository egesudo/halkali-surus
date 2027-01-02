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
  /** Ayni adimda her teker kendi degerini alir; nesneler yeniden kullanilir. */
  HAVUZ: Zemin[] = Array.from({ length: 8 }, () => ({ tutus: 1, direnc: 0.012 }));
export const ASFALT: Zemin = { tutus: 1, direnc: 0.012 };
/** ezilme: tekerin bastigi yerdeki kar izi, 0..1. teker: kacinci teker; donen nesne o tekerin bir sonraki sorusuna kadar gecerlidir. */
export function zeminTutusu(sinif: ZeminSinifi, islak: number, kar = 0, buz = 0, ezilme = 0, teker = 0): Zemin {
  const z = HAVUZ[teker % HAVUZ.length];
  // Iz karin icinden asfalta iner; gece donunca asil buz orasidir, dokunulmamis kar tekeri biraz tutar
  buz *= 0.75 + kar * (0.15 * ezilme - 0.32 * (1 - ezilme));
  const derin = kar * (1 - 0.8 * ezilme);
  kar *= 1 - 0.6 * ezilme;
  z.tutus = KURU[sinif] + (ISLAK[sinif] - KURU[sinif]) * islak;
  z.tutus += (Math.min(z.tutus, KAR[sinif]) - z.tutus) * kar;
  z.tutus += (BUZ[sinif] - z.tutus) * buz;
  z.direnc = DIRENC[sinif] + 0.014 * derin;
  return z;
}
