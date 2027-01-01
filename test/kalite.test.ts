import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ilkBasamak, KaliteSecici, type IlkKalite } from "../src/oyun/goruntu/kalite";
/** n saniye boyunca sabit kare; sure cozunurlukle degisiyorsa f carpani alir. */
const kos = (k: KaliteSecici, ms: number | ((oran: number, b: string) => number), sn: number) => {
  let agir = false;
  for (let t = 0; t < sn * 1000;) {
    const d = typeof ms === "number" ? ms : ms(k.oran, k.basamak);
    if (k.kare(d)?.agir) agir = true;
    t += d;
  }
  return agir;
};
const hal = (k: KaliteSecici) => `${k.basamak} ${k.oran}`,
  kur = ({ ilk, tavan, secim, oran }: IlkKalite) => new KaliteSecici(ilk, tavan, secim, oran);
beforeEach(() => {
  vi.stubGlobal("location", { search: "", hash: "" });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("screen", { width: 1920, height: 1080 });
});
afterEach(() => vi.unstubAllGlobals());

test("gereken cozunurluk kare suresinden hesaplanir: biraz yavasta biraz, cok yavasta dogrudan alt basamak", () => {
  const a = new KaliteSecici("yuksek");
  kos(a, 26, 4.2);
  expect(hal(a)).toBe("yuksek 0.8");
  const b = new KaliteSecici("yuksek");
  kos(b, 125, 2.3);
  expect(hal(b)).toBe("orta 0.6");
});
test("8 kare/sn: otomatik 12 saniyede akici yere iner ve orada kalir", () => {
  // Yuksek 125 ms, orta onun yarisi, dusuk dortte biri; sure piksel sayisiyla duser
  const ms = (o: number, b: string) => Math.max(16.7, { yuksek: 125, orta: 58, dusuk: 33 }[b]! * (0.25 + 0.75 * o * o));
  const k = new KaliteSecici("yuksek");
  kos(k, ms, 12);
  expect(ms(k.oran, k.basamak)).toBeLessThan(22);
  for (let i = 0; i < 20; i++) {
    kos(k, ms, 3);
    expect(ms(k.oran, k.basamak)).toBeLessThan(22);
  }
});
test("cozunurluk ise yaramiyorsa geri alinir; cok yavassa basamak iner", () => {
  const k = new KaliteSecici("yuksek");
  kos(k, 25, 30);
  expect(hal(k)).toBe("yuksek 1");
  const t = new KaliteSecici("yuksek");
  kos(t, 40, 6);
  expect(t.basamak).toBe("orta");
  kos(t, 40, 40);
  expect(hal(t)).toBe("dusuk 1");
});
test("akici karede cozunurluk adim adim geri cikar; tavan asilmaz, inilen basamaga donulmez", () => {
  const k = new KaliteSecici("orta", "orta", "oto", 0.8);
  kos(k, 16.7, 13);
  expect(hal(k)).toBe("orta 0.9");
  kos(k, 10, 40);
  expect(hal(k)).toBe("orta 1");
  const c = new KaliteSecici("orta", "yuksek");
  kos(c, 10, 12);
  expect(hal(c)).toBe("yuksek 1");
  kos(c, 100, 3.5);
  expect(c.basamak).toBe("orta");
  kos(c, 10, 60);
  expect(c.basamak).toBe("orta");
});
test("arka plandan donen uzun kare sayilmaz, art arda gelen sayilir", () => {
  const k = new KaliteSecici("yuksek");
  for (let i = 0; i < 20; i++) k.kare(4000);
  for (let i = 0; i < 9; i++) for (const ms of [900, 16, 16, 16]) k.kare(ms);
  expect(hal(k)).toBe("yuksek 1");
  for (let i = 0; i < 9; i++) k.kare(700);
  expect(k.basamak).not.toBe("yuksek");
});
test("elle secimde basamak kalir, uyari bir kez cikar, cozunurluk iner; adresten secilen hic degismez", () => {
  const elle = kur(ilkBasamak("yuksek", "tumlesik"));
  expect(kos(elle, 36, 20)).toBe(false);
  expect(hal(elle)).toBe("yuksek 1");
  expect(kos(elle, (o) => 125 * (0.2 + 0.8 * o * o), 12)).toBe(true);
  expect(hal(elle)).toBe("yuksek 0.5");
  expect(kos(elle, 60, 20)).toBe(false);
  vi.stubGlobal("location", { search: "?kalite=yuksek", hash: "" });
  const tam = kur(ilkBasamak("oto", "tumlesik"));
  kos(tam, 125, 20);
  expect(hal(tam)).toBe("yuksek 1");
});
test("ilk kalite karta gore: ayri kart yuksek, islemci ici birim orta ve kucuk cozunurluk", () => {
  expect(ilkBasamak("oto", "harici")).toMatchObject({ ilk: "yuksek", oran: 1 });
  expect(ilkBasamak("oto", "bilinmiyor")).toMatchObject({ ilk: "yuksek" });
  expect(ilkBasamak("oto", "tumlesik")).toMatchObject({ ilk: "orta", tavan: "orta", oran: 0.8 });
  expect(ilkBasamak("oto", "yazilim")).toMatchObject({ ilk: "dusuk" });
  expect(ilkBasamak("yuksek", "tumlesik")).toMatchObject({ ilk: "yuksek", secim: "elle" });
});
