import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { uzaklik } from "../src/ortak/geo";
import { kolAcisi, yonYerleri } from "../src/oyun/dunya/bulvar";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;

test("levha yalniz gidilen yondeki yerleri yazar", () => {
  expect(yonYerleri([-985, -833], [0, 1])).toContain("KÜÇÜKÇEKMECE");
  expect(yonYerleri([-985, -833], [0, 1])).not.toContain("BAŞAKŞEHİR");
  expect(yonYerleri([-985, -833], [1, 0]).length).toBeGreaterThan(0);
});
test("direk kolu yola uzanir", () => {
  // Kuzeye gidiste sag kenar dogudadir: kol batiya bakar
  const a = kolAcisi([0, -1], 1);
  expect(Math.cos(a)).toBeCloseTo(-1);
  expect(-Math.sin(a)).toBeCloseTo(0);
});
test("bulvarda yon levhasi ve koprude lamba vardir; ayaklar yolda durmaz", async () => {
  const k = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad));
  let levha = 0,
    lamba = 0;
  for (const ad of (process.env.PARCA ?? "-4_-4,-5_-4,-6_-5,-4_-3").split(",")) {
    const v = await k.kur(ad);
    for (const q of v.mesh.filter((q) => q.ad === "levha-yon"))
      for (let i = 0; i < q.ornek!.length; i += 16) {
        levha++;
        if (process.env.PARCA) console.log(ad, q.malzeme, ...[...q.ornek!.subarray(i + 8, i + 15)].map((x) => x.toFixed(2)));
      }
    const ust = v.esya.direk.filter((d) => d[3] !== undefined);
    lamba += ust.length;
    for (const a of ust) for (const b of ust) if (a !== b) expect(uzaklik([a[0], a[1]], [b[0], b[1]])).toBeGreaterThan(3);
  }
  expect(levha).toBeGreaterThan(0);
  expect(lamba).toBeGreaterThan(5);
}, 60000);
