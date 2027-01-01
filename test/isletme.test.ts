import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { kamuAdi, kamuAdlari } from "../araclar/kamu";
import type { Oge } from "../araclar/oku";
import { TURLER } from "../src/ortak/dukkan";
import { icinde, uzaklik, type Nokta } from "../src/ortak/geo";
import type { BinaKaydi, Parca, Temel } from "../src/ortak/bicim";
import { binaPlani } from "../src/oyun/dunya/plan";
import { dukkanlari, kapiX, levhaNo, LEVHALAR } from "../src/oyun/dunya/dukkanlar";
import { ESYA_KURALI, onEsyasi } from "../src/oyun/dunya/dukkan-esyasi";
import { NESNELER, nesneBirlestir, nesneGeo, nesneOlcu } from "../src/oyun/dunya/nesne";
import { cerceve, sahaPlani } from "../src/oyun/dunya/saha";
import { GOZ, GozDagitici } from "../src/oyun/dunya/tabela-bellegi";

const dort = (x: number, z: number, w: number, h: number): Nokta[] => [
  [x, z],
  [x + w, z],
  [x + w, z + h],
  [x, z + h],
];
const kayit = (ek: Partial<BinaKaydi> = {}): BinaKaydi => ({
  i: 7,
  t: "konut",
  p: dort(0, 0, 26, 12).flatMap((q) => q.map((v) => v * 10)),
  h: 158,
  s: [6, 11],
  ad: ["Ekrem Erkek Kuaförü", "Çavuşoğulları Pastanesi"],
  ...ek,
});
/** Guneyde sokak var. */
const duz = (_x: number, z: number) => (z > 15 ? 0 : 0.12);

test("bilinen dukkanlar cephenin ilk yerlerinde, kendi turu ve adiyla", () => {
  const [p] = binaPlani([kayit()], duz),
    l = dukkanlari(p);
  expect(l.length).toBeGreaterThan(2);
  expect(l.slice(0, 2).map((d) => [TURLER[d.tur].ad, d.ad])).toEqual([
    ["berber", "Ekrem Erkek Kuaförü"],
    ["pastane", "Çavuşoğulları Pastanesi"],
  ]);
  expect(l.slice(2).every((d) => !d.ad && !d.bilinen)).toBe(true);
  expect(l.every((d) => d.x1 > d.x0 && d.vitrinler.length <= 2)).toBe(true);
  expect(dukkanlari(p)).toBe(l);
});
test("adi yazilmayacak kayit kurmaca tabelayla kalir", () => {
  const [p] = binaPlani([kayit({ s: [0, 9], ad: [0, "Şükrü Usta Lokantası"] })], duz),
    l = dukkanlari(p);
  expect(l[0].ad).toBeUndefined();
  expect(l[0].bilinen).toBe(true);
  expect(l[1].ad).toBe("Şükrü Usta Lokantası");
});
test("yokusta dukkan sokak hizasindaki kata iner", () => {
  // Guneyde yer 3,6 m asagida
  const yer = (_x: number, z: number) => (z > 11 ? -3.6 : 0),
    k = [kayit()],
    [p] = binaPlani(k, duz, k, yer),
    l = dukkanlari(p).filter((d) => p.cepheler[d.cephe].d[1] > 0.9);
  expect(l.length).toBeGreaterThan(1);
  for (const d of l) {
    expect(Math.abs(p.kot0 + d.taban + 3.6)).toBeLessThan(1.1);
    for (const v of d.vitrinler) expect(p.kot0 + v.y0).toBeGreaterThan(-3.5);
  }
});
test("yerden yuksekte kalan dukkanin kapisina basamak konur", () => {
  const k = [kayit()],
    [p] = binaPlani(k, duz, k, (_x, z) => (z > 11 ? -1 : 0)),
    l = dukkanlari(p).filter((d) => p.cepheler[d.cephe].d[1] > 0.9),
    b = p.dukkanBasamak ?? [];
  expect(l.length).toBeGreaterThan(1);
  for (const d of l) {
    const q = b.find((s) => Math.abs(s.x - kapiX(d)) < 0.01);
    expect(q?.fark).toBeCloseTo(p.kot0 + d.taban + 1, 1);
    expect(kapiX(d)).toBeGreaterThan(d.x1 - 1.2);
  }
});
test("levha sirasi ayni ada hep ayni", () => {
  const a = levhaNo("Deneme", 3);
  expect(levhaNo("Deneme", 3)).toBe(a);
  expect(levhaNo("Deneme", 4)).not.toBe(a);
  expect(LEVHALAR[a]).toEqual({ ad: "Deneme", tur: 3 });
});
test("goz dagitici: cift goz vermez, istenmeyenin yerini alir, isteneni atmaz", () => {
  const g = new GozDagitici(3);
  expect(g.iste(new Set([1, 2, 3, 4])).length).toBe(3);
  expect(new Set(g.yer.values()).size).toBe(3);
  const y = g.iste(new Set([2, 3, 9]));
  expect(y).toEqual([[9, expect.any(Number), 1]]);
  expect([...g.yer.keys()].sort()).toEqual([2, 3, 9]);
  expect(new GozDagitici(8).iste(new Set([1, 2, 3, 4, 5]), 2).length).toBe(2);
});
test("her turun kurali var; esya kapinin onunu kapatmaz ve ust uste binmez", () => {
  for (const t of TURLER) expect(ESYA_KURALI[t.ad]?.length, t.ad).toBeGreaterThan(0);
  const gorulen = new Set<string>();
  for (let bina = 1; bina < 60; bina++)
    TURLER.forEach((t, tur) => {
      const d = { cephe: 0, x0: 2, x1: 8.2, vitrinler: [], tur, tabela: 0, taban: 0, bilinen: true },
        l = onEsyasi(bina, d).filter((e) => e.ad !== "berber");
      l.forEach((e, i) => {
        gorulen.add(e.ad);
        expect(ESYA_KURALI[t.ad].some((k) => k[0] === e.ad)).toBe(true);
        expect(e.x - e.r).toBeGreaterThanOrEqual(1.99);
        if (e.o < 0.9) expect(e.x + e.r).toBeLessThan(8.2 - 0.9);
        for (const k of l.slice(i + 1)) expect(Math.abs(k.x - e.x)).toBeGreaterThan(Math.min(e.r, k.r));
      });
    });
  expect(gorulen.size).toBeGreaterThan(12);
});
test("nesneler yerde durur, olculeri kaydina uyar", () => {
  for (const ad of NESNELER) {
    const g = nesneGeo(ad);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    if (ad !== "berber") expect(Math.abs(b.min.y), ad).toBeLessThan(0.12);
    expect(b.max.y, ad).toBeLessThan(nesneOlcu(ad).h + 0.5);
    expect(g.attributes.position.count / 3, ad).toBeLessThan(1700);
  }
  expect(nesneBirlestir([])).toBeUndefined();
  expect(nesneBirlestir([["bank", 1, 2, 3, 0]])!.attributes.position.count).toBe(nesneGeo("bank").attributes.position.count);
});
test("oyun parki: aletler icerde ve arali; saha: iki pota iceri bakar, cizgiler sahada", () => {
  const park = dort(10, 10, 18, 14),
    s = sahaPlani([{ o: "oyun", p: park }], () => true);
  expect(s.nesne.length).toBeGreaterThan(5);
  expect(s.nesne.some((n) => n[0] === "kaydirak")).toBe(true);
  s.nesne.forEach(([ad, x, z], i) => {
    expect(icinde([x, z], park)).toBe(true);
    for (const [b, X, Z] of s.nesne.slice(i + 1))
      expect(uzaklik([x, z], [X, Z])).toBeGreaterThan(nesneOlcu(ad).r + nesneOlcu(b).r);
  });
  const saha = dort(0, 0, 15, 28),
    b = sahaPlani([{ o: "basket", p: saha }], () => true),
    k = cerceve(saha);
  expect(k.U).toBeCloseTo(14);
  const pota = b.nesne.filter((n) => n[0] === "pota");
  expect(pota.length).toBe(2);
  for (const [, x, z, a] of pota) {
    // Cember sahanin ortasina dogru
    expect(uzaklik([x + Math.sin(a) * 2, z + Math.cos(a) * 2], [7.5, 14])).toBeLessThan(uzaklik([x, z], [7.5, 14]));
    expect(icinde([x, z], saha)).toBe(true);
  }
  for (const c of b.cizgi)
    for (let i = 1; i < c.length; i += 2) {
      expect(c[i]).toBeGreaterThan(0);
      expect(c[i]).toBeLessThan(15);
      expect(c[i + 1]).toBeGreaterThan(0);
      expect(c[i + 1]).toBeLessThan(28);
    }
  // Uygun olmayan yere konmaz
  expect(sahaPlani([{ o: "oyun", p: park }], () => false).nesne.length).toBe(0);
});
test("kamu adi: alandaki en buyuk kamu binasina bir kez; marka yazilmaz", () => {
  expect(kamuAdi("TED Atakent Koleji")).toBeUndefined();
  expect(kamuAdi("Acıbadem Üniversitesi Hastanesi")).toBeUndefined();
  const oge = (kimlik: number, etiket: Record<string, string>, p: Nokta[]): Oge => ({ kimlik, etiket, dugum: [], p }),
    b = (kimlik: number, p: Nokta[], tur = "kamu") => ({ kimlik, p, tur, sinif: "okul" as const }),
    s = kamuAdlari(
      {
        binalar: [oge(1, {}, dort(5, 5, 10, 10)), oge(2, {}, dort(30, 5, 30, 20)), oge(3, {}, dort(5, 40, 50, 40))],
        alanlar: [oge(90, { amenity: "school", name: "Gülten Öğretmen İlkokulu" }, dort(0, 0, 100, 100))],
        noktalar: [],
      },
      [b(1, dort(5, 5, 10, 10)), b(2, dort(30, 5, 30, 20)), b(3, dort(5, 40, 50, 40), "konut")],
    );
  expect([...s]).toEqual([[2, "Gülten Öğretmen İlkokulu"]]);
});

const oku = <T>(ad: string) => JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")) as T;
test("harita: gercek adlar tasinir, tek bakista gorunen levhalar bellege sigar", () => {
  const temel = oku<Temel>("temel"),
    l = temel.parcalar.flatMap((ad) => oku<Parca>(ad).b),
    adli = l.flatMap((b) => (b.ad ?? []).filter(Boolean).map(() => [b.p[0] / 10, b.p[1] / 10] as Nokta));
  expect(adli.length).toBeGreaterThan(450);
  expect(l.every((b) => !b.ad || b.ad.length === b.s!.length)).toBe(true);
  expect(l.filter((b) => b.kad).length).toBeGreaterThan(90);
  expect(l.some((b) => b.ad?.includes("Çavuşoğulları Pastanesi"))).toBe(true);
  // En genis yakin gorunum 80 m + pay; bina boyu icin 30 m eklenir
  expect(Math.max(...adli.map((q) => adli.filter((k) => uzaklik(q, k) < 115).length))).toBeLessThan(GOZ);
  for (const o of ["oyun", "basket", "futbol", "park"])
    expect(temel.alanlar.filter((a) => a.o === o).length, o).toBeGreaterThan(25);
});
