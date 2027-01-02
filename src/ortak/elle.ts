// Fotograftan olculup elle modellenen kosenin (1. Karadut Sokagi - Arifbey Caddesi) yerel ekseni: s sokak boyunca kuzeye, e doguya; metre.
import type { Nokta } from "./geo";
import { meydanda } from "./meydan";

/** Kavsagin ortasi ve sokagin yonu, oyun koordinatinda. */
export const KOSE: Nokta = [1350.9, -945.6],
  SOKAK: Nokta = [0.447, -0.8945],
  DOGU: Nokta = [0.8945, 0.447];
/** Yerel (s, e) noktasinin oyundaki yeri. */
export const koseden = (s: number, e: number): Nokta => [
  KOSE[0] + SOKAK[0] * s + DOGU[0] * e,
  KOSE[1] + SOKAK[1] * s + DOGU[1] * e,
];
/** Oyundaki noktanin yerel (s, e) karsiligi. */
export const koseye = ([x, z]: Nokta): Nokta => {
  const [a, b] = [x - KOSE[0], z - KOSE[1]];
  return [a * SOKAK[0] + b * SOKAK[1], a * DOGU[0] + b * DOGU[1]];
};
/** Elle modellenen binalarin harita kimlikleri. */
export const ELLE = {
  can: 1177566516,
  sok: 1911872102232,
  kule: 1969468485299,
  sari: 516535387,
  beyaz: 1828621160189,
} as const;
/** 1. Karadut Sokagi: guneye tek yon, araclar yalniz bati kaldirimina park eder. */
export const KARADUT_YOL = 87725551;
/** Bati kaldirimina yanasmis tasitlar: [s, tur (arac/park.ts PARK_TURLERI), renk 0..1, plaka]. */
export const PARK_EDEN: readonly [number, number, number, number][] = [
  [20.6, 0, 0.02, 41],
  [27.4, 2, 0.02, 63],
  [34.4, 0, 0.3, 17],
  [43.4, 1, 0.02, 88],
  [49.6, 1, 0.45, 5],
  [55.8, 0, 0.3, 102],
];
/** Kavsakta rastgele esya konmayan alan: (s, e) araligi. */
export const ELLE_ALAN = { s0: -46, s1: 74, e0: -31, e1: 31 } as const;
export const elleAlanda = (q: Nokta, pay = 0) => {
  if (meydanda(q)) return true;
  const [s, e] = koseye(q);
  return s > ELLE_ALAN.s0 - pay && s < ELLE_ALAN.s1 + pay && e > ELLE_ALAN.e0 - pay && e < ELLE_ALAN.e1 + pay;
};
