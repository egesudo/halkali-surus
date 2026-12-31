// Oyun ici haritanin cizgileri: yollar (sinif, ad, noktalar dm), raylar temel dosyadan okunur.
import { YARIM_X, YARIM_Z, type Nokta } from "../src/ortak/geo";
import type { Kroki } from "../src/ortak/bicim";
import type { Yol } from "./yollar";

function sadelestir(p: Nokta[], e: number): Nokta[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]],
    L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  let en = 0,
    k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const u =
      L < 1e-3
        ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1])
        : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L;
    if (u > en) {
      en = u;
      k = i;
    }
  }
  return en <= e ? [a, b] : [...sadelestir(p.slice(0, k + 1), e).slice(0, -1), ...sadelestir(p.slice(k), e)];
}
export function krokiKur(yollar: Yol[], adlar: string[], gar: { ad?: string; p: [number, number] }[]): Kroki {
  const ic = (q: Nokta) => Math.abs(q[0]) < YARIM_X + 40 && Math.abs(q[1]) < YARIM_Z + 40,
    no = new Map(adlar.map((a, i) => [a, i]));
  return {
    y: yollar
      .filter((y) => y.sinif <= 5 && y.kot >= 0 && y.p.some(ic))
      .sort((a, b) => b.sinif - a.sinif)
      .map((y) => [y.sinif, no.get(y.ad) ?? -1, ...sadelestir(y.p, 1).flatMap((q) => [Math.round(q[0]), Math.round(q[1])])]),
    g: gar.filter((q) => q.ad).map((q) => [q.p[0] / 10, q.p[1] / 10, q.ad!]),
  };
}
