import * as THREE from "three";
import { expect, test } from "vitest";
import { AYARLAR } from "../src/oyun/goruntu/kalite";
import { ISLAK } from "../src/oyun/goruntu/yansima/islak";
import { KupYansima } from "../src/oyun/goruntu/yansima/kup";

test("yansima haritasi karede bir yuz cizer; altisi bitince ve ayni yerden kullanilir", () => {
  const yuzler: number[] = [],
    yerler: string[] = [],
    r = {
      shadowMap: { autoUpdate: true },
      autoClear: false,
      getRenderTarget: () => null,
      setRenderTarget: (h: unknown, y?: number) => h && yuzler.push(y!),
      render: (_: unknown, k: THREE.Camera) =>
        yerler.push(new THREE.Vector3().setFromMatrixPosition(k.matrixWorld).toArray().join()),
    } as unknown as THREE.WebGLRenderer,
    k = new KupYansima(new THREE.Scene());
  for (let i = 0; i < 6; i++) {
    expect(ISLAK.kupYer.value.w).toBe(0);
    k.guncelle(r, new THREE.Vector3(i, 0, 0));
  }
  expect(yuzler).toEqual([0, 1, 2, 3, 4, 5]);
  expect(new Set(yerler).size).toBe(1);
  expect(ISLAK.kupYer.value.w).toBe(1);
  expect(r.shadowMap.autoUpdate).toBe(true);
  k.kapat();
  expect(ISLAK.kupYer.value.w).toBe(0);
});
test("agir ekler yalniz yuksek kalitede", () => {
  for (const a of ["orta", "dusuk"] as const)
    expect([AYARLAR[a].yansima, AYARLAR[a].farGolgesi, AYARLAR[a].yumusakGolge, AYARLAR[a].ao]).toEqual([
      false,
      false,
      false,
      false,
    ]);
});
