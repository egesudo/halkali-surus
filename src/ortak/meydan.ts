// Fotograftan elle modellenen ikinci yer: Halkali Caddesi'nin Camlik kosesinden okula kadar olan bolumu. Noktalar oyun koordinatinda (x dogu, z guney), metre.
import { icinde, type Nokta } from "./geo";

/** Elle modellenen binalarin kimlikleri; kafe haritada yok, veri/meydan.json ekler. */
export const MEYDAN = {
  cami: 4726719,
  mavi: 587281657,
  fit: 1946383286058,
  santiye: 1787706576316,
  okul: 1567488230,
  okulEk: 500254549,
  kafe: 910000000001,
} as const;
export type MeydanAdi = keyof typeof MEYDAN;
/** Rastgele esya konmayan alan: santiye perdesinden karsidaki cephelere. */
export const MEYDAN_ALAN: Nokta[] = [
  [783, -990],
  [786, -973],
  [823.5, -890],
  [850.5, -794],
  [851, -784],
  [847, -774],
  [838, -765],
  [832, -762.5],
  [838, -744],
  [862, -748],
  [886, -758],
  [886, -774],
  [890, -790],
  [887, -800],
  [888.5, -807.4],
  [875, -828.7],
  [884, -833],
  [877.5, -852],
  [895, -858.5],
  [896.5, -893],
  [906, -893.5],
  [897, -901.3],
  [871.7, -911.3],
  [876, -924],
  [862, -927],
  [855, -919],
  [840.5, -934.8],
  [831.2, -945.4],
  [810.2, -978.3],
  [805.2, -986.5],
  [800, -995],
];
export const meydanda = (q: Nokta) => q[0] > 783 && q[0] < 906 && q[1] > -995 && q[1] < -744 && icinde(q, MEYDAN_ALAN);
/** Metro santiyesinin caddeye bakan perdesi, guneyden kuzeye. */
export const PERDE: Nokta[] = [
  [833.5, -761.9],
  [837.2, -763.5],
  [841.3, -766.3],
  [845.2, -769.7],
  [848.2, -774],
  [850.7, -778.6],
  [852.1, -783.5],
  [852.3, -788.8],
  [851.5, -794.1],
  [824.5, -890.2],
  [818.7, -903.2],
];
/** Perdenin kuzeyindeki yesil sac cit. */
export const SAC_CIT: Nokta[] = [
  [818.7, -903.2],
  [812.4, -917.3],
];
/** Ana yolun ekseni (OSM 1020769887, 1072934614, 860664061, 1072934615), guneyden kuzeye; eni 10,5 m. */
export const CADDE: Nokta[] = [
  [860.2, -780.3],
  [859.7, -787.5],
  [856.4, -817.9],
  [831.2, -894.5],
  [824.3, -920.6],
  [818.1, -936.1],
  [800.7, -969.6],
];
/** Camiyle ofisin onundeki cep yolu (OSM 1026442007); eni 4 m. */
export const CEP: Nokta[] = [
  [856.4, -817.9],
  [858.2, -824.3],
  [858.9, -829.1],
  [859.5, -834.5],
  [859.3, -838.9],
  [857.9, -844.4],
  [852.6, -862.1],
  [849.4, -873.5],
  [845.8, -885],
  [840.8, -900.2],
  [832.7, -914.8],
  [824.3, -920.6],
];
