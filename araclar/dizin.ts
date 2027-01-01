// Arama ve yer tanima dizini: gercek adli dukkanlar, kurumlar, parklar, duraklar, sokaklar.
import { readFileSync } from "node:fs";
import { alan, icinde, izdusur, ortalama, uzaklik, type Nokta } from "../src/ortak/geo";
import { kamuTur, type DizinKaydi } from "../src/ortak/dizin";
import type { Temel, Kroki } from "../src/ortak/bicim";
import { osmTuru } from "../src/ortak/dukkan";
import { sadeHarf } from "../src/ortak/yer";
import type { Bina } from "./binalar";
import { kamuAdi } from "./kamu";
import { kutuda, yayaAlani, type Ham } from "./oku";
import { alanTuru } from "./parcala";
import { zincirMi } from "./yerler";
import type { Yol } from "./yollar";

const SINIF_TUR: Record<string, Parameters<typeof kamuTur>[0]> = {
  cami: "Cami",
  okul: "Okul",
  universite: "Üniversite",
  hastane: "Hastane",
};
/** Haritada kapi ya da danisma olarak yazilmis ad ile ulke capinda marka yer adi sayilmaz. */
const YER_DEGIL = /^(danışma|\d+\. giriş|apartament)$|[iİ]ddaa|mng kargo|elite world/i;
/** Alan sozcukleri cok genel olan kayitlar arama listesini kirletir. */
const GENEL = /^(park|cami|otopark|bina|blok|bahçe|oyun parkı|çocuk parkı|spor sahası)$/i;

export const durakGar = (l: { t: string; ad?: string; p: [number, number] }[]) =>
  l
    .filter((q) => q.t === "durak" || q.t === "gar")
    .map((q) => ({ ad: q.ad, gar: q.t === "gar", p: [q.p[0] / 10, q.p[1] / 10] as Nokta }));
/** Binaya dukkan olarak baglanmayan OSM yerinin turu; varilacak yer degilse bos. */
function osmYerTuru(e: Record<string, string>): number | undefined {
  const d = osmTuru(e);
  if (d !== undefined) return d;
  if (["clinic", "doctors", "dentist"].includes(e.amenity) || (e.healthcare && e.amenity !== "pharmacy"))
    return kamuTur("Sağlık merkezi");
  if (e.shop === "mall") return kamuTur("Alışveriş merkezi");
  if (["theatre", "cinema", "arts_centre", "community_centre", "library"].includes(e.amenity)) return kamuTur("Kültür merkezi");
  if (["stadium", "sports_centre", "fitness_centre", "miniature_golf", "swimming_pool"].includes(e.leisure))
    return kamuTur("Spor sahası");
  if (["townhall", "police", "post_office", "courthouse"].includes(e.amenity) || e.office === "government")
    return kamuTur("Kamu binası");
  if (
    e.shop ||
    e.craft ||
    e.office ||
    e.tourism ||
    ["food_court", "driving_school", "veterinary", "childcare"].includes(e.amenity)
  )
    return kamuTur("İşletme");
}
/** Yolun onundeki duvarin ortasi, bir adim disarisi: oyuncu oraya gider. Adi olan sokak one gecer. */
function onYuz(p: Nokta[], yollar: Yol[]): Nokta {
  const m = ortalama(p),
    R = Math.max(...p.map((q) => uzaklik(q, m))) + 40,
    // Kose sirasi saga mi sola mi donuyor
    yon = p.reduce((t, q, i) => t + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0) > 0 ? 1 : -1;
  let en = Infinity,
    r = m;
  for (const y of yollar) {
    if (y.sinif > 5) continue;
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]];
      if (Math.min(a[0], b[0]) > m[0] + R || Math.max(a[0], b[0]) < m[0] - R) continue;
      if (Math.min(a[1], b[1]) > m[1] + R || Math.max(a[1], b[1]) < m[1] - R) continue;
      const L = uzaklik(a, b) || 1,
        dx = (b[0] - a[0]) / L,
        dz = (b[1] - a[1]) / L;
      p.forEach((q, k) => {
        const w = p[(k + 1) % p.length],
          l = uzaklik(q, w);
        if (l < 3) return;
        const o: Nokta = [(q[0] + w[0]) / 2, (q[1] + w[1]) / 2],
          n: Nokta = [((w[1] - q[1]) / l) * yon, (-(w[0] - q[0]) / l) * yon],
          t = Math.max(0, Math.min(L, (o[0] - a[0]) * dx + (o[1] - a[1]) * dz)),
          v: Nokta = [a[0] + dx * t - o[0], a[1] + dz * t - o[1]],
          u = Math.hypot(v[0], v[1]) || 1;
        // Duvar yola bakmali
        if ((v[0] * n[0] + v[1] * n[1]) / u < 0.6) return;
        const puan = u - y.g / 2 - (y.ad ? 5 : 0) - Math.min(4, l / 5);
        if (puan < en) [en, r] = [puan, [o[0] + n[0] * 1.6, o[1] + n[1] * 1.6]];
      });
    }
  }
  return r;
}
export function dizinKur(
  h: Ham,
  binalar: Bina[],
  yollar: Yol[],
  duraklar: { ad?: string; p: Nokta; gar?: boolean }[],
  kroki: Kroki,
  temel: Pick<Temel, "adlar">,
): DizinKaydi[] {
  const l: DizinKaydi[] = [],
    koy = (ad: string, t: number, p: Nokta, ayni = 60, osm?: string) => {
      if (!kutuda(p) || l.some((k) => k[0] === ad && Math.hypot(k[2] - p[0], k[3] - p[1]) < ayni)) return;
      const k: DizinKaydi = [ad, t, Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
      if (osm) k.push(osm);
      l.push(k);
    };
  const tip = new Map(h.binalar.map((b) => [b.kimlik, b.tip])),
    durakKim = h.noktalar.filter(
      (n) => n.etiket.name && (n.etiket.highway === "bus_stop" || n.etiket.public_transport || n.etiket.railway),
    );
  for (const b of binalar) {
    if (!b.ad && !b.yerler.some((y) => y.ad)) continue;
    const on = onYuz(b.p, yollar);
    if (b.ad)
      koy(b.ad, kamuTur(SINIF_TUR[b.sinif] ?? "Kamu binası"), on, 60, tip.get(b.kimlik) && `${tip.get(b.kimlik)}/${b.kimlik}`);
    for (const y of b.yerler) if (y.ad) koy(y.ad, y.tur, on, 60, y.osm);
  }
  // Haritada adi olup yukarida yeri bulunmayanlar: icinde durdugu binanin onu, yoksa isaretlendigi yer
  for (const o of [...h.noktalar, ...h.binalar, ...h.alanlar]) {
    const ad = o.etiket.name,
      t = osmYerTuru(o.etiket);
    if (
      !ad ||
      !kamuAdi(ad) ||
      YER_DEGIL.test(ad) ||
      t === undefined ||
      !o.tip ||
      o.etiket.brand ||
      o.etiket["brand:wikidata"] ||
      zincirMi(ad)
    )
      continue;
    const m = o.p.length > 2 ? ortalama(o.p) : o.p[0];
    if (l.some((k) => sadeHarf(k[0]) === sadeHarf(ad) && Math.hypot(k[2] - m[0], k[3] - m[1]) < 150)) continue;
    const b = binalar.find((q) => q.kimlik === o.kimlik || icinde(m, q.p));
    koy(ad, t, b ? onYuz(b.p, yollar) : m, 60, `${o.tip}/${o.kimlik}`);
  }
  for (const a of h.alanlar) {
    const ad = kamuAdi(a.etiket.name),
      t = alanTuru(a.etiket);
    if (!ad || GENEL.test(ad) || (t !== "yesil" && t !== "meydan" && t !== "saha") || Math.abs(alan(a.p)) < 150) continue;
    if (
      !["park", "garden", "playground", "pitch"].includes(a.etiket.leisure) &&
      a.etiket.place !== "square" &&
      !yayaAlani(a.etiket)
    )
      continue;
    koy(
      ad,
      kamuTur(t === "saha" ? "Spor sahası" : t === "meydan" ? "Meydan" : "Park"),
      ortalama(a.p),
      200,
      `${a.tip}/${a.kimlik}`,
    );
  }
  const odak = JSON.parse(readFileSync("veri/odak.json", "utf8")) as { alanlar: { ad: string; enlem: number; boylam: number }[] };
  for (const o of odak.alanlar) if (/meydan/i.test(o.ad)) koy(o.ad, kamuTur("Meydan"), izdusur(o.enlem, o.boylam));
  for (const d of duraklar) {
    if (!d.ad) continue;
    const n = durakKim.find((q) => uzaklik(q.p[0], d.p) < 1);
    koy(d.ad, kamuTur(d.gar ? "İstasyon" : "Otobüs durağı"), d.p, 120, n && `node/${n.kimlik}`);
  }
  // Her sokak bir kez: en uzun parcasinin ortasi
  const en = new Map<number, [number, Nokta]>();
  for (const y of kroki.y) {
    if (y[1] < 0) continue;
    for (let i = 4; i < y.length; i += 2) {
      const a: Nokta = [y[i - 2], y[i - 1]],
        b: Nokta = [y[i], y[i + 1]],
        u = uzaklik(a, b),
        o: Nokta = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (kutuda(o) && u > (en.get(y[1])?.[0] ?? 0)) en.set(y[1], [u, o]);
    }
  }
  for (const [i, [, o]] of en) if (temel.adlar[i]) koy(temel.adlar[i], kamuTur("Sokak"), o);
  return l;
}
