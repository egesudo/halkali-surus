import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { Arac } from "../src/oyun/fizik/arac";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { carpmaYerel, Hasar, HasarDokusu } from "../src/oyun/arac/hasar";
import { Oyuncu } from "../src/oyun/oyuncu";
import { ParkAraclari } from "../src/oyun/arac/park-araclari";
import { Savrulan, type HafifEsya } from "../src/oyun/arac/savrulan";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
beforeAll(() => FizikDunya.hazirla());
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
  G = V(0, 0, -1),
  BOS = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };

test("hafif temas iz birakmaz; yakin darbeler birlesir, derinlik sinirli; yedinci en kucugun yerine gecer", () => {
  const h = new Hasar();
  h.ekle(V(0, 0.5, 2), G, 1.9);
  h.ekle(V(0, 0.5, 2), G, NaN);
  expect(h.izler).toHaveLength(0);
  for (let i = 0; i < 12; i++) h.ekle(V(0.05 * (i % 3), 0.5, 2), G, 9);
  expect(h.izler).toHaveLength(1);
  expect(h.izler[0].derinlik).toBeLessThanOrEqual(0.28);
  for (let i = 0; i < 5; i++) h.ekle(V(0.9, 0.5, 1.8 - i * 0.8), V(-1, 0, 0), i === 2 ? 2.2 : 5);
  expect(h.izler).toHaveLength(6);
  h.ekle(V(-0.9, 0.5, 0), V(1, 0, 0), 8);
  expect(h.izler).toHaveLength(6);
  expect(Math.min(...h.izler.map((q) => q.derinlik))).toBeGreaterThan(0.05);
  expect(h.izler.some((q) => q.yer.x < -0.8)).toBe(true);
  const d = new HasarDokusu();
  d.basla();
  expect(d.al(new Hasar())).toBe(0);
  expect(d.al(h)).toBe(1);
  h.onar();
  expect(h.izler).toHaveLength(0);
  expect(d.al(h)).toBe(0);
});
test("carpma yeri aracin olculerine cevrilir", () => {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2),
    [y, n] = carpmaYerel(V(10, 0, 5), q, V(12.1, 0.5, 5), V(-1, 0, 0), TASITLAR.sedan.olcu);
  expect(y.z).toBeCloseTo(2.1, 1);
  expect(n.z).toBeCloseTo(-1, 3);
});
test("inince ezik park eden aracta kalir, binince geri gelir; yeni arac saglamdir", () => {
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 200, 0.5, 200);
  const park = new ParkAraclari(f, { yukseklik: () => 0, hazir: () => true }),
    oy = new Oyuncu(f, park, () => 0, { ad: "sedan", renk: new THREE.Color(), no: 1 }, V(0, 0, 0), 0),
    h = (oy.kimlik.hasar = new Hasar());
  h.ekle(V(0, 0.5, 2), G, 8);
  for (let i = 0; i < 60; i++) {
    oy.arac!.adim(BOS, 1 / 120);
    f.adim();
  }
  expect(oy.degis()).toBeUndefined();
  const p = park.yakin(oy.konum.x, oy.konum.z, oy.konum.y)!;
  expect(p.cizim.hasar).toBe(h);
  expect(oy.degis()).toBeUndefined();
  expect(oy.kimlik.hasar).toBe(h);
});
test("konteyner 5 m/s'te savrulur, araci durdurmaz; yavas degince yerinde kalir", () => {
  const dene = (hiz: number, var_ = true) => {
    const f = new FizikDunya();
    f.kutu(0, -0.5, 0, 200, 0.5, 200);
    const e: HafifEsya = { ad: "konteyner", x: 0.3, z: 6, aci: 0.3 };
    let alindi = false;
    const s = new Savrulan(f, { hafifEsya: () => (alindi || !var_ ? [] : [e]), esyaAl: () => ((alindi = true), 0) }),
      a = new Arac(f, TASITLAR.sedan.ayar, V(0, 0, 0), 0),
      v = new THREE.Vector3();
    for (let i = 0; i < 60; i++) {
      a.adim(BOS, 1 / 120);
      f.adim();
    }
    a.hizVer(hiz);
    for (let i = 0; i < 240; i++) {
      s.vur(a.konum, a.yon, a.a.govde, a.hizVektoru(v));
      a.adim(BOS, 1 / 120);
      f.adim();
    }
    return { a, s, alindi };
  };
  const { a, s, alindi } = dene(5);
  expect(alindi).toBe(true);
  expect(s.liste[0].b.translation().z).toBeGreaterThan(7);
  expect(a.ileriHiz).toBeGreaterThan(dene(5, false).a.ileriHiz * 0.78);
  expect(dene(1.5).alindi).toBe(false);
  // Savrulan esya trafige ve yayaya engel olarak bildirilir
  const [k] = s.engeller(),
    t = s.liste[0].b.translation();
  expect(Math.hypot(k.x - t.x, k.z - t.z)).toBeLessThan(0.01);
  expect(Math.min(k.boy, k.en)).toBeGreaterThan(0.9);
  expect(Math.max(k.boy, k.en)).toBeLessThan(2);
  expect(Math.abs(k.y)).toBeLessThan(0.4);
});
test("duvara carpan aracin temas yeri okunur", () => {
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 200, 0.5, 200);
  f.kutu(0, 1, 6, 20, 2, 1);
  const a = new Arac(f, TASITLAR.sedan.ayar, V(0, 0, 0), 0);
  a.hizVer(9);
  let t: ReturnType<FizikDunya["temaslar"]> = [];
  for (let i = 0; i < 200 && !t.length; i++) {
    a.adim(BOS, 1 / 120);
    f.adim();
    t = f.temaslar(a.carpici).filter((q) => Math.abs(q.n.y) < 0.7);
  }
  expect(t.length).toBeGreaterThan(0);
  expect(t[0].p.z).toBeGreaterThan(4.5);
  expect(t[0].n.z).toBeLessThan(-0.7);
});
