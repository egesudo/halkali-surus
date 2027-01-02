import { expect, test } from "vitest";
import * as THREE from "three";
import { aynaKamerasi } from "../src/oyun/goruntu/yansima/ayna";
import { TASITLAR } from "../src/oyun/arac/tasitlar";

const T = TASITLAR.deville,
  goz = new THREE.Vector3(...T.kamera.ic!);
test("aynalar: goz camin arkasina yansir, arkadaki araci ve yan seridi dogru yanda gosterir", () => {
  const k = new THREE.PerspectiveCamera(),
    M = new THREE.Matrix4().compose(
      new THREE.Vector3(120, 8, -40),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 1.2, 0)),
      new THREE.Vector3(1, 1, 1),
    ),
    gorur = (i: number, x: number, y: number, z: number) => {
      aynaKamerasi(k, T.kokpit!.aynalar![i], goz, M);
      return new THREE.Vector3(x, y, z).applyMatrix4(M).project(k);
    },
    icinde = (p: THREE.Vector3) => Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > -1 && p.z < 1;
  // Ic ayna: 25 m arkadaki arac; aynadaki sol, aracin da soludur (x arti sol)
  expect(icinde(gorur(0, 0, 0.8, -25))).toBe(true);
  // Yan aynalar kendi yanlarindaki seridi gosterir, oteki yani gostermez
  expect(icinde(gorur(1, 3.4, 0.8, -18))).toBe(true);
  expect(icinde(gorur(1, -3.4, 0.8, -18))).toBe(false);
  expect(icinde(gorur(2, -3.4, 0.8, -18))).toBe(true);
  expect(icinde(gorur(2, 3.4, 0.8, -18))).toBe(false);
  // Kameranin ham goruntusunde sol sagda durur; levhanin dokusu ters cevrildigi icin surucu onu solunda gorur
  expect(gorur(0, 2, 0.8, -25).x).toBeGreaterThan(gorur(0, -2, 0.8, -25).x);
  // Ondeki nesne hicbir aynada gorunmez
  for (const i of [0, 1, 2]) expect(icinde(gorur(i, 0, 0.8, 25))).toBe(false);
});
