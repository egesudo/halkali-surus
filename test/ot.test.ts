import * as THREE from "three";
import { expect, test } from "vitest";
import { Otlar } from "../src/oyun/dunya/ot";

const dolu = (o: Otlar) => {
  const m = new THREE.Matrix4();
  const l: THREE.Vector3[] = [];
  for (const b of o.obekler)
    for (let i = 0; i < b.count; i++) {
      b.getMatrixAt(i, m);
      if (m.elements[0] || m.elements[2]) l.push(new THREE.Vector3().setFromMatrixPosition(m));
    }
  return l;
};
const K = new THREE.Vector3(100, 5, -40);

test("ot yalniz cimde biter, yerin kotunda durur", () => {
  const o = new Otlar(
    { r: 10, n: 4 },
    (x) => (x > 100 ? 3 : undefined),
    () => true,
  );
  o.guncelle(0.016, K, true);
  const l = dolu(o);
  expect(l.length).toBeGreaterThan(50);
  for (const p of l) {
    expect(p.x).toBeGreaterThan(100);
    expect(p.y).toBeCloseTo(2.99, 3);
    expect(Math.hypot(p.x - K.x, p.z - K.z)).toBeLessThan(18);
  }
  o.kapat();
});
test("bir karede az sayida hucre yenilenir; kamera gidince eski yer bosalir", () => {
  let n = 0;
  const o = new Otlar(
    { r: 10, n: 1 },
    () => (n++, 0),
    () => true,
  );
  o.guncelle(0.016, K);
  expect(n).toBeLessThanOrEqual(28);
  for (let i = 0; i < 10; i++) o.guncelle(0.016, K);
  n = 0;
  o.guncelle(0.016, K);
  expect(n).toBe(0);
  const B = new THREE.Vector3(160, 5, -40);
  o.guncelle(0.016, B, true);
  for (const p of dolu(o)) expect(Math.abs(p.x - B.x)).toBeLessThan(14);
  o.kapat();
});
test("harita parcasi inmeden hucre kurulmus sayilmaz", () => {
  let hazir = false;
  const o = new Otlar(
    { r: 6, n: 1 },
    () => 0,
    () => hazir,
  );
  o.guncelle(0.016, K, true);
  expect(dolu(o).length).toBe(0);
  hazir = true;
  o.guncelle(0.016, K, true);
  expect(dolu(o).length).toBe(64);
  o.kapat();
});
test("otu olmayan obek cizilmez, olanin kuresi butun otlarini sarar", () => {
  let yari = false;
  const o = new Otlar(
    { r: 20, n: 4 },
    (x) => (yari && x > 100 ? 3 : undefined),
    () => true,
  );
  o.guncelle(0.016, K, true);
  expect(o.obekler.filter((b) => b.visible).length).toBe(0);
  yari = true;
  o.guncelle(0.016, new THREE.Vector3(500, 5, 0), true);
  o.guncelle(0.016, K, true);
  const acik = o.obekler.filter((b) => b.visible),
    m = new THREE.Matrix4(),
    p = new THREE.Vector3();
  expect(acik.length).toBeGreaterThan(4);
  expect(acik.length).toBeLessThan(13);
  for (const b of acik)
    for (let i = 0; i < b.count; i++) {
      b.getMatrixAt(i, m);
      if (m.elements[5]) expect(b.boundingSphere!.containsPoint(p.setFromMatrixPosition(m))).toBe(true);
    }
  o.kapat();
});
