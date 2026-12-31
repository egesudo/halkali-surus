import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { ekBinalar } from "../araclar/ek-bina";
import { oku, type Oge } from "../araclar/oku";
import type { Yol } from "../araclar/yollar";
import { izdusur, SINIR, sinirda, type Nokta } from "@/ortak/geo";

const kare = (x: number, z: number, en: number, boy = en): Nokta[] => [
  [x, z],
  [x + en, z],
  [x + en, z + boy],
  [x, z + boy],
];
const oge = (kimlik: number, p: Nokta[]): Oge => ({ kimlik, etiket: { building: "yes" }, dugum: [], p });
const yol = { kimlik: 1, sinif: 4, g: 6, kot: 0, tekYon: false, serit: 2, ad: "", dugum: [], y: [0, 0] };

test("harita iki odagi da pay birakarak icine alir, baslangic noktasi kaymaz", () => {
  expect(izdusur(41.0265, 28.7805).map(Math.abs)).toEqual([0, 0]);
  expect(sinirda(izdusur(41.0355, 28.8025))).toBe(true);
  const karadut = oku("veri/ham").yollar.filter((y) => /^1\. Karadut/.test(y.etiket.name ?? ""));
  expect(karadut.length).toBeGreaterThan(0);
  for (const p of karadut.flatMap((y) => y.p)) {
    expect(SINIR.x1 - p[0]).toBeGreaterThan(400);
    expect(p[1] - SINIR.z0).toBeGreaterThan(250);
  }
});

test("ek bina: kucuk, OSM binasina binen, yola giren ve parktaki iz elenir", () => {
  const osm = [oge(1, kare(0, 0, 12))],
    yollar: Yol[] = [
      {
        ...yol,
        p: [
          [-50, 60],
          [200, 60],
        ],
      } as Yol,
    ],
    park = [kare(300, 0, 60)];
  const ek = [
    oge(10, kare(40, 0, 5)),
    oge(11, kare(8, 2, 12)),
    oge(12, kare(40, 55, 12)),
    oge(13, kare(320, 10, 14)),
    oge(14, kare(60, 0, 12, 10)),
    oge(15, kare(66, 2, 12, 10)),
    oge(16, kare(12.4, 0, 12)),
  ];
  expect(ekBinalar(ek, osm, yollar, park).map((b) => b.kimlik)).toEqual([14, 16]);
});

test("ek bina dosyasi OSM kimlikleriyle karismaz", () => {
  const l = JSON.parse(readFileSync("veri/ek-binalar.json", "utf8")).binalar as [number, number[][]][];
  expect(l.length).toBeGreaterThan(2000);
  expect(new Set(l.map((q) => q[0])).size).toBe(l.length);
  expect(Math.min(...l.map((q) => q[0]))).toBeGreaterThanOrEqual(1e12);
});
