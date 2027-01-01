import { expect, test, vi } from "vitest";
import { ilkBasamak, KaliteSecici } from "../src/oyun/kalite";
const kos = (k: KaliteSecici, ms: number, sn: number) => {
  for (let t = 0; t < sn * 1000; t += ms) k.kare(ms);
  return k.basamak;
};
const hal = (k: KaliteSecici) => `${k.basamak} ${k.oran}`;
test("yavas karede once cozunurluk iner, sonra basamak; en altta kalir", () => {
  const k = new KaliteSecici("yuksek");
  kos(k, 40, 1.8);
  expect(hal(k)).toBe("yuksek 1");
  kos(k, 40, 0.4);
  expect(hal(k)).toBe("yuksek 0.85");
  kos(k, 40, 2);
  expect(hal(k)).toBe("yuksek 0.7");
  kos(k, 40, 2);
  expect(hal(k)).toBe("orta 1");
  kos(k, 60, 30);
  expect(hal(k)).toBe("dusuk 0.7");
});
test("hizli karede cozunurluk geri cikar, sonra basamak; tavan asilmaz, inilen basamaga donulmez", () => {
  const k = new KaliteSecici("orta", "yuksek");
  kos(k, 40, 2.1);
  expect(hal(k)).toBe("orta 0.85");
  kos(k, 10, 10.1);
  expect(hal(k)).toBe("orta 1");
  kos(k, 10, 10.1);
  expect(hal(k)).toBe("yuksek 1");
  kos(k, 40, 6.2);
  expect(hal(k)).toBe("orta 1");
  kos(k, 10, 30);
  expect(hal(k)).toBe("orta 1");
  const t = new KaliteSecici("orta", "orta");
  expect(kos(t, 10, 30)).toBe("orta");
});
test("arka plandan donen uzun kare sayilmaz", () => {
  const k = new KaliteSecici("yuksek");
  for (let i = 0; i < 20; i++) k.kare(4000);
  expect(k.basamak).toBe("yuksek");
});
test("60 Hz ekranda da cozunurluk geri cikar; geri cikis tutmazsa bekleme uzar", () => {
  const k = new KaliteSecici("orta", "yuksek");
  kos(k, 40, 2.1);
  expect(hal(k)).toBe("orta 0.85");
  kos(k, 16.7, 11);
  expect(hal(k)).toBe("orta 1");
  kos(k, 40, 2.1);
  kos(k, 16.7, 11);
  expect(hal(k)).toBe("orta 0.85");
  kos(k, 16.7, 11);
  expect(hal(k)).toBe("orta 1");
  kos(k, 16.7, 60);
  expect(hal(k)).toBe("orta 1");
});

test("elle secilen kalite yavas karede de degismez; otomatik iner", () => {
  vi.stubGlobal("location", { search: "", hash: "" });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("screen", { width: 1920, height: 1080 });
  const elle = new KaliteSecici(...ilkBasamak("yuksek")),
    oto = new KaliteSecici(...ilkBasamak("oto"));
  vi.unstubAllGlobals();
  kos(elle, 60, 60);
  kos(oto, 60, 60);
  expect(hal(elle)).toBe("yuksek 1");
  expect(hal(oto)).toBe("dusuk 0.7");
});
test("30-48 karede once cozunurluk iner; ise yararsa kalir, yaramazsa goruntu geri gelir", () => {
  const k = new KaliteSecici("yuksek");
  kos(k, 25, 3.9);
  expect(hal(k)).toBe("yuksek 1");
  kos(k, 25, 0.3);
  expect(hal(k)).toBe("yuksek 0.85");
  kos(k, 21.5, 4.2);
  expect(hal(k)).toBe("yuksek 0.7");
  kos(k, 19, 30);
  expect(hal(k)).toBe("yuksek 0.7");
  const t = new KaliteSecici("yuksek");
  kos(t, 33.3, 4.2);
  expect(hal(t)).toBe("yuksek 0.85");
  kos(t, 33.3, 4.2);
  expect(hal(t)).toBe("yuksek 1");
  kos(t, 33.3, 60);
  expect(hal(t)).toBe("yuksek 1");
});
