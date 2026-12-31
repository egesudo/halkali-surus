import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { Insan, InsanModeli, Klipler } from "../src/oyun/yaya/insan";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
let klip: Klipler;
/** Dokular Node'da acilmaz; yalniz iskelet ve yuzey okunur. */
async function oku(ad: string): Promise<GLTF> {
  await MeshoptDecoder.ready;
  io.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const d = await io.read(`public/varlik/model/${ad}.glb`);
  d.getRoot()
    .listTextures()
    .forEach((t) => t.dispose());
  d.getRoot()
    .listExtensionsUsed()
    .forEach((e) => {
      if (/meshopt|webp/i.test(e.extensionName)) e.dispose();
    });
  const b = await io.writeBinary(d);
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, "");
}
beforeAll(async () => {
  klip = new Klipler(await oku("hareket"), JSON.parse(readFileSync("public/varlik/model/hareket.json", "utf8")));
});
/** Basan ayagin yerdeki kaymasi (m) ve en alt noktanin yerden sapmasi. */
function olc(i: Insan, v: number, sn = 4) {
  const u = new THREE.Vector3(),
    iz: Record<string, THREE.Vector3[]> = {},
    DT = 1 / 60;
  let z = 0,
    alt = 9,
    acik = 0;
  for (let t = 0; t < 1; t += DT) i.guncelle(DT, v, 0);
  for (let t = 0; t < sn; t += DT) {
    z += v * DT;
    i.grup.position.set(0, 0, z);
    i.guncelle(DT, v, 0);
    i.grup.updateMatrixWorld(true);
    let en = 9;
    for (const a of ["L", "R"]) {
      i.kemik(`Bip01_${a}_Toe0`).getWorldPosition(u);
      (iz[a] ??= []).push(u.clone());
      en = Math.min(en, u.y);
    }
    alt = Math.min(alt, en);
    acik = Math.max(acik, Math.abs(iz.L.at(-1)!.z - iz.R.at(-1)!.z));
  }
  let kay = 0;
  for (const l of Object.values(iz)) {
    let bas: THREE.Vector3 | undefined,
      n = 0;
    for (const q of l) {
      if (q.y < alt + 0.012) {
        bas ??= q;
        if (++n > 2) kay = Math.max(kay, Math.hypot(q.x - bas.x, q.z - bas.z));
      } else {
        bas = undefined;
        n = 0;
      }
    }
  }
  return { kay, alt, adim: acik };
}
test.each([
  ["genc_erkek", "yetiskin", 1.13, 1.4],
  ["genc_kadin", "yetiskin", 1.13, 1.4],
  ["takim_elbiseli", "yasli", 0.83, 0.97],
  ["erkek_cocuk", "cocuk", 1.12, 1.28],
] as const)("%s: ayak kaymaz, yere basar, ileri bakar", async (ad, tur, a, b) => {
  const m = new InsanModeli(await oku(`${ad}-dusuk`), klip, ad === "genc_kadin" ? "f" : "m", tur, tur === "yasli"),
    x = new Insan(m, 0.3),
    y = new Insan(m, 0.8),
    p = olc(x, a),
    q = olc(y, b);
  for (const o of [p, q]) {
    expect(o.kay).toBeLessThan(0.03);
    expect(Math.abs(o.alt - m.tabanY)).toBeLessThan(0.02);
  }
  expect(q.adim).toBeGreaterThan(p.adim * (tur === "cocuk" ? 0.999 : 1.01));
  expect(m.boy).toBeGreaterThan(tur === "cocuk" ? 1.1 : 1.55);
  expect(m.boy).toBeLessThan(2);
  const d = new Insan(m, 0.1);
  for (let i = 0; i < 90; i++) d.guncelle(1 / 60, 0, 0);
  d.grup.updateMatrixWorld(true);
  expect(olc(d, 0, 1).kay).toBeLessThan(0.03);
  expect(new Set(m.malzemeler).size).toBeGreaterThan(0);
  const s = new THREE.Vector3(),
    t = new THREE.Vector3();
  d.kemik("Bip01_L_Foot").getWorldPosition(s);
  d.kemik("Bip01_L_Toe0").getWorldPosition(t);
  expect(t.z).toBeGreaterThan(s.z);
});
