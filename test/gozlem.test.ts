import { expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { binaKur, bosDuzeltme } from "../araclar/binalar";
import { gozlemCoz, gozlemDenetle, gozlemOku, type Gozlem } from "../araclar/gozlem";
import type { Ham } from "../araclar/oku";
import { noktalar, type Parca } from "../src/ortak/bicim";
import { BOYLAM0, ENLEM0, ortalama } from "../src/ortak/geo";

const bos: Gozlem = { binalar: {}, yerler: [], simgeler: [] };
test("gozlemdeki kat ve tur OSM'nin onune gecer", () => {
  const h: Ham = {
    binalar: [
      {
        kimlik: 1,
        etiket: { building: "industrial", "building:levels": "5", height: "12" },
        dugum: [],
        p: [
          [0, 0],
          [12, 0],
          [12, 12],
          [0, 12],
        ],
      },
    ],
    yollar: [],
    raylar: [],
    alanlar: [],
    noktalar: [],
    sinirlar: [],
    atlanan: {},
  };
  const [b] = binaKur(h, bosDuzeltme, [], { ...bos, binalar: { 1: { kat: 7, tur: "konut" } } });
  expect([b.h, b.tur, b.gercek]).toEqual([21.8, "konut", true]);
});
test("yanlis tur, kat ve haritada olmayan bina acik hata verir", () => {
  expect(() => gozlemCoz({ ...bos, yerler: [{ ad: "X", tur: "pastahane", bina: 1 }] })).toThrow(/pastahane/);
  expect(() => gozlemCoz({ ...bos, binalar: { 7: { kat: 0 } } })).toThrow(/7/);
  expect(() => gozlemDenetle({ ...bos, binalar: { 42: { kat: 3 } } }, new Set([1]))).toThrow(/42/);
});
test("simge yapilar haritada ham konumlarinin en cok 15 m uzaginda", () => {
  const K = "public/harita/",
    orta = new Map(
      readdirSync(K)
        .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
        .flatMap((f) => (JSON.parse(readFileSync(K + f, "utf8")) as Parca).b)
        .map((b) => [b.i, ortalama(noktalar(b.p))]),
    );
  type O = { type: string; id: number; lat: number; lon: number; nodes?: number[] };
  const n = new Map<number, O>(),
    w = new Map<number, O>();
  for (const f of readdirSync("veri/ham").filter((f) => f.endsWith(".gz")))
    for (const e of JSON.parse(gunzipSync(readFileSync(`veri/ham/${f}`)).toString()).elements as O[])
      if (e.type === "node") n.set(e.id, e);
      else if (e.type === "way") w.set(e.id, e);
  // Oyunun izdusumunden bagimsiz hesap: kure uzerinde uzaklik
  const rad = Math.PI / 180,
    kure = (a: number, b: number, c: number, d: number) =>
      2 *
      6371008 *
      Math.asin(
        Math.sqrt(
          Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2,
        ),
      );
  const g = gozlemOku();
  expect(g.simgeler.length).toBeGreaterThanOrEqual(6);
  for (const s of g.simgeler) {
    const d = w
        .get(s.osm)!
        .nodes!.slice(1)
        .map((i) => n.get(i)!),
      la = d.reduce((t, q) => t + q.lat, 0) / d.length,
      lo = d.reduce((t, q) => t + q.lon, 0) / d.length,
      [x, z] = orta.get(s.osm)!;
    expect(Math.abs(kure(ENLEM0, BOYLAM0, ENLEM0, lo) - Math.abs(x)), s.ad).toBeLessThan(15);
    expect(Math.abs(kure(ENLEM0, BOYLAM0, la, BOYLAM0) - Math.abs(z)), s.ad).toBeLessThan(15);
    expect([Math.sign(x), Math.sign(z)], s.ad).toEqual([Math.sign(lo - BOYLAM0), Math.sign(ENLEM0 - la)]);
  }
});
