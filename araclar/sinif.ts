// Binanin sinifi ve grubu: etiketten, adindan ve icinde durdugu alandan.
import { alan, icinde, ortalama, sabitRastgele, type Nokta } from "../src/ortak/geo";
import type { BinaTuru } from "../src/ortak/bicim";
import type { Sinif } from "../src/ortak/sinif";
import type { Ham, Oge } from "./oku";

const kucuk = (s?: string) => (s ?? "").toLocaleLowerCase("tr");
const AD: [Sinif, RegExp][] = [
  ["hastane", /hastane|sağlığı|sağlık|poliklini|tıp merkezi/],
  ["universite", /üniversite|fakülte|izü |kampüs|enstitü/],
  ["okul", /okul|lise|kolej|kreş|bakım ?evi|anasınıf|anakol|ilköğretim/],
  ["carsi", /çarşı|avm|outlet|pasaj/],
];
const YAPI: Record<string, Sinif> = {
  hospital: "hastane",
  university: "universite",
  college: "universite",
  school: "okul",
  kindergarten: "okul",
  retail: "carsi",
};
const YER: Record<string, Sinif> = {
  hospital: "hastane",
  clinic: "hastane",
  doctors: "hastane",
  university: "universite",
  college: "universite",
  school: "okul",
  kindergarten: "okul",
  childcare: "okul",
};
const TOPLU = /toki|toplu konut|blok|kısım|etap|emlak|kooperatif|konutbirlik|oyak|tky/;

export interface Cevre {
  /** Icinde durdugu okul, universite, hastane alani. */ kurum?: Sinif;
  /** Icinde durdugu yerlesim alani. */ yerlesim?: { ad: string; m2: number };
}
export function sinifBul(b: Oge, tur: BinaTuru, kat: number, m2: number, c: Cevre): Sinif {
  const e = b.etiket,
    ad = kucuk(e.name);
  if (tur === "cami") return "cami";
  if (tur === "sanayi") return "sanayi";
  if (tur === "kamu") {
    const s = YAPI[e.building] ?? YER[e.amenity] ?? AD.find(([, r]) => r.test(ad))?.[0] ?? c.kurum;
    return s ?? (e.building === "commercial" && kat <= 4 ? "carsi" : "isMerkezi");
  }
  if ((kat <= 2 && m2 < 260) || (e.building === "house" && kat <= 3)) return "tekKat";
  if (c.yerlesim) {
    if (TOPLU.test(kucuk(c.yerlesim.ad))) return "topluKonut";
    if (c.yerlesim.ad || kat >= 7) return "site";
  }
  const r = sabitRastgele(b.kimlik, 211);
  if (kat >= 9) return r < 0.5 ? "site" : "topluKonut";
  return r < 0.22 + (kat >= 6 ? 0.22 : 0) + (m2 > 300 ? 0.14 : 0) + (e.building === "apartments" ? 0.1 : 0)
    ? "yeniApartman"
    : "eskiApartman";
}

const KURUM: Record<string, Sinif> = {
  school: "okul",
  kindergarten: "okul",
  university: "universite",
  college: "universite",
  hospital: "hastane",
};
/** Binanin cevresini ve grubunu bulan islev. Adsiz ve cok buyuk yerlesim alani mahalledir, grup sayilmaz. */
export function cevreKur(h: Ham): (p: Nokta) => Cevre & { grup?: number } {
  const l = h.alanlar
    .filter((a) => a.etiket.landuse === "residential" || KURUM[a.etiket.amenity])
    .map((a) => ({ a, m2: Math.abs(alan(a.p)), o: ortalama(a.p), kurum: KURUM[a.etiket.amenity] as Sinif | undefined }))
    .filter((q) => q.kurum || q.a.etiket.name || q.m2 < 80_000)
    .map((q, i) => ({ ...q, no: i + 1, r: Math.max(...q.a.p.map((v) => Math.hypot(v[0] - q.o[0], v[1] - q.o[1]))) }))
    .sort((a, b) => a.m2 - b.m2);
  return (p) => {
    const ic = l.filter((q) => Math.hypot(p[0] - q.o[0], p[1] - q.o[1]) <= q.r && icinde(p, q.a.p)),
      y = ic.find((q) => !q.kurum);
    return {
      kurum: ic.find((q) => q.kurum)?.kurum,
      ...(y && { yerlesim: { ad: y.a.etiket.name ?? "", m2: y.m2 } }),
      ...(ic[0] && { grup: ic[0].no }),
    };
  };
}
