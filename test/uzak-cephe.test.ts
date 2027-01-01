import * as THREE from "three";
import { expect, test } from "vitest";
import { catiKulesi, uzakParcala } from "../src/oyun/dunya/bina";
import { binaPlani } from "../src/oyun/dunya/plan";
import { CEPHE_SAYISI, cepheKodu, cepheTuru } from "../src/oyun/dunya/uzak-cephe";
import { SINIFLAR } from "../src/ortak/sinif";
import type { Nokta } from "../src/ortak/geo";
const kare = (a: number): Nokta[] => [
  [0, 0],
  [a, 0],
  [a, a],
  [0, a],
];
test("cephe cesidi sinifa ve binaya gore sabittir, kod u degerinden geri okunur", () => {
  const t = new Set<number>();
  for (let i = 0; i < 600; i++) {
    const kat = 1 + (i % 15),
      sinif = SINIFLAR[i % SINIFLAR.length],
      k = cepheKodu(i, kat, i % 2 > 0, sinif);
    for (const u of [k, k + 50]) {
      expect(Math.floor(u / 64) % 16).toBe(cepheTuru(i, kat, sinif));
      expect(Math.floor(u / 64) > 15).toBe(i % 2 > 0);
    }
    expect(cepheTuru(i, kat, sinif, 4)).toBe(cepheTuru(i + 9, kat, sinif, 4));
    t.add(cepheTuru(i, kat, sinif));
  }
  expect([...t].sort()).toEqual(Array.from({ length: CEPHE_SAYISI }, (_, i) => i));
});
test("cati kulesi yalniz yuksek ve genis binada", () => {
  expect(catiKulesi(kare(16), 40)).toBeTruthy();
  expect(catiKulesi(kare(16), 10)).toBeUndefined();
  expect(catiKulesi(kare(4), 40)).toBeUndefined();
});
test("uzak govdenin butun yuzleri disa bakar", () => {
  const p = binaPlani([{ i: 5, t: "konut", h: 300, p: kare(180).flat() } as never], () => 0),
    g = uzakParcala(p).cephe.geo(),
    k = g.getAttribute("position"),
    n = g.getAttribute("normal"),
    v = (i: number) => new THREE.Vector3().fromBufferAttribute(k, g.index!.getX(i)),
    ters: number[] = [];
  g.computeBoundingBox();
  expect(g.boundingBox!.max.y).toBeGreaterThan(p[0].h + 2);
  for (let i = 0; i < g.index!.count; i += 3) {
    const a = v(i),
      c = new THREE.Vector3().crossVectors(v(i + 1).sub(a), v(i + 2).sub(a));
    if (c.dot(new THREE.Vector3().fromBufferAttribute(n, g.index!.getX(i))) < 0) ters.push(i / 3);
  }
  expect(ters).toEqual([]);
});
