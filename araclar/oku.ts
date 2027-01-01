import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { icinde, izdusur, kendiniKeser, sinirda, type Nokta } from "../src/ortak/geo";

export interface Oge {
  kimlik: number;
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

const ALAN = ["parking", "school", "university", "college", "hospital", "kindergarten"];
const alanMi = (t: Etiket) => !!t.leisure || !!t.landuse || !!t.natural || ALAN.includes(t.amenity) || t.railway === "platform";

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
      else h.binalar.push({ kimlik: w.id, etiket: t, ...q });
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
        if (dugum.length > 1) (t.highway ? h.yollar : h.raylar).push({ kimlik: w.id, etiket: t, dugum, p: dugum.map(konum) });
      }
    }
    if (alanMi(t) && w.nodes![0] === w.nodes!.at(-1)) {
      const q = halka(w);
      if (typeof q !== "string") h.alanlar.push({ kimlik: w.id, etiket: t, ...q });
    }
  }
  for (const r of R.values()) {
    const t = r.tags;
    if (!t?.building || t.type !== "multipolygon") continue;
    const parca = (rol: string) =>
      r
        .members!.filter((m) => m.type === "way" && m.role === rol)
        .map((m) => W.get(m.ref))
        .filter((w): w is HamOge => !!w && w.nodes![0] === w.nodes!.at(-1))
        .map(halka)
        .filter((q) => typeof q !== "string");
    const ic = parca("inner");
    for (const d of parca("outer"))
      h.binalar.push({ kimlik: r.id, etiket: t, ...d, delik: ic.filter((q) => icinde(q.p[0], d.p)).map((q) => q.p) });
  }
  for (const n of N.values()) if (n.tags) h.noktalar.push({ kimlik: n.id, etiket: n.tags, dugum: [n.id], p: [konum(n.id)] });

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
  return h;
}
