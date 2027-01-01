// Aranabilir yerler: harita araci yazar, oyun okur. Yalniz gercek kayitlar girer; kurmaca dukkan adi buraya yazilmaz.
import { TURLER } from "./dukkan";
import { sadeHarf } from "./yer";

/** [ad, tur sirasi (DIZIN_TUR), x, z, OSM nesnesi]. Son alan yalniz kaydi OpenStreetMap'te olanlarda vardir: "node/123". */
export type DizinKaydi = [ad: string, tur: number, x: number, z: number, osm?: string];
const DUKKAN: Record<string, string> = {
  market: "Market",
  bakkal: "Bakkal",
  firin: "Fırın",
  kasap: "Kasap",
  manav: "Manav",
  eczane: "Eczane",
  berber: "Erkek kuaförü",
  kuafor: "Kuaför",
  cay: "Çay ocağı",
  lokanta: "Lokanta",
  doner: "Döner",
  pastane: "Pastane",
  kafe: "Kafe",
  kirtasiye: "Kırtasiye",
  telefon: "Telefoncu",
  tekel: "Büfe",
  petshop: "Evcil hayvan",
  emlak: "Emlakçı",
  terzi: "Terzi",
  giyim: "Giyim",
  nalbur: "Nalbur",
  kuruyemis: "Kuruyemişçi",
  tamir: "Oto tamir",
  yikama: "Oto yıkama",
};
export const KAMU_TUR = [
  "Cami",
  "Okul",
  "Üniversite",
  "Hastane",
  "Kamu binası",
  "Park",
  "Meydan",
  "Otobüs durağı",
  "İstasyon",
  "Spor sahası",
  "Sokak",
  "Sağlık merkezi",
  "Alışveriş merkezi",
  "Kültür merkezi",
  "İşletme",
] as const;
/** Yerin turu, ekranda yazildigi gibi; once dukkan turleri. */
export const DIZIN_TUR: string[] = [...TURLER.map((t) => DUKKAN[t.ad]), ...KAMU_TUR];
export const kamuTur = (t: (typeof KAMU_TUR)[number]) => TURLER.length + KAMU_TUR.indexOf(t);

/** Turkce harf ve buyukluk ayirmadan arar. Once adi oyle baslayan, sonra sozcugu oyle baslayan; esitse yakin olan. */
export function ara(l: DizinKaydi[], metin: string, x: number, z: number, n = 8): DizinKaydi[] {
  const q = sadeHarf(metin).split(" ").filter(Boolean);
  if (!q.length) return [];
  return l
    .flatMap((k) => {
      const s = sadeHarf(k[0]).split(" "),
        t = sadeHarf(DIZIN_TUR[k[1]]).split(" ");
      let p = 0;
      for (const w of q) {
        const i = s.findIndex((v) => v.startsWith(w));
        if (i >= 0) p += i ? 1 : 0;
        else if (t.some((v) => v.startsWith(w))) p += 3;
        // Ek almis soyad: cavusoglu, Cavusogullari
        else if (w.length > 6 && s.some((v) => v.startsWith(w.slice(0, -2)))) p += 2;
        else if (w.length > 2 && s.some((v) => v.includes(w))) p += 5;
        else return [];
      }
      return [{ k, p, u: Math.hypot(k[2] - x, k[3] - z) }];
    })
    .sort((a, b) => a.p - b.p || a.u - b.u)
    .slice(0, n)
    .map((v) => v.k);
}
