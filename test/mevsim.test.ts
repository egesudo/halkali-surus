import { expect, test } from "vitest";
import { havaMevsim } from "../src/oyun/ayarlar";
import { giysiPayi, mevsimlik } from "../src/oyun/yaya/insanlar";
import { zeminTutusu } from "../src/oyun/fizik/zemin";
import { Hava } from "../src/oyun/hava";
import { mevsimHali, yilinGunu, type Mevsim } from "../src/oyun/mevsim";
import { gunesYonu } from "../src/oyun/zaman";

/** Gunesin ufkun ustunde kaldigi sure, saat (kirilma payi 0,83 derece). */
const gunduz = (t: Date) => {
  const b = mevsimHali("oto", t).boylam;
  let n = 0;
  for (let d = 0; d < 1440; d++) if (gunesYonu(d / 60, b).y > Math.sin((-0.83 * Math.PI) / 180)) n++;
  return n / 60;
};
test("gunduz suresi Istanbul'un gercek degerine yakindir", () => {
  expect(Math.abs(gunduz(new Date(2026, 5, 21)) - 15.1)).toBeLessThan(0.17);
  expect(Math.abs(gunduz(new Date(2026, 11, 21)) - 9.27)).toBeLessThan(0.17);
  expect(Math.abs(gunduz(new Date(2026, 2, 20)) - 12.15)).toBeLessThan(0.17);
});
test("mevsimler birbirinden ayrilir, otomatik takvimi izler", () => {
  const h = (m: Mevsim) => mevsimHali(m);
  expect(h("yaz").yaprak).toBe(1);
  expect(h("kis").yaprak).toBeLessThan(0.1);
  expect(h("sonbahar").sararma).toBeGreaterThan(0.7);
  expect(h("ilkbahar").sararma).toBe(0);
  expect(h("ilkbahar").erguvan).toBe(1);
  expect(h("yaz").kuru).toBeGreaterThan(0.7);
  for (const m of ["ilkbahar", "yaz", "sonbahar"] as const) expect(h(m).kar).toBe(0);
  expect(h("kis").kar).toBeGreaterThan(0.3);
  expect(yilinGunu(new Date(2027, 0, 1))).toBe(1);
  expect(yilinGunu(new Date(2027, 11, 31))).toBe(365);
  expect(mevsimHali("oto", new Date(2027, 0, 1)).mevsim).toBe("kis");
  expect(mevsimHali("oto", new Date(2027, 6, 1)).mevsim).toBe("yaz");
  // Yil donumunde ve gunden gune sicrama yok
  let once = mevsimHali("oto", new Date(2026, 0, 1));
  for (let g = 2; g < 400; g++) {
    const s = mevsimHali("oto", new Date(2026, 0, g));
    for (const k of ["yaprak", "taze", "kuru", "otBoy", "kar"] as const) expect(Math.abs(s[k] - once[k])).toBeLessThan(0.08);
    once = s;
  }
});
test("kar birikir, gunesle erir, gece buz tutar; yazin yagmaz", () => {
  const h = new Hava(() => 0.5, mevsimHali("kis"));
  h.sec("karli");
  for (let t = 0; t < 180; t++) h.ilerle(1, false, 0.3);
  expect(h.ortu).toBe(1);
  expect(h.yagmur).toBe(0);
  for (let t = 0; t < 120; t++) h.ilerle(1, false, -0.3);
  expect(h.buz).toBeGreaterThan(0.9);
  h.sec("acik");
  for (let t = 0; t < 1200; t++) h.ilerle(1, false, 0.45);
  expect(h.ortu).toBeLessThan(0.1);
  expect(h.buz).toBe(0);
  h.sec("karli", true);
  expect(h.ortu).toBe(1);
  h.mevsim(mevsimHali("yaz"));
  expect([h.ortu, h.kar, h.tur]).toEqual([0, 0, "bulutlu"]);
  h.sec("karli", true);
  expect(h.ortu).toBe(0);
});
test("otomatik hava kisin kar da getirir, yazin hic getirmez", () => {
  const gorulen = (m: Mevsim) => {
    let s = 7;
    const h = new Hava(() => (s = (s * 16807) % 2147483647) / 2147483647, mevsimHali(m)),
      g = new Set<string>();
    h.sec("oto");
    for (let t = 0; t < 60_000; t += 2) {
      h.ilerle(2);
      g.add(h.tur);
    }
    return g;
  };
  expect(gorulen("kis").has("karli")).toBe(true);
  expect(gorulen("yaz").has("karli")).toBe(false);
});
test("tutunma: kuru, islak, kar, buz diye azalir", () => {
  for (const s of [0, 1] as const) {
    const t = [zeminTutusu(s, 0).tutus, zeminTutusu(s, 1).tutus, zeminTutusu(s, 0.3, 1).tutus, zeminTutusu(s, 0.3, 1, 1).tutus];
    for (let i = 1; i < 4; i++) expect(t[i]).toBeLessThan(t[i - 1] - 0.1);
    expect(t[3]).toBeGreaterThan(0.2);
  }
});
test("giysi sicakliga uyar: kisin bere ve atki, yazin sapka; basortuluye sapka takilmaz", () => {
  const say = (ad: string, derece: number) =>
    Array.from({ length: 200 }, (_, i) => mevsimlik(ad, i, derece)).reduce<Record<string, number>>((t, l) => {
      for (const e of l) t[e] = (t[e] ?? 0) + 1;
      return t;
    }, {});
  expect(say("montlu", 6).bere).toBeGreaterThan(70);
  expect(say("montlu", 6).sapka).toBeUndefined();
  expect(say("montlu", 15)).toEqual({});
  expect(say("genc_erkek", 25).sapka).toBeGreaterThan(20);
  for (const d of [6, 15, 25]) expect(say("esarpli", d)).toEqual({});
  expect(giysiPayi("genc_erkek", 6)).toBeLessThan(giysiPayi("montlu", 6));
  expect(giysiPayi("montlu", 25)).toBeLessThan(giysiPayi("genc_erkek", 25));
});
test("karli hava kisi secer, baska mevsim kari birakir", () => {
  const yaz = { hava: "acik", mevsim: "yaz" } as const;
  expect(havaMevsim(yaz, { hava: "karli" })).toEqual({ hava: "karli", mevsim: "kis" });
  expect(havaMevsim({ hava: "karli", mevsim: "kis" }, { mevsim: "yaz" })).toEqual({ mevsim: "yaz", hava: "oto" });
  expect(havaMevsim({ hava: "karli", mevsim: "kis" }, { ses: 0.5 })).toEqual({ ses: 0.5 });
  expect(havaMevsim({ hava: "acik", mevsim: "oto" }, { hava: "karli" }, new Date(2027, 0, 15))).toEqual({ hava: "karli" });
});
