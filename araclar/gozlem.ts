// Yerinde dogrulanan bilgiler: veri/gozlem.json. Yanlis tur ya da biciminde hata acikca soylenir, sessizce atlanmaz.
import { readFileSync } from "node:fs";
import type { BinaTuru } from "../src/ortak/bicim";
import { TURLER } from "../src/ortak/dukkan";

export interface BinaGozlemi {
  kat?: number;
  tur?: BinaTuru;
  /** Cephe rengi, #rrggbb. */ renk?: string;
  not?: string;
}
export interface Gozlem {
  /** OSM kimligi -> yerinde dogrulanan degerler. */
  binalar: Record<string, BinaGozlemi>;
  yerler: { ad: string; tur: string; bina: number; adres?: string }[];
  /** Elle modellenecek yapilar. */
  simgeler: { ad: string; osm: number }[];
}
const BINA: BinaTuru[] = ["konut", "cami", "sanayi", "kamu"];

export function gozlemCoz(g: Gozlem): Gozlem {
  const hata = (s: string): never => {
    throw new Error(`gozlem.json: ${s}`);
  };
  for (const [k, b] of Object.entries(g.binalar)) {
    if (b.kat !== undefined && !(Number.isInteger(b.kat) && b.kat > 0 && b.kat < 60)) hata(`${k} binasinin kati ${b.kat}`);
    if (b.tur && !BINA.includes(b.tur)) hata(`${k} binasinin turu ${b.tur}`);
    if (b.renk && !/^#[0-9a-f]{6}$/i.test(b.renk)) hata(`${k} binasinin rengi ${b.renk}`);
  }
  for (const y of g.yerler) if (!TURLER.some((t) => t.ad === y.tur)) hata(`${y.ad} turu ${y.tur}`);
  return g;
}
export const gozlemOku = (dosya = "veri/gozlem.json") => gozlemCoz(JSON.parse(readFileSync(dosya, "utf8")) as Gozlem);

/** Gozlemde gecen her bina haritada bulunmali: kimlik yanlissa bilgi kaybolur. */
export function gozlemDenetle(g: Gozlem, kimlikler: Set<number>) {
  const yok = [...Object.keys(g.binalar).map(Number), ...g.yerler.map((y) => y.bina), ...g.simgeler.map((s) => s.osm)].filter(
    (k) => !kimlikler.has(k),
  );
  if (yok.length) throw new Error(`gozlem.json: haritada olmayan bina ${yok.join(", ")}`);
}
