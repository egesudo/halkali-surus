// Overpass "out geom" ciktisini GeoJSON'a cevirir. Koordinat sirasi [boylam, enlem]. Etiketler oldugu gibi kalir; tahmin ayri alanda ve isaretlidir.
import { kendiniKeser } from "../src/ortak/geo";
import { halkaKur } from "./halka";
import { genislik } from "./yollar";

export type Etiket = Record<string, string>;
interface Yer {
  lat: number;
  lon: number;
}
export interface OsmOge {
  type: "node" | "way" | "relation";
  id: number;
  version?: number;
  timestamp?: string;
  tags?: Etiket;
  lat?: number;
  lon?: number;
  nodes?: number[];
  geometry?: (Yer | null)[];
  members?: ({ type: string; ref: number; role: string; geometry?: (Yer | null)[] } & Partial<Yer>)[];
}
type K = [boylam: number, enlem: number];
export type Geometri =
  | { type: "Point"; coordinates: K }
  | { type: "LineString"; coordinates: K[] }
  | { type: "MultiLineString"; coordinates: K[][] }
  | { type: "Polygon"; coordinates: K[][] }
  | { type: "MultiPolygon"; coordinates: K[][][] };
export interface Ozellik {
  type: "Feature";
  id: string;
  geometry: Geometri;
  properties: {
    osm_type: OsmOge["type"];
    osm_id: number;
    /** road, building, poi, area, rail, other; bir nesne birden cogu olabilir. */ kinds: string[];
    /** POI turu: etiketin anahtari ve degeri. */ category?: string;
    /** POI'nin etkilesim noktasi, [boylam, enlem]. */ poi_point?: K;
    tags: Etiket;
    [ek: string]: unknown;
  };
}
export interface Cikti {
  ozellikler: Ozellik[];
  /** Atlanan nesneler ve nedenleri. */ atlanan: { osm: string; neden: string }[];
}
const POI = ["amenity", "shop", "leisure", "public_transport", "railway", "natural", "tourism", "office", "craft", "healthcare"],
  /** Cizgi ya da dokudur, varilacak yer degil. */ POI_DEGIL: Record<string, string[]> = {
    railway: [
      "rail",
      "light_rail",
      "subway",
      "switch",
      "signal",
      "buffer_stop",
      "railway_crossing",
      "crossing",
      "level_crossing",
    ],
    natural: ["tree", "tree_row", "wood", "scrub", "grassland", "bare_rock", "cliff"],
    amenity: ["bench", "waste_basket", "recycling"],
  },
  /** Kapali cizgisi alan olan etiketler. */ ALAN = [
    "building",
    "amenity",
    "shop",
    "leisure",
    "landuse",
    "natural",
    "tourism",
    "office",
  ];

export const kategori = (t: Etiket): string | undefined => {
  const a = POI.find((q) => t[q] && t[q] !== "no" && !POI_DEGIL[q]?.includes(t[q]));
  return a && `${a}=${t[a]}`;
};
const cizgi = (g?: (Yer | null)[]): K[] | undefined =>
    g && g.length > 1 && g.every((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon))
      ? g.map((p) => [p!.lon, p!.lat])
      : undefined,
  kim = (k: K) => `${k[0]},${k[1]}`,
  acik = (h: K[]) => h.slice(0, -1),
  /** Halkanin isaretli alani: arti ise saat yonunun tersi. */
  yon = (h: K[]) => h.reduce((t, a, i) => (i ? t + h[i - 1][0] * a[1] - a[0] * h[i - 1][1] : 0), 0),
  /** GeoJSON (RFC 7946): dis halka saat yonunun tersine, delik saat yonunde. */
  cevir = (h: K[], dis: boolean) => (yon(h) > 0 === dis ? h : [...h].reverse()),
  orta = (h: K[]): K => {
    let x = 0,
      y = 0,
      a = 0;
    const [ox, oy] = h[0];
    for (let i = 1; i < h.length; i++) {
      const [px, py] = [h[i - 1][0] - ox, h[i - 1][1] - oy],
        [qx, qy] = [h[i][0] - ox, h[i][1] - oy],
        c = px * qy - qx * py;
      a += c;
      x += (px + qx) * c;
      y += (py + qy) * c;
    }
    return a ? [ox + x / (3 * a), oy + y / (3 * a)] : h[0];
  };
function icinde([x, y]: K, h: K[]): boolean {
  let v = false;
  for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
    const [a, b] = [h[i], h[j]];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) v = !v;
  }
  return v;
}
const bozuk = (h: K[]) => h.length < 4 || Math.abs(yon(h)) < 1e-13 || kendiniKeser(acik(h));

function geometri(o: OsmOge): Geometri | string {
  const t = o.tags ?? {};
  if (o.type === "node")
    return Number.isFinite(o.lat) && Number.isFinite(o.lon) ? { type: "Point", coordinates: [o.lon!, o.lat!] } : "konumu yok";
  if (o.type === "way") {
    const c = cizgi(o.geometry);
    if (!c) return "dugumu eksik";
    const kapali = c.length > 3 && kim(c[0]) === kim(c.at(-1)!);
    if (kapali && t.area !== "no" && (t.area === "yes" || (!t.highway && !t.barrier && ALAN.some((a) => t[a]))))
      return bozuk(c) ? "kendini kesen halka" : { type: "Polygon", coordinates: [cevir(c, true)] };
    return t.building ? "kapanmayan bina" : { type: "LineString", coordinates: c };
  }
  const uye = (o.members ?? []).filter((m) => m.type === "way"),
    parca = (r: (rol: string) => boolean) => uye.filter((m) => r(m.role)).map((m) => cizgi(m.geometry));
  if (t.type === "multipolygon" || t.building) {
    const d = parca((r) => r !== "inner"),
      i = parca((r) => r === "inner");
    if (!d.length || d.some((q) => !q) || i.some((q) => !q)) return "uyesi eksik";
    const dis = halkaKur(d as K[][], kim),
      ic = halkaKur(i as K[][], kim);
    if (dis.acik || ic.acik || !dis.halkalar.length) return "kapanmayan halka";
    if ([...dis.halkalar, ...ic.halkalar].some(bozuk)) return "kendini kesen halka";
    const l = dis.halkalar.map((h) => [
      cevir(h, true),
      ...ic.halkalar.filter((q) => icinde(q[0], h) || icinde(orta(q), h)).map((q) => cevir(q, false)),
    ]);
    return l.length > 1 ? { type: "MultiPolygon", coordinates: l } : { type: "Polygon", coordinates: l[0] };
  }
  const l = parca(() => true).filter((q): q is K[] => !!q);
  if (l.length) return { type: "MultiLineString", coordinates: l };
  const n = (o.members ?? []).find((m) => m.type === "node" && Number.isFinite(m.lat));
  return n ? { type: "Point", coordinates: [n.lon!, n.lat!] } : "geometrisi yok";
}
const nokta = (g: Geometri): K =>
  g.type === "Point"
    ? g.coordinates
    : g.type === "LineString"
      ? g.coordinates[g.coordinates.length >> 1]
      : g.type === "MultiLineString"
        ? g.coordinates[0][0]
        : orta(g.type === "Polygon" ? g.coordinates[0] : g.coordinates[0][0]);

/** boy: oyunun o binaya verdigi yukseklik; gercek degilse tahmin olarak isaretlenir. */
export function donustur(l: OsmOge[], boy: (o: OsmOge) => { h: number; gercek: boolean } | undefined = () => undefined): Cikti {
  const tek = new Map<string, OsmOge>(),
    c: Cikti = { ozellikler: [], atlanan: [] };
  for (const o of l) {
    const k = `${o.type}/${o.id}`,
      e = tek.get(k);
    if (!e || (o.version ?? 0) >= (e.version ?? 0)) tek.set(k, o);
  }
  for (const [id, o] of [...tek].sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))) {
    const tags = o.tags;
    if (!tags) continue;
    const g = geometri(o);
    if (typeof g === "string") {
      c.atlanan.push({ osm: id, neden: g });
      continue;
    }
    const kat = kategori(tags),
      kinds = [
        ...(tags.highway && o.type !== "node" ? ["road"] : []),
        ...(tags.building && o.type !== "node" ? ["building"] : []),
        ...(tags.railway && o.type !== "node" && !kat ? ["rail"] : []),
        ...(kat ? ["poi"] : []),
        ...((tags.landuse || tags.leisure || tags.natural) && g.type.endsWith("Polygon") ? ["area"] : []),
      ],
      b = kinds.includes("building") ? boy(o) : undefined,
      // Alan olan meydanin genisligi yoktur
      w = kinds.includes("road") && g.type.endsWith("LineString") ? genislik(tags) : undefined;
    c.ozellikler.push({
      type: "Feature",
      id,
      geometry: g,
      properties: {
        osm_type: o.type,
        osm_id: o.id,
        kinds: kinds.length ? kinds : ["other"],
        ...(tags.name && { name: tags.name }),
        ...(kat && { category: kat, poi_point: nokta(g) }),
        ...(w !== undefined && {
          game_width_m: w,
          game_width_source: tags.lanes ? "lanes × 3.25 m" : "highway sınıfı varsayılanı",
        }),
        ...(b && { game_height_m: Math.round(b.h * 10) / 10, generated_visual_estimate: !b.gercek }),
        tags,
      },
    });
  }
  return c;
}
