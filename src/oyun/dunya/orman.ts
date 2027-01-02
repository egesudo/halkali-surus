// Agaclik dikimi: Camlik'ta sik servi ve cam, kenarda genis yaprakli agac ve cali; oteki agacliklarda karisik. Yalniz hesap; iscide calisir.
import { noktalar, type AlanKaydi } from "../../ortak/bicim";
import { cizgiye, icinde, sabitRastgele, type Nokta } from "../../ortak/geo";

export type AgacKaydi = [x: number, z: number, olcek: number, aci: number, cins?: number, boy?: number];
/** Agac cinsleri, esya.ts'teki modellerin sirasi. */
export const CINS = { genis: 0, cam: 1, servi: 2, cali: 3 } as const;
/** Dikim araligi, m. */
const ARA = { 1: 8.4, 2: 4.8 } as const;

/** Parca karesine dusen agaclar; `uygun` bina, yol ve dolu yerleri eler (q, bosluk). */
export function ormanPlani(
  alanlar: AlanKaydi[],
  [x0, z0, en]: [number, number, number],
  uygun: (q: Nokta, r: number) => boolean,
): AgacKaydi[] {
  const l: AgacKaydi[] = [];
  for (const a of alanlar) {
    if (!a.orman) continue;
    const p = noktalar(a.p),
      xs = p.map((q) => q[0]),
      zs = p.map((q) => q[1]),
      ara = ARA[a.orman],
      ilk = (v: number) => Math.floor(v / ara);
    for (let i = ilk(Math.max(x0, Math.min(...xs))); i * ara < Math.min(x0 + en, Math.max(...xs)); i++)
      for (let j = ilk(Math.max(z0, Math.min(...zs))); j * ara < Math.min(z0 + en, Math.max(...zs)); j++) {
        const no = i * 7919 + j * 104729,
          r = (t: number) => sabitRastgele(no, t),
          q: Nokta = [(i + 0.15 + r(1) * 0.7) * ara, (j + 0.15 + r(2) * 0.7) * ara];
        if (q[0] < x0 || q[0] >= x0 + en || q[1] < z0 || q[1] >= z0 + en || !icinde(q, p)) continue;
        // Agacsiz acikliklar: banklar ve patikalar oraya sigar
        if (sabitRastgele(Math.floor(q[0] / 21) * 31 + Math.floor(q[1] / 21) * 17, 9) < 0.09) continue;
        const kenar = Math.min(...p.map((k, n) => cizgiye(q, k, p[(n + 1) % p.length]))),
          c = r(3),
          cins =
            a.orman === 2
              ? // Yola bakan yuz: onde tek tuk genis yaprakli, hemen ardinda servi duvari
                kenar < 5
                ? c < 0.3
                  ? CINS.genis
                  : c < 0.42
                    ? CINS.cali
                    : CINS.servi
                : c < (kenar < 14 ? 0.94 : 0.78)
                  ? CINS.servi
                  : c < 0.95
                    ? CINS.cam
                    : CINS.genis
              : c < 0.34
                ? CINS.cam
                : c < 0.44
                  ? CINS.servi
                  : c < 0.58
                    ? CINS.cali
                    : CINS.genis;
        if (!uygun(q, cins === CINS.genis ? 1.9 : 0.9)) continue;
        const b = r(4);
        l.push(
          cins === CINS.servi
            ? [q[0], q[1], 0.92 + b * 0.42, r(5) * 6.28, cins, 0.98 + r(6) * 0.4]
            : cins === CINS.cam
              ? [q[0], q[1], 1.15 + b * 0.5, r(5) * 6.28, cins, 1.25 + r(6) * 0.35]
              : [q[0], q[1], (cins === CINS.cali ? 0.75 : 0.95) + b * 0.6, r(5) * 6.28, cins],
        );
      }
  }
  return l;
}
