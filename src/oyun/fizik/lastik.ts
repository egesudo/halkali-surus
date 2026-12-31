const TEPE_ORAN = 0.1,
  TEPE_ACI = 0.13,
  C = 1.3,
  B = Math.tan(Math.PI / 2 / C),
  ANMA_YUKU = 3300;
/** Sade Pacejka egrisi ve surtunme cemberi. Donus: boyuna ve yanal kuvvet (N). */
export function lastikKuvveti(
  yuk: number,
  kaymaAcisi: number,
  kaymaOrani: number,
  tutunma: number,
): [boyuna: number, yanal: number] {
  if (yuk <= 0) return [0, 0];
  const x = kaymaOrani / TEPE_ORAN,
    y = Math.tan(Math.max(-1.4, Math.min(1.4, kaymaAcisi))) / TEPE_ACI,
    s = Math.hypot(x, y);
  if (s < 1e-9) return [0, 0];
  const mu = tutunma * Math.max(0.6, Math.min(1, 1 - 0.07 * (yuk / ANMA_YUKU - 1))),
    f = yuk * mu * Math.sin(C * Math.atan(B * s));
  return [(f * x) / s, (-f * y) / s];
}
/** Kayma sifirken boyuna sertlik (N / birim kayma); teker donusunun kararli cozumu icin. */
export const boyunaSertlik = (yuk: number, tutunma: number) => (yuk * tutunma * C * B) / TEPE_ORAN;
/** Lastik yana ancak yuvarlandikca gerilir (gevseme boyu, m). */
const GEVSEME = 0.45;
export const kaymaGecikmesi = (once: number, hedef: number, hiz: number, dt: number) =>
  once + (hedef - once) * (1 - Math.exp((-Math.max(3, Math.abs(hiz)) * dt) / GEVSEME));
