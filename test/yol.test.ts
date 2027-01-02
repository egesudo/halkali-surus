import * as THREE from "three";
import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { yolKur } from "../src/oyun/dunya/yol";
import type { Parca } from "../src/ortak/bicim";
const ADLAR = ["-2_-3", "-2_-2", "-1_-3", "-1_-2"],
  var_ = existsSync("public/harita/temel.json");
const oku = (a: string) => ({ ad: a, ...JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) }) as Parca & { ad: string };
const ps = var_ ? ADLAR.map(oku) : [],
  adlar = var_ ? JSON.parse(readFileSync("public/harita/temel.json", "utf8")).adlar : [],
  Y = yolKur(ps, bosMalzemeler(), adlar);
test("carpisma yuzeyi ile gorsel ayni; yukseklik her yerde tanimli", () => {
  expect(var_).toBe(true);
  const r = new THREE.Raycaster(),
    g = Y.gorsel.children.filter((c) => c.userData.zemin);
  g.forEach((c) => c.updateMatrixWorld());
  for (let i = 0; i < 40; i++) {
    const x = -495 + ((i * 37) % 290),
      z = -595 + ((i * 53) % 290),
      h = Y.yukseklik(x, z);
    expect(Y.kot(x, z)).toBeGreaterThanOrEqual(-0.05);
    expect(Y.kot(x, z)).toBeLessThanOrEqual(0.2);
    r.set(new THREE.Vector3(x, h + 5, z), new THREE.Vector3(0, -1, 0));
    const k = r.intersectObjects(g, false)[0];
    expect(k, `${x},${z}`).toBeDefined();
    expect(Math.abs(k.point.y - h)).toBeLessThan(0.01);
  }
});
test("ucgenler yukari bakar, bordur yuzu dikeydir; sayilar sonlu", () => {
  const { kose: k, sira: s } = Y.carpisma;
  let asagi = 0,
    dik = 0;
  for (const v of k) if (!Number.isFinite(v)) throw new Error("sonsuz");
  for (let i = 0; i < s.length; i += 3) {
    const [a, b, c] = [s[i] * 3, s[i + 1] * 3, s[i + 2] * 3],
      ny = (k[b + 2] - k[a + 2]) * (k[c] - k[a]) - (k[b] - k[a]) * (k[c + 2] - k[a + 2]);
    if (ny < -1e-3) asagi++;
    if (Math.abs(ny) < 1e-6 && Math.abs(k[a + 1] - k[c + 1]) > 0.1) dik++;
  }
  expect(asagi).toBe(0);
  expect(dik).toBeGreaterThan(500);
});
test("boya asfaltin ustunde, yuzeye yapisik; levhalar 0,60 m; cizim cagrisi az", () => {
  const b = Y.gorsel.children.filter((c) => c.userData.boya) as THREE.Mesh[];
  expect(b.length).toBeGreaterThan(0);
  for (const m of b) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 5) {
      // Tam bordurun dibine dusen kose iki yuzeyden birini okur: yuvarlama hangisini secerse
      const fark = [0, 0.005, -0.005].flatMap((u) =>
        [0, 0.005, -0.005].map((v) => Math.abs(p.getY(i) - Y.yukseklik(p.getX(i) + u, p.getZ(i) + v))),
      );
      expect(Math.min(...fark)).toBeLessThan(0.02);
    }
  }
  const l = Y.gorsel.children.find((c) => c.name === "levha-dur") as THREE.InstancedMesh;
  l.geometry.computeBoundingBox();
  expect(l.geometry.boundingBox!.max.x - l.geometry.boundingBox!.min.x).toBeCloseTo(0.6, 2);
  expect(l.count).toBeGreaterThan(0);
  let n = 0;
  Y.gorsel.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) n++;
  });
  expect(n).toBeLessThan(80);
});
test("hicbir direk asfaltta degil", () => {
  const d = Y.gorsel.children.find((c) => c.name === "direk") as THREE.InstancedMesh,
    m = new THREE.Matrix4();
  expect(d.count).toBeGreaterThan(20);
  for (let i = 0; i < d.count; i++) {
    d.getMatrixAt(i, m);
    expect(Y.yukseklik(m.elements[12], m.elements[14])).toBeGreaterThan(0.12);
  }
});
