// Araclarin gectigi yer: serit ve donus hatlarinin cevresi. Sokak esyasi buraya konmaz.
import type { Parca } from "../../ortak/bicim";
import { donusHatti, seritHatti, type Hat, type TrafikAgi } from "../trafik/serit";

/** Yarim otobus ve pay. */
const YARIM = 1.3,
  /** Donen uzun aracin burnu seridin disina suzulur. */ DONUS = 0.7,
  H = 4,
  ARA = 0.7;
/** Noktanin r cevresinden arac gecer mi; h: esyanin boyu, ustunden gecen koprudeki serit de sayilir. */
export type Koridor = (x: number, z: number, r: number, h?: number) => boolean;
export function koridorKur(ag: Pick<TrafikAgi, "s" | "k">): Koridor {
  const iz = new Map<string, number[]>(),
    p = { x: 0, y: 0, z: 0 },
    ekle = (h: Hat, ek: number) => {
      for (let u = 0; u < h.boy; u += ARA) {
        h.yer(u, p);
        // Alttan gecen yol usttekini ilgilendirmez
        if (p.y < -1.2) continue;
        const y = p.y > 1.2 ? p.y : 0;
        const k = `${Math.floor(p.x / H)},${Math.floor(p.z / H)}`,
          l = iz.get(k);
        if (l) l.push(p.x, p.z, ek, y);
        else iz.set(k, [p.x, p.z, ek, y]);
      }
    },
    h = ag.s.map(seritHatti);
  h.forEach((q) => ekle(q, 0));
  ag.k.forEach((k, i) => k.b.forEach(([a, b], j) => ekle(donusHatti(h[a], h[b], j, i), DONUS)));
  return (x, z, r, boy = 0) => {
    const m = r + YARIM,
      en = m + DONUS,
      a = Math.floor((x - en) / H),
      b = Math.floor((x + en) / H),
      c = Math.floor((z - en) / H),
      d = Math.floor((z + en) / H);
    for (let u = a; u <= b; u++)
      for (let v = c; v <= d; v++) {
        const l = iz.get(`${u},${v}`);
        if (l)
          for (let i = 0; i < l.length; i += 4)
            if (l[i + 3] <= boy && (l[i] - x) ** 2 + (l[i + 1] - z) ** 2 < (m + l[i + 2]) ** 2) return true;
      }
    return false;
  };
}
/** Yaya gecidinin iki basi: kaldirima cikan yer esyayla kapanmaz. */
export function gecitBaslari(parcalar: Pick<Parca, "c">[]): Koridor {
  const l = parcalar
    .flatMap((p) => p.c ?? [])
    .map((c) => [c.p[0] / 100, c.p[1] / 100, c.g / 200 + 2.1, Math.sin(c.a), Math.cos(c.a)]);
  return (x, z, r) =>
    l.some(([X, Z, g, s, k]) => {
      const a = x - X,
        b = z - Z;
      return Math.abs(b * k - a * s) < g + r && Math.abs(a * k + b * s) < 0.75 + r;
    });
}
