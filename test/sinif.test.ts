import { expect, test } from "vitest";
import { SINIFLAR, sinifi, tohum } from "../src/ortak/sinif";
import { cevreKur, sinifBul } from "../araclar/sinif";
import type { Ham, Oge } from "../araclar/oku";
import type { Nokta } from "../src/ortak/geo";
const bina = (etiket: Record<string, string>, kimlik = 5): Oge => ({ kimlik, etiket, dugum: [], p: [] });
const kare = (x: number, z: number, a: number): Nokta[] => [
  [x, z],
  [x + a, z],
  [x + a, z + a],
  [x, z + a],
];
test("etiket, ad ve cevre sinifi belirler", () => {
  const s = (e: Record<string, string>, t: "konut" | "kamu" | "sanayi" | "cami", kat = 4, m2 = 300, c = {}) =>
    sinifBul(bina(e), t, kat, m2, c);
  expect(s({ building: "mosque" }, "cami")).toBe("cami");
  expect(s({ building: "industrial" }, "sanayi")).toBe("sanayi");
  expect(s({ building: "school" }, "kamu")).toBe("okul");
  expect(s({ building: "yes", name: "Söğütlüçeşme Gündüz Çocuk Bakım Evi" }, "kamu")).toBe("okul");
  expect(s({ building: "hospital", name: "Acıbadem Üniversitesi Hastanesi" }, "kamu")).toBe("hastane");
  expect(s({ building: "yes", name: "Ağız ve Diş Sağlığı Merkezi" }, "kamu")).toBe("hastane");
  expect(s({ building: "yes", name: "İZÜ Yemekhanesi" }, "kamu")).toBe("universite");
  expect(s({ building: "commercial", name: "Olimpia Çarşısı" }, "kamu")).toBe("carsi");
  expect(s({ building: "commercial" }, "kamu", 9)).toBe("isMerkezi");
  expect(s({ building: "yes" }, "kamu", 3, 900, { kurum: "okul" })).toBe("okul");
  expect(s({ building: "yes" }, "konut", 1, 90)).toBe("tekKat");
  expect(s({ building: "yes" }, "konut", 9, 500, { yerlesim: { ad: "TOKİ Göl Konutları", m2: 4e4 } })).toBe("topluKonut");
  expect(s({ building: "yes" }, "konut", 9, 500, { yerlesim: { ad: "İstanbul Sarayları", m2: 4e4 } })).toBe("site");
});
test("apartmanlarin bir kismi yeni, cogu eski", () => {
  const n = Array.from({ length: 400 }, (_, i) => sinifBul(bina({ building: "yes" }, i * 77 + 3), "konut", 5, 200, {}));
  const yeni = n.filter((v) => v === "yeniApartman").length;
  expect(yeni + n.filter((v) => v === "eskiApartman").length).toBe(400);
  expect(yeni).toBeGreaterThan(50);
  expect(yeni).toBeLessThan(150);
});
test("en icteki alan grubu verir; adsiz dev mahalle grup degildir", () => {
  const h = {
      alanlar: [
        { kimlik: 1, etiket: { landuse: "residential", name: "Büyük Site" }, dugum: [], p: kare(0, 0, 200) },
        { kimlik: 2, etiket: { amenity: "school" }, dugum: [], p: kare(10, 10, 50) },
        { kimlik: 3, etiket: { landuse: "residential" }, dugum: [], p: kare(1000, 0, 700) },
      ],
    } as unknown as Ham,
    f = cevreKur(h),
    a = f([30, 30]),
    b = f([150, 150]);
  expect(a.kurum).toBe("okul");
  expect(a.grup).not.toBe(b.grup);
  expect(b.yerlesim?.ad).toBe("Büyük Site");
  expect(f([1300, 300]).grup).toBeUndefined();
});
test("kayitta sinif yoksa ture gore secilir", () => {
  expect(sinifi("konut")).toBe("eskiApartman");
  expect(sinifi("kamu", SINIFLAR.indexOf("okul"))).toBe("okul");
  expect(tohum(12, 3)).toBe(tohum(99, 3));
  expect(tohum(12)).toBe(12);
});
