import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { elleAlanda } from "../src/ortak/elle";
import { icinde, uzaklik, type Nokta } from "../src/ortak/geo";
import { CADDE, CEP, MEYDAN, meydanda, type MeydanAdi } from "../src/ortak/meydan";
import { LEVHA_BOY, MEYDAN_YERI } from "../src/oyun/dunya/elle/levha";
import { dizi } from "../src/oyun/dunya/elle/meydan/sokak";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { Arazi } from "../src/ortak/arazi";
import { kotCoklu } from "../src/oyun/dunya/yol";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
let v: ParcaVerisi, kot: (x: number, z: number) => number;
beforeAll(async () => {
  const k = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad));
  v = await k.kur("3_-4");
  const a = new Arazi();
  a.ekle("3_-4", v.arazi);
  kot = kotCoklu([v.yuzey], a).yukseklik;
}, 60000);
const bina = (ad: MeydanAdi) => v.planlar.find((p) => p.i === MEYDAN[ad])!;

test("fotograftaki yedi yapi yerinde ve boyunda", () => {
  for (const ad of Object.keys(MEYDAN) as MeydanAdi[]) expect(bina(ad)?.elle, ad).toBe(true);
  // Cadde boyunca guneyden kuzeye: cami, kafe, ofis, is yeri, okul
  const z = (["cami", "kafe", "mavi", "fit", "okul"] as const).map((ad) => bina(ad).orta[1]);
  expect([...z].sort((a, b) => b - a)).toEqual(z);
  expect(bina("santiye").orta[0]).toBeLessThan(bina("cami").orta[0] - 50);
  expect(bina("mavi").kat).toBe(5);
  expect(bina("fit").kat).toBe(4);
  expect(bina("okul").kat).toBe(4);
  expect(bina("santiye").kat).toBe(3);
});
test("cami onu yolla ayni duzlukte, yapilar ne gomulu ne havada", () => {
  for (const q of [
    [870, -820],
    [872, -812],
    [880, -800],
  ] as Nokta[])
    expect(Math.abs(kot(...q) - 108.6), String(q)).toBeLessThan(0.5);
  for (const ad of Object.keys(MEYDAN) as MeydanAdi[]) {
    const b = bina(ad);
    for (const c of b.cepheler)
      for (const q of c.acikliklar) {
        const m = (q.x0 + q.x1) / 2,
          f = kot(c.a[0] + c.u[0] * m + c.d[0] * 0.8, c.a[1] + c.u[1] * m + c.d[1] * 0.8) - b.kot0;
        expect(Math.abs(f), `${ad} kapisi`).toBeLessThan(0.45);
      }
  }
});
test("cadde ve cep yolu acik: yolda bina, duba, levha yok", () => {
  for (const [l, yari] of [
    [CADDE, 4.6],
    [CEP, 1.7],
  ] as const)
    for (const pay of [-yari, 0, yari])
      for (const { q } of dizi(l, pay, 1)) {
        expect(v.planlar.some((p) => icinde(q, p.ust))).toBe(false);
        // Cep yolunun agzi caddenin icindedir
        const e = v.esya.engeller.find((e) => uzaklik([e.x, e.z], q) < e.r);
        expect(e, String(q)).toBeUndefined();
      }
  expect(v.esya.engeller.filter((e) => e.r === 0.2 && e.h === 0.36).length).toBeGreaterThan(60);
});
test("rastgele esya yok, cizim sonlu ve butceli", () => {
  expect(elleAlanda([868, -820])).toBe(true);
  for (const l of [v.esya.konteyner, v.esya.masa, v.esya.ayak]) expect(l.some(([x, z]) => meydanda([x, z]))).toBe(false);
  const l = v.mesh.filter((m) => m.ek.hep);
  expect(l.length).toBeLessThanOrEqual(7);
  let n = 0;
  for (const m of l) {
    for (const a of Object.values(m.nitelik)) expect(a.d.every(Number.isFinite), m.ad).toBe(true);
    n += ((m.indeks?.length ?? 0) / 3) * (m.ornek ? m.ornek.length / 16 : 1);
  }
  expect(n).toBeGreaterThan(40000);
  expect(n).toBeLessThan(260000);
  expect(l.find((m) => m.ad === "simge-levha")!.malzeme).toContain("meydan");
});
test("camiye cadde tarafindaki kapidan girilir", () => {
  const k = v.yaya.ugrak!.filter((u) => u.cins === "cami" && u.tur === "kapi" && uzaklik([u.x, u.z], [879, -819]) < 6);
  expect(k.length).toBe(1);
});
test("meydanin tabela dokusunda gozler ust uste binmez ve tasmaz", () => {
  const l = Object.entries(MEYDAN_YERI);
  for (const [a, [x, y, w, h]] of l) {
    expect(x + w <= LEVHA_BOY[0] && y + h <= LEVHA_BOY[1], a).toBe(true);
    for (const [b, [p, q, r, t]] of l)
      if (a < b) expect(x < p + r && p < x + w && y < q + t && q < y + h, `${a}-${b}`).toBe(false);
  }
});
