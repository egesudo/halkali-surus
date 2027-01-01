import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { parcaAdi } from "../src/ortak/bicim";
import { icinde } from "../src/ortak/geo";
import { icBicim } from "../src/oyun/dunya/ic-esya";
import { odaYeri, SECILI, type Oda } from "../src/oyun/dunya/ic-mekan";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import type { BinaPlani } from "../src/oyun/dunya/plan";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { Yuruyen } from "../src/oyun/oyuncu";

const oku = (ad: string) => JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")),
  k = new ParcaKurucu(oku("temel"), async (ad) => oku(ad)),
  tum = new Map<string, ParcaVerisi>(),
  l: { v: ParcaVerisi; p: BinaPlani; oda: Oda }[] = [];
beforeAll(async () => {
  await RAPIER.init();
  // Bina komsu parcaya yazilmis olabilir
  for (const ad of new Set(
    SECILI.flatMap(([, x, z]) => [-12, 12].flatMap((a) => [-12, 12].map((b) => parcaAdi(x + a, z + b)))),
  )) {
    const v = await k.kur(ad);
    tum.set(ad, v);
    for (const p of v.planlar) for (const oda of p.odalar ?? []) l.push({ v, p, oda });
  }
}, 120_000);

test("secilen bes dukkanin hepsi kurulur, oda binanin icinde kalir", () => {
  expect(l.map((q) => q.oda.tur).sort()).toEqual(["bakkal", "berber", "cay", "lokanta", "pastane"]);
  for (const { p, oda } of l) {
    for (const [x, o] of [
      [0, 0.3],
      [oda.x1 - oda.x0, 0.3],
      [0, oda.D],
      [oda.x1 - oda.x0, oda.D],
    ])
      expect(icinde(odaYeri(p, oda, x, o), p.zemin), oda.tur).toBe(true);
    expect(oda.nokta.some((n) => n.tur === "tezgah") || oda.tur === "berber").toBe(true);
    expect(oda.nokta.some((n) => n.tur !== "tezgah") || oda.tur === "bakkal").toBe(true);
    expect(oda.kisi.length).toBeGreaterThan(0);
  }
});
test("esya odanin icinde, birbirine girmez, kapinin onu bos", () => {
  for (const { oda } of l) {
    const W = oda.x1 - oda.x0,
      kutu = oda.esya.flatMap(([ad, x, o, aci]) => {
        const b = icBicim(ad).kutu;
        if (!b) return [];
        const c = Math.abs(Math.cos(aci)) > 0.7;
        return [{ ad, x, o, w: (c ? b[0] : b[1]) / 2, d: (c ? b[1] : b[0]) / 2 }];
      }),
      kx = (oda.kapi[0] + oda.kapi[1]) / 2 - oda.x0;
    for (const a of kutu) {
      expect(a.x - a.w, `${oda.tur} ${a.ad}`).toBeGreaterThan(-0.06);
      expect(a.x + a.w, `${oda.tur} ${a.ad} ${a.x}`).toBeLessThan(W + 0.06);
      expect(a.o - a.d, `${oda.tur} ${a.ad}`).toBeGreaterThan(-0.02);
      expect(a.o + a.d, `${oda.tur} ${a.ad}`).toBeLessThan(oda.D + 0.06);
      expect(Math.abs(a.x - kx) > a.w + 0.3 || a.o - a.d > 1.1, `${oda.tur} kapi onunde ${a.ad}`).toBe(true);
      for (const b of kutu)
        if (a !== b && !/sandalye|tabure/.test(a.ad + b.ad))
          expect(
            Math.abs(a.x - b.x) > a.w + b.w - 0.03 || Math.abs(a.o - b.o) > a.d + b.d - 0.03,
            `${oda.tur} ${a.ad}/${b.ad} ${a.o} ${b.o}`,
          ).toBe(true);
    }
  }
});
test("ic mekan ucgen butcesi", () => {
  for (const { v } of l)
    for (const m of v.mesh.filter((q) => q.ad === "ic-mekan")) {
      expect(m.nitelik.position.d.length / 9).toBeLessThan(60_000);
      expect([...m.nitelik.ic.d].every(Number.isFinite)).toBe(true);
    }
});
test("yuruyen sokaktan kapiya, iceri ve geri cikar; duvardan gecemez", () => {
  for (const { v, p, oda } of l) {
    const f = new FizikDunya();
    const on = odaYeri(p, oda, oda.kapi[0] - oda.x0, -1);
    for (const q of new Set([v, tum.get(parcaAdi(...on))!])) f.yuzey(q.yuzey.kose, q.yuzey.sira);
    f.yuzey(v.duvar.kose, v.duvar.sira);
    const kx = (oda.kapi[0] + oda.kapi[1]) / 2 - oda.x0,
      Y = (x: number, o: number) => {
        const q = odaYeri(p, oda, x, o);
        return new THREE.Vector3(q[0], 0, q[1]);
      },
      // Basamaksiz kapida onunden, basamakliysa sahanligin yanindan gelinir: iceriden disari yurunur
      bas = Y(kx, 1.4);
    bas.y = p.kot0 + oda.y0 + 0.05;
    const y = new Yuruyen(f, bas, 0),
      yuru = (h: THREE.Vector3, sn: number) => {
        for (let i = 0; i < sn * 120; i++) {
          const a = Math.atan2(h.x - y.konum.x, h.z - y.konum.z);
          if (Math.hypot(h.x - y.konum.x, h.z - y.konum.z) < 0.25) break;
          y.adim({ gaz: 1, fren: 0, direksiyon: 0, elFreni: false, kos: false }, a);
          f.adim();
        }
        return Math.hypot(h.x - y.konum.x, h.z - y.konum.z);
      };
    expect(Math.abs(y.konum.y - p.kot0 - oda.y0)).toBeLessThan(0.1);
    const disari = Y(kx, -0.75);
    expect(yuru(disari, 4), `${oda.tur} disari`).toBeLessThan(0.3);
    const geri = Y(kx, 1.4);
    expect(yuru(geri, 4), `${oda.tur} iceri`).toBeLessThan(0.3);
    expect(Math.abs(y.konum.y - p.kot0 - oda.y0), `${oda.tur} taban`).toBeLessThan(0.1);
    // Camdan ve yan duvardan gecilmez
    yuru(Y(oda.x1 - oda.x0 + 3, 1.4), 4);
    const q = Y(oda.x1 - oda.x0, 1.4);
    expect(Math.hypot(q.x - y.konum.x, q.z - y.konum.z)).toBeLessThan(0.6);
    f.kapat?.();
  }
}, 60_000);
