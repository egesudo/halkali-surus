import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { kotOku } from "../src/oyun/dunya/yol";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
test("komsu parcalarin zemini sinirda bulusur: cimde basamak yok", async () => {
  const kurucu = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad)),
    var_ = new Set(readdirSync("public/harita").map((f) => f.slice(0, -5))),
    kur = new Map<string, Promise<ParcaVerisi>>(),
    al = (ad: string) => kur.get(ad) ?? kur.set(ad, kurucu.kur(ad)).get(ad)!,
    kotu: string[] = [];
  let n = 0;
  // Bati kiyisi (dik) ve meydan cevresi
  for (const [u, v] of [
    [-5, 0],
    [-5, 1],
    [-5, -3],
    [-4, -2],
    [2, -4],
    [2, -5],
  ])
    for (const [du, dv] of [
      [1, 0],
      [0, 1],
    ]) {
      const [a, b] = [`${u}_${v}`, `${u + du}_${v + dv}`];
      if (!var_.has(a) || !var_.has(b)) continue;
      const [A, B] = [(await al(a)).yuzey, (await al(b)).yuzey];
      for (let t = 0.7; t < 250; t += 1.3) {
        const [x, z] = du ? [(u + 1) * 250, v * 250 + t] : [u * 250 + t, (v + 1) * 250],
          [ha, ia, ga] = kotOku(A, x - du * 0.004, z - dv * 0.004),
          [hb, ib, gb] = kotOku(B, x + du * 0.004, z + dv * 0.004);
        // Kopru tabliyesi ve bordur ayri sinanir
        if (ia < 0 || ib < 0 || Math.abs(ga - gb) > 0.02 || ga > 0.3) continue;
        n++;
        if (Math.abs(ha - hb) > 0.1) kotu.push(`${x},${z.toFixed(1)} ${(ha - hb).toFixed(2)}`);
      }
    }
  console.log("sinir", n, kotu.length, kotu.slice(0, 12).join(" | "));
  expect(n).toBeGreaterThan(1200);
  expect(kotu).toEqual([]);
}, 120_000);
