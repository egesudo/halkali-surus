import { readFileSync } from "node:fs";
import * as THREE from "three";
import { expect, test } from "vitest";
import { Arazi } from "../src/ortak/arazi";
import { Silusya } from "../src/oyun/dunya/silusya";
import { egimHizi } from "../src/oyun/yaya/yuruyus";
import { tabanKot, yatir } from "../src/oyun/dunya/esya";

const oku = (ad: string) => JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")),
  temel = oku("temel"),
  A = new Arazi(temel.kaba);
test("uzak sehir zemine oturur", () => {
  const s = new Silusya(oku("silusya"), new THREE.MeshStandardMaterial(), null, 5000, temel.kaba);
  s.guncelle(
    0,
    0,
    () => false,
    () => true,
  );
  const m = s.grup.children[0] as THREE.Mesh,
    p = m.geometry.getAttribute("position"),
    n = m.geometry.getAttribute("normal");
  let ust = 0,
    alt = 0;
  for (let i = 0; i < p.count; i += 7) {
    const y = p.getY(i) - A.oku(p.getX(i), p.getZ(i));
    // Duvar tabani yerin altinda, cati yerin ustunde
    if (n.getY(i) === 1 && y < 1) ust++;
    if (y < -30) alt++;
  }
  expect(ust).toBe(0);
  expect(alt).toBe(0);
});
test("kaba arazi parcanin arazisinden cok ayrilmaz", () => {
  const B = new Arazi(temel.kaba);
  let n = 0,
    cok = 0;
  for (const ad of temel.parcalar.filter((_: string, i: number) => i % 5 === 0)) {
    B.ekle(ad, oku(ad).e);
    const [u, v] = ad.split("_").map(Number);
    for (let x = 5; x < 250; x += 20)
      for (let z = 5; z < 250; z += 20) {
        n++;
        if (Math.abs(B.oku(u * 250 + x, v * 250 + z) - A.oku(u * 250 + x, v * 250 + z)) > 3) cok++;
      }
  }
  expect(cok / n).toBeLessThan(0.05);
});
test("yaya yokusta yavaslar", () => {
  expect(egimHizi(0)).toBe(1);
  expect(egimHizi(0.15)).toBeCloseTo(0.7);
  expect(egimHizi(-0.15)).toBeCloseTo(0.85);
  expect(egimHizi(0.6)).toBe(0.5);
});
test("esya: masa duz ve en alcak ayak yerde, konteyner egime yatar, kaldirim kenari egim sayilmaz", () => {
  const kot = (x: number) => 10 + x * 0.15;
  expect(tabanKot(kot, 2, 0, 0.6)).toBeCloseTo(10.21);
  const M = yatir(kot, 2, 0, 1.1);
  for (const [x, z] of [
    [0.6, 0.5],
    [-0.6, 0.5],
    [-0.6, -0.5],
  ]) {
    const p = new THREE.Vector3(x, 0, z).applyMatrix4(M);
    expect(Math.abs(p.y - kot(p.x))).toBeLessThan(0.05);
  }
  const b = yatir((x) => (x > 0 ? 0.6 : 0), 0.1, 0, 0);
  expect(new THREE.Vector3(0, 1, 0).transformDirection(b).y).toBeCloseTo(1);
});
