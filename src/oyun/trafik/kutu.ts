// Trafigin geometri yardimcilari: komsu seritler, yonlu dikdortgen carpismasi, iz kaymasi.
import type { Hat, TrafikAgi } from "./serit";
import type { Engel, Komsu } from "./tur";

/** Ayni kavsaktan ayni kavsaga yan yana giden seritler. */
export function komsular(ag: TrafikAgi, serit: Hat[]): Komsu[][] {
  const r: Komsu[][] = ag.s.map(() => []),
    g = new Map<string, number[]>(),
    p = { x: 0, y: 0, z: 0 },
    q = { x: 0, y: 0, z: 0 };
  ag.s.forEach((s, i) => {
    const k = `${s.b},${s.u},${s.s}`;
    g.set(k, [...(g.get(k) ?? []), i]);
  });
  for (const l of g.values())
    for (const i of l)
      for (const j of l) {
        const a = serit[i],
          b = serit[j];
        if (i === j || a.boy < 45 || Math.abs(a.boy - b.boy) > 12) continue;
        const o = [0.2, 0.4, 0.6, 0.8].map((t) => {
          a.yer(a.boy * t, p);
          const s = b.izdus(p.x, p.z),
            f = b.yon(s);
          b.yer(s, q);
          const d = (p.x - q.x) * Math.cos(f) - (p.z - q.z) * Math.sin(f);
          return Math.cos(f - a.yon(a.boy * t)) > 0.97 && Math.abs(p.y - q.y) < 1 ? d : 99;
        });
        // Yalniz bitisik ve paralel serit
        if (o.every((d) => Math.abs(d) > 2.4 && Math.abs(d) < 4.4) && Math.max(...o) - Math.min(...o) < 0.6)
          r[i].push({ h: b, o: o[1] });
      }
  return r;
}
/** Noktayi yonunun soluna k kadar kaydirir. */
export function kaydirNokta(p: { x: number; z: number }, yon: number, k: number) {
  p.x += Math.cos(yon) * k;
  p.z -= Math.sin(yon) * k;
}
/** Yol boyunca kaydedilen kaymanin o yerdeki degeri. */
export function izdeki(l: [number, number][], u: number) {
  if (u <= l[0][0]) return 0;
  for (let i = l.length - 1; i > 0; i--) {
    const [a, b] = [l[i - 1], l[i]];
    if (u >= a[0]) return u >= b[0] ? b[1] : a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0] || 1);
  }
  return l[0][1];
}
export function icte(e: Engel, x: number, z: number, pay: number): boolean {
  const s = Math.sin(e.yon),
    c = Math.cos(e.yon),
    dx = x - e.x,
    dz = z - e.z;
  return Math.abs(dx * s + dz * c) < e.boy / 2 + 0.3 && Math.abs(dx * c - dz * s) < e.en / 2 + pay;
}
export interface Kutu {
  x: number;
  z: number;
  yon: number;
  boy: number;
  en: number;
}
/** Bundan cok yukseklik farki baska kattir: kopru ustu ile alti birbirini bekletmez. */
export const KAT = 2.5;
/** Yonlu iki dikdortgen, aralarinda `pay` metreden az kaldiysa carpar. */
export function carpar(a: Kutu, b: Kutu, pay = 0): boolean {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  for (const [p, q] of [
    [a, b],
    [b, a],
  ])
    for (const k of [0, 1]) {
      const y = p.yon + (k * Math.PI) / 2,
        nx = Math.sin(y),
        nz = Math.cos(y),
        f = q.yon - y,
        r = (k ? p.en : p.boy) / 2 + (Math.abs(Math.cos(f)) * q.boy + Math.abs(Math.sin(f)) * q.en) / 2 + pay;
      if (Math.abs(dx * nx + dz * nz) > r) return false;
    }
  return true;
}
