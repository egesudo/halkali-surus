import { beforeAll, describe, expect, test } from "vitest";
import * as THREE from "three";
import { MODEL_PARCALARI } from "../src/oyun/arac/hasar";
import { Direksiyon, ELLER, kalkis, parmak, SurucuIk, type SurusHali } from "../src/oyun/arac/surucu";
import { TASITLAR, type TasitAdi } from "../src/oyun/arac/tasitlar";
import { TakipKamera, YAYA_KAMERA } from "../src/oyun/kamera";
import { ikiKemik } from "../src/oyun/yaya/ik";
import { Insan, InsanModeli, Klipler, OTURAN_KALCA } from "../src/oyun/yaya/insan";
import { readFileSync } from "node:fs";
import { glbOku } from "./glb";

const KOKPITLI = Object.entries(TASITLAR).filter(([, t]) => t.kokpit) as [TasitAdi, (typeof TASITLAR)[TasitAdi]][];
const rastgele = (t: number) => () => (t = (t * 16807) % 2147483647) / 2147483647;
const dunya = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

test("iki kemik: uc hedefe varir, dirsek kutba bakar, erisilmeyen hedefte sayi bozulmaz", () => {
  const R = rastgele(7),
    r = (a: number) => (R() - 0.5) * 2 * a;
  for (let n = 0; n < 1500; n++) {
    const kok = new THREE.Group(),
      ust = new THREE.Group(),
      alt = new THREE.Group(),
      uc = new THREE.Group();
    kok.position.set(r(5), r(5), r(5));
    kok.quaternion.setFromEuler(new THREE.Euler(r(3), r(3), r(3)));
    ust.quaternion.setFromEuler(new THREE.Euler(r(3), r(3), r(3)));
    alt.position.set(0.3, 0, 0);
    uc.position.set(0.26, 0.01, 0);
    kok.add(ust);
    ust.add(alt);
    alt.add(uc);
    const o = dunya(kok),
      uzak = n % 5 === 0 ? 3 : 0.06 + R() * 0.48,
      hedef = new THREE.Vector3(r(1), r(1), r(1)).normalize().multiplyScalar(uzak).add(o),
      kutup = new THREE.Vector3(r(1), r(1), r(1)).add(o);
    ikiKemik(ust, alt, uc, hedef, kutup);
    const e = dunya(uc),
      d = dunya(alt);
    expect(Number.isFinite(e.x + e.y + e.z)).toBe(true);
    if (uzak < 3) expect(e.distanceTo(hedef)).toBeLessThan(1e-6);
    const y = hedef.clone().sub(o).normalize(),
      yan = (q: THREE.Vector3) => q.clone().sub(o).addScaledVector(y, -q.clone().sub(o).dot(y));
    if (yan(d).length() > 1e-3) expect(yan(d).dot(yan(kutup))).toBeGreaterThan(0);
  }
});
test("eller: her surus seklinde kendi araliginda kalir, ikisi birden birakmaz, duzelince yerine doner", () => {
  const R = rastgele(11),
    d = new Direksiyon();
  let teker = 0,
    hedef = 0,
    tutus = 0;
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 40 === 0) hedef = [0, 0.64, -0.64, (R() - 0.5) * 1.2][Math.floor(R() * 4)];
    teker += Math.max(-2.3 / 60, Math.min(2.3 / 60, hedef - teker));
    const once = d.eller.map((e) => e.t);
    d.guncelle(1 / 60, teker);
    expect(d.eller.filter((e) => e.t < 1).length).toBeLessThan(2);
    d.eller.forEach((e, j) => {
      expect(e.faz).toBeGreaterThanOrEqual(ELLER[e.y].aralik[0] - 1e-9);
      expect(e.faz).toBeLessThanOrEqual(ELLER[e.y].aralik[1] + 1e-9);
      if (once[j] === 1 && e.t < 1) tutus++;
    });
  }
  expect(tutus).toBeGreaterThan(40);
  for (let i = 0; i < 180; i++) d.guncelle(1 / 60, 0);
  expect(d.aci).toBeCloseTo(0, 5);
  for (const e of d.eller) expect(Math.abs(e.faz - ELLER[e.y].faz)).toBeLessThan(0.31);
  // Bekleyen direksiyonda el bir daha kipirdamaz
  const f = d.eller.map((e) => e.faz);
  for (let i = 0; i < 300; i++) d.guncelle(1 / 60, 0);
  expect(d.eller.map((e) => e.faz)).toEqual(f);
});
test("el degistirirken avuc simitten kopmaz; parmaklar isaretten serceye dogru kapanir", () => {
  for (let t = 0; t <= 1; t += 0.01) {
    expect(kalkis(t)).toBeLessThan(0.015);
    for (const p of [1, 2, 3, 4]) expect(parmak(t, p)).toBeGreaterThan(0.44);
  }
  expect([1, 2, 3, 4].map((p) => parmak(1, p))).toEqual([1, 1, 1, 1]);
  const k = [1, 2, 3, 4].map((p) => parmak(0.72, p));
  for (let i = 1; i < 4; i++) expect(k[i]).toBeLessThan(k[i - 1]);
});
test("birakilan direksiyon kendiliginden ortaya doner, sert durmaz ve cok az asar", () => {
  const d = new Direksiyon();
  for (let i = 0; i < 120; i++) d.guncelle(1 / 60, 0.5);
  expect(d.aci).toBeCloseTo(2, 3);
  let en = 0,
    once = d.aci,
    hiz = 0,
    ivme = 0;
  for (let i = 0; i < 90; i++) {
    d.guncelle(1 / 60, 0);
    const h = (d.aci - once) * 60;
    ivme = Math.max(ivme, Math.abs(h - hiz));
    [once, hiz] = [d.aci, h];
    en = Math.min(en, d.aci);
  }
  expect(d.aci).toBe(0);
  expect(en).toBeGreaterThan(-0.06);
  expect(ivme).toBeLessThan(7);
});
describe("gercek iskelet", () => {
  const modeller: InsanModeli[] = [];
  beforeAll(async () => {
    const klip = new Klipler(await glbOku("hareket"), JSON.parse(readFileSync("public/varlik/model/hareket.json", "utf8")));
    for (const [ad, c] of [
      ["genc_erkek", "m"],
      ["genc_kadin", "f"],
    ] as const)
      modeller.push(new InsanModeli(await glbOku(`${ad}-yuksek`), klip, c, "yetiskin"));
  });
  test.each(KOKPITLI)("%s: bilekler simitte, ayaklar pedalda, govde koltukta kalir", (_, T) => {
    const K = T.kokpit!;
    for (const m of modeller) {
      const kisi = new Insan(m, 0, 0),
        M = new THREE.Matrix4().compose(
          new THREE.Vector3(40, 7, -90),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 2.1, -0.08)),
          new THREE.Vector3(1, 1, 1),
        ),
        kok = new THREE.Scene(),
        R = rastgele(5),
        h: SurusHali = { aci: 0, gaz: 0, fren: 0, vites: 1, elle: true, ivme: new THREE.Vector3() };
      kok.add(kisi.grup);
      kisi.grup.quaternion.setFromRotationMatrix(M);
      kisi.grup.position.set(K.kalca[0], K.kalca[1] - OTURAN_KALCA, K.kalca[2]).applyMatrix4(M);
      kisi.guncelle(3, 0, 0, 0, "otur");
      const ik = new SurucuIk(kisi, K),
        b = new THREE.Vector3(),
        ters = M.clone().invert();
      let el = 0,
        ayak = 0;
      for (let i = 0; i < 900; i++) {
        kisi.guncelle(1 / 60, 0, 0, 0, "otur");
        h.aci = 0.64 * Math.sin(i / 37) * Math.sin(i / 11);
        h.gaz = R();
        h.fren = i % 90 > 60 ? R() : 0;
        h.vites = 1 + (Math.floor(i / 200) % 4);
        h.ivme.set(Math.sin(i / 20) * 9, Math.sin(i) * 20, Math.cos(i / 31) * 9);
        if (i === 300) ik.carp(12);
        ik.guncelle(1 / 60, h, M);
        for (const e of ik.simit.eller) {
          if (e.y === "R" && i % 200 < 50) continue; // sag el vites kolunda olabilir
          const u = dunya(kisi.kemik(`Bip01_${e.y}_Hand`)).applyMatrix4(ters);
          el = Math.max(el, u.distanceTo(ik.bilek(e.faz, kalkis(e.t), b)));
        }
        const t = dunya(kisi.kemik("Bip01_L_Toe0")).applyMatrix4(ters);
        ayak = Math.max(ayak, t.distanceTo(b.set(...K.pedal.sol.yer)));
        expect(Number.isFinite(dunya(kisi.kemik("Bip01_Head")).x)).toBe(true);
      }
      expect(el).toBeLessThan(0.03);
      expect(ayak).toBeLessThan(0.13);
      const bas = dunya(kisi.kemik("Bip01_Head")).applyMatrix4(ters);
      expect(Math.abs(bas.x - K.kalca[0])).toBeLessThan(0.15);
      expect(bas.y).toBeLessThan(T.olcu.yuk + 0.1);
      kisi.kapat();
    }
  });
});
test("modeldeki direksiyon parcasi, ellerin sandigi yerde ve boydadir; baska aracta yoktur", async () => {
  const g = await glbOku("tasit-yuksek");
  g.scene.updateMatrixWorld(true);
  for (const ad of ["deville", "sedan", "hatchback", "minibus"] as const) {
    const a = (g.scene.getObjectByName(`${ad}-opak`) as THREE.Mesh).geometry,
      M = g.scene.getObjectByName(`${ad}-opak`)!.matrixWorld,
      kutu = new THREE.Box3(),
      p = new THREE.Vector3();
    for (let i = 0; i < a.attributes.uv.count; i++)
      if (Math.floor(a.attributes.uv.getY(i) * 16) === MODEL_PARCALARI.length)
        kutu.expandByPoint(p.fromBufferAttribute(a.attributes.position as THREE.BufferAttribute, i).applyMatrix4(M));
    const K = TASITLAR[ad].kokpit;
    expect(kutu.isEmpty()).toBe(!K);
    if (!K) continue;
    const { yer, r } = K.direksiyon;
    // Simidin ustu one egiktir: donus eksenine dik durmazsa donerken yalpalar
    let ust = new THREE.Vector3(0, -9, 0);
    for (let i = 0; i < a.attributes.uv.count; i++)
      if (Math.floor(a.attributes.uv.getY(i) * 16) === MODEL_PARCALARI.length) {
        p.fromBufferAttribute(a.attributes.position as THREE.BufferAttribute, i).applyMatrix4(M);
        if (p.y > ust.y) ust = p.clone();
      }
    expect(Math.atan2(ust.z - K.direksiyon.yer[2], ust.y - K.direksiyon.yer[1])).toBeCloseTo(K.direksiyon.egim, 1);
    expect(kutu.getCenter(p).distanceTo(new THREE.Vector3(...yer))).toBeLessThan(0.03);
    expect(Math.abs(kutu.max.x - yer[0] - r)).toBeLessThan(0.02);
  }
});
test("C sirasi: iceriden gorunum yalniz DeVille'de; baska araca gecince ya da inince sira bozulmaz", () => {
  const k = new THREE.PerspectiveCamera(58, 1, 0.12, 100),
    t = new TakipKamera(k, () => null, TASITLAR.deville.kamera),
    h = {
      konum: new THREE.Vector3(3, 2, 1),
      donus: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1),
      hiz: 5,
    },
    on = new THREE.Vector3();
  const sira = [0, 1, 2, 3, 4].map(() => (t.degistir(), t.gorunum));
  expect(sira).toEqual([1, 2, 3, 0, 1]);
  t.gorunum = 3;
  t.sifirla(h);
  expect(k.getWorldDirection(on).dot(new THREE.Vector3(Math.sin(1), 0, Math.cos(1)))).toBeGreaterThan(0.98);
  expect(k.position.distanceTo(h.konum)).toBeLessThan(1.5);
  for (const a of [TASITLAR.sedan.kamera, YAYA_KAMERA]) {
    t.gorunum = 3;
    t.ayarla(a);
    expect(t.gorunum).toBe(0);
    t.sifirla(h);
    expect(Number.isFinite(k.position.x)).toBe(true);
  }
});
