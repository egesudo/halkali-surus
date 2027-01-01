// Kamu yapisinin adi: haritada alana ya da binaya yazili ad, girisine levha olacak tek binaya baglanir.
import { alan, icinde, ortalama, type Nokta } from "../src/ortak/geo";
import type { Sinif } from "../src/ortak/sinif";
import type { Ham } from "./oku";

const TUR = [
  "school",
  "kindergarten",
  "hospital",
  "clinic",
  "university",
  "library",
  "townhall",
  "police",
  "fire_station",
  "post_office",
  "courthouse",
  "community_centre",
  "place_of_worship",
  "social_facility",
];
/** Zincir okul ve hastaneler: adlari tescilli markadir, tabelaya yazilmaz. */
const MARKA =
  /koleji?\b|acıbadem|medipol|medicana|memorial|florence|international|clinic|\bted\b|okyanus|doğa|bahçeşehir|espressolab|su deposu|fidelik/i;
/** Levhaya yazilacak ad; marka ise undefined. */
export function kamuAdi(ad?: string): string | undefined {
  const s = ad?.replace(/\s+/g, " ").trim();
  return !s || s.length < 4 || s.length > 90 || MARKA.test(s.toLocaleLowerCase("tr")) ? undefined : s;
}

interface Aday {
  kimlik: number;
  p: Nokta[];
  tur: string;
  sinif: Sinif;
}
/** Bina kimligi -> ad. Ayni ad iki binaya yazilmaz. */
export function kamuAdlari(h: Pick<Ham, "alanlar" | "binalar" | "noktalar">, binalar: Aday[]): Map<number, string> {
  const s = new Map<number, string>(),
    verildi = new Set<string>(),
    l = binalar.map((b) => ({ b, o: ortalama(b.p), a: Math.abs(alan(b.p)) })),
    ver = (k: number, ad: string) => {
      if (s.has(k) || verildi.has(ad)) return;
      s.set(k, ad);
      verildi.add(ad);
    },
    var_ = new Map(binalar.map((b) => [b.kimlik, b]));
  // Binanin kendi adi en saglamidir
  for (const q of h.binalar) {
    const b = var_.get(q.kimlik),
      ad = kamuAdi(q.etiket.name);
    if (
      b &&
      ad &&
      (b.tur === "cami" || (b.tur === "kamu" && !["carsi", "isMerkezi"].includes(b.sinif)) || TUR.includes(q.etiket.amenity))
    )
      ver(q.kimlik, ad);
  }
  // Alan adi: icindeki en buyuk uygun bina
  for (const q of h.alanlar) {
    const ad = kamuAdi(q.etiket.name);
    if (!ad || !TUR.includes(q.etiket.amenity) || verildi.has(ad)) continue;
    const ic = l.filter((x) => !s.has(x.b.kimlik) && x.b.tur !== "konut" && icinde(x.o, q.p)).sort((a, b) => b.a - a.a)[0];
    if (ic) ver(ic.b.kimlik, ad);
  }
  // Nokta olarak isaretli kurum: icinde durdugu kamu binasi
  for (const q of h.noktalar) {
    const ad = kamuAdi(q.etiket.name);
    if (!ad || !TUR.includes(q.etiket.amenity)) continue;
    const ic = l.find((x) => (x.b.tur === "kamu" || x.b.tur === "cami") && icinde(q.p[0], x.b.p));
    if (ic) ver(ic.b.kimlik, ad);
  }
  return s;
}
