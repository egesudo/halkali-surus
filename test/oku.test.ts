import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { kutuda, oku } from "../araclar/oku";
import { ortalama } from "@/ortak/geo";
const n = (id: number, x: number, z: number) => ({ type: "node", id, lat: 41.0265 - z / 111050, lon: 28.7805 + x / 83980 });
const w = (id: number, nodes: number[], tags: object) => ({ type: "way", id, nodes, tags });
test("okuma: mukerrer tek, delikli bina, bozuklar sayilir", () => {
  const d = mkdtempSync(path.join(tmpdir(), "ham-"));
  const dug = [n(1, 0, 0), n(2, 20, 0), n(3, 20, 20), n(4, 0, 20), n(5, 5, 5), n(6, 10, 5), n(7, 10, 10), n(8, 5, 10)];
  const b = { building: "yes" };
  const a = [
    ...dug,
    w(10, [1, 2, 3, 4, 1], b),
    w(20, [1, 2, 1], b),
    w(21, [1, 3, 2, 4, 1], b),
    w(22, [1, 2, 99, 1], b),
    w(30, [1, 2, 99, 3], { highway: "residential" }),
  ];
  const c = [
    ...dug,
    w(10, [1, 2, 3, 4, 1], b),
    w(31, [1, 2, 3, 4, 1], {}),
    w(32, [5, 6, 7, 8, 5], {}),
    {
      type: "relation",
      id: 11,
      tags: { type: "multipolygon", building: "yes" },
      members: [
        { type: "way", ref: 31, role: "outer" },
        { type: "way", ref: 32, role: "inner" },
      ],
    },
  ];
  writeFileSync(path.join(d, "parca-a.json.gz"), gzipSync(JSON.stringify({ elements: a })));
  writeFileSync(path.join(d, "parca-b.json.gz"), gzipSync(JSON.stringify({ elements: c })));
  const h = oku(d);
  expect(h.atlanan).toEqual({ "az-nokta": 1, "kendini-kesen": 1, "eksik-dugum": 1 });
  expect(h.binalar.map((q) => q.kimlik)).toEqual([10, 11]);
  expect(h.binalar[1].delik).toHaveLength(1);
  expect(h.yollar[0].dugum).toEqual([1, 2]);
});
test("gercek veri: bina sayisi korunur, sinirlar kapali", () => {
  const h = oku("veri/ham");
  const kutudaki = h.binalar.filter((b) => kutuda(ortalama(b.p))).length;
  const at = Object.values(h.atlanan).reduce((a, b) => a + b, 0);
  // 8742 tek cizgili bina, 1 dis halkasi iki parca cizilmis bina
  expect(kutudaki).toBeLessThanOrEqual(8743);
  expect(kutudaki).toBeGreaterThanOrEqual(8743 - at);
  expect(at).toBeLessThan(60);
  expect(h.sinirlar).toHaveLength(4);
  for (const s of h.sinirlar) expect(s.dugum[0]).toBe(s.dugum.at(-1));
});
