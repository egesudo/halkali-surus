import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { DIZIN_TUR, kamuTur, type DizinKaydi } from "../src/ortak/dizin";
import { ANLAR, Defter, EN_COK_FOTO, type Foto } from "../src/oyun/defter";
import { yerTani } from "../src/oyun/sistem/rehber";

const depo = (kota = Infinity) => {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (a: string) => m.get(a) ?? null,
    setItem: (a: string, v: string) => {
      if (v.length > kota) throw new Error("QuotaExceededError");
      m.set(a, v);
    },
  };
};
const ECZANE = DIZIN_TUR.indexOf("Eczane"),
  l = (kay = 0): DizinKaydi[] => [
    ["Meydan Eczanesi", ECZANE, 0 + kay, 0],
    ["Meydan Eczanesi", ECZANE, 300, 0],
    ["Merkez Camii", kamuTur("Cami"), 50, 50],
    ["Turgut Özal Caddesi", kamuTur("Sokak"), 10, 10],
  ];

test("yer bir kez yazilir, kayit yeniden acilinca durur; harita kayinca kaybolmaz", () => {
  const d = depo(),
    a = new Defter(d),
    y = l();
  a.dizinKoy(y);
  expect(a.yerGor(y[0], 1)).toBe(true);
  expect(a.yerGor(y[0], 2)).toBe(false);
  // Yazdiktan sonra yer kapisina tasindi, harita da 20 m kaydi
  const b = new Defter(d),
    z = l(20);
  b.dizinKoy(z);
  expect(b.noktalar()).toEqual([z[0]]);
  const e = b.bolumler(310, 0).find((q) => q.ad === "Hastane ve eczaneler")!;
  expect([e.gorulen.length, e.toplam]).toEqual([1, 2]);
  expect(e.yakin).toMatchObject({ k: z[1], u: 10 });
});
test("sokak ve an bir kez yazilir; haritada olmayan ad sayilmaz", () => {
  const d = depo(),
    a = new Defter(d);
  a.dizinKoy(l());
  expect(a.sokakGor("Turgut Özal Caddesi", 5)).toBe(true);
  expect(a.sokakGor("Turgut Özal Caddesi", 6)).toBe(false);
  expect(a.sokakGor("Uydurma Sokak")).toBe(false);
  expect(a.an("cay", 7)).toBe(true);
  expect(a.an("cay", 8)).toBe(false);
  const b = new Defter(d);
  expect(b.anGunu("cay")).toBe(7);
  expect(b.anGunu("simit")).toBeUndefined();
  b.dizinKoy(l());
  expect(b.bolumler(0, 0).at(-1)).toMatchObject({ ad: "Sokaklar", toplam: 1, gorulen: [{ gun: 5 }] });
});
test("bozuk kayitta saglam satir kalir; kapali ve dolu depoda oyun surer", () => {
  const d = depo();
  d.m.set("halkali-defter", '{"yer":[["a"],null,["Merkez Camii","Cami",50,50,3]],"an":[["yok",1],["kar",2]],"sokak":7}');
  d.m.set("halkali-foto", '[{"resim":"javascript:1"},3]');
  const a = new Defter(d);
  a.dizinKoy(l());
  expect(a.noktalar().map((k) => k[0])).toEqual(["Merkez Camii"]);
  expect(a.anGunu("kar")).toBe(2);
  expect(a.fotograflar).toEqual([]);
  for (const s of ["{", "[]", "5", '"x"']) {
    d.m.set("halkali-defter", s);
    d.m.set("halkali-foto", s);
    expect(new Defter(d).fotograflar).toEqual([]);
  }
  const kapali = new Defter({
    getItem: () => {
      throw new Error("SecurityError");
    },
    setItem: () => {
      throw new Error("SecurityError");
    },
  });
  expect(kapali.an("cay")).toBe(true);
  expect(kapali.anGunu("cay")).toBeDefined();
});
test("fotograf: en cok 40, eskisi kendiliginden silinmez, kaydedilemeyen gosterilmez", () => {
  const f = (gun: number): Foto => ({ gun, yer: "Meydan", an: "Yaz, 12.00", resim: "data:image/jpeg;base64,AA" }),
    d = depo(),
    a = new Defter(d);
  for (let i = 0; i < EN_COK_FOTO; i++) expect(a.fotoEkle(f(i))).toContain("girdi");
  expect(a.fotoEkle(f(99))).toContain("yer kalmadı");
  expect(a.fotograflar).toHaveLength(EN_COK_FOTO);
  a.fotoSil(a.fotograflar[0]);
  expect(new Defter(d).fotograflar.map((q) => q.gun).slice(0, 2)).toEqual([38, 37]);
  const dolu = new Defter(depo(20));
  expect(dolu.fotoEkle(f(1))).toContain("kaydedilemedi");
  expect(dolu.fotograflar).toEqual([]);
});
test("her gercek yer bir bolumdedir; her anin yeri yazilidir", () => {
  const dizin = JSON.parse(readFileSync("public/harita/dizin.json", "utf8")) as DizinKaydi[],
    a = new Defter(depo());
  a.dizinKoy(dizin);
  const b = a.bolumler(0, 0),
    sokak = kamuTur("Sokak");
  expect(b.slice(0, -1).reduce((t, q) => t + q.toplam, 0)).toBe(dizin.filter((k) => k[1] !== sokak).length);
  for (const q of b) expect(q.toplam, q.ad).toBeGreaterThan(0);
  for (const [ad, nerede] of Object.values(ANLAR)) expect(ad.length * nerede.length).toBeGreaterThan(0);
});
test("park uzaktan taninir, icindeki dukkan once gelir", () => {
  const park: DizinKaydi = ["Merkez Parkı", kamuTur("Park"), 0, 0],
    bufe: DizinKaydi = ["Eczane", ECZANE, 25, 0];
  expect(yerTani([park, bufe], 20, 0, 11)).toBe(bufe);
  expect(yerTani([park, bufe], -25, 0, 11)).toBe(park);
  expect(yerTani([park], -30, 0, 11)).toBeUndefined();
});
