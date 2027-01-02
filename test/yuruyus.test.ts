import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { uzaklik } from "../src/ortak/geo";
import { icinde } from "../src/ortak/geo";
import { Arac, OTOMOBIL } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { doluluk, yayaAgi, Yayalar, yayaCarp, type AracDurumu, type YayaTuru, type YayaAgi } from "../src/oyun/yaya/yuruyus";
import { kapilar } from "../src/oyun/yaya/ugrak";
import { bolge } from "./bolge";
let b: ReturnType<typeof bolge>, ag: ReturnType<typeof yayaAgi>;
const TUR: YayaTuru[] = ["yetiskin", "yetiskin", "yasli", "cocuk"],
  merkez = { x: -436, z: -440 },
  DT = 1 / 30;
beforeAll(async () => {
  await FizikDunya.hazirla();
  b = bolge();
  ag = yayaAgi(b.ps, { asfaltta: b.yol.asfaltta, dolu: doluluk(b.pl, b.es.engeller) });
});
const kur = (n = 24, t = TUR) => new Yayalar(ag, n, t, merkez, 7);
const oto = (x: number, z: number, hx: number, hz: number): AracDurumu => ({
  x,
  z,
  yon: Math.atan2(hx, hz),
  hiz: [hx, hz],
  boy: 4.4,
  en: 2,
});

test("ag: kaldirimda, bagli, gecitler iki yakayi birlestirir", () => {
  expect(ag.dugum.length).toBeGreaterThan(600);
  expect(ag.dugum.filter((d) => b.yol.asfaltta(d.x, d.z)).length).toBe(0);
  expect(ag.gecit.length).toBeGreaterThan(4);
  const kalan = new Set(ag.dugum.keys()),
    parca: number[] = [];
  while (kalan.size) {
    const y = [kalan.values().next().value!];
    kalan.delete(y[0]);
    let n = 0;
    while (y.length) {
      n++;
      for (const k of ag.dugum[y.pop()!].k) if (kalan.delete(k)) y.push(k);
    }
    parca.push(n);
  }
  console.log("ag", ag.dugum.length, "en buyuk", Math.max(...parca), "gecit", ag.gecit.length);
  expect(parca.filter((n) => n >= 25).reduce((a, n) => a + n, 0)).toBeGreaterThan(ag.dugum.length * 0.85);
  expect(ag.dugum.filter((d) => d.k.length < 2).length).toBeLessThan(ag.dugum.length * 0.04);
  for (const g of ag.gecit) {
    const [u, v] = g.uc.map((i) => ag.dugum[i]);
    expect(u.k).toContain(g.uc[1]);
    expect(u.k.length).toBeGreaterThan(1);
    expect(v.k.length).toBeGreaterThan(1);
  }
});
test("90 saniye: hiz, ara, yol ve bina kurallari", () => {
  const y = kur(),
    hiz = new Map<number, number[]>(),
    hata: string[] = [];
  let yakin = 9,
    gecen = 0;
  const once = y.liste.map((p) => [p.x, p.z]),
    bas = y.liste.map((p) => [p.x, p.z]);
  for (let t = 0; t < 90; t += DT) {
    y.adim(DT, []);
    y.liste.forEach((p, i) => {
      const v = Math.hypot(p.x - once[i][0], p.z - once[i][1]) / DT;
      once[i] = [p.x, p.z];
      if (p.hal === "yuru" && p.hiz > p.dogal * 0.98) {
        const l = hiz.get(i) ?? [];
        l.push(v);
        hiz.set(i, l);
      }
      if (v > 1.6) hata.push(`hizli ${v}`);
      if (b.yol.asfaltta(p.x, p.z)) {
        gecen++;
        if (!ag.gecit.some((g) => uzaklik(g.p, [p.x, p.z]) < g.g / 2 + 1.6))
          hata.push(`yolda ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
      }
      for (let j = 0; j < i; j++) yakin = Math.min(yakin, Math.hypot(p.x - y.liste[j].x, p.z - y.liste[j].z));
    });
  }
  expect([...new Set(hata)].slice(0, 5)).toEqual([]);
  expect(yakin).toBeGreaterThan(0.5);
  expect(gecen).toBeGreaterThan(30);
  expect(y.liste.filter((p) => b.pl.some((q) => icinde([p.x, p.z], q.zemin))).length).toBe(0);
  for (const [i, l] of hiz) {
    const o = l.reduce((a, c) => a + c, 0) / l.length,
      yasli = y.liste[i].tur === "yasli";
    expect(o).toBeGreaterThan(yasli ? 0.78 : 1.05);
    expect(o).toBeLessThan(yasli ? 1.02 : 1.52);
  }
  expect(hiz.size).toBeGreaterThan(20);
  expect(y.liste.filter((p, i) => Math.hypot(p.x - bas[i][0], p.z - bas[i][1]) > 8).length).toBeGreaterThan(14);
  expect(new Set(y.liste.map((p) => p.faz.toFixed(3))).size).toBe(24);
});
test("2 saniye icinde carpacak aractan kaldirima kacar; geciste arac gelirken bekler", () => {
  let kacan = 0;
  for (const g of ag.gecit.slice(0, 8))
    for (const yn of [1, -1]) {
      const y = kur(1),
        p = y.liste[0],
        c = Math.cos(g.a) * yn,
        s = Math.sin(g.a) * yn,
        v = 13;
      y.gecide(0, ag.gecit.indexOf(g), 0.45);
      const bx = p.x,
        bz = p.z;
      let en = 9;
      for (let t = 0; t < 4; t += DT) {
        const d = v * (2 - t),
          a = oto(bx - c * d, bz - s * d, c * v, s * v);
        y.adim(DT, [a]);
        const u = (p.x - a.x) * c + (p.z - a.z) * s,
          w = -(p.x - a.x) * s + (p.z - a.z) * c;
        if (Math.abs(u) < 2.2) en = Math.min(en, Math.abs(w));
      }
      if (en > 1.05) kacan++;
      else console.log("kacamadi", g.p, en);
    }
  expect(kacan).toBe(Math.min(8, ag.gecit.length) * 2);
  const g = ag.gecit[0],
    y = kur(1),
    p = y.liste[0];
  y.gecide(0, 0, -0.02);
  const c = Math.cos(g.a),
    s = Math.sin(g.a);
  let t = 0;
  for (; t < 2.4; t += DT) {
    const d = 10 * (2.6 - t);
    y.adim(DT, [oto(g.p[0] - c * d, g.p[1] - s * d, c * 10, s * 10)]);
    expect(b.yol.asfaltta(p.x, p.z)).toBe(false);
  }
});
test("40 km/s ile gelen aracin onunden 0,8 saniyede 1 m kadar cekilir", () => {
  const cekilen: number[] = [];
  for (const [yanda, tohum] of [7, 1, 2, 3, 4, 5].flatMap((s) => [0, 0.4, -0.4].map((q) => [q, s]))) {
    const y = new Yayalar(ag, 1, TUR, merkez, tohum),
      p = y.liste[0],
      yon = p.yon,
      v = 11.1,
      [sx, sz] = [Math.sin(yon), Math.cos(yon)],
      bas = [p.x + sz * yanda, p.z - sx * yanda];
    let t = 0;
    const a = () => oto(bas[0] - sx * (20 - v * t), bas[1] - sz * (20 - v * t), sx * v, sz * v);
    for (; t < 0.8; t += DT) y.adim(DT, [a()]);
    const w = (p.x - bas[0]) * sz - (p.z - bas[1]) * sx;
    expect(p.hal).toBe("kac");
    cekilen.push(Math.abs(w + yanda));
  }
  // Duvar ya da bordur dibinde kacacak yer dardir: orada da 90 cm
  expect(Math.min(...cekilen)).toBeGreaterThan(0.9);
  expect(cekilen.filter((q) => q > 1).length).toBeGreaterThanOrEqual(cekilen.length - 2);
});
test("dusen yaya yurumez, kalkinca yoluna doner", () => {
  const y = kur(3),
    p = y.liste[0],
    [x, z] = [p.x, p.z];
  p.hal = "dustu";
  for (let t = 0; t < 2; t += DT) y.adim(DT, [], merkez);
  expect([p.x, p.z]).toEqual([x, z]);
  y.kaldir(0, 0);
  for (let t = 0; t < 6; t += DT) y.adim(DT, [], merkez);
  expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(2);
});
test("aracin yanina sikisan yaya icinden gecmez; uzakta kalan yakina tasinir", () => {
  const y = kur(20);
  y.liste.forEach((p, i) => {
    p.x = merkez.x + 300 + i;
  });
  y.adim(DT, [], merkez);
  expect(y.liste.filter((p) => Math.hypot(p.x - merkez.x, p.z - merkez.z) > 110).length).toBe(0);
  const z = kur(1),
    p = z.liste[0],
    a = { ...oto(p.x + 1.3, p.z, 0, 0.001), hiz: [0, 0] as [number, number] };
  for (let t = 0; t < 6; t += DT) {
    z.adim(DT, [a]);
    expect(Math.abs(p.x - a.x) > 1.0 || Math.abs(p.z - a.z) > 2.2).toBe(true);
  }
});
test("kopru altindaki yaya ustteki araci durdurmaz, ondan kacmaz", () => {
  const d = new FizikDunya();
  d.yuzey(new Float32Array([-400, 0, -400, 400, 0, -400, 400, 0, 400, -400, 0, 400]), new Uint32Array([0, 2, 1, 0, 3, 2]));
  const a = new Arac(d, OTOMOBIL, new THREE.Vector3(0, 0, -20), 0);
  d.adim();
  a.hizVer(12);
  for (let t = 0; t < 2.5; t += ADIM) {
    a.adim({ gaz: 0.5, fren: 0, direksiyon: 0, elFreni: false }, ADIM);
    expect(yayaCarp(a, [{ x: 0, z: 0, y: -5 }], ADIM)).toHaveLength(0);
    d.adim();
  }
  expect(a.konum.z).toBeGreaterThan(3);
  const y = kur(1),
    p = y.liste[0];
  p.y = 0;
  const o = { ...oto(p.x - 14, p.z, 12, 0), y: 5 };
  y.adim(DT, [o]);
  expect(p.hal).not.toBe("kac");
  y.adim(DT, [{ ...o, y: 0 }]);
  expect(p.hal).toBe("kac");
});
test("uykudaki yaya hic yoktur, uyaninca yakina yerlesir", () => {
  const y = kur(6);
  y.uyut(2, true);
  y.uyut(3, true);
  for (let t = 0; t < 3; t += DT) y.adim(DT, [], merkez);
  const uzak = (i: number) => Math.hypot(y.liste[i].x - merkez.x, y.liste[i].z - merkez.z);
  expect(uzak(2)).toBeGreaterThan(1e4);
  expect(uzak(3)).toBeGreaterThan(1e4);
  expect(uzak(0)).toBeLessThan(120);
  y.yenile();
  y.adim(DT, [], merkez);
  expect(uzak(2)).toBeGreaterThan(1e4);
  y.uyut(2, false);
  y.adim(DT, [], merkez);
  expect(uzak(2)).toBeLessThan(120);
});
test("yola savrulmus konteyner: yaya icinden gecmez, yanindan dolasir; gecidin yanindaki esya yayayi bekletmez", () => {
  let gecen = 0,
    toplam = 0;
  for (let i = 0; i < 12; i++) {
    const y = new Yayalar(ag, 1, TUR, merkez, 40 + i),
      p = y.liste[0];
    for (let t = 0; t < 2; t += DT) y.adim(DT, []);
    if (p.hal !== "yuru" || p.gercek < 0.5) continue;
    // Yuruyen kisinin onune, yolunun tam ortasina
    const s = Math.sin(p.yon),
      c = Math.cos(p.yon),
      e: AracDurumu = { x: p.x + s * 2.2, z: p.z + c * 2.2, yon: p.yon + 0.2, hiz: [0, 0], boy: 1.03, en: 1.44, esya: true },
      bas = [p.x, p.z];
    let ileri = 0;
    for (let t = 0; t < 14; t += DT) {
      y.adim(DT, [e]);
      const dx = p.x - e.x,
        dz = p.z - e.z,
        u = dx * Math.sin(e.yon) + dz * Math.cos(e.yon),
        w = dx * Math.cos(e.yon) - dz * Math.sin(e.yon);
      expect(Math.abs(u) > e.boy / 2 + 0.15 || Math.abs(w) > e.en / 2 + 0.15).toBe(true);
      ileri = Math.max(ileri, Math.hypot(p.x - bas[0], p.z - bas[1]));
    }
    toplam++;
    if (ileri > 5) gecen++;
  }
  expect(toplam).toBeGreaterThan(5);
  expect(gecen / toplam).toBeGreaterThan(0.8);
});
const ugrakli = () =>
  yayaAgi(b.ps, { asfaltta: b.yol.asfaltta, dolu: doluluk(b.pl, b.es.engeller) }, kapilar(b.pl, b.yol.yukseklik));
test("yaya dukkana girer, iceride gorunmez, ayni kapidan cikip yoluna doner", () => {
  const u = ugrakli();
  expect(u.ugrak!.length).toBeGreaterThan(15);
  const y = new Yayalar(u, 24, TUR, merkez, 5);
  let giren = 0,
    cikan = 0;
  const once = y.liste.map((p) => !!p.iceride);
  for (let i = 0; i < 90 * 30; i++) {
    const kon = y.liste.map((p) => [p.x, p.z]);
    y.adim(DT, []);
    y.liste.forEach((p, j) => {
      if (p.iceride && !once[j]) giren++;
      if (!p.iceride && once[j]) cikan++;
      else if (!p.iceride) expect(Math.hypot(p.x - kon[j][0], p.z - kon[j][1])).toBeLessThan(0.35);
      once[j] = !!p.iceride;
      // Gorunen yaya yalniz kendi kapisinda bina icine uzanir
      if (!p.iceride && p.asama === undefined) expect(b.pl.some((q) => icinde([p.x, p.z], q.zemin))).toBe(false);
    });
  }
  console.log("giren", giren, "cikan", cikan);
  expect(giren).toBeGreaterThan(3);
  expect(cikan).toBeGreaterThan(3);
});
test("durakta bekler, yola bakar; arac yaklasirsa cekilir", () => {
  const u = ugrakli(),
    d = u.dugum.findIndex((q) => q.k.length > 1 && !u.gecit.some((g) => Math.hypot(g.p[0] - q.x, g.p[1] - q.z) < 12)),
    q = u.dugum[d],
    k = u.dugum[q.k[0]];
  // Durulan yer dugumler arasindadir
  const yer = {
    tur: "durak" as const,
    cins: "durak" as const,
    x: (q.x + k.x) / 2,
    z: (q.z + k.z) / 2,
    ix: (q.x + k.x) / 2,
    iz: (q.z + k.z) / 2,
    yon: 1,
    n: d,
  };
  u.ugrak = [yer];
  const y = new Yayalar(u, 1, ["yetiskin"], merkez, 3),
    p = y.liste[0];
  Object.assign(p, { x: q.x, z: q.z, ugrak: yer, asama: 0 });
  for (let i = 0; i < 200; i++) y.adim(DT, []);
  expect(p.asama).toBe(2);
  expect(p.gercek).toBe(0);
  expect(Math.abs(p.yon - 1)).toBeLessThan(0.1);
  for (let i = 0; i < 112 * 30; i++) y.adim(DT, []);
  expect(p.ugrak).toBeUndefined();
});
test("cift yan yana yurur, ayrilmaz; kalabalikta ic ice gecmez", () => {
  const y = new Yayalar(ag, 12, TUR, merkez, 7, [
    [0, 1],
    [4, 5],
    [8, 9],
  ]);
  let yakin = 0,
    n = 0,
    en = 9;
  for (let i = 0; i < 60 * 30; i++) {
    y.adim(DT, []);
    if (i % 10) continue;
    for (const [a, c] of [
      [0, 1],
      [4, 5],
      [8, 9],
    ]) {
      const u = Math.hypot(y.liste[a].x - y.liste[c].x, y.liste[a].z - y.liste[c].z);
      n++;
      if (u < 2) yakin++;
      en = Math.min(en, u);
    }
  }
  console.log("yakinlik", yakin / n, "en yakin", en);
  expect(yakin / n).toBeGreaterThan(0.8);
  expect(en).toBeGreaterThan(0.45);
});
test("yolunu yitiren yaya en yakin acik dugume doner; butun semti yoklamaz", () => {
  let soru = 0;
  const say = { ...ag, asfaltta: (x: number, z: number) => (soru++, ag.asfaltta(x, z)) },
    y = new Yayalar(say as YayaAgi, 24, TUR, merkez, 7),
    don = (p: (typeof y.liste)[0]) => (y as unknown as { don(p: unknown): void }).don(p);
  for (const p of y.liste) {
    for (const [dx, dz] of [
      [0, 0],
      [4, 0],
      [-3, 5],
      [40, -30],
    ]) {
      const q = { ...p, x: p.x + dx, z: p.z + dz };
      soru = 0;
      don(q);
      expect(soru).toBeLessThan(24 * 120);
      const d = ag.dugum[q.hedef],
        u = Math.hypot(d.x - q.x, d.z - q.z);
      if (q.hedef === p.hedef) continue;
      for (let t = 0.4; t < u; t += 0.5)
        expect(ag.asfaltta(q.x + ((d.x - q.x) * t) / u, q.z + ((d.z - q.z) * t) / u)).toBe(false);
    }
  }
});
test("geldigi yeri olmayan yaya onu kapali hedefte takilip kalmaz", () => {
  // Hedef duvarin arkasinda: cevrede acik iki dugum daha var
  const dugum = [
      { x: 0, z: 6, k: [1] },
      { x: -6, z: 0, k: [0, 2] },
      { x: -12, z: 0, k: [1] },
    ],
    kucuk: YayaAgi = {
      dugum,
      gecit: [],
      asfaltta: () => false,
      dolu: (x, z, r) => Math.abs(x) < 3 + r && Math.abs(z - 2) < 0.3 + r,
    },
    y = new Yayalar(kucuk, 1, ["yetiskin"], { x: 0, z: 0 }, 3),
    p = y.liste[0];
  Object.assign(p, { x: 0, z: 0, yon: 0, son: -1, hedef: 0, hal: "yuru", takili: 0, ugrak: undefined });
  let enUzak = 0;
  for (let t = 0; t < 20; t += DT) {
    y.adim(DT, []);
    enUzak = Math.max(enUzak, Math.hypot(p.x, p.z));
  }
  expect(enUzak).toBeGreaterThan(5);
});
test("kapi icinde kurulan cift duvarin icinde kalmaz", () => {
  const kapi = ugrakli();
  for (let tohum = 1; tohum <= 25; tohum++) {
    const y = new Yayalar(kapi, 24, TUR, merkez, tohum, [
      [0, 9],
      [1, 10],
      [2, 11],
    ]);
    for (const i of [0, 1, 2, 9, 10, 11]) {
      const p = y.liste[i];
      expect(ag.dolu(p.x, p.z, 0.16), `tohum ${tohum} yaya ${i}`).toBe(false);
    }
  }
});
