import * as THREE from "three";
import { expect, test } from "vitest";
import type { Baglam } from "../src/oyun/sistem/baglam";
import { sesAdimi } from "../src/oyun/sistem/duyum";

test("trafik ve korna sesi aracin mutlak yuksekliginden gelir", () => {
  const arac = { id: 1, ad: "sedan", v: 8 },
    korna: number[] = [],
    motor: number[] = [],
    b = {
      cevre: { katta: (_x: number, _z: number, kot: number) => 119 + kot },
      trafik: { korna: [arac], t: { liste: [arac], kutu: () => ({ x: 5, y: 0.5, z: 0 }) }, carpma: () => 0 },
      ses: {
        trafikKornasi: (q: { y: number }) => korna.push(q.y),
        sirenCal: () => {},
        guncelle: (q: { yakin: { y: number }[] }) => motor.push(...q.yakin.map((v) => v.y)),
      },
      yasam: {},
      girdi: {},
      takip: {},
      hava: {},
      kol: {},
      k: { position: new THREE.Vector3() },
      oy: { konum: new THREE.Vector3(0, 119, 0), kimlik: {} },
      carpma: 0,
    } as unknown as Baglam;
  sesAdimi(b, 1 / 60, { gaz: 0, fren: 0, direksiyon: 0, elFreni: false });
  expect(korna).toEqual([119.5]);
  expect(motor).toEqual([119.5]);
});
