// Zemin olculeri; harita araci ile oyun ayni degerleri kullanir. Metre.
export const BORDUR = 0.15,
  BORDUR_GECIT = 0.02,
  BORDUR_TASI = 0.15,
  RAMPA = 1.3,
  BOMBE = 0.02;
export const HALKA = [0, 1.2, 2.4, 3.6, 4.8];
export const GECIT_BOYU = 3.2;
/** Asfalt disindaki bir noktanin kotu: u bordure uzaklik, ust o noktadaki bordur ustu. */
export const kaldirimKotu = (u: number, ust: number) =>
  u <= BORDUR_TASI ? ust : u >= RAMPA ? BORDUR : ust + ((BORDUR - ust) * (u - BORDUR_TASI)) / (RAMPA - BORDUR_TASI);
/** Yol sinifina gore kaldirim genisligi, m. */
export const KALDIRIM = [3.5, 3, 2.5, 2, 1.8, 0];
