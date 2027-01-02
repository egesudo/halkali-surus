import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { KASIS_BOYU, KASIS_YUK, kasisYuk } from "../src/oyun/dunya/kasis";
import { yolKur } from "../src/oyun/dunya/yol";
import { KASIS_HIZI, seritHatti, type TrafikAgi } from "../src/oyun/trafik/serit";
import type { Parca } from "../src/ortak/bicim";
const oku = (a: string) => ({ ad: a, ...JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) }) as Parca & { ad: string },
  karolar = readdirSync("public/harita")
    .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
    .map((f) => f.slice(0, -5));
test("profil ortada en yuksek, uclarda sifir", () => {
  for (const t of [0, 1, 2, 3] as const) {
    expect(kasisYuk(t, 0)).toBeCloseTo(KASIS_YUK[t], 6);
    expect(kasisYuk(t, KASIS_BOYU[t] / 2)).toBe(0);
    for (let u = 0; u < KASIS_BOYU[t] / 2; u += 0.01) expect(kasisYuk(t, u + 0.01)).toBeLessThanOrEqual(kasisYuk(t, u) + 1e-9);
  }
});
test("haritadaki kasis yolda kabarir; teker yuzeyi de onu gorur", () => {
  const p = karolar.map(oku).filter((q) => q.h?.length);
  expect(p.flatMap((q) => q.h!).length).toBeGreaterThan(100);
  const t = p.find((q) => q.h!.some((k) => k.t === 0))!,
    k = t.h!.find((q) => q.t === 0)!,
    adlar = JSON.parse(readFileSync("public/harita/temel.json", "utf8")).adlar,
    Y = yolKur([t], bosMalzemeler(), adlar),
    x = k.p[0] / 100,
    z = k.p[1] / 100;
  const n = Y.carpisma.kose;
  let enYuksek = -Infinity;
  for (let i = 0; i < n.length; i += 3)
    if (Math.hypot(n[i] - x, n[i + 2] - z) < 0.5)
      enYuksek = Math.max(enYuksek, n[i + 1] - Y.yukseklik(x + Math.cos(k.a), z + Math.sin(k.a)));
  expect(enYuksek).toBeGreaterThan(0.03);
  expect(enYuksek).toBeLessThan(0.16);
});
test("trafik kasiste yavaslar", () => {
  const ag = JSON.parse(readFileSync("public/harita/trafik.json", "utf8")) as TrafikAgi,
    no = ag.s.findIndex((s) => s.h?.length);
  expect(no).toBeGreaterThan(-1);
  const h = seritHatti(ag.s[no], no);
  for (const s of ag.s[no].h!) {
    const i = h.u.findIndex((u) => Math.abs(u - s / 10) < 1.6);
    expect(i).toBeGreaterThan(-1);
    expect(h.vs[i]).toBeLessThanOrEqual(KASIS_HIZI);
  }
});
