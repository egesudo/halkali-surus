// Secilen mevsimi oyunun butun parcalarina dagitir.
import { OT_MEVSIM } from "../dunya/malzeme";
import { yaprakMevsimi } from "../dunya/tac";
import { mevsimHali, type MevsimHali, type MevsimSecimi } from "../mevsim";
import type { Baglam } from "./baglam";

/** Yaprak ve ot degerleri; agac modeli inmeden once de cagrilir. */
export function mevsimKur(secim: MevsimSecimi): MevsimHali {
  const m = mevsimHali(secim);
  yaprakMevsimi(m);
  OT_MEVSIM.value.set(m.kuru, m.taze, m.otBoy, OT_MEVSIM.value.w);
  return m;
}
export function mevsimSec(b: Baglam, secim: MevsimSecimi) {
  b.mevsim = mevsimKur(secim);
  b.hava.mevsim(b.mevsim);
  b.cevre.esya.mevsim();
}
