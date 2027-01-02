import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { SOKAK, ELLE, elleAlanda, koseden, koseye, KARADUT_YOL, PARK_EDEN } from "../src/ortak/elle";
import { icinde, type Nokta } from "../src/ortak/geo";
import { parkTarafi } from "../src/oyun/arac/park";
import { seritYeri } from "../src/oyun/dunya/cevre";
import { LEVHA_BOY, LEVHA_YERI } from "../src/oyun/dunya/elle/levha";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
const v = {} as Record<string, ParcaVerisi>;
beforeAll(async () => {
  const k = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad));
  for (const ad of ["5_-4", "5_-5"]) v[ad] = await k.kur(ad);
}, 60000);
const planlar = () => Object.values(v).flatMap((q) => q.planlar),
  bina = (ad: keyof typeof ELLE) => planlar().find((p) => p.i === ELLE[ad])!;

test("kavsagin bes binasi fotograftaki yerinde, yonunde ve boyunda", () => {
  const orta = (ad: keyof typeof ELLE) => koseye(bina(ad).orta);
  for (const ad of Object.keys(ELLE) as (keyof typeof ELLE)[]) expect(bina(ad).elle, ad).toBe(true);
  // Can Apartmani kuzeydogu, Sok guneydogu, kule guneybati, beyaz ve sari bina kuzeybatida
  expect(orta("can").map(Math.sign)).toEqual([1, 1]);
  expect(orta("sok").map(Math.sign)).toEqual([-1, 1]);
  expect(orta("kule").map(Math.sign)).toEqual([-1, -1]);
  expect(orta("beyaz").map(Math.sign)).toEqual([1, -1]);
  expect(orta("sari")[0]).toBeGreaterThan(orta("beyaz")[0]);
  expect(bina("kule").kat).toBe(12);
  expect(bina("can").kat).toBe(4);
  // Beyaz bina ile sari bina arasi bostur
  for (const e of [-9, -15, -25]) expect(planlar().some((p) => icinde(koseden(30, e), p.ust))).toBe(false);
});
test("sokak ve cadde olculen genislikte, duvarlar yola girmez", () => {
  const y = oku<Parca>("5_-4").y;
  expect(y.find((q) => q.i === KARADUT_YOL)!.g).toBe(67);
  expect(y.find((q) => q.i === 87725548)!.g).toBe(80);
  for (let s = -30; s < 55; s += 2.5)
    for (const e of [-3.2, 0, 3.2]) expect(planlar().some((p) => icinde(koseden(s, e), p.zemin))).toBe(false);
});
test("cizim sonlu, butceli ve az cagrili; baska yerde elle bina yok", () => {
  const l = v["5_-4"].mesh.filter((m) => m.ek.hep);
  expect(l.length).toBeLessThanOrEqual(6);
  let n = 0;
  for (const m of l) {
    for (const a of Object.values(m.nitelik)) expect(a.d.every(Number.isFinite), m.ad).toBe(true);
    n += ((m.indeks?.length ?? 0) / 3) * (m.ornek ? m.ornek.length / 16 : 1);
  }
  expect(n).toBeGreaterThan(20000);
  expect(n).toBeLessThan(150000);
  expect(l.find((m) => m.ad === "simge-levha")!.malzeme).toContain("karadut");
});
test("kavsakta rastgele agac, direk ve konteyner yok; yollar acik", () => {
  for (const q of Object.values(v)) {
    expect(q.esya.konteyner.some(([x, z]) => elleAlanda([x, z]))).toBe(false);
    expect(q.esya.masa.some(([x, z]) => elleAlanda([x, z]))).toBe(false);
  }
  const hepsi = Object.values(v).flatMap((q) => q.esya.engeller),
    agac = Object.values(v).flatMap((q) => q.esya.agac.filter(([x, z]) => elleAlanda([x, z])));
  expect(agac.length).toBe(3);
  const serit = hepsi.filter(({ x, z }) => {
    const [s, e] = koseye([x, z] as Nokta);
    return s > -40 && s < 70 && Math.abs(e) < 3;
  });
  expect(serit).toEqual([]);
});
test("1. Karadut'ta araclar yalniz bati kaldirimina yanasir", () => {
  expect(parkTarafi({ i: KARADUT_YOL, s: 4, t: true, g: 6.7, k: 0 })).toBe(1);
  let n = 0;
  for (const { park } of Object.values(v))
    for (let i = 0; i < park.arac.length; i += 6) {
      const [s, e] = koseye([park.arac[i], park.arac[i + 1]]);
      if (s < 12 || s > 60 || Math.abs(e) > 5) continue;
      n++;
      expect(e).toBeLessThan(-2);
    }
  expect(n).toBeGreaterThanOrEqual(PARK_EDEN.length);
});
test("serit ve baslangic yeri park etmis araclarin disinda", () => {
  const { s } = JSON.parse(readFileSync("public/harita/trafik.json", "utf8")) as { s: { p: number[] }[] },
    sokaklar = Object.values(v).flatMap((q) => q.sokaklar),
    park = Object.values(v).flatMap(({ park: { arac: a } }) =>
      Array.from({ length: a.length / 6 }, (_, i) => koseye([a[i * 6], a[i * 6 + 1]])),
    );
  let n = 0;
  for (const { p } of s)
    for (let i = 2; i < p.length * 5 - 10; i++) {
      // Nokta araliklari uzun: her parca onda bire bolunur
      const j = Math.floor(i / 10) * 2,
        t = (i % 10) / 10,
        ara = (k: number) => (p[k] * (1 - t) + p[k + 2] * t) / 10,
        [a, e] = koseye([ara(j), ara(j + 1)]);
      if (a < 16 || a > 58 || Math.abs(e) > 3.4) continue;
      n++;
      expect(e).toBeCloseTo(0.85, 0);
    }
  expect(n).toBeGreaterThan(0);
  for (const a of [20, 30, 40, 50, 61]) {
    const y = seritYeri(sokaklar, () => 0, ...koseden(a, 2), 0),
      [b, e] = koseye([y.x, y.z]);
    // Sokak tek yon, kavsaga dogru
    expect(Math.sin(y.yon) * SOKAK[0] + Math.cos(y.yon) * SOKAK[1]).toBeLessThan(-0.99);
    for (const [c, f] of park) if (Math.abs(c - b) < 6 && Math.abs(f) < 4) expect(e - f).toBeGreaterThan(2.1);
  }
});
test("tabela dokusunda gozler ust uste binmez ve tasmaz", () => {
  const l = Object.entries(LEVHA_YERI);
  for (const [a, [x, y, w, h]] of l) {
    expect(x + w <= LEVHA_BOY[0] && y + h <= LEVHA_BOY[1], a).toBe(true);
    for (const [b, [p, q, r, t]] of l)
      if (a < b) expect(x < p + r && p < x + w && y < q + t && q < y + h, `${a}-${b}`).toBe(false);
  }
});
test("pastanenin ici acik, Sok'un ve kulenin kapisi sokaktan girilir", () => {
  expect(bina("can").odalar?.some((o) => o.tur === "pastane")).toBe(true);
  const kapi = Object.values(v).flatMap((q) => q.yaya.ugrak!.filter((u) => u.tur === "kapi"));
  for (const ad of ["sok", "can", "kule"] as const)
    expect(
      kapi.some((k) =>
        bina(ad).cepheler.some((c) => {
          const m = (k.x - c.a[0]) * c.u[0] + (k.z - c.a[1]) * c.u[1],
            o = (k.x - c.a[0]) * c.d[0] + (k.z - c.a[1]) * c.d[1];
          return m > 0 && m < c.L && Math.abs(o - 0.62) < 0.05;
        }),
      ),
      ad,
    ).toBe(true);
});
