import { readFileSync } from "node:fs";
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { KOSMA, Oyuncu, YURUME } from "../src/oyun/oyuncu";
import { PARK_ALAN, PARK_TURLERI } from "../src/oyun/arac/park";
import { ParkAraclari } from "../src/oyun/arac/park-araclari";
import { MOTOR_SESI, motorDongusu } from "../src/oyun/ses";
import { TASITLAR, type TasitAdi } from "../src/oyun/arac/tasitlar";
import { icinde, type Nokta } from "../src/ortak/geo";
import { seritHatti, type TrafikAgi } from "../src/oyun/trafik/serit";

const oku = (a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")),
  BOS = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
const kurulum = async (duvar?: [number, number, number, number], egim = 0, ad: TasitAdi = "sedan") => {
  await FizikDunya.hazirla();
  const f = new FizikDunya();
  if (egim) {
    const B = 200;
    f.yuzey(
      new Float32Array([-B, -B * egim, -B, B, -B * egim, -B, B, B * egim, B, -B, B * egim, B]),
      new Uint32Array([0, 2, 1, 0, 3, 2]),
    );
  } else f.kutu(0, -0.5, 0, 200, 0.5, 200);
  f.adim();
  if (duvar) f.kutu(duvar[0], 1, duvar[1], duvar[2], 1, duvar[3]);
  const park = new ParkAraclari(f, { yukseklik: (_x: number, z: number) => z * egim, hazir: () => true }),
    oy = new Oyuncu(f, park, (_x, z) => z * egim, { ad, renk: new THREE.Color(), no: 1 }, new THREE.Vector3(0, 0, 0), 0);
  f.adim();
  return {
    f,
    park,
    oy,
    sur: (sn: number, g = {}, kam = 0) => {
      for (let i = 0; i < sn * 120; i++) {
        park.fizik(oy.konum.x, oy.konum.z);
        if (oy.arac) oy.arac.adim({ ...BOS, ...g }, 1 / 120);
        else oy.yuruyen!.adim({ ...BOS, ...g }, kam);
        f.adim();
      }
    },
  };
};

test("durunca inilir, arac yerinde kalir, geri binilir", async () => {
  const { oy, park, sur } = await kurulum();
  sur(1);
  const k = oy.konum.clone();
  expect(oy.degis()).toBeUndefined();
  expect(oy.arac).toBeNull();
  expect(park.sayi).toBe(1);
  expect(oy.konum.x - k.x).toBeGreaterThan(TASITLAR.sedan.olcu.en / 2);
  expect(oy.oneri()).toContain("Bin");
  sur(2, { gaz: 1 }, Math.PI / 2);
  expect(oy.konum.x).toBeGreaterThan(3.5);
  expect(oy.oneri()).toBeUndefined();
  expect(oy.degis()).toMatch(/taşıt/);
  sur(2.2, { fren: 1 }, Math.PI / 2);
  expect(oy.konum.x).toBeGreaterThan(TASITLAR.sedan.olcu.en / 2);
  expect(oy.degis()).toBeUndefined();
  expect(oy.arac!.konum.distanceTo(k)).toBeLessThan(0.3);
  expect(park.sayi).toBe(0);
  sur(2, { gaz: 1 });
  expect(oy.konum.z).toBeGreaterThan(2);
});
test("en dik sokakta her tasittan inilir, inen kisi yerde durur", async () => {
  for (const ad of Object.keys(TASITLAR) as TasitAdi[])
    for (const egim of [0.2, -0.2]) {
      const { oy, sur } = await kurulum(undefined, egim, ad);
      sur(1, { elFreni: true });
      const kapi = new THREE.Vector3(TASITLAR[ad].kapi[0], 0, TASITLAR[ad].kapi[1])
        .applyQuaternion(oy.arac!.donus)
        .add(oy.arac!.konum);
      expect(oy.degis(), `${ad} ${egim}`).toBeUndefined();
      // Kendi kapisindan iner, baska kosesinden degil
      expect(Math.hypot(oy.konum.x - kapi.x, oy.konum.z - kapi.z), `${ad} ${egim} kapi`).toBeLessThan(0.3);
      sur(0.5);
      expect(Math.abs(oy.konum.y - oy.konum.z * egim), `${ad} ${egim}`).toBeLessThan(0.15);
      expect(oy.degis(), `${ad} ${egim} binis`).toBeUndefined();
    }
});
test("hizliyken inilmez, sol yan duvarsa sagdan inilir", async () => {
  const a = await kurulum();
  a.sur(4, { gaz: 1 });
  expect(a.oy.degis()).toMatch(/dur/);
  expect(a.oy.arac).not.toBeNull();
  const b = await kurulum([1.4, 0, 0.3, 6]);
  b.sur(0.5);
  expect(b.oy.degis()).toBeUndefined();
  expect(b.oy.konum.x).toBeLessThan(-0.9);
});
test("yuruyus ve kosu hizi, duvardan gecmez", async () => {
  const { oy, sur } = await kurulum([12, 0, 0.3, 20]);
  sur(0.3);
  oy.degis();
  const x = oy.konum.x;
  sur(2, { gaz: 1 }, Math.PI / 2);
  expect((oy.konum.x - x) / 2).toBeGreaterThan(YURUME * 0.8);
  expect((oy.konum.x - x) / 2).toBeLessThan(YURUME * 1.05);
  sur(0.8, { gaz: 1, kos: true }, Math.PI / 2);
  expect(oy.yuruyen!.gercek).toBeCloseTo(KOSMA, 0);
  sur(5, { gaz: 1, kos: true }, Math.PI / 2);
  expect(oy.konum.x).toBeLessThan(11.6);
  expect(oy.konum.x).toBeGreaterThan(11);
});
test("birakilan araclar sinirli kalir, uzaktakinin govdesi silinir", async () => {
  const { f, park, sur, oy } = await kurulum();
  const n = f.dunya.bodies.len();
  for (let i = 0; i < 30; i++)
    park.birak("hatchback", new THREE.Color(), i, new THREE.Vector3(8 + i * 5, 0, 20), new THREE.Quaternion());
  sur(0.5);
  expect(park.sayi).toBeLessThanOrEqual(14);
  expect(park.engeller(0, 0).length).toBe(park.sayi);
  const dolu = f.dunya.bodies.len();
  expect(dolu).toBeLessThanOrEqual(n + 14);
  oy.arac!.yerlestir(new THREE.Vector3(-150, 0, -150), 0);
  sur(0.5);
  expect(f.dunya.bodies.len()).toBe(n);
});
test("park etmis araca carpinca itilir ve trafige engel olarak bildirilir", async () => {
  const { park, sur, oy } = await kurulum();
  park.ekle("p", { arac: [0, 14, 0, 1, 0.5, 3], cizgi: [] });
  expect(park.engeller(0, 0)).toHaveLength(0);
  sur(1);
  expect(park.engeller(0, 0)).toHaveLength(0);
  sur(3.5, { gaz: 1 });
  const [e] = park.engeller(0, 0);
  expect(e.z).toBeGreaterThan(14.3);
  expect(oy.konum.z).toBeLessThan(e.z - 3.5);
});
test("motor sesi: sessiz ya da bozuk degil, dongu dikissiz, devirle hizlanir", () => {
  let t = 1;
  const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
  for (const [ad, m] of Object.entries(MOTOR_SESI)) {
    const d = motorDongusu(m, 1100, 24000, r);
    let guc = 0,
      en = 0,
      fark = 0;
    d.forEach((v, i) => {
      guc += v * v;
      en = Math.max(en, Math.abs(v));
      if (i) fark = Math.max(fark, Math.abs(v - d[i - 1]));
    });
    expect(Number.isFinite(guc), ad).toBe(true);
    expect(en).toBeLessThanOrEqual(1);
    expect(Math.sqrt(guc / d.length), ad).toBeGreaterThan(0.06);
    expect(Math.abs(d[0] - d[d.length - 1])).toBeLessThanOrEqual(fark);
    expect(d.length / 24000).toBeCloseTo((120 / 1100) * 8, 2);
  }
});

let k: ParcaKurucu;
const ORNEK = ["-2_-4", "2_-3", "-4_4", "1_-6"];
beforeAll(() => {
  k = new ParcaKurucu(oku("temel"), async (a) => oku(a));
});
test("park plani: tekrar edilebilir, bina icinde ve trafik seridinde degil, ust uste binmez", async () => {
  const ag = oku("trafik") as TrafikAgi,
    hat = ag.s.map((s, i) => seritHatti(s, i));
  let n = 0,
    seritte = 0;
  for (const ad of ORNEK) {
    const v = await k.kur(ad),
      p = v.park.arac;
    expect((await k.kur(ad)).park).toEqual(v.park);
    const l: number[][] = [];
    for (let i = 0; i < p.length; i += PARK_ALAN) l.push(p.slice(i, i + PARK_ALAN));
    n += l.length;
    const bina: Nokta[][] = v.planlar.map((b) => b.ust),
      yakin = hat.filter((h) => h.x.some((x, i) => l.some((q) => Math.hypot(q[0] - x, q[1] - h.z[i]) < 40)));
    l.forEach(([x, z, , t], i) => {
      expect(bina.some((b) => icinde([x, z], b))).toBe(false);
      for (const q of l.slice(i + 1)) expect(Math.hypot(q[0] - x, q[1] - z)).toBeGreaterThan(1.5);
      const en = TASITLAR[PARK_TURLERI[t]].olcu.en / 2;
      if (yakin.some((h) => h.x.some((a, j) => Math.hypot(a - x, h.z[j] - z) < en + 0.85))) seritte++;
    });
  }
  expect(n).toBeGreaterThan(250);
  expect(seritte).toBe(0);
}, 20_000);
