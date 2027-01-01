// Uc kaynaktan gelen isletmeleri tek listede birlestirir ve binalara baglar.
import { readFileSync } from "node:fs";
import type { BinaTuru } from "../src/ortak/bicim";
import { osmTuru, TURLER } from "../src/ortak/dukkan";
import { icinde, izdusur, ortalama, uzaklik, type Nokta } from "../src/ortak/geo";
import { KAYNAKLAR, ozAd, sadeHarf, type Kaynak } from "../src/ortak/yer";
import type { Gozlem } from "./gozlem";
import type { Ham } from "./oku";

export interface Yer {
  /** Zincir markada bos. */ ad?: string;
  tur: number;
  p: Nokta;
  kaynak: Kaynak;
  guven: number;
  /** Binasi bilinen yer. */ bina?: number;
  /** OSM nesnesi: node/123. */ osm?: string;
}
const turNo = (ad: string) => TURLER.findIndex((t) => t.ad === ad);
/** Ayni yer sayilan iki kaydin en buyuk uzakligi; duvara uzaklik; bir binadaki en cok tur. */
const AYNI = 40,
  DUVAR = 9,
  EN_COK = 6;

const ZINCIR = (JSON.parse(readFileSync("veri/yer-turleri.json", "utf8")) as { zincir: string[] }).zincir;
/** Zincir markanin adi oyunda yazilmaz: "A101 Merkez", "Migros". */
export const zincirMi = (ad: string) => {
  const s = ` ${sadeHarf(ad)} `;
  // Kisa ad baska sozcukle karisir, yalniz basta aranir; uzun ad her yerde: "Armonipark Popeyes"
  return ZINCIR.some((z) => s.startsWith(` ${z} `) || (z.length > 5 && s.includes(` ${z} `)));
};

export function acikYerler(dosya = "veri/yerler.json"): Yer[] {
  type Kayit = [id: string, ad: string, tur: string, enlem: number, boylam: number, guven: number, kume: string, zincir: number];
  return (JSON.parse(readFileSync(dosya, "utf8")) as { yerler: Kayit[] }).yerler.map(
    ([, ad, tur, enlem, boylam, guven, , zincir]) => ({
      ...(!zincir && !zincirMi(ad) && { ad }),
      tur: turNo(tur),
      p: izdusur(enlem, boylam),
      kaynak: "acik",
      guven,
    }),
  );
}
export function osmYerleri(h: Ham): Yer[] {
  return [...h.noktalar, ...h.binalar].flatMap((o): Yer[] => {
    const tur = osmTuru(o.etiket);
    if (tur === undefined) return [];
    const zincir = o.etiket.brand || o.etiket["brand:wikidata"] || zincirMi(o.etiket.name ?? "");
    return [
      {
        ...(o.etiket.name && !zincir && { ad: o.etiket.name }),
        tur,
        p: o.p.length > 2 ? ortalama(o.p) : o.p[0],
        kaynak: "osm",
        guven: 1,
        ...(o.tip && { osm: `${o.tip}/${o.kimlik}` }),
        ...(o.etiket.building && { bina: o.kimlik }),
      },
    ];
  });
}
export const gozlemYerleri = (g: Gozlem, orta: (bina: number) => Nokta): Yer[] =>
  g.yerler.map((y) => ({ ad: y.ad, tur: turNo(y.tur), p: orta(y.bina), kaynak: "gozlem", guven: 1, bina: y.bina }));

const sira = (a: Yer, b: Yer) => KAYNAKLAR.indexOf(a.kaynak) - KAYNAKLAR.indexOf(b.kaynak) || b.guven - a.guven;
/** Biri oburunun sozcuklerini iceriyorsa ayni ad; ek almis sozcuk de sayilir: Cavusoglu, Cavusogullari. */
function adlarAyni(a: string[], b: string[]) {
  const [k, u] = a.length <= b.length ? [a, b] : [b, a],
    es = (x: string, y: string) => x === y || (Math.min(x.length, y.length) >= 7 && x.slice(0, 7) === y.slice(0, 7));
  return k.every((x) => u.some((y) => es(x, y)));
}
/** Ayni isletmenin farkli kaynaklardaki kayitlarindan en guveniliri kalir. */
export function birlestir(l: Yer[]): Yer[] {
  const kalan: { y: Yer; oz: string[] }[] = [];
  for (const y of [...l].sort(sira)) {
    const oz = ozAd(y.ad ?? ""),
      ayni = kalan.some(
        (q) =>
          q.y.kaynak !== y.kaynak &&
          uzaklik(q.y.p, y.p) < AYNI &&
          (oz.length && q.oz.length ? adlarAyni(oz, q.oz) : q.y.tur === y.tur),
      );
    // Ayni kaynakta yalniz tam ayni ad yinelenmis sayilir
    const yinelenen =
      oz.length > 0 &&
      kalan.some((q) => q.y.kaynak === y.kaynak && uzaklik(q.y.p, y.p) < AYNI && adlarAyni(oz, q.oz) && q.oz.length > 0);
    if (!ayni && !yinelenen) kalan.push({ y, oz });
  }
  return kalan.map((q) => q.y);
}

const duvar = (n: Nokta, p: Nokta[]) => {
  let en = Infinity;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((n[0] - a[0]) * dx + (n[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    en = Math.min(en, Math.hypot(n[0] - a[0] - dx * t, n[1] - a[1] - dz * t));
  });
  return en;
};
/** Her yer icinde durdugu, yoksa 9 metre icindeki en yakin binanindir; daha uzaktaki kayit hangi kapi oldugunu soylemez, kullanilmaz. */
export function yerBagla(yerler: Yer[], binalar: { kimlik: number; p: Nokta[]; tur: BinaTuru }[]): Map<number, Yer[]> {
  const r = new Map<number, Yer[]>(),
    kutu = new Map<string, typeof binalar>(),
    H = 50;
  for (const b of binalar) {
    const xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1]);
    for (let i = Math.floor((Math.min(...xs) - DUVAR) / H); i <= Math.floor((Math.max(...xs) + DUVAR) / H); i++)
      for (let j = Math.floor((Math.min(...zs) - DUVAR) / H); j <= Math.floor((Math.max(...zs) + DUVAR) / H); j++) {
        const k = `${i},${j}`;
        kutu.set(k, [...(kutu.get(k) ?? []), b]);
      }
  }
  const bilinen = new Set(binalar.map((b) => b.kimlik)),
    oto = ["tamir", "yikama"].map(turNo);
  for (const y of [...yerler].sort(sira)) {
    let b = y.bina !== undefined && bilinen.has(y.bina) ? y.bina : undefined;
    if (b === undefined) {
      const yakin = kutu.get(`${Math.floor(y.p[0] / H)},${Math.floor(y.p[1] / H)}`) ?? [],
        en =
          yakin.find((q) => icinde(y.p, q.p)) ??
          yakin
            .map((q) => ({ q, u: duvar(y.p, q.p) }))
            .filter((q) => q.u < DUVAR)
            .sort((a, c) => a.u - c.u)[0]?.q;
      if (!en || en.tur === "cami" || (en.tur === "sanayi" && !oto.includes(y.tur))) continue;
      b = en.kimlik;
    }
    const l = r.get(b) ?? [];
    if (l.length < EN_COK && !l.some((q) => q.tur === y.tur)) r.set(b, [...l, y]);
  }
  return r;
}
