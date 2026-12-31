import { readFileSync } from "node:fs";
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { Arac, OTOMOBIL } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { Dusus } from "../src/oyun/yaya/dusus";
import { Insan, InsanModeli, Klipler } from "../src/oyun/yaya/insan";
import { yayaCarp } from "../src/oyun/yaya/yuruyus";
import { glbOku } from "./glb";

let model: InsanModeli;
const BOS = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
beforeAll(async () => {
  await FizikDunya.hazirla();
  const k = new Klipler(await glbOku("hareket"), JSON.parse(readFileSync("public/varlik/model/hareket.json", "utf8")));
  model = new InsanModeli(await glbOku("montlu-dusuk"), k, "m", "yetiskin");
});
const kur = (e = 0) => {
  const f = new FizikDunya(),
    h = 200 * e;
  f.yuzey(new Float32Array([-200, -h, -200, 200, -h, -200, 200, h, 200, -200, h, 200]), new Uint32Array([0, 2, 1, 0, 3, 2]));
  const i = new Insan(model, 0.2);
  for (let k = 0; k < 40; k++) i.guncelle(1 / 60, 1.2, 0);
  return { f, i };
};
const yukseklik = (i: Insan, k: string) => {
  i.grup.updateMatrixWorld(true);
  return i.kemik(k).getWorldPosition(new THREE.Vector3()).y;
};
test("carpilan yaya duser, 6 saniye icinde ayaktadir; govdeler silinir; arac hizinin %85'ini korur", () => {
  const { f, i } = kur(),
    a = new Arac(f, OTOMOBIL, new THREE.Vector3(0, 0, -8), 0),
    yaya = [{ x: 0.3, z: 0, y: 0 }],
    g0 = f.dunya.bodies.len();
  a.hizVer(11);
  let d: Dusus | undefined,
    vur = 0,
    son = 0,
    alt = 9;
  i.grup.position.set(0.3, 0, 0);
  for (let t = 0; t < 9; t += ADIM) {
    a.adim(d ? { ...BOS, direksiyon: 0.4 } : BOS, ADIM);
    if (!d) {
      const c = yayaCarp(a, yaya, ADIM);
      if (c.length) {
        d = new Dusus(f, i, () => 0);
        d.baslat(c[0].hiz);
        vur = t;
        expect(f.dunya.bodies.len()).toBeGreaterThan(g0 + 8);
      }
    } else if (!d.bitti) {
      if (Math.round(t / ADIM) % 2 === 0) d.adim(ADIM * 2);
      alt = Math.min(alt, yukseklik(i, "Bip01_Head"));
      if (Math.abs(t - vur - 0.5) < ADIM) expect(a.hizKmh / 3.6).toBeGreaterThan(11 * 0.85);
      son = t;
    }
    f.adim();
  }
  expect(d?.bitti).toBe(true);
  expect(alt).toBeLessThan(0.45);
  expect(son - vur).toBeLessThan(6);
  expect(yukseklik(i, "Bip01_Head")).toBeGreaterThan(1.45);
  expect(Math.abs(yukseklik(i, "Bip01_L_Foot") - 0.1)).toBeLessThan(0.06);
  expect(f.dunya.bodies.len()).toBe(g0);
});
test("kalkis surekli: kalca kareden kareye sicramaz, kemik NaN olmaz", () => {
  const { f, i } = kur(),
    d = new Dusus(f, i, () => 0),
    k = i.kemik("Bip01"),
    p = new THREE.Vector3(),
    e = new THREE.Vector3();
  d.baslat(new THREE.Vector3(3, 1.4, 5));
  k.getWorldPosition(e);
  let en = 0;
  for (let t = 0; t < 7 && !d.bitti; t += 1 / 60) {
    f.adim();
    f.adim();
    d.adim(1 / 60);
    i.grup.updateMatrixWorld(true);
    k.getWorldPosition(p);
    expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
    en = Math.max(en, p.distanceTo(e));
    e.copy(p);
  }
  expect(en).toBeLessThan(0.2);
  expect(d.bitti).toBe(true);
});
test("yavas degen arac dusurmez, uzaktaki ve baska kattaki etkilenmez", () => {
  const { f } = kur(),
    a = new Arac(f, OTOMOBIL, new THREE.Vector3(0, 0, 0), 0);
  a.hizVer(2);
  expect(yayaCarp(a, [{ x: 0, z: 2.4 }], ADIM)).toHaveLength(0);
  a.hizVer(12);
  expect(yayaCarp(a, [{ x: 0, z: 2.4 }], ADIM)).toHaveLength(1);
  expect(
    yayaCarp(
      a,
      [
        { x: 3, z: 2.4 },
        { x: 0, z: -4 },
        { x: 0, z: 2.4, y: -5 },
      ],
      ADIM,
    ),
  ).toHaveLength(0);
});
test("yokusta dusen gomulmez, yolun ustunde kalkar", () => {
  const E = 0.18,
    { f, i } = kur(E),
    d = new Dusus(f, i, (_x: number, z: number) => z * E);
  i.grup.position.set(0, 0, 0);
  f.adim();
  d.baslat(new THREE.Vector3(0.5, 1.4, -4));
  let en = 9,
    t = 0;
  for (; t < 9 && !d.bitti; t += ADIM) {
    if (Math.round(t / ADIM) % 2 === 0) d.adim(ADIM * 2);
    f.adim();
    i.grup.updateMatrixWorld(true);
    for (const k of ["Bip01_Head", "Bip01_Pelvis"]) {
      const p = i.kemik(k).getWorldPosition(new THREE.Vector3());
      en = Math.min(en, p.y - p.z * E);
    }
  }
  expect(d.bitti).toBe(true);
  expect(en).toBeGreaterThan(-0.02);
  const p = i.kemik("Bip01_Head").getWorldPosition(new THREE.Vector3());
  expect(p.y - p.z * E).toBeGreaterThan(1.3);
});
