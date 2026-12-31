// Araclarin gectigi yer: serit ve donus hatlarinin cevresi. Sokak esyasi buraya konmaz.
import { donusHatti, seritHatti, type Hat, type TrafikAgi } from "../trafik/serit";

/** Yarim otobus ve pay. */
const YARIM = 1.3,
  H = 4,
  ARA = 0.7;
/** Noktanin r cevresinden arac gecer mi. */
export type Koridor = (x: number, z: number, r: number) => boolean;
export function koridorKur(ag: Pick<TrafikAgi, "s" | "k">): Koridor {
  const iz = new Map<string, number[]>(),
    p = { x: 0, y: 0, z: 0 },
    ekle = (h: Hat) => {
      for (let u = 0; u < h.boy; u += ARA) {
        h.yer(u, p);
        // Yerden kopuk serit, altindaki esyayi ilgilendirmez
        if (Math.abs(p.y) > 1.2) continue;
        const k = `${Math.floor(p.x / H)},${Math.floor(p.z / H)}`,
          l = iz.get(k);
        if (l) l.push(p.x, p.z);
        else iz.set(k, [p.x, p.z]);
      }
    },
    h = ag.s.map(seritHatti);
  h.forEach(ekle);
  ag.k.forEach((k, i) => k.b.forEach(([a, b], j) => ekle(donusHatti(h[a], h[b], j, i))));
  return (x, z, r) => {
    const m = (r + YARIM) ** 2,
      a = Math.floor((x - r - YARIM) / H),
      b = Math.floor((x + r + YARIM) / H),
      c = Math.floor((z - r - YARIM) / H),
      d = Math.floor((z + r + YARIM) / H);
    for (let u = a; u <= b; u++)
      for (let v = c; v <= d; v++) {
        const l = iz.get(`${u},${v}`);
        if (l) for (let i = 0; i < l.length; i += 2) if ((l[i] - x) ** 2 + (l[i + 1] - z) ** 2 < m) return true;
      }
    return false;
  };
}
