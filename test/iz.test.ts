import { expect, test } from "vitest";
import * as THREE from "three";
import { IZ, LastikIzi } from "../src/oyun/arac/lastik-izi";
import { camurla } from "../src/oyun/sistem/etki";

test("camur toprakta dolar, asfaltta yol aldikca silinir; yas toprak daha cok yapisir", () => {
  let kuru = 0,
    yas = 0;
  for (let i = 0; i < 100; i++) {
    kuru = camurla(kuru, 0.2, true, 0);
    yas = camurla(yas, 0.2, true, 1);
  }
  expect(kuru).toBeCloseTo(0.55);
  expect(yas).toBeCloseTo(1);
  let once = yas,
    yol = 0;
  while (yas > 0.03) {
    yas = camurla(yas, 0.5, false, 1);
    yol += 0.5;
    expect(yas).toBeLessThan(once);
    once = yas;
  }
  expect(yol).toBeGreaterThan(60);
  expect(yol).toBeLessThan(200);
  expect(camurla(0, 5, false, 1)).toBe(0);
});
test("iz: rengi ve dis deseni parcadan parcaya surer, kesilince yeniden baslar", () => {
  const i = new LastikIzi(8),
    yon = new THREE.Vector3(0, 0, 1),
    G = (i.mesh as THREE.Mesh).geometry;
  for (let n = 0; n < 5; n++) i.cek(0, new THREE.Vector3(0, 1, n * 0.5), yon, 0.2, 0.6, n < 3 ? IZ.ezik : IZ.camur);
  expect(G.drawRange.count).toBe(4 * 6);
  const c = G.attributes.color,
    u = G.attributes.iz;
  expect(c.getX(0)).toBeCloseTo(IZ.ezik[0]);
  // Topraktan asfalta gecilen parcada renk yumusakca degisir
  expect(c.getX(2 * 4)).toBeCloseTo(IZ.ezik[0]);
  expect(c.getX(2 * 4 + 2)).toBeCloseTo(IZ.camur[0]);
  for (let n = 1; n < 4; n++) expect(u.getY(n * 4)).toBeCloseTo(u.getY((n - 1) * 4 + 2));
  i.cek(0, new THREE.Vector3(), yon, 0.2, 0);
  i.cek(0, new THREE.Vector3(0, 1, 9), yon, 0.2, 0.6);
  expect(G.drawRange.count).toBe(4 * 6);
  i.kapat();
});
