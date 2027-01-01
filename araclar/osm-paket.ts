// Gercek OSM paketini kurar: npm run osm (indir ve cevir), npm run osm -- cevir (yalniz elde olani cevir)
// Ham cevap veri/osm/osm_raw.json, donusturulmusu veri/osm/halkali_map.geojson. Oyun kendi harita hattini kullanir; bu dosyalar kaynaktir.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { izdusur } from "../src/ortak/geo";
import { binaYukseklikleri } from "./girdi";
import { oku } from "./oku";
import { donustur, type Cikti, type Etiket, type OsmOge } from "./osm-geojson";

const YER = "veri/osm",
  HAM = `${YER}/osm_raw.json`,
  SORGU = readFileSync(`${YER}/halkali_overpass_query.overpassql`, "utf8"),
  OVERPASS = "https://overpass-api.de/api/interpreter",
  API = "https://api.openstreetmap.org/api/0.6",
  BASLIK = { "User-Agent": "osm-game-builder/1.0" };
/** Sorgunun kutusu: guney, bati, kuzey, dogu. */
const KUTU = SORGU.match(/\(([\d.]+),([\d.]+),([\d.]+),([\d.]+)\)/)!
  .slice(1)
  .map(Number);
interface Paket {
  version: number;
  generator: string;
  osm3s: { timestamp_osm_base: string; copyright: string };
  elements: OsmOge[];
}
async function overpass(): Promise<Paket> {
  const y = await fetch(OVERPASS, {
    method: "POST",
    headers: BASLIK,
    body: new URLSearchParams({ data: SORGU }),
    signal: AbortSignal.timeout(100_000),
  });
  if (!y.ok) throw new Error(`Overpass ${y.status}`);
  const p = (await y.json()) as Paket & { remark?: string };
  if (!p.elements?.length || p.remark) throw new Error(`Overpass bos ya da yarim: ${p.remark ?? ""}`);
  return p;
}
/** Sorgunun sectikleri: yol ve bina icin cizgi ve iliski, oteki etiketler icin dugum de. */
const secilir = (o: OsmOge, t: Etiket | undefined) =>
  !!t &&
  ((o.type !== "node" && !!(t.highway || t.building)) ||
    ["amenity", "shop", "leisure", "landuse", "public_transport", "railway", "natural"].some((a) => t[a]));
/** Ayni veri, OpenStreetMap'in kendi sunucusundan; "out geom" bicimine getirilir. */
async function api(): Promise<Paket> {
  const M = new Map<string, OsmOge>(),
    al = async (yol: string) => {
      const y = await fetch(`${API}/${yol}`, { headers: BASLIK, signal: AbortSignal.timeout(60_000) });
      if (!y.ok) throw new Error(`OSM API ${y.status}: ${yol}`);
      for (const o of ((await y.json()) as Paket).elements) M.set(`${o.type}/${o.id}`, o);
    },
    [G, B, K, D] = KUTU,
    indirildi = new Date().toISOString();
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      await al(
        `map.json?bbox=${[B + ((D - B) * i) / 3, G + ((K - G) * j) / 2, B + ((D - B) * (i + 1)) / 3, G + ((K - G) * (j + 1)) / 2].map((v) => v.toFixed(5)).join(",")}`,
      );
  const sec = [...M.values()].filter((o) => secilir(o, o.tags)),
    icte = (o: OsmOge) => o.lat! >= G && o.lat! <= K && o.lon! >= B && o.lon! <= D;
  // Kutunun disina tasan iliskinin butun uyeleri
  for (const r of sec)
    if (r.type === "relation" && r.members!.some((m) => m.type === "way" && !M.has(`way/${m.ref}`)))
      await al(`relation/${r.id}/full.json`);
  const yer = (n: number) => {
      const q = M.get(`node/${n}`);
      return q ? { lat: q.lat!, lon: q.lon! } : null;
    },
    geom = (w?: OsmOge) => w?.nodes?.map(yer);
  return {
    version: 0.6,
    generator: "OpenStreetMap API 0.6, araclar/osm-paket.ts ile Overpass 'out geom' biciminde",
    osm3s: {
      timestamp_osm_base: indirildi,
      copyright:
        "The data included in this document is from www.openstreetmap.org. The data is made available under ODbL. © OpenStreetMap contributors",
    },
    elements: sec
      .filter((o) => o.type !== "node" || icte(o))
      .map(({ type, id, version, timestamp, lat, lon, nodes, members, tags }) => ({
        type,
        id,
        version,
        timestamp,
        ...(type === "node" && { lat, lon }),
        ...(type === "way" && { nodes, geometry: nodes!.map(yer) }),
        ...(type === "relation" && {
          members: members!.map(({ type: t, ref, role }) => ({
            type: t,
            ref,
            role,
            ...(t === "node" ? (yer(ref) ?? {}) : t === "way" ? { geometry: geom(M.get(`way/${ref}`)) ?? [] } : {}),
          })),
        }),
        tags,
      })),
  };
}
const satirli = (ust: object, ad: string, l: unknown[]) =>
  `${JSON.stringify(ust).slice(0, -1)},"${ad}":[\n${l.map((o) => JSON.stringify(o)).join(",\n")}\n]}\n`;

async function ana() {
  if (process.argv[2] !== "cevir" || !existsSync(HAM)) {
    const p = await overpass().catch((e: unknown) => {
      console.log(`Overpass'a ulasilamadi (${e instanceof Error ? e.message : e}); OpenStreetMap API kullaniliyor`);
      return api();
    });
    const { elements, ...ust } = p;
    writeFileSync(HAM, satirli(ust, "elements", elements));
  }
  const p = JSON.parse(readFileSync(HAM, "utf8")) as Paket,
    boy = binaYukseklikleri(),
    c: Cikti = donustur(p.elements, (o) => boy.get(`${o.type}/${o.id}`)),
    capa = JSON.parse(readFileSync(`${YER}/map_anchor.geojson`, "utf8")).features[0].geometry.coordinates as [number, number],
    say = (k: string) => c.ozellikler.filter((f) => f.properties.kinds.includes(k)).length,
    h = oku("veri/ham"),
    oyunda = new Set([...h.binalar, ...h.yollar, ...h.raylar, ...h.alanlar, ...h.noktalar].map((o) => `${o.tip}/${o.kimlik}`)),
    ozet = {
      kaynak: p.generator,
      veri_tarihi: p.osm3s.timestamp_osm_base,
      lisans: "ODbL 1.0, © OpenStreetMap katkıcıları",
      kutu_guney_bati_kuzey_dogu: KUTU,
      capa_boylam_enlem: capa,
      capa_oyunda_x_z_m: izdusur(capa[1], capa[0]).map((v) => Math.round(v * 10) / 10),
      ham_nesne: p.elements.length,
      donusen: c.ozellikler.length,
      yol: say("road"),
      bina: say("building"),
      poi: say("poi"),
      alan: say("area"),
      ray: say("rail"),
      yuksekligi_tahmin_bina: c.ozellikler.filter((f) => f.properties.generated_visual_estimate).length,
      oyunun_hattinda_olmayan: c.ozellikler
        .filter((f) => f.properties.osm_type !== "relation" && !oyunda.has(f.id))
        .map((f) => `${f.id} ${f.properties.category ?? f.properties.kinds[0]}`),
      atlanan: c.atlanan,
    };
  writeFileSync(
    `${YER}/halkali_map.geojson`,
    satirli(
      {
        type: "FeatureCollection",
        name: "Halkali",
        attribution: "© OpenStreetMap contributors, ODbL 1.0",
        coordinate_order: "[longitude, latitude]",
      },
      "features",
      c.ozellikler,
    ),
  );
  writeFileSync(`${YER}/ozet.json`, `${JSON.stringify(ozet, null, 2)}\n`);
  for (const a of c.atlanan) console.log(`atlandi ${a.osm}: ${a.neden}`);
  console.log(
    `ham ${ozet.ham_nesne}, donusen ${ozet.donusen}: yol ${ozet.yol}, bina ${ozet.bina}, POI ${ozet.poi}, alan ${ozet.alan}; oyunda olmayan ${ozet.oyunun_hattinda_olmayan.length}`,
  );
}
ana().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
