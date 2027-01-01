import { expect, test } from "vitest";
import { gecitAc } from "../src/oyun/dunya/cizgi";

const KAPI = { k: [10, 10] as [number, number], d: [0, 1] as [number, number], yari: 2, uzun: 7 };
test("duvar kapinin onunde acilir, yandan ve uzaktan gecen duvar degismez", () => {
  // Kapinin 3 m onunden gecen kirik duvar; koordinatlar cm
  const on = [0, 500, 1300, 1000, 1300, 1500, 1300],
    uzak = [0, 500, 2000, 1500, 2000],
    yan = [1, 500, 800, 500, 1500];
  expect(gecitAc([on, uzak, yan], 0, 0, [KAPI])).toEqual([[0, 500, 1300, 800, 1300], [0, 1200, 1300, 1500, 1300], uzak, yan]);
  // Parcanin kosesi kaydirilinca da ayni yer acilir
  expect(gecitAc([[0, -500, 300, 500, 300]], 10, 10, [KAPI])).toEqual([
    [0, -500, 300, -200, 300],
    [0, 200, 300, 500, 300],
  ]);
  // Butunuyle gecitte kalan duvar silinir
  expect(gecitAc([[0, 900, 1300, 1100, 1300]], 0, 0, [KAPI])).toEqual([]);
});
