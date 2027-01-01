// Yayalarin ugradigi yerler: dukkan ve apartman kapilari, otobus duraklari.
import { BODRUM_H, type BinaPlani } from "../dunya/plan";
import type { UgrakYeri } from "./yuruyus";

/** Esigi yerle bir olan kapilar; merdivenli girise yuruyen yaya cikamaz. */
const ESIK = 0.3;
export function kapilar(planlar: BinaPlani[], yukseklik: (x: number, z: number) => number): UgrakYeri[] {
  const l: UgrakYeri[] = [];
  for (const b of planlar)
    for (const c of b.cepheler) {
      let n = 0;
      for (const q of c.acikliklar) {
        // Iki vitrin bir dukkandir: kapi ilkinde
        if (q.t !== "giris" && !(q.t === "vitrin" && n++ % 2 === 0)) continue;
        const x = (q.x0 + q.x1) / 2,
          yer = (o: number) => [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o],
          on = yer(0.62),
          ic = yer(-c.iceri - 0.45);
        if (Math.abs(yukseklik(on[0], on[1]) - (b.kot0 + (q.t === "giris" ? q.y0 : q.kat * BODRUM_H))) > ESIK) continue;
        l.push({ tur: "kapi", x: on[0], z: on[1], ix: ic[0], iz: ic[1], yon: 0 });
      }
    }
  return l;
}
/** Her durakta uc kisilik yer: camin onunde, yola donuk. */
export const duraklar = (l: { x: number; z: number; aci: number }[]): UgrakYeri[] =>
  l.flatMap(({ x, z, aci }) =>
    [-1.15, 0.1, 1.2].map((o, i) => {
      const c = Math.cos(aci),
        s = Math.sin(aci),
        yer = (u: number, v: number) => [x + c * u + s * v, z - s * u + c * v],
        ic = yer(o, 0.06 + (i % 2) * 0.12),
        on = yer(o, 0.62);
      return { tur: "durak", x: on[0], z: on[1], ix: ic[0], iz: ic[1], yon: aci + (i - 1) * 0.35 } satisfies UgrakYeri;
    }),
  );
