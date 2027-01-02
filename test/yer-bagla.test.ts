// Gercek isletmeler: birlestirme, binaya baglama, haritadaki sonuc.
import { expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { birlestir, yerBagla, zincirMi, type Yer } from "../araclar/yerler";
import type { Parca } from "../src/ortak/bicim";
import { TABELALAR, TURLER } from "../src/ortak/dukkan";
import type { Nokta } from "../src/ortak/geo";
import { ozAd, type YerKaydi } from "../src/ortak/yer";
import { yakinParcala } from "../src/oyun/dunya/bina";
import type { BinaPlani } from "../src/oyun/dunya/plan";
import { bolge } from "./bolge";
import { ELLE } from "../src/ortak/elle";

/** Cephedeki tabelalarin turleri, kurulus sirasiyla. */
const tabelalar = (p: BinaPlani) => (yakinParcala([p]).T.get("tabela")?.c ?? []).map((c) => TABELALAR[Math.round(c.r * 255)][2]);

const tur = (ad: string) => TURLER.findIndex((t) => t.ad === ad),
  yer = (ad: string | undefined, t: string, x: number, kaynak: Yer["kaynak"] = "acik", guven = 0.8): Yer => ({
    ad,
    tur: tur(t),
    p: [x, 0],
    kaynak,
    guven,
  }),
  adlar = (l: Yer[]) => l.map((y) => [y.ad, y.kaynak]);
test("ad ozeti: Turkce harf, tur ve semt sozcukleri duser", () => {
  expect(ozAd("Karakaş Eczanesi")).toEqual(["karakas"]);
  expect(ozAd("KARAKAS Pharmacy")).toEqual(["karakas"]);
  expect(ozAd("IŞIK Market Halkalı")).toEqual(["isik"]);
  expect(ozAd("Meydan Eczanesi")).toEqual(["meydan"]);
});
test("zincir adi basindan taninir, benzer ad karismaz", () => {
  expect(["A101 HalkaliMerkez", "ŞOK", "Migros Jet", "BİM"].map(zincirMi)).toEqual([true, true, true, true]);
  expect(zincirMi("Armonipark Popeyes")).toBe(true);
  expect(["Bimer Kırtasiye", "Şokella Kafe", "Floransa Giyim"].map(zincirMi)).toEqual([false, false, false]);
});
test("ayni dukkan farkli kaynakta tek kalir, farkli dukkanlar ayri kalir", () => {
  expect(adlar(birlestir([yer("Karakas Pharmacy", "eczane", 8), yer("Karakaş Eczanesi", "eczane", 0, "osm", 1)]))).toEqual([
    ["Karakaş Eczanesi", "osm"],
  ]);
  expect(birlestir([yer("Meydan Eczanesi", "eczane", 0, "osm"), yer("Meydan Eczanesi", "eczane", 300, "osm")])).toHaveLength(2);
  expect(birlestir([yer("Yıldız Kasap", "kasap", 0, "osm"), yer("Güven Kasap", "kasap", 10)])).toHaveLength(2);
  expect(
    adlar(birlestir([yer("ÇAvuŞOĞUllari Pastahanesİ", "pastane", 12), yer("Çavuşoğlu Pastanesi", "pastane", 0, "gozlem")])),
  ).toEqual([["Çavuşoğlu Pastanesi", "gozlem"]]);
  // Adi bilinmeyen kayit yalniz ayni turdeyse ayni yerdir; ayni kaynaktaki iki zincir market ayridir
  expect(birlestir([yer(undefined, "market", 5), yer(undefined, "market", 0, "osm")])).toHaveLength(1);
  expect(birlestir([yer(undefined, "market", 5), yer("Umut Bakkal", "bakkal", 0, "osm")])).toHaveLength(2);
  expect(birlestir([yer(undefined, "market", 5), yer(undefined, "market", 30)])).toHaveLength(2);
});
test("baglama: icindeki ve 9 m yakinindaki bina; uzak nokta ve cami almaz; en cok 6 tur", () => {
  const kare = (x: number): Nokta[] => [
      [x, -5],
      [x + 10, -5],
      [x + 10, 5],
      [x, 5],
    ],
    b = [
      { kimlik: 1, p: kare(0), tur: "konut" as const },
      { kimlik: 2, p: kare(100), tur: "cami" as const },
      { kimlik: 3, p: kare(200), tur: "sanayi" as const },
    ],
    bag = (...y: Yer[]) => [...yerBagla(y, b)].map(([k, l]) => [k, l.length]);
  expect(bag(yer("a", "kafe", 5))).toEqual([[1, 1]]);
  expect(bag(yer("a", "kafe", 18))).toEqual([[1, 1]]);
  expect(bag(yer("a", "kafe", 20))).toEqual([]);
  expect(bag(yer("a", "kafe", 105))).toEqual([]);
  expect(bag(yer("a", "kafe", 205), yer("b", "tamir", 205))).toEqual([[3, 1]]);
  expect(bag({ ...yer("a", "kafe", 60), bina: 1 })).toEqual([[1, 1]]);
  const cok = ["kafe", "market", "firin", "kasap", "manav", "eczane", "berber", "terzi"].map((t, i) =>
      yer(t, t, 5, i === 7 ? "gozlem" : i === 6 ? "osm" : "acik", 0.7 + i / 100),
    ),
    l = yerBagla(cok, b).get(1)!;
  expect(l.map((y) => y.ad)).toEqual(["terzi", "berber", "eczane", "manav", "kasap", "firin"]);
});
test("haritada: turu bilinen dukkanli bina en az 450, pastane yerinde, zincir adi yok", () => {
  const K = "public/harita/",
    s = new Map(
      readdirSync(K)
        .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
        .flatMap((f) => (JSON.parse(readFileSync(K + f, "utf8")) as Parca).b)
        .map((b) => [b.i, b.s]),
    );
  expect([...s.values()].filter((q) => q?.length).length).toBeGreaterThanOrEqual(450);
  expect(s.get(1177566516)?.[0]).toBe(tur("pastane"));
  const y = JSON.parse(readFileSync(`${K}yerler.json`, "utf8")) as YerKaydi[];
  for (const q of y) expect(s.get(q.b)).toContain(q.t);
  // Gercek marka adi yalniz elle modellenen kavsaktaki binada
  expect(y.filter((q) => zincirMi(q.ad ?? "")).map((q) => q.b)).toEqual([ELLE.sok]);
  expect(y.find((q) => q.b === 1177566516)).toEqual({ t: tur("pastane"), b: 1177566516, k: 0, ad: "Çavuşoğulları Pastanesi" });
});
test("turu bilinen dukkanlar cephenin ilk tabelalarinda, guven sirasiyla; kalani kuralla", () => {
  const { pl } = bolge(),
    duz = pl.find((p) => p.dukkanTurleri === undefined && tabelalar(p).length >= 4)!,
    turler = ["pastane", "eczane", "kasap"].map(tur);
  expect(duz).toBeTruthy();
  const t = tabelalar({ ...duz, dukkanTurleri: turler });
  expect(t.slice(0, 3)).toEqual(turler);
  expect(t).toHaveLength(tabelalar(duz).length);
});
