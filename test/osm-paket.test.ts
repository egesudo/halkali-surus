import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { binaTuru } from "../araclar/binalar";
import { alanTuru } from "../araclar/parcala";
import { halkaKur } from "../araclar/halka";
import { oku, type Ham } from "../araclar/oku";
import { donustur, type Cikti, type OsmOge, type Ozellik } from "../araclar/osm-geojson";
import { BASLANGIC } from "../src/oyun/sistem/kurulum";
import { BOYLAM0, ENLEM0, izdusur, KUTU, sinirda } from "../src/ortak/geo";
import type { DizinKaydi } from "../src/ortak/dizin";

const json = <T>(d: string) => JSON.parse(readFileSync(d, "utf8")) as T,
  oge = (o: Partial<OsmOge>): OsmOge => ({ type: "way", id: 1, tags: {}, ...o }),
  yer = (l: [number, number][]) => l.map(([lat, lon]) => ({ lat, lon })),
  kare = (o: number, b: number) =>
    yer([
      [41 + o, 28 + o],
      [41 + o, 28 + b],
      [41 + b, 28 + b],
      [41 + b, 28 + o],
      [41 + o, 28 + o],
    ]);

test("parca parca cizilmis halka ortak dugumden birlesir; kapanmayan birlestirilmez", () => {
  const { halkalar, acik } = halkaKur(
    [
      [1, 2, 3],
      [5, 4, 3],
      [5, 6, 1],
      [7, 8, 9, 7],
      [10, 11],
    ],
    (d) => d,
  );
  expect(acik).toBe(1);
  expect(halkalar).toHaveLength(2);
  const uzun = halkalar.find((h) => h.length === 7)!;
  expect(uzun[0]).toBe(uzun.at(-1));
  expect([...new Set(uzun)].sort()).toEqual([1, 2, 3, 4, 5, 6]);
});

test("donusum: yol cizgi, bina cokgen, koordinat [boylam, enlem], etiket oldugu gibi", () => {
  const { ozellikler: l, atlanan } = donustur([
    oge({
      id: 5,
      tags: {
        highway: "residential",
        name: "Deneme Sokak",
        lanes: "2",
        maxspeed: "30",
        oneway: "yes",
        surface: "asphalt",
        access: "yes",
      },
      geometry: yer([
        [41.01, 28.01],
        [41.02, 28.02],
      ]),
    }),
    oge({ id: 6, tags: { building: "apartments", "building:levels": "4" }, geometry: kare(0, 0.001) }),
  ]);
  expect(atlanan).toEqual([]);
  const [y, b] = l;
  expect(y.geometry).toEqual({
    type: "LineString",
    coordinates: [
      [28.01, 41.01],
      [28.02, 41.02],
    ],
  });
  expect(y.properties).toMatchObject({ osm_type: "way", osm_id: 5, kinds: ["road"], name: "Deneme Sokak", game_width_m: 6.5 });
  expect(Object.keys(y.properties.tags)).toEqual(["highway", "name", "lanes", "maxspeed", "oneway", "surface", "access"]);
  expect(b.geometry.type).toBe("Polygon");
  // Tahmin yoksa tahmin alani da yoktur
  expect(b.properties).not.toHaveProperty("generated_visual_estimate");
});
test("donusum: tahmini yukseklik isaretlenir ve etikete karismaz; OSM'de yazili olan tahmin sayilmaz", () => {
  const o = [1, 2].map((id) => oge({ id, tags: { building: "yes" }, geometry: kare(0, 0.001) })),
    { ozellikler: l } = donustur(o, (b) => ({ h: 9.04, gercek: b.id === 2 }));
  expect(l.map((f) => f.properties.generated_visual_estimate)).toEqual([true, false]);
  expect(l[0].properties.game_height_m).toBe(9);
  expect(l[0].properties.tags).toEqual({ building: "yes" });
});
test("donusum: cok parcali iliskinin dis halkalari ve deligi korunur", () => {
  const k = kare(0, 0.01),
    uye = (role: string, geometry: OsmOge["geometry"]) => ({ type: "way", ref: 1, role, geometry }),
    { ozellikler: l } = donustur([
      oge({
        type: "relation",
        tags: { type: "multipolygon", landuse: "grass" },
        members: [
          uye("outer", k.slice(0, 3)),
          uye("outer", k.slice(2).reverse()),
          uye("inner", kare(0.002, 0.004)),
          uye("outer", kare(0.02, 0.03)),
        ],
      }),
    ]),
    g = l[0].geometry;
  expect(g.type).toBe("MultiPolygon");
  expect((g.coordinates as unknown[][]).map((c) => c.length).sort()).toEqual([1, 2]);
});
test("donusum: bozuk geometri duzeltilmez, nedeniyle atlanir; ayni nesne iki kez gelmez", () => {
  const bin = { building: "yes" },
    c = donustur([
      oge({
        id: 1,
        tags: bin,
        geometry: yer([
          [41, 28],
          [41.01, 28.01],
          [41.01, 28],
          [41, 28.01],
          [41, 28],
        ]),
      }),
      oge({ id: 2, tags: bin, geometry: kare(0, 0.01).slice(0, 4) }),
      oge({ id: 3, tags: { highway: "service" }, geometry: [{ lat: 41, lon: 28 }, null] }),
      oge({ id: 4, version: 2, tags: { ...bin, name: "yeni" }, geometry: kare(0, 0.01) }),
      oge({ id: 4, version: 1, tags: { ...bin, name: "eski" }, geometry: kare(0, 0.01) }),
    ]);
  expect(c.atlanan).toEqual([
    { osm: "way/1", neden: "kendini kesen halka" },
    { osm: "way/2", neden: "kapanmayan bina" },
    { osm: "way/3", neden: "dugumu eksik" },
  ]);
  expect(c.ozellikler.map((f) => f.properties.name)).toEqual(["yeni"]);
});

let ham: { elements: OsmOge[] }, harita: { features: Ozellik[] }, h: Ham;
beforeAll(() => {
  ham = json("veri/osm/osm_raw.json");
  harita = json("veri/osm/halkali_map.geojson");
  h = oku("veri/ham");
});
test("gercek paket: yeniden cevirince ayni sonuc, yinelenen kimlik yok, koordinat sirasi dogru", () => {
  const c: Cikti = donustur(ham.elements),
    kimlik = harita.features.map((f) => f.id);
  expect(kimlik).toEqual(c.ozellikler.map((f) => f.id));
  expect(new Set(kimlik).size).toBe(kimlik.length);
  expect(kimlik.length + c.atlanan.length).toBe(ham.elements.length);
  for (const f of harita.features) {
    if (f.properties.osm_type !== "node") continue;
    const [boylam, enlem] = f.geometry.coordinates as [number, number];
    expect(boylam > KUTU.bati && boylam < KUTU.dogu && enlem > KUTU.guney && enlem < KUTU.kuzey, f.id).toBe(true);
  }
  for (const f of harita.features)
    if (f.properties.category) {
      expect(f.properties.poi_point, f.id).toHaveLength(2);
      expect(f.properties.osm_id).toBeGreaterThan(0);
    }
});
test("gercek paket: paketteki her yol ve bina oyunun harita hattinda da var", () => {
  const oyunda = new Set([...h.binalar, ...h.yollar].map((o) => `${o.tip}/${o.kimlik}`));
  for (const a of h.alanlar) oyunda.add(`${a.tip}/${a.kimlik}`);
  const eksik = harita.features.filter(
    (f) => f.properties.kinds.some((k) => k === "road" || k === "building") && !oyunda.has(f.id),
  );
  expect(eksik.map((f) => `${f.id} ${f.properties.tags.highway ?? f.properties.tags.building}`)).toEqual([]);
});

test("baslangic noktasi paketteki ignedir; izdusumun sifir noktasi yerinde durur", () => {
  const capa = json<{ features: { geometry: { coordinates: [number, number] } }[] }>("veri/osm/map_anchor.geojson").features[0]
      .geometry.coordinates,
    p = izdusur(capa[1], capa[0]);
  expect(Math.hypot(...izdusur(ENLEM0, BOYLAM0))).toBe(0);
  expect(sinirda(p, -100)).toBe(true);
  expect(Math.hypot(BASLANGIC.x - p[0], BASLANGIC.z - p[1])).toBeLessThan(0.01);
  // Oyuncu en yakin serite konur: igne yolun ustunde
  const { s } = json<{ s: { p: number[] }[] }>("public/harita/trafik.json");
  let en = Infinity;
  for (const { p: q } of s)
    for (let i = 2; i < q.length; i += 2) {
      const [ax, az, bx, bz] = [q[i - 2], q[i - 1], q[i], q[i + 1]].map((v) => v / 10),
        L = (bx - ax) ** 2 + (bz - az) ** 2 || 1,
        t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - az) * (bz - az)) / L));
      en = Math.min(en, Math.hypot(ax + (bx - ax) * t - p[0], az + (bz - az) * t - p[1]));
    }
  expect(en).toBeLessThan(5);
});
test("yaya alani olan meydan, cok parcali alan ve kule haritada yerini alir", () => {
  const kent = h.alanlar.find((a) => a.kimlik === 15054589)!;
  expect([kent.tip, alanTuru(kent.etiket)]).toEqual(["relation", "meydan"]);
  // Icindeki cim adalari ondan sonra gelir, ustune cizilir
  expect(h.alanlar.findIndex((a) => a.kimlik === 541280317)).toBeGreaterThan(h.alanlar.indexOf(kent));
  // Iki parcadan cizilmis mezarlik
  expect(h.alanlar.some((a) => a.kimlik === 18004736)).toBe(true);
  // Yer altindaki metro peronu yuzeye cizilmez
  expect(h.alanlar.some((a) => a.kimlik === 18799092)).toBe(false);
  const kule = h.binalar.find((b) => b.kimlik === 1221775291)!;
  expect(binaTuru(kule, 106, { sanayi: false, kamu: false })).toBe("kamu");
});
test("dizindeki yer OSM nesnesini tasir, nesnesinin yakininda durur", () => {
  const d = json<DizinKaydi[]>("public/harita/dizin.json"),
    konum = new Map([...h.noktalar, ...h.binalar, ...h.alanlar].map((o) => [`${o.tip}/${o.kimlik}`, o.p])),
    osmli = d.filter((k) => k[4]);
  expect(osmli.length).toBeGreaterThan(250);
  for (const [ad, , x, z, osm] of osmli) {
    const p = konum.get(osm!);
    expect(p, `${ad} ${osm}`).toBeTruthy();
    expect(Math.min(...p!.map((q) => Math.hypot(q[0] - x, q[1] - z))), `${ad} ${osm}`).toBeLessThan(200);
  }
  // Binanin disinda ya da dolu binada kalan yer de bulunur
  for (const ad of ["Burcu Eczanesi", "Ihlamur AVM", "Halkalı Aile Sağlığı Merkezi"])
    expect(
      d.some((k) => k[0] === ad),
      ad,
    ).toBe(true);
});
