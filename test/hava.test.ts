import { expect, test } from "vitest";
import { Hava, havaBaslat, havaUygula } from "../src/oyun/hava";
import { ayDurumu, isikDurumu } from "../src/oyun/zaman";

const kos = (h: Hava, sn: number, bak?: () => void) => {
  for (let t = 0; t < sn; t += 0.1) {
    h.ilerle(0.1);
    bak?.();
  }
};
test("yagmur yeri islatir; durunca yer yavas kurur", () => {
  const h = new Hava(() => 0.5);
  h.sec("yagmurlu");
  while (h.yagmur < 0.05) h.ilerle(0.1);
  expect(h.kapali).toBeGreaterThan(0.8);
  kos(h, 60);
  expect(h.islak).toBeGreaterThan(0.9);
  h.sec("acik");
  kos(h, 240);
  expect(h.yagmur).toBe(0);
  expect(h.islak).toBeGreaterThan(0.1);
  kos(h, 180);
  expect(h.islak).toBe(0);
});
test("otomatik hava sicramadan degisir, degerler 0..1 arasinda kalir, her hava gorulur", () => {
  let z = 7;
  const h = new Hava(() => (z = (z * 16807) % 2147483647) / 2147483647),
    gorulen = new Set<string>();
  let e = [0, 0, 0, 0];
  kos(h, 14000, () => {
    gorulen.add(h.tur);
    const y = [h.kapali, h.yagmur, h.sis, h.islak];
    if (y.some((v, i) => v < 0 || v > 1 || Math.abs(v - e[i]) > 0.02)) throw new Error(`${y} ${e}`);
    e = y;
  });
  expect(gorulen.size).toBe(4);
});
test("kapali havada gunes soner, farlar yagmurda gunduz de yanar", () => {
  const a = isikDurumu(13),
    y = havaUygula(isikDurumu(13), { kapali: 1, yagmur: 1, sis: 0.3 });
  expect(y.guc).toBeLessThan(a.guc * 0.1);
  expect(y.far).toBe(1);
  expect(y.lamba).toBe(0);
  expect(havaUygula(isikDurumu(13), { kapali: 0, yagmur: 0, sis: 0 }).guc).toBe(a.guc);
});
test("ay 29,5 gunde bir evre doner; dolunay gece yarisi tepededir, yeni ay gorunmez", () => {
  const dolu = [...Array(60)].map((_, i) => i / 2).reduce((en, g) => (ayDurumu(g).aydinlik > ayDurumu(en).aydinlik ? g : en), 0);
  expect(ayDurumu(dolu).aydinlik).toBeGreaterThan(0.98);
  expect(ayDurumu(dolu + 14.77).aydinlik).toBeLessThan(0.03);
  expect(ayDurumu(dolu + 29.53).evre).toBeCloseTo(ayDurumu(dolu).evre, 3);
  expect(isikDurumu(1, Math.floor(dolu)).ay.y).toBeGreaterThan(0.4);
  expect(isikDurumu(1, Math.floor(dolu)).guc).toBeGreaterThan(isikDurumu(1, Math.floor(dolu) + 14).guc);
});

test("oyun yeniden kurulunca hava ve islaklik kaldigi yerden surer", () => {
  const h = new Hava(() => 0.5);
  h.sec("yagmurlu", true);
  h.sec("acik");
  kos(h, 90);
  expect(h.yagmur).toBe(0);
  expect(h.islak).toBeGreaterThan(0.6);
  const y = havaBaslat("acik", h.hal());
  expect(y.hal()).toEqual(h.hal());
  // Yeni baslayan yagmurda yer hemen sirilsiklam olmaz
  const b = new Hava(() => 0.5);
  b.sec("yagmurlu");
  while (b.yagmur < 0.05) b.ilerle(0.1);
  expect(havaBaslat("oto", b.hal()).islak).toBeCloseTo(b.islak, 6);
  expect(havaBaslat("yagmurlu").islak).toBe(1);
});
