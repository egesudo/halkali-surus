import { TASITLAR } from "../src/oyun/tasitlar";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { GirdiOkuyucu } from "../src/oyun/girdi";
import { TakipKamera, type Hedef } from "../src/oyun/kamera";
beforeAll(() => FizikDunya.hazirla());
const hedef = (h: Partial<Hedef> = {}): Hedef => ({ konum: new THREE.Vector3(), donus: new THREE.Quaternion(), hiz: 0, ...h });
const kam = () => new THREE.PerspectiveCamera(58, 1.6, 0.1, 500);
test("kamera aracin arkasinda durur, hizla acisi genisler", () => {
  const k = kam(),
    t = new TakipKamera(k, () => null, TASITLAR.sedan.kamera);
  t.sifirla(hedef());
  for (let i = 0; i < 120; i++) t.guncelle(hedef(), 1 / 60);
  expect(k.position.z).toBeLessThan(-4.5);
  expect(k.position.z).toBeGreaterThan(-8);
  expect(k.position.y).toBeGreaterThan(1.4);
  const f = k.fov;
  for (let i = 0; i < 240; i++) t.guncelle(hedef({ hiz: 33 }), 1 / 60);
  expect(k.fov).toBeGreaterThan(f + 6);
  const y = kam(),
    u = new TakipKamera(y, () => null, TASITLAR.sedan.kamera);
  u.sifirla(hedef());
  u.guncelle(hedef({ donus: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.2) }), 1 / 60);
  expect(Math.abs(y.position.x)).toBeLessThan(1); // yumusak doner
});
test("kamera duvarin icine girmez, her gorunumde", () => {
  const d = new FizikDunya();
  d.yuzey(new Float32Array([-50, -5, -3, 50, -5, -3, 50, 50, -3, -50, 50, -3]), new Uint32Array([0, 1, 2, 0, 2, 3]));
  const k = kam(),
    t = new TakipKamera(k, (a, y, b) => d.isin(a, y, b)?.u ?? null, TASITLAR.sedan.kamera);
  d.adim();
  t.sifirla(hedef());
  for (let g = 0; g < 3; g++) {
    for (let i = 0; i < 60; i++) {
      t.guncelle(hedef(), 1 / 60);
      expect(k.position.z).toBeGreaterThan(-2.9);
    }
    t.degistir();
  }
});
test("goruntu hizi kamera konumunu degistirmez", () => {
  const s = [30, 144].map((f) => {
    const k = kam(),
      t = new TakipKamera(k, () => null, TASITLAR.sedan.kamera);
    t.sifirla(hedef());
    for (let i = 0; i < f; i++)
      t.guncelle(hedef({ donus: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1), hiz: 10 }), 1 / f);
    return k.position.clone();
  });
  expect(s[0].distanceTo(s[1])).toBeLessThan(0.15);
});
test("klavye: iki tus bir arada, birakinca sifir; sol +1", () => {
  const g = new GirdiOkuyucu();
  g.tus("KeyW", true);
  g.tus("ArrowLeft", true);
  expect(g.oku()).toEqual({ gaz: 1, fren: 0, direksiyon: 1, elFreni: false, kos: false });
  g.tus("KeyD", true);
  expect(g.oku().direksiyon).toBe(0);
  g.tus("Space", true);
  expect(g.oku().elFreni).toBe(true);
  g.birak();
  expect(g.oku()).toEqual({ gaz: 0, fren: 0, direksiyon: 0, elFreni: false, kos: false });
  const n: string[] = [];
  g.olay = (o) => n.push(o);
  g.tus("KeyC", true);
  g.tus("KeyC", true);
  g.tus("KeyC", false);
  g.tus("KeyR", true);
  expect(n).toEqual(["kamera", "duzelt"]);
});
test("dokunma klavyeyle birlesir, sinir -1..1", () => {
  const g = new GirdiOkuyucu();
  g.dokun({ direksiyon: -3, gaz: 1 });
  expect(g.oku()).toMatchObject({ direksiyon: -1, gaz: 1 });
  g.dokun({ gaz: 0, fren: 1 });
  expect(g.oku()).toMatchObject({ gaz: 0, fren: 1, direksiyon: -1 });
});
