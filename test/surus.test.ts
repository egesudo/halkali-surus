import { kenardaBekler } from "../src/oyun/sistem/fizik";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { GirdiOkuyucu } from "../src/oyun/girdi/girdi";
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

test("arkasi kapali uzun tasitta kamera govdenin icine girmez, tavanin ustunden ileriye bakar", () => {
  for (const ad of Object.keys(TASITLAR) as (keyof typeof TASITLAR)[]) {
    const { olcu, kamera } = TASITLAR[ad],
      k = new THREE.PerspectiveCamera(),
      // Arka tampona dayali duvar, ustu acik
      t = new TakipKamera(
        k,
        (a, y, b) => {
          if (Math.abs(y.z) < 0.2) return null;
          const u = (-olcu.boy / 2 - 0.15 - a.z) / y.z;
          return u > 0 && u < b ? u : null;
        },
        kamera,
        olcu,
      ),
      h: Hedef = { konum: new THREE.Vector3(), donus: new THREE.Quaternion(), hiz: 0 };
    t.sifirla(h);
    for (const g of [0, 1]) {
      for (let i = 0; i < 200; i++) t.guncelle(h, 1 / 60);
      const p = k.position;
      expect(
        Math.abs(p.x) > olcu.en / 2 + 0.1 || Math.abs(p.z) > olcu.boy / 2 + 0.1 || p.y > olcu.yuk + 0.2,
        `${ad} ${g} ${p.x} ${p.y} ${p.z}`,
      ).toBe(true);
      expect(p.z).toBeGreaterThan(-olcu.boy / 2 - 0.15);
      expect(k.getWorldDirection(new THREE.Vector3()).z).toBeGreaterThan(0.6);
      t.degistir();
    }
  }
});
test("yuklenmemis parcanin kenarinda arac burnunu uzatmadan bekler, geri cikabilir", () => {
  const hazir = (_x: number, z: number) => z < 10,
    B = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false },
    bekle = (z: number, yon: number, hiz: number, g: Partial<typeof B> = {}) =>
      kenardaBekler(hazir, { x: 0, z }, yon, 4.6, hiz, { ...B, ...g });
  expect(bekle(0, 0, 10, { gaz: 1 })).toBe(false);
  expect(bekle(8, 0, 3, { gaz: 1 })).toBe(true);
  expect(bekle(8, 0, 0)).toBe(true);
  expect(bekle(8, 0, 0, { fren: 1 })).toBe(false);
  expect(bekle(8, 0, -3)).toBe(false);
  // Arkasi bosluga bakan: ileri cikabilir, geri gidemez
  expect(bekle(8, Math.PI, 0, { gaz: 1 })).toBe(false);
  expect(bekle(8, Math.PI, 4)).toBe(false);
  expect(bekle(8, Math.PI, -2, { fren: 1 })).toBe(true);
  expect(bekle(12, 0, 0, { fren: 1 })).toBe(true);
});
