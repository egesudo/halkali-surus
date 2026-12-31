import { readFileSync } from "node:fs";
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { kotOku } from "../src/oyun/dunya/yol";
import { kusYeri, suruAdimi } from "../src/oyun/dunya/yasam";
import { pazarMi } from "../src/oyun/dunya/yasam-plani";
import { noktalar } from "../src/ortak/bicim";
import { icinde } from "../src/ortak/geo";
const oku = (a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8"));
let l: ParcaVerisi[];
beforeAll(async () => {
  const t = oku("temel"),
    k = new ParcaKurucu(t, async (a) => oku(a));
  l = [];
  for (const a of (t.parcalar as string[]).filter((_, i) => i % 12 === 3)) l.push(await k.kur(a));
}, 60_000);

test("sokak yasami yolda ya da bina icinde degil", () => {
  let n = 0;
  for (const v of l)
    for (const [ad, q] of [...Object.entries(v.yasam.nesne), ...Object.entries(v.yasam.kisi)])
      for (let i = 0; i < q!.length; i += 4) {
        const [x, z] = [q![i], q![i + 1]];
        n++;
        expect(
          v.planlar.some((b) => icinde([x, z], b.zemin)),
          `${ad} ${x},${z} binada`,
        ).toBe(false);
        if (!ad.startsWith("tezgah") && !/bakan|satici/.test(ad))
          expect(v.yuzey.asfalt[kotOku(v.yuzey, x, z)[1]] === 1, `${ad} ${x},${z} yolda`).toBe(false);
      }
  expect(n).toBeGreaterThan(200);
});
test("her oge sehirde var, pazar kurulur", async () => {
  const t = oku("temel"),
    p = (t.alanlar as { t: string; p: number[] }[])
      .filter((a) => a.t === "otopark")
      .map((a) => noktalar(a.p))
      .filter(pazarMi);
  expect(p.length).toBeGreaterThanOrEqual(2);
  expect(p.length).toBeLessThan(12);
  const say: Record<string, number> = {};
  for (const v of l) {
    for (const [ad, q] of [...Object.entries(v.yasam.nesne), ...Object.entries(v.yasam.kisi)])
      say[ad] = (say[ad] ?? 0) + q!.length / 4;
    say.suru = (say.suru ?? 0) + v.yasam.suru.length / 3;
    say.bayrak = (say.bayrak ?? 0) + v.yasam.bayrak.length / 5;
    say.tel = (say.tel ?? 0) + v.yasam.tel.length / 6;
  }
  console.log(JSON.stringify(say));
  for (const ad of [
    "kedi_otur",
    "kedi_yat",
    "kopek_yat",
    "simit_arabasi",
    "semaver",
    "elektrik",
    "otur1",
    "cay",
    "suru",
    "bayrak",
    "tel",
  ])
    expect(say[ad], ad).toBeGreaterThan(0);
});
test("guvercin: yaklasinca ucar, basladigi yere iner, sakin gecene aldirmaz", () => {
  const s = { x: 0, z: 0, y: 0.15, t: 0, dx: 1, dz: 0, kus: [{ x: 0.5, z: 0.2, f: 0.4, hx: 0, hz: 1 }] };
  expect(suruAdimi(s, 0.1, [{ x: 12, z: 0, v: 1 }])).toBe(false);
  expect(s.t).toBe(0);
  expect(suruAdimi(s, 0.1, [{ x: 2, z: 0, v: 1.5 }])).toBe(true);
  const o = new THREE.Vector3();
  let en = 0,
    on = kusYeri(s, s.kus[0], 0, o).clone();
  expect(on.distanceTo(new THREE.Vector3(0.5, 0.15, 0.2))).toBeLessThan(0.05);
  let sic = 0;
  for (let i = 0; i < 100 && s.t > 0; i++) {
    suruAdimi(s, 0.1, []);
    if (!s.t) break;
    kusYeri(s, s.kus[0], s.t, o);
    en = Math.max(en, o.y);
    sic = Math.max(sic, o.distanceTo(on));
    on = o.clone();
  }
  expect(en).toBeGreaterThan(6);
  expect(sic).toBeLessThan(3);
  expect(on.distanceTo(new THREE.Vector3(0.5, 0.15, 0.2))).toBeLessThan(1.2);
  expect(s.t).toBe(0);
});
