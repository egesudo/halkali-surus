import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { bosDuzeltme } from "../araclar/binalar";
import { egrile, KOSE_PAYI } from "../araclar/egri";
import { oku } from "../araclar/oku";
import { caprazlar, ACIKLIK, SURULEBILIR, yolKur, type Yol } from "../araclar/yollar";
import { uzaklik, type Nokta } from "../src/ortak/geo";

const yol = (kimlik: number, p: Nokta[], dugum: number[], y = p.map(() => 0)): Yol => ({
  kimlik,
  sinif: 4,
  g: 6,
  kot: 0,
  tekYon: false,
  serit: 2,
  ad: "",
  dugum,
  p,
  y,
});
const kirik = (p: Nokta[], i: number) => {
  const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]),
    b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
  return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 57.3;
};
const enKirik = (p: Nokta[]) => Math.max(0, ...p.slice(1, -1).map((_, i) => kirik(p, i + 1)));

test("cember uzerindeki dugumlerden gecen egri cembere oturur", () => {
  const p = Array.from({ length: 7 }, (_, i): Nokta => [40 * Math.cos(i * 0.4), 40 * Math.sin(i * 0.4)]),
    [e] = egrile([yol(1, p, [1, 2, 3, 4, 5, 6, 7])], { n: -1 });
  for (const q of p) expect(e.p.some((r) => uzaklik(q, r) < 1e-9)).toBe(true);
  for (const q of e.p.filter((q) => uzaklik(q, p[0]) > 16 && uzaklik(q, p[6]) > 16))
    expect(Math.abs(Math.hypot(...q) - 40)).toBeLessThan(0.05);
  expect(enKirik(p)).toBeGreaterThan(20);
  expect(enKirik(e.p)).toBeLessThan(8);
});

test("sert kose yay olur, kot yol boyunca ayni kalir, kavsak ve duz yol degismez", () => {
  const kose = yol(
      1,
      [
        [0, 0],
        [40, 0],
        [40, 40],
      ],
      [1, 2, 3],
      [0, 4, 0],
    ),
    duz = yol(
      2,
      [
        [0, 100],
        [50, 100],
      ],
      [4, 5],
    ),
    a = yol(
      3,
      [
        [0, 200],
        [30, 200],
        [60, 210],
      ],
      [6, 7, 8],
    ),
    b = yol(
      4,
      [
        [30, 200],
        [30, 240],
      ],
      [7, 9],
    ),
    [k, d, a2, b2] = egrile([kose, duz, a, b], { n: -1 });
  expect(enKirik(k.p)).toBeLessThan(25);
  expect(uzaklik(k.p[k.dugum.indexOf(2)], [40, 0])).toBeLessThan(KOSE_PAYI + 0.01);
  k.p.forEach((q, i) => {
    const beklenen = q[1] < 1e-6 ? q[0] / 10 : q[0] > 40 - 1e-6 ? 4 - q[1] / 10 : undefined;
    // Yay koseyi kisaltir: kot, kisalan yola esit yayilir
    if (beklenen !== undefined) expect(Math.abs(k.y[i] - beklenen)).toBeLessThan(0.1 * KOSE_PAYI);
    if (i) expect(Math.abs(k.y[i] - k.y[i - 1]) / uzaklik(k.p[i], k.p[i - 1])).toBeLessThan(0.11);
    expect(k.y[i]).toBeLessThanOrEqual(4);
  });
  expect(d.p).toEqual(duz.p);
  // Uc kolun bulustugu dugum kavsaktir
  expect(a2.p).toEqual(a.p);
  expect(b2.p).toEqual(b.p);
});

test("haritanin butunu: dugumler yerinde, kirik azalir, koprulerin altindaki aciklik ve egim bozulmaz", () => {
  const h = oku("veri/ham"),
    duzeltme = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) },
    eski = yolKur(h, duzeltme, false),
    yeni = yolKur(h, duzeltme),
    M = new Map(yeni.map((y) => [y.kimlik, y])),
    say = new Map<number, number>();
  for (const y of eski) if (y.sinif <= SURULEBILIR) for (const q of y.dugum) say.set(q, (say.get(q) ?? 0) + 1);
  const egimKirigi = (l: Yol[]) => {
      let e = 0;
      for (const y of l)
        if (y.sinif <= SURULEBILIR)
          for (let i = 1; i < y.p.length - 1; i++) {
            const a = uzaklik(y.p[i - 1], y.p[i]),
              b = uzaklik(y.p[i], y.p[i + 1]);
            if (a > 1 && b > 1) e = Math.max(e, Math.abs((y.y[i] - y.y[i - 1]) / a - (y.y[i + 1] - y.y[i]) / b));
          }
      return e;
    },
    keskin = (l: Yol[]) =>
      l.reduce(
        (t, y) =>
          y.sinif > SURULEBILIR
            ? t
            : t +
              y.p.filter((_, i) => i > 0 && i < y.p.length - 1 && (say.get(y.dugum[i]) ?? 0) < 2 && kirik(y.p, i) > 15).length,
        0,
      );
  let boyE = 0,
    boyY = 0,
    enKayma = 0,
    enKot = 0;
  const bozuk: number[] = [];
  for (const y of eski) {
    const o = M.get(y.kimlik)!,
      yer = new Map(o.dugum.map((q, j) => [q, j]));
    if (o.p.length !== o.y.length || o.p.length !== o.dugum.length) bozuk.push(y.kimlik);
    for (let i = 1; i < y.p.length; i++) boyE += uzaklik(y.p[i - 1], y.p[i]);
    for (let i = 1; i < o.p.length; i++) boyY += uzaklik(o.p[i - 1], o.p[i]);
    if (y.sinif > SURULEBILIR && o.p !== y.p && String(o.p) !== String(y.p)) bozuk.push(y.kimlik);
    y.dugum.forEach((q, i) => {
      if (q < 0) return;
      const j = yer.get(q) ?? -1,
        u = j < 0 ? Infinity : uzaklik(o.p[j], y.p[i]);
      if (say.get(q)! > 1 && u > 1e-9 && uzaklik(y.p[0], y.p.at(-1)!) > 1e-9) bozuk.push(y.kimlik);
      enKayma = Math.max(enKayma, u);
      if (uzaklik(y.p[0], y.p.at(-1)!) > 1e-9) enKot = Math.max(enKot, Math.abs(o.y[j] - y.y[i]));
    });
  }
  expect(bozuk).toEqual([]);
  expect(enKayma).toBeLessThan(KOSE_PAYI + 0.01);
  expect(enKot).toBeLessThan(1e-6);
  // Yol alani boyla orantilidir
  expect(Math.abs(boyY / boyE - 1)).toBeLessThan(0.01);
  expect(keskin(yeni)).toBeLessThan(keskin(eski) * 0.4);
  expect(egimKirigi(yeni)).toBeLessThanOrEqual(egimKirigi(eski) + 0.01);
  expect(caprazlar(yeni).filter((c) => c.kotFarkli && c.fark < ACIKLIK - 1e-6)).toEqual([]);
  expect(caprazlar(yeni).length).toBe(caprazlar(eski).length);
}, 60_000);
