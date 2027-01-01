import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { halkaKur } from "./halka";
import { icinde, izdusur, kendiniKeser, sinirda, type Nokta } from "../src/ortak/geo";

export interface Oge {
  kimlik: number;
  /** OSM nesnesinin turu; acik veriden eklenen binada yoktur. */ tip?: "node" | "way" | "relation";
  etiket: Record<string, string>;
  dugum: number[];
  p: Nokta[];
  delik?: Nokta[][];
}
export interface Ham {
  binalar: Oge[];
  yollar: Oge[];
  raylar: Oge[];
  alanlar: Oge[];
  noktalar: Oge[];
  sinirlar: Oge[];
  atlanan: Record<string, number>;
}

type Etiket = Record<string, string>;
interface HamOge {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: { type: string; ref: number; role: string }[];
  tags?: Etiket;
}

export const kutuda = (p: Nokta) => sinirda(p);

/** Alan olarak cizilmis yaya meydani. */
export const yayaAlani = (t: Etiket) => t.highway === "pedestrian" && (t.area === "yes" || t.type === "multipolygon");
/** Yer altindaki metro peronu yuzeye cizilmez. */
const yeralti = (t: Etiket) => t.location === "underground" || parseInt(t.layer ?? "0", 10) < 0;
const alanMi = (t: Etiket) =>
  !yeralti(t) &&
  (yayaAlani(t) ||
    !!t.leisure ||
    !!t.landuse ||
    !!t.natural ||
    (!!t.amenity && t.amenity !== "bench") ||
    t.railway === "platform");

const elemanlar = (dosya: string): HamOge[] => JSON.parse(gunzipSync(readFileSync(dosya)).toString()).elements;

export function oku(klasor: string): Ham {
  const dosyalar = readdirSync(klasor).sort();
  const N = new Map<number, HamOge>(),
    W = new Map<number, HamOge>(),
    R = new Map<number, HamOge>();
  for (const f of dosyalar.filter((f) => f.startsWith("parca-")))
    for (const o of elemanlar(path.join(klasor, f))) ({ node: N, way: W, relation: R })[o.type].set(o.id, o);

  const h: Ham = { binalar: [], yollar: [], raylar: [], alanlar: [], noktalar: [], sinirlar: [], atlanan: {} };
  const atla = (neden: string) => {
    h.atlanan[neden] = (h.atlanan[neden] ?? 0) + 1;
  };
  const konum = (i: number): Nokta => {
    const n = N.get(i)!;
    return izdusur(n.lat!, n.lon!);
  };

  const halka = (w: HamOge): { dugum: number[]; p: Nokta[] } | string => {
    const d = w.nodes!;
    if (d.some((i) => !N.has(i))) return "eksik-dugum";
    const dugum = d[0] === d.at(-1) ? d.slice(0, -1) : d;
    if (dugum.length < 3) return "az-nokta";
    const p = dugum.map(konum);
    return kendiniKeser(p) ? "kendini-kesen" : { dugum, p };
  };

  for (const w of W.values()) {
    const t = w.tags;
    if (!t) continue;
    if (t.building) {
      const q = halka(w);
      if (typeof q === "string") atla(q);
      else h.binalar.push({ kimlik: w.id, tip: "way", etiket: t, ...q });
      continue;
    }
    if (t.highway || t.railway) {
      // Eksik dugumlu yolun elde olan ilk kesintisiz kismi kalir.
      const d = w.nodes!,
        bas = d.findIndex((i) => N.has(i));
      if (bas >= 0) {
        let son = bas;
        while (son < d.length && N.has(d[son])) son++;
        const dugum = d.slice(bas, son);
        if (dugum.length > 1)
          (t.highway ? h.yollar : h.raylar).push({ kimlik: w.id, tip: "way", etiket: t, dugum, p: dugum.map(konum) });
      }
    }
    if (alanMi(t) && w.nodes![0] === w.nodes!.at(-1)) {
      const q = halka(w);
      if (typeof q !== "string") h.alanlar.push({ kimlik: w.id, tip: "way", etiket: t, ...q });
      else atla(`alan-${q}`);
    }
  }
  for (const r of R.values()) {
    const t = r.tags;
    if (t?.type !== "multipolygon" || !(t.building || alanMi(t))) continue;
    const parca = (ic: boolean) => {
        const u = r.members!.filter((m) => m.type === "way" && (m.role === "inner") === ic).map((m) => W.get(m.ref)?.nodes);
        // Haritanin disina tasan alanin halkasi tamamlanamaz
        if (u.some((d) => !d)) return undefined;
        const k = halkaKur(u as number[][], (d) => d);
        if (k.acik) atla("acik-halka");
        return k.halkalar.flatMap((d) => {
          const q = halka({ ...r, nodes: d });
          if (typeof q !== "string") return [q];
          atla(q);
          return [];
        });
      },
      dis = parca(false),
      ic = parca(true) ?? [];
    if (!dis) {
      atla("eksik-uye");
      continue;
    }
    for (const d of dis)
      (t.building ? h.binalar : h.alanlar).push({
        kimlik: r.id,
        tip: "relation",
        etiket: t,
        ...d,
        ...(t.building && { delik: ic.filter((q) => icinde(q.p[0], d.p)).map((q) => q.p) }),
      });
  }
  for (const n of N.values())
    if (n.tags) h.noktalar.push({ kimlik: n.id, tip: "node", etiket: n.tags, dugum: [n.id], p: [konum(n.id)] });

  for (const f of dosyalar.filter((f) => f.startsWith("sinir-"))) {
    const e = elemanlar(path.join(klasor, f)),
      r = e.find((o) => o.type === "relation")!;
    const kn = new Map(e.filter((o) => o.type === "node").map((o) => [o.id, izdusur(o.lat!, o.lon!)]));
    const yw = new Map(e.filter((o) => o.type === "way").map((o) => [o.id, o.nodes!]));
    const kalan = r.members!.filter((m) => m.type === "way" && m.role !== "inner" && yw.has(m.ref)).map((m) => yw.get(m.ref)!);
    const zincir = [...kalan.shift()!];
    while (kalan.length) {
      const i = kalan.findIndex((q) => q[0] === zincir.at(-1) || q.at(-1) === zincir.at(-1));
      if (i < 0) throw new Error(`Sinir kapanmadi: ${r.tags!.name}`);
      const [q] = kalan.splice(i, 1);
      zincir.push(...(q[0] === zincir.at(-1) ? q : [...q].reverse()).slice(1));
    }
    h.sinirlar.push({ kimlik: r.id, etiket: r.tags!, dugum: zincir, p: zincir.map((i) => kn.get(i)!) });
  }
  for (const l of [h.binalar, h.yollar, h.raylar, h.alanlar, h.noktalar]) l.sort((a, b) => a.kimlik - b.kimlik);
  // Cok halkali alanin icindeki parcalar ayri nesnedir ve ustune cizilir
  h.alanlar.sort((a, b) => +(b.tip === "relation") - +(a.tip === "relation"));
  return h;
}
