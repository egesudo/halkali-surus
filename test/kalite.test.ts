import { expect, test } from "vitest";
import { KaliteSecici } from "../src/oyun/kalite";
const kos = (k: KaliteSecici, ms: number, sn: number) => {
  for (let t = 0; t < sn * 1000; t += ms) k.kare(ms);
  return k.basamak;
};
test("2 saniye yavas kare bir basamak indirir, en altta kalir", () => {
  const k = new KaliteSecici("yuksek");
  expect(kos(k, 40, 1.8)).toBe("yuksek");
  expect(kos(k, 40, 0.4)).toBe("orta");
  expect(kos(k, 40, 3)).toBe("dusuk");
  expect(kos(k, 60, 9)).toBe("dusuk");
});
test("10 saniye hizli kare bir basamak cikarir, tavani asmaz, gidip gelmez", () => {
  const k = new KaliteSecici("orta", "yuksek");
  expect(kos(k, 10, 9.5)).toBe("orta");
  expect(kos(k, 10, 1)).toBe("yuksek");
  const t = new KaliteSecici("orta", "orta");
  expect(kos(t, 10, 30)).toBe("orta");
  kos(k, 40, 2.2);
  expect(k.basamak).toBe("orta");
  expect(kos(k, 10, 12)).toBe("orta"); // bir kez inilen basamaga hemen donulmez
});
test("arka plandan donen uzun kare sayilmaz", () => {
  const k = new KaliteSecici("yuksek");
  for (let i = 0; i < 20; i++) k.kare(4000);
  expect(k.basamak).toBe("yuksek");
});
