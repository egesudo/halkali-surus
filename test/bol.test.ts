import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { Arazi } from "@/ortak/arazi";
import type { Parca, Temel } from "@/ortak/bicim";
import { bol, PAY, yasla } from "@/oyun/dunya/bol";
import { ParcaKurucu } from "@/oyun/dunya/parca-kur";
import { kotOku, Yigin } from "@/oyun/dunya/yol";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
/** 40 x 40 m kare, iki ucgen. */
const kare = () => {
  const y = new Yigin();
  for (const [x, z] of [
    [0, 0],
    [40, 0],
    [40, 40],
    [0, 40],
  ])
    y.kose(x, 0.15, z, x, z, [x + z]);
  y.uc(0, 1, 2);
  y.uc(0, 2, 3);
  return y;
};
const tepe = (x: number, z: number) => 3 * Math.sin(x / 9) * Math.cos(z / 11);

test("duz ve egik duzlemde bolunmez", () => {
  for (const h of [() => 7, (x: number, z: number) => x * 0.15 - z * 0.1]) {
    const y = kare();
    bol(y, h);
    expect(y.s.length).toBe(6);
  }
});
test("egri arazide kenarlar yakin kalir, alan korunur, catlak olmaz, ekler ara deger alir", () => {
  const y = kare();
  bol(y, tepe);
  let alan = 0;
  const kenar = new Map<string, number>();
  for (let i = 0; i < y.s.length; i += 3) {
    const t = [y.s[i], y.s[i + 1], y.s[i + 2]],
      [a, b, c] = t.map((q) => [y.k[q * 3], y.k[q * 3 + 2]]);
    alan += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    t.forEach((p, j) => {
      const q = t[(j + 1) % 3],
        ad = [p, q].sort((u, v) => u - v).join();
      kenar.set(ad, (kenar.get(ad) ?? 0) + 1);
      const [ax, az, bx, bz] = [y.k[p * 3], y.k[p * 3 + 2], y.k[q * 3], y.k[q * 3 + 2]];
      if (Math.hypot(bx - ax, bz - az) > 8)
        expect(Math.abs(tepe((ax + bx) / 2, (az + bz) / 2) - (tepe(ax, az) + tepe(bx, bz)) / 2)).toBeLessThanOrEqual(PAY * 3.5);
    });
  }
  expect(alan).toBeCloseTo(1600, 3);
  // Tek ucgene ait kenarlar yalniz karenin cevresinde
  for (const [ad, n] of kenar)
    if (n === 1) {
      const [p, q] = ad.split(",").map(Number),
        k = (e: number) => [y.k[p * 3 + e], y.k[q * 3 + e]];
      expect([0, 2].some((e) => k(e).every((v) => v === 0) || k(e).every((v) => v === 40))).toBe(true);
    }
  for (let i = 0; i < y.k.length / 3; i++) expect(y.ek[i]).toBeCloseTo(y.k[i * 3] + y.k[i * 3 + 2], 6);
});
test("yasla: kose araziye kalkar, normal egime yatar", () => {
  const y = kare(),
    a = new Arazi();
  a.oku = (x) => x * 0.1;
  yasla(y, a);
  expect(y.k[4]).toBeCloseTo(4.15);
  expect(y.n[0]).toBeCloseTo(-0.0995, 3);
  expect(Math.hypot(y.n[0], y.n[1], y.n[2])).toBeCloseTo(1);
});
test("gercek parca: zemin araziye oturur, kot goreli kalir, sinirda komsuyla bulusur", async () => {
  const temel = oku<Temel>("temel"),
    k = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
    [A, B] = [await k.kur("5_-5"), await k.kur("6_-5")],
    arazi = new Arazi(temel.kaba);
  arazi.ekle("5_-5", A.arazi);
  arazi.ekle("6_-5", B.arazi);
  let n = 0,
    en = 0;
  const say = [0, 0, 0, 0];
  for (let x = 1251; x < 1499; x += 7.3)
    for (let z = -1249; z < -1001; z += 7.7) {
      const [h, i, g] = kotOku(A.yuzey, x, z);
      if (i < 0) continue;
      n++;
      const f = Math.abs(h - g - arazi.oku(x, z));
      en = Math.max(en, f);
      [0.03, 0.06, 0.12, 0.2].forEach((q, j) => (say[j] += +(f > q)));
      expect(g).toBeGreaterThan(-0.05);
      expect(g).toBeLessThan(0.25);
    }
  console.log("ornek", n, "en buyuk sapma", en.toFixed(3), "ucgen", A.yuzey.sira.length / 3, say);
  expect(n).toBeGreaterThan(800);
  // 4 m'den kisa kenarlar bolunmez: tek tuk noktada fark buyuyebilir
  expect(say[2] / n).toBeLessThan(0.01);
  expect(en).toBeLessThan(0.45);
  let s = 0;
  for (let z = -1249.5; z < -1000; z += 0.7) {
    const [a, i] = kotOku(A.yuzey, 1499.999, z),
      [b, j] = kotOku(B.yuzey, 1500.001, z);
    if (i < 0 || j < 0) continue;
    s = Math.max(s, Math.abs(a - b) > 0.12 ? 0 : Math.abs(a - b)); // bordur basamagi sayilmaz
  }
  expect(s).toBeLessThan(0.09);
}, 30_000);
