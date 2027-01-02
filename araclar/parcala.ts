import {
  duz,
  parcaAdi,
  type AlanTuru,
  type SahaTuru,
  type Kavsak,
  type NoktaTuru,
  type Parca,
  type Temel,
  type YolParcasi,
} from "../src/ortak/bicim";
import { ortalama, uzaklik, sinirda, type Nokta } from "../src/ortak/geo";
import { sinifNo } from "../src/ortak/sinif";
import type { Bina } from "./binalar";
import { kutuda, yayaAlani, type Ham } from "./oku";
import { SURULEBILIR, type Yol } from "./yollar";

const dm = (v: number) => Math.round(v * 10);
/** Arac yolu santimetreye kadar yazilir: desimetrede egri zikzak cizer. */
const ince = (v: number) => Math.round(v * 100) / 10;
const dmN = (p: Nokta): [number, number] => [dm(p[0]), dm(p[1])];

export function alanTuru(t: Record<string, string>): AlanTuru | undefined {
  if (t.place === "square" || yayaAlani(t)) return "meydan";
  if (t.natural === "water" || t.leisure === "swimming_pool") return "su";
  if (["pitch", "track"].includes(t.leisure)) return "saha";
  if (
    ["park", "garden", "playground", "fitness_station"].includes(t.leisure) ||
    ["grass", "forest", "meadow", "farmland", "greenfield"].includes(t.landuse) ||
    ["wood", "scrub", "grassland"].includes(t.natural)
  )
    return "yesil";
  if (t.amenity === "parking" && !["underground", "multi-storey"].includes(t.parking)) return "otopark";
  if (t.landuse === "construction") return "toprak";
  if (t.railway === "platform") return "peron";
}

/** Agaclik alan: 2, sik servi ve cam dikili, zemini toprak park; 1, oteki agacliklar. */
export function ormanTuru(t: Record<string, string>): 1 | 2 | undefined {
  if (t.landuse !== "forest" && t.natural !== "wood") return;
  return /çamlık/i.test(t.name ?? "") ? 2 : 1;
}

/** Oyun aletleri, pota, kale gibi donatimi olan alanin turu. */
export function sahaTuru(t: Record<string, string>): SahaTuru | undefined {
  if (t.leisure === "playground") return "oyun";
  if (t.leisure === "park") return "park";
  if (t.leisure === "fitness_station") return "spor";
  if (t.leisure !== "pitch") return;
  const s = t.sport ?? "";
  return s.startsWith("basketball")
    ? "basket"
    : s.startsWith("soccer")
      ? "futbol"
      : s === "tennis"
        ? "tenis"
        : s.endsWith("volleyball")
          ? "voleybol"
          : undefined;
}
/** Ozel bir alani olmayan yerin zemini: okul, carsi ve sanayi beton; site ve kampus bahce. */
export function avluTuru(t: Record<string, string>, m2: number): { t: "sert" | "bakimli"; cit: boolean } | undefined {
  if (t.building) return;
  if (["school", "kindergarten"].includes(t.amenity)) return { t: "sert", cit: true };
  if (["commercial", "retail", "industrial", "garages"].includes(t.landuse)) return { t: "sert", cit: false };
  if (["university", "college", "hospital"].includes(t.amenity)) return { t: "bakimli", cit: true };
  if (["religious", "recreation_ground", "cemetery"].includes(t.landuse)) return { t: "bakimli", cit: t.landuse === "cemetery" };
  if (t.leisure === "sports_centre") return { t: "sert", cit: false };
  if (t.landuse === "residential" && (t.name || m2 < 80_000)) return { t: "bakimli", cit: !!t.name && m2 < 150_000 };
}

function noktaTuru(t: Record<string, string>): NoktaTuru | undefined {
  if (t.natural === "tree") return "agac";
  if (t.highway === "traffic_signals") return "isik";
  if (t.highway === "bus_stop") return "durak";
  if (t.highway === "crossing") return "gecit";
  if (t.railway === "station") return "gar";
}

export function parcala(binalar: Bina[], yollar: Yol[], h: Ham): { temel: Temel; parcalar: Map<string, Parca> } {
  const P = new Map<string, Parca>();
  const al = (p: Nokta) => {
    const a = parcaAdi(p[0], p[1]);
    if (!P.has(a)) P.set(a, { b: [], y: [], d: [], n: [] });
    return P.get(a)!;
  };
  const adlar: string[] = [],
    adNo = new Map<string, number>();
  const ad = (s: string) => {
    if (!adNo.has(s)) {
      adNo.set(s, adlar.length);
      adlar.push(s);
    }
    return adNo.get(s)!;
  };

  for (const b of binalar)
    al(ortalama(b.p)).b.push({
      i: b.kimlik,
      t: b.tur,
      p: duz(b.p),
      ...(b.delik.length && { d: b.delik.map(duz) }),
      ...(b.taban && { a: dm(b.taban) }),
      h: dm(b.h),
      ...(b.dukkan && { s: b.yerler.map((y) => y.tur) }),
      ...(b.dukkan && b.yerler.some((y) => y.ad) && { ad: b.yerler.map((y) => y.ad ?? (0 as const)) }),
      ...(b.ad && { kad: b.ad }),
      c: sinifNo(b.sinif),
      ...(b.grup && { g: b.grup }),
      ...(b.gercek && { k: b.gozlem ? (0 as const) : (1 as const) }),
    });

  const bariyer: Temel["bariyer"] = [];
  const dugum = new Map<number, { p: Nokta; y: number; n: number; r: number; s: number }>();
  for (const y of yollar) {
    const orta = (i: number): Nokta => [(y.p[i][0] + y.p[i + 1][0]) / 2, (y.p[i][1] + y.p[i + 1][1]) / 2];
    let m = 0;
    for (let i = 0; i < y.p.length - 1;) {
      const kenarParca = parcaAdi(...orta(i));
      let j = i + 1;
      while (j < y.p.length - 1 && parcaAdi(...orta(j)) === kenarParca) j++;
      const p = y.p.slice(i, j + 1),
        kot = y.y.slice(i, j + 1);
      if (p.some((q) => sinirda(q, 50))) {
        const k: YolParcasi = {
          i: y.kimlik,
          s: y.sinif,
          g: dm(y.g),
          k: y.kot,
          t: y.tekYon ? 1 : 0,
          n: y.serit,
          ...(y.ad && { ad: ad(y.ad) }),
          p: y.sinif <= SURULEBILIR ? p.flatMap((q) => [ince(q[0]), ince(q[1])]) : duz(p),
          ...(y.tas && { z: 1 as const }),
          ...(kot.some(Boolean) && { y: kot.map(dm) }),
          ...(i > 0 && { once: dmN(y.p[i - 1]) }),
          ...(j < y.p.length - 1 && { sonra: dmN(y.p[j + 1]) }),
          m0: Math.round(m * 100) / 100,
        };
        al(orta(i)).y.push(k);
      }
      for (let k = i; k < j; k++) m += uzaklik(y.p[k], y.p[k + 1]);
      i = j;
    }
    if (y.sinif > SURULEBILIR) continue;
    y.dugum.forEach((d, i) => {
      const e = dugum.get(d) ?? { p: y.p[i], y: y.y[i], n: 0, r: 0, s: 9 };
      e.n += i > 0 && i < y.p.length - 1 ? 2 : 1;
      e.r = Math.max(e.r, y.g / 2);
      e.s = Math.min(e.s, y.sinif);
      dugum.set(d, e);
      const o = y.p[i - 1],
        s = y.p[i];
      if (i && kutuda(o) !== kutuda(s)) {
        // Kutu kenarini gectigi nokta, ikiye bolerek.
        let [ic, dis] = kutuda(o) ? [o, s] : [s, o];
        const aci = Math.atan2(dis[1] - ic[1], dis[0] - ic[0]);
        for (let t = 0; t < 30; t++) {
          const c: Nokta = [(ic[0] + dis[0]) / 2, (ic[1] + dis[1]) / 2];
          if (kutuda(c)) ic = c;
          else dis = c;
        }
        bariyer.push([dm(ic[0]), dm(ic[1]), Math.round(aci * 1000) / 1000]);
      }
    });
  }
  for (const e of dugum.values())
    if (e.n > 2 && kutuda(e.p)) al(e.p).d.push({ p: dmN(e.p), y: dm(e.y), r: dm(e.r), s: e.s, n: e.n } satisfies Kavsak);
  for (const n of h.noktalar) {
    const t = noktaTuru(n.etiket);
    if (t && kutuda(n.p[0]))
      al(n.p[0]).n.push({ t, p: dmN(n.p[0]), ...((t === "gar" || t === "durak") && n.etiket.name && { ad: n.etiket.name }) });
  }

  const parcalar = new Map([...P].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  const temel: Temel = {
    surum: 1,
    parcalar: [...parcalar.keys()],
    adlar,
    alanlar: h.alanlar.flatMap((a) => {
      const t = alanTuru(a.etiket),
        o = sahaTuru(a.etiket),
        orman = ormanTuru(a.etiket);
      return t && !a.etiket.building && a.p.some(kutuda)
        ? [
            {
              t,
              ...(o && { o }),
              ...(orman && { orman }),
              ...(t === "meydan" && yayaAlani(a.etiket) && { yalin: 1 as const }),
              p: duz(a.p),
            },
          ]
        : [];
    }),
    raylar: h.raylar
      .filter((r) => ["rail", "light_rail"].includes(r.etiket.railway) && (r.etiket.tunnel ?? "no") === "no" && r.p.some(kutuda))
      .map((r) => duz(r.p)),
    bariyer,
    sinirlar: h.sinirlar.map((s) => ({ ad: s.etiket.name, p: duz(s.p) })),
    kaba: { x0: 0, z0: 0, adim: 1, en: 2, h: [0, 0, 0, 0] },
  };
  return { temel, parcalar };
}
