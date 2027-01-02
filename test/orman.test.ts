import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { noktalar, type Temel } from "../src/ortak/bicim";
import { icinde, uzaklik, type Nokta } from "../src/ortak/geo";
import { CINS, ormanPlani } from "../src/oyun/dunya/orman";

const temel = JSON.parse(readFileSync("public/harita/temel.json", "utf8")) as Temel,
  camlik = temel.alanlar.filter((a) => a.orman === 2),
  PARCALAR = [
    [500, -1000],
    [750, -1000],
    [500, -750],
    [750, -750],
    [750, -500],
  ] as const,
  dik = () => PARCALAR.flatMap(([x, z]) => ormanPlani(camlik, [x, z, 250], () => true));

test("Camlik iki parca ve her kurulusta ayni orman", () => {
  expect(camlik.length).toBe(2);
  expect(dik()).toEqual(dik());
});
test("orman sik: agaclarin cogu servi, kenarda genis yaprakli; hepsi parkin icinde", () => {
  const l = dik(),
    say = (c: number) => l.filter((a) => a[4] === c).length;
  expect(l.length).toBeGreaterThan(1000);
  expect(l.length).toBeLessThan(2200);
  expect(say(CINS.servi) / l.length).toBeGreaterThan(0.6);
  expect(say(CINS.cam)).toBeGreaterThan(100);
  expect(say(CINS.genis)).toBeGreaterThan(40);
  const p = camlik.map((a) => noktalar(a.p));
  for (const a of l) expect(p.some((q) => icinde([a[0], a[1]], q))).toBe(true);
});
test("parca sinirinda agac ne eksilir ne iki kez dikilir; ic ice girmez", () => {
  const l = dik().map((a): Nokta => [a[0], a[1]]);
  let en = Infinity;
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) en = Math.min(en, uzaklik(l[i], l[j]));
  expect(en).toBeGreaterThan(1.4);
});
test("dolu yere agac dikilmez", () => {
  expect(ormanPlani(camlik, [750, -750, 250], () => false)).toEqual([]);
});
