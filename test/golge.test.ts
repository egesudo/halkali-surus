import * as THREE from "three";
import { expect, test } from "vitest";
import { UzakGolge } from "../src/oyun/goruntu/golge";

const yon = (derece: number) => new THREE.Vector3(Math.cos((derece * Math.PI) / 180), Math.sin((derece * Math.PI) / 180), 0);
test("uzak golge yalniz gunes ya da goz yeterince oynayinca yeniden cizilir", () => {
  const u = new UzakGolge(2048, 700),
    goz = new THREE.Vector3(10, 2, 10);
  expect(u.guncelle(yon(40), goz)).toBe(true);
  expect(u.guncelle(yon(40.3), goz.clone().add(new THREE.Vector3(50, 0, 0)))).toBe(false);
  expect(u.guncelle(yon(40.5), goz)).toBe(true);
  expect(u.guncelle(yon(40.5), goz.clone().add(new THREE.Vector3(0, 0, 61)))).toBe(true);
  u.kirli = true;
  expect(u.guncelle(yon(40.5), goz.clone().add(new THREE.Vector3(0, 0, 61)))).toBe(true);
});
test("kutu doku karesine oturur: ayni nokta kaydirmadan sonra ayni kare payina duser", () => {
  const u = new UzakGolge(1024, 560),
    p = new THREE.Vector3(33, 0, -21),
    pay = () => {
      const q = p.clone().applyMatrix4(u.matris);
      return [q.x, q.y].map((v) => (((v * 1024) % 1) + 1) % 1);
    };
  u.guncelle(yon(50), new THREE.Vector3(0, 2, 0));
  const a = pay();
  u.guncelle(yon(50), new THREE.Vector3(77.7, 2, 91.3));
  const b = pay();
  for (const i of [0, 1]) expect(Math.min(Math.abs(a[i] - b[i]), 1 - Math.abs(a[i] - b[i]))).toBeLessThan(0.01);
});
test("uzak golge 0 ve 129 m kotunda da gozun cevresini orter", () => {
  for (const kot of [0, 129])
    for (const d of [12, 50]) {
      const u = new UzakGolge(2048, 700);
      u.guncelle(yon(d), new THREE.Vector3(400, kot + 2, -300));
      for (const [x, z] of [
        [0, 0],
        [200, 0],
        [0, -200],
      ]) {
        const q = new THREE.Vector3(400 + x, kot, -300 + z).applyMatrix4(u.matris);
        for (const v of [q.x, q.y, q.z]) {
          expect(v).toBeGreaterThan(0.02);
          expect(v).toBeLessThan(0.98);
        }
      }
    }
});
