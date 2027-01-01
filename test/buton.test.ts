import { readFileSync } from "node:fs";
import * as THREE from "three";
import { expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { butonGeo, butonKur } from "../src/oyun/dunya/buton";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { kotCoklu } from "../src/oyun/dunya/yol";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;

test("butonun yuzleri disa, yansiticilari gelen ve giden araca bakar", () => {
  const g = butonGeo(),
    n = g.attributes.normal,
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    expect(n.getX(i) * p.getX(i) + n.getY(i) * 0.02 + n.getZ(i) * p.getZ(i)).toBeGreaterThan(0);
    if (uv.getY(i)) expect(Math.abs(n.getZ(i))).toBeGreaterThan(0.3);
  }
  const o = butonKur([{ x: 1, y: 2, z: 3, u: [1, 0], egim: 0.1, renk: "sari" }], new THREE.Material())!,
    e = new THREE.Matrix4();
  o.getMatrixAt(0, e);
  expect(e.determinant()).toBeCloseTo(1);
  expect(new THREE.Vector3(0, 0, 1).transformDirection(e).y).toBeCloseTo(0.1, 2);
});
test("butonlar bulvarda yolun ustunde durur, ust uste gelmez", async () => {
  const k = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad)),
    renk = new Set<string>();
  let n = 0;
  for (const ad of (process.env.PARCA ?? "-4_-4,1_-1,2_-5").split(",")) {
    const v = await k.kur(ad),
      { yukseklik } = kotCoklu([v.yuzey], { oku: () => 0 } as never),
      q = v.mesh.filter((m) => m.ad === "buton");
    expect(q.length).toBeLessThan(2);
    if (!q.length) continue;
    const o = q[0].ornek!,
      yer: number[][] = [];
    expect(q[0].renk!.length).toBe((o.length / 16) * 3);
    let havada = 0;
    for (let i = 0; i < o.length; i += 16) {
      const [x, y, z] = o.subarray(i + 12, i + 15);
      renk.add([...q[0].renk!.subarray((i / 16) * 3, (i / 16) * 3 + 3)].map((c) => c.toFixed(1)).join());
      const h = yukseklik(x, z, y + 0.3);
      // 0: komsu parcaya tasan ucta bu parcanin yuzeyi yoktur
      if (h && Math.abs(h - y) > 0.03) havada++;
      yer.push([x, y, z]);
      n++;
    }
    const cift = yer.filter((a, i) =>
      yer.some((b, j) => j < i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.3),
    ).length;
    expect(havada / yer.length).toBeLessThan(0.01);
    expect(cift / yer.length).toBeLessThan(0.01);
  }
  expect(n).toBeGreaterThan(200);
  expect(renk.size).toBe(3);
}, 90000);
