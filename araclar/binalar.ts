import { osmTuru } from "../src/ortak/dukkan";
import { alan, icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../src/ortak/geo";
import type { BinaTuru } from "../src/ortak/bicim";
import type { Gozlem } from "./gozlem";
import { kutuda, type Ham, type Oge } from "./oku";

export type { BinaTuru } from "../src/ortak/bicim";
export interface Bina {
  kimlik: number;
  tur: BinaTuru;
  p: Nokta[];
  delik: Nokta[][];
  taban: number;
  h: number;
  gercek: boolean;
  dukkan: boolean;
  /** ortak/dukkan.ts'teki sirasi. */ dukkanTuru?: number;
}
/** ustGecit: altindan yol gecen bina, tabani 4,5 m'ye kalkar. */
export interface Duzeltmeler {
  ustGecit: number[];
  silBina: number[];
  silYol: number[];
  yolGenislik: Record<string, number>;
  /** Yamaca oturan kopru ayagi: dugum -> yerden kot. Tabliye oradan acikliga dogru yukselir. */ ayak: Record<string, number>;
}
export const bosDuzeltme: Duzeltmeler = { ustGecit: [], silBina: [], silYol: [], yolGenislik: {}, ayak: {} };

export const UST_GECIT = 4.5;
const SANAYI = ["warehouse", "industrial", "roof", "garage", "garages", "shed", "service"];
const KONUT = ["apartments", "residential", "house", "detached", "semidetached_house", "terrace", "dormitory"];
const KAMU = [
  ...["school", "kindergarten", "university", "college", "hospital", "commercial", "office", "retail", "train_station"],
  ...["public", "civic", "government"],
];
const KURUM = [
  ...["library", "kindergarten", "school", "university", "college", "hospital", "clinic"],
  ...["townhall", "police", "theatre", "community_centre"],
];
/** Turu yazmayan yapinin boyle bir alanin icindeyse kamu sayildigi alanlar. */
const KURUM_ALANI = ["school", "university", "college", "hospital", "kindergarten"];
const DUKKAN = ["pharmacy", "cafe", "fast_food", "restaurant", "bank"];

export function sayi(v?: string): number | undefined {
  const s = parseFloat((v ?? "").replace(",", "."));
  return Number.isFinite(s) && s > 0 ? s : undefined;
}

const camiMi = (b: Oge) => b.etiket.building === "mosque" || b.etiket.amenity === "place_of_worship";
/** cevre: binanin ortasi sanayi ya da okul, hastane gibi bir kurum alaninda mi. Buyukluge yalniz baska bilgi yoksa bakilir. */
export function binaTuru(b: Oge, m2: number, cevre: { sanayi: boolean; kamu: boolean }): BinaTuru {
  const e = b.etiket;
  if (camiMi(b)) return "cami";
  if (KURUM.includes(e.amenity)) return "kamu";
  if (KONUT.includes(e.building)) return "konut";
  if (KAMU.includes(e.building)) return "kamu";
  if (SANAYI.includes(e.building)) return "sanayi";
  if (e.office || cevre.kamu) return "kamu";
  return m2 > 2500 ? (cevre.sanayi ? "sanayi" : "kamu") : "konut";
}

/** Bina ortasinin yol eksenine uzakligi `u`dan kisa mi. */
const yolaYakin = (m: Nokta, l: Oge[], u: number) =>
  l.some((y) =>
    y.p.some((b, i) => {
      if (!i) return false;
      const a = y.p[i - 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((m[0] - a[0]) * dx + (m[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(m[0] - a[0] - dx * t, m[1] - a[1] - dz * t) < u;
    }),
  );

const enYakin = <T extends { b: Oge }>(n: Nokta, l: T[]): T | undefined => {
  let en: T | undefined,
    d = 9;
  for (const q of l)
    q.b.p.forEach((a, i) => {
      const b = q.b.p[(i + 1) % q.b.p.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((n[0] - a[0]) * dx + (n[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))),
        u = Math.hypot(n[0] - a[0] - dx * t, n[1] - a[1] - dz * t);
      if (u < d) [en, d] = [q, u];
    });
  return en;
};
/** odak: sokaga bakan binalarinin alti dukkan olan carsi bolgeleri. gozlem: yerinde dogrulanan, her seyin onune gecer. */
export function binaKur(h: Ham, d: Duzeltmeler, odak: { p: Nokta; r: number }[] = [], gozlem?: Gozlem): Bina[] {
  const sil = new Set(d.silBina),
    ust = new Set(d.ustGecit);
  const yeralti = (b: Oge) => b.etiket.location === "underground" || parseInt(b.etiket.layer ?? "0", 10) < 0;
  const l = h.binalar
    .filter((b) => !sil.has(b.kimlik) && !yeralti(b))
    .map((b) => ({
      b,
      m: ortalama(b.p),
      a: Math.abs(alan(b.p)),
      g: gozlem?.binalar[b.kimlik],
      kat: gozlem?.binalar[b.kimlik]?.kat ?? sayi(b.etiket["building:levels"]),
      y: gozlem?.binalar[b.kimlik]?.kat ? undefined : sayi(b.etiket.height),
    }))
    .filter((q) => kutuda(q.m));
  const bilinen = l.filter((q) => q.kat);
  const dukkan = h.noktalar.filter((n) => n.etiket.shop || DUKKAN.includes(n.etiket.amenity)).map((n) => n.p[0]);
  // Turu yazan her dukkan icinde durdugu, yoksa 9 metre icindeki en yakin binanindir
  const turu = new Map<number, number>();
  for (const q of l) {
    const t = osmTuru(q.b.etiket);
    if (t !== undefined) turu.set(q.b.kimlik, t);
  }
  for (const n of h.noktalar) {
    const t = osmTuru(n.etiket);
    if (t === undefined) continue;
    const yakin = l.filter((q) => uzaklik(q.m, n.p[0]) < 60),
      b = yakin.find((q) => icinde(n.p[0], q.b.p)) ?? enYakin(n.p[0], yakin);
    if (b && !turu.has(b.b.kimlik)) turu.set(b.b.kimlik, t);
  }
  const cadde = h.yollar.filter((y) => ["secondary", "tertiary"].includes(y.etiket.highway)).flatMap((y) => y.p);
  const carsi = h.yollar.filter(
      (y) => ["primary", "secondary", "tertiary"].includes(y.etiket.highway) || y.etiket.name?.includes("Karadut"),
    ),
    carsida = (q: { m: Nokta; a: number }) =>
      odak.some((o) => uzaklik(o.p, q.m) < o.r) && yolaYakin(q.m, carsi, 15 + Math.sqrt(q.a) / 2);
  const sanayi = h.alanlar.filter((a) => a.etiket.landuse === "industrial"),
    kurum = h.alanlar.filter((a) => KURUM_ALANI.includes(a.etiket.amenity)),
    icindeMi = (l: Oge[], p: Nokta) => l.some((a) => icinde(p, a.p));

  const katTahmin = (q: (typeof l)[number]): number => {
    const t = q.b.etiket.building;
    if (t === "house" || t === "detached") return 2;
    if (t === "kiosk" || SANAYI.includes(t)) return 1.5;
    if (t === "school" || t === "kindergarten") return 4;
    if (camiMi(q.b)) return 3;
    if (q.a < 45) return 1;
    const k = bilinen
      .filter((x) => uzaklik(x.m, q.m) < 150 && x.a / q.a > 0.4 && x.a / q.a < 2.5)
      .map((x) => x.kat!)
      .sort((a, b) => a - b);
    if (k.length >= 3) return k[k.length >> 1];
    if (t === "apartments") return 6 + Math.floor(sabitRastgele(q.b.kimlik) * 4);
    if (q.a > 1500) return 3;
    return 4 + Math.floor(sabitRastgele(q.b.kimlik) * 3);
  };

  return l.map((q) => {
    const t = q.b.etiket.building,
      kat = q.kat ?? katTahmin(q);
    const tur = q.g?.tur ?? binaTuru(q.b, q.a, { sanayi: icindeMi(sanayi, q.m), kamu: icindeMi(kurum, q.m) });
    const taban = ust.has(q.b.kimlik) || t === "roof" || t === "gate" ? UST_GECIT : 0;
    const boy = q.y ?? Math.round((kat * 3 + (kat > 1 ? 0.8 : 0)) * 10) / 10;
    return {
      kimlik: q.b.kimlik,
      tur,
      p: alan(q.b.p) > 0 ? q.b.p : [...q.b.p].reverse(),
      delik: q.b.delik ?? [],
      taban,
      h:
        q.y || !taban
          ? Math.max(boy, taban + (taban ? 0.6 : 0))
          : t === "roof" || t === "gate"
            ? taban + 0.8
            : Math.max(boy, taban + 3),
      gercek: !!(q.kat || q.y),
      dukkan:
        turu.has(q.b.kimlik) ||
        dukkan.some((n) => icinde(n, q.b.p)) ||
        (tur === "konut" && (cadde.some((n) => uzaklik(n, q.m) < 24) || carsida(q))),
      ...(turu.has(q.b.kimlik) && { dukkanTuru: turu.get(q.b.kimlik) }),
    };
  });
}
