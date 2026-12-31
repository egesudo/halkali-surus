// Araci ya da yayayi yola koyarken dogru yer ve dogru kat (kopru ustu / alti).
import type { SeritKaydi } from "./trafik/serit";

export interface SeritNoktasi {
  x: number;
  y: number;
  z: number;
  yon: number;
}
/** En yakin serit noktasi. y: yalniz bu kattakiler; yon: ters serit 6 m uzak sayilir; bos: dolu yer atlanir. */
export function seritBul(
  l: SeritKaydi[],
  x: number,
  z: number,
  { y, yon, bos }: { y?: number; yon?: number; bos?: (x: number, z: number) => boolean } = {},
): SeritNoktasi | undefined {
  let en = Infinity,
    r: SeritNoktasi | undefined;
  for (const h of l)
    for (let i = 2; i < h.p.length; i += 2) {
      const ax = h.p[i - 2] / 10,
        az = h.p[i - 1] / 10,
        dx = h.p[i] / 10 - ax,
        dz = h.p[i + 1] / 10 - az,
        L2 = dx * dx + dz * dz;
      if (L2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)),
        X = ax + dx * t,
        Z = az + dz * t;
      let u = Math.hypot(X - x, Z - z);
      if (u >= en) continue;
      const a = (h.y?.[i / 2 - 1] ?? 0) / 10,
        Y = a + ((h.y?.[i / 2] ?? 0) / 10 - a) * t,
        Q = Math.atan2(dx, dz);
      if (y !== undefined && Math.abs(Y - y) > 1.6) continue;
      if (yon !== undefined && Math.cos(Q - yon) < 0) u += 6;
      if (u >= en || (bos && !bos(X, Z))) continue;
      en = u;
      r = { x: X, y: Y, z: Z, yon: Q };
    }
  return r;
}
/** Yaya icin seridin yaninda ayni katta bos yer: once sag kaldirim. Yer yoksa seridin kendisi. */
export function yanYer(
  q: SeritNoktasi,
  kot: (x: number, z: number, ust?: number) => number,
  bos: (x: number, z: number, y: number) => boolean,
): { x: number; y: number; z: number } {
  for (const u of [3.4, 4.4, 5.4, 2.6, -3.4, -5, -6.4, 1.8, -1.8, 0]) {
    const x = q.x - Math.cos(q.yon) * u,
      z = q.z + Math.sin(q.yon) * u,
      y = kot(x, z, q.y + 1);
    if (Math.abs(y - q.y) < 0.7 && bos(x, z, y)) return { x, y, z };
  }
  return { x: q.x, y: kot(q.x, q.z, q.y + 1), z: q.z };
}
