import { readFileSync } from "node:fs";
import * as THREE from "three";
import { afterEach, expect, test, vi } from "vitest";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { GirdiOkuyucu } from "../src/oyun/girdi/girdi";
import { Oyuncu } from "../src/oyun/oyuncu";
import { ParkAraclari } from "../src/oyun/arac/park-araclari";
import type { TrafikAgi } from "../src/oyun/trafik/serit";
import { seritBul, yanYer } from "../src/oyun/yer";

const ag = JSON.parse(readFileSync("public/harita/trafik.json", "utf8")) as TrafikAgi;
const yuksek = ag.s
  .flatMap((h) => (h.y ?? []).map((y, i) => ({ x: h.p[i * 2] / 10, z: h.p[i * 2 + 1] / 10, y: y / 10 })))
  .filter((q) => q.y > 4.7)
  .filter((_, i) => i % 7 === 0);
test("seritBul: koprudeki arac koprude, alttaki altta kalir; yonu korunur", () => {
  expect(yuksek.length).toBeGreaterThan(5);
  for (const q of yuksek) {
    const s = seritBul(ag.s, q.x, q.z, { y: q.y })!;
    expect(Math.abs(s.y - q.y)).toBeLessThan(1);
    expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeLessThan(3);
    const a = seritBul(ag.s, q.x, q.z, { y: 0 });
    if (a && Math.hypot(a.x - q.x, a.z - q.z) < 25) expect(a.y).toBeLessThan(2.5);
  }
  const iki = [
    { p: [0, 0, 0, 1000], s: 0, v: 9, g: 30, b: -1, u: -1, dur: 0 },
    { p: [-40, 1000, -40, 0], s: 0, v: 9, g: 30, b: -1, u: -1, dur: 0 },
  ];
  expect(seritBul(iki, -2.5, 50, { yon: 0 })!.x).toBeCloseTo(0);
  expect(seritBul(iki, -1.5, 50, { yon: Math.PI })!.x).toBeCloseTo(-4);
  expect(seritBul(iki, -2.5, 50, { bos: (x) => x === 0 })!.x).toBe(0);
});
test("yanYer: yaya kopruden dusmez, duvara konmaz", () => {
  const kopru = (x: number, _z: number, ust = 3) => (Math.abs(x) < 2 && ust > 5 ? 5 : 0),
    q = { x: 0, y: 5, z: 0, yon: 0 };
  const a = yanYer(q, kopru, () => true);
  expect(a.y).toBe(5);
  expect(Math.abs(a.x)).toBeLessThan(2);
  expect(Math.abs(yanYer({ ...q, y: 0 }, kopru, () => true).x)).toBeCloseTo(3.4);
  const d = yanYer({ ...q, y: 0 }, kopru, (x) => x > 0);
  expect(d.x).toBeGreaterThan(0);
});
test("koprude inilir: yaya koprunun ustunde durur", async () => {
  await FizikDunya.hazirla();
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 200, 0.5, 200);
  f.kutu(0, 5, 0, 6, 0.5, 60);
  const kot = (x: number, z: number, ust = 3) => (Math.abs(x) < 6 && ust >= 5.5 ? 5.5 : 0),
    park = new ParkAraclari(f, { yukseklik: kot, hazir: () => true }),
    oy = new Oyuncu(f, park, kot, { ad: "sedan", renk: new THREE.Color(), no: 1 }, new THREE.Vector3(0, 5.5, 0), 0);
  for (let i = 0; i < 60; i++) {
    oy.arac!.adim({ gaz: 0, fren: 0, direksiyon: 0, elFreni: false }, 1 / 120);
    f.adim();
  }
  expect(oy.konum.y).toBeGreaterThan(5);
  expect(oy.degis()).toBeUndefined();
  expect(oy.arac).toBeNull();
  expect(oy.konum.y).toBeCloseTo(5.5, 1);
});
afterEach(() => vi.unstubAllGlobals());
test("Ctrl basiliyken birakilan gaz takili kalmaz; pencere acikken tus oyuna gitmez", () => {
  const d: Record<string, (e: unknown) => void> = {};
  let acik: unknown = null;
  vi.stubGlobal("addEventListener", (a: string, g: (e: unknown) => void) => {
    d[a] = g;
  });
  vi.stubGlobal("removeEventListener", () => {});
  vi.stubGlobal("document", { querySelector: () => acik });
  const g = new GirdiOkuyucu(),
    t = (tip: string, code: string, ek = {}) => d[tip]({ code, preventDefault() {}, ...ek });
  g.bagla();
  t("keydown", "KeyW");
  expect(g.oku().gaz).toBe(1);
  t("keydown", "ControlLeft", { ctrlKey: true });
  t("keyup", "KeyW", { ctrlKey: true });
  expect(g.oku().gaz).toBe(0);
  t("keydown", "KeyW", { ctrlKey: true });
  expect(g.oku().gaz).toBe(0);
  t("keydown", "KeyW");
  acik = {};
  t("keyup", "KeyW");
  expect(g.oku().gaz).toBe(0);
  t("keydown", "KeyW");
  expect(g.oku().gaz).toBe(0);
  acik = null;
  t("keydown", "KeyW");
  t("keyup", "MetaLeft");
  expect(g.oku().gaz).toBe(0);
});
