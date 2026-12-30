import { kesisim, uzaklik, YARIM_X, YARIM_Z, type Nokta } from "../src/ortak/geo";
import { sayi, type Duzeltmeler } from "./binalar";
import type { Ham } from "./oku";

export interface Yol { kimlik: number; sinif: number; g: number; kot: -1 | 0 | 1; tekYon: boolean; serit: number; ad: string; dugum: number[]; p: Nokta[]; y: number[] }

const GENISLIK: Record<string, number> = { primary: 10.5, secondary: 9, tertiary: 8, residential: 6, unclassified: 6, living_street: 5, service: 4, primary_link: 5, secondary_link: 5, tertiary_link: 5, pedestrian: 4, footway: 2, path: 1.6, steps: 2, cycleway: 2 };
const SINIF: Record<string, number> = { primary: 0, secondary: 1, tertiary: 2, primary_link: 3, secondary_link: 3, tertiary_link: 3, residential: 4, unclassified: 4, living_street: 4, service: 5, pedestrian: 6, footway: 7, path: 7, steps: 7, cycleway: 8 };
/** Bu sinifa kadar olan yollarda arac gider. */
export const SURULEBILIR = 5;
export const ACIKLIK = 4.5;
const KAT = 6, EGIM = 0.08, EGIM_DAR = 0.12;

export function genislik(t: Record<string, string>): number {
  const s = SINIF[t.highway] <= SURULEBILIR ? sayi(t.lanes) : undefined;
  return s ? Math.max(3.5, s * 3.25) : GENISLIK[t.highway];
}

function katman(t: Record<string, string>): number {
  const l = parseInt(t.layer ?? "0", 10) || 0;
  if (t.bridge && t.bridge !== "no") return Math.max(l, 1);
  if (t.tunnel && t.tunnel !== "no" && t.tunnel !== "building_passage") return Math.min(l, -1);
  return 0;
}

export interface Capraz { a: number; b: number; p: Nokta; fark: number; kotFarkli: boolean }
/** Dugum paylasmadan ust uste gecen surulebilir yollar. */
export function caprazlar(yollar: Yol[]): Capraz[] {
  const H = 60, iz = new Map<string, [Yol, number][]>(), s: Capraz[] = [], gor = new Set<string>();
  for (const y of yollar) if (y.sinif <= SURULEBILIR) for (let i = 1; i < y.p.length; i++) {
    const [a, b] = [y.p[i - 1], y.p[i]];
    for (let u = Math.floor(Math.min(a[0], b[0]) / H); u <= Math.floor(Math.max(a[0], b[0]) / H); u++)
      for (let v = Math.floor(Math.min(a[1], b[1]) / H); v <= Math.floor(Math.max(a[1], b[1]) / H); v++) {
        const k = `${u},${v}`, l = iz.get(k) ?? [];
        for (const [o, j] of l) {
          if (o === y && Math.abs(i - j) < 2) continue;
          const c = o.p[j - 1], d = o.p[j], q = kesisim(a, b, c, d), ad = `${y.kimlik}/${i}/${o.kimlik}/${j}`;
          if (!q || gor.has(ad)) continue;
          gor.add(ad);
          const ya = y.y[i - 1] + ((y.y[i] - y.y[i - 1]) * uzaklik(a, q)) / uzaklik(a, b), yb = o.y[j - 1] + ((o.y[j] - o.y[j - 1]) * uzaklik(c, q)) / uzaklik(c, d);
          s.push({ a: y.kimlik, b: o.kimlik, p: q, fark: Math.abs(ya - yb), kotFarkli: y.kot !== o.kot });
        }
        l.push([y, i]); iz.set(k, l);
      }
  }
  return s;
}

export function yolKur(h: Ham, d: Duzeltmeler): Yol[] {
  const yakin = (p: Nokta[]) => p.some((q) => Math.abs(q[0]) <= YARIM_X && Math.abs(q[1]) <= YARIM_Z);
  const yollar: Yol[] = h.yollar.filter((o) => o.etiket.highway in SINIF && !d.silYol.includes(o.kimlik) && o.etiket.area !== "yes" && yakin(o.p)).map((o) => {
    const t = o.etiket, sinif = SINIF[t.highway], g = d.yolGenislik[o.kimlik] ?? genislik(t);
    return { kimlik: o.kimlik, sinif, g, kot: Math.sign(katman(t)) as -1 | 0 | 1, tekYon: t.oneway === "yes" || t.junction === "roundabout", serit: Math.max(1, Math.round(g / 3.25)), ad: t.name ?? "", dugum: o.dugum, p: o.p, y: [] };
  });
  const etiket = new Map(h.yollar.map((o) => [o.kimlik, o.etiket]));
  const komsu = new Map<number, [number, number][]>(), sabit = new Map<number, number>();
  const ekle = (a: number, b: number, u: number) => { if (!komsu.has(a)) komsu.set(a, []); komsu.get(a)!.push([b, u]); };
  for (const y of yollar) if (y.sinif <= SURULEBILIR) {
    for (let i = 1; i < y.p.length; i++) { const u = uzaklik(y.p[i - 1], y.p[i]); ekle(y.dugum[i - 1], y.dugum[i], u); ekle(y.dugum[i], y.dugum[i - 1], u); }
    const k = katman(etiket.get(y.kimlik)!) * KAT;
    if (k) for (const i of y.dugum) if (Math.abs(k) > Math.abs(sabit.get(i) ?? 0)) sabit.set(i, k);
  }
  // Kopru ve tunel uclarindan yol agi boyunca sabit egimle inen kot.
  const yay = (isaret: number, egim: number) => {
    const s = new Map<number, number>(), q = new Map([...sabit].filter(([, k]) => k * isaret > 0).map(([i, k]) => [i, Math.abs(k)]));
    while (q.size) {
      let i = 0, b = -1;
      for (const [a, k] of q) if (k > b) { b = k; i = a; }
      q.delete(i); s.set(i, b);
      for (const [j, u] of komsu.get(i) ?? []) { const k = b - u * egim; if (k > 0 && !s.has(j) && k > (q.get(j) ?? 0)) q.set(j, k); }
    }
    return s;
  };
  const kotla = (egim: number) => {
    const U = yay(1, egim), A = yay(-1, egim), kot = (i: number) => sabit.get(i) ?? (U.get(i) ?? 0) - (A.get(i) ?? 0);
    for (const y of yollar) y.y = y.sinif <= SURULEBILIR ? y.dugum.map(kot) : y.p.map(() => y.kot * KAT);
  };
  kotla(EGIM);
  if (caprazlar(yollar).some((c) => c.kotFarkli && c.fark < ACIKLIK)) kotla(EGIM_DAR);
  return yollar;
}
