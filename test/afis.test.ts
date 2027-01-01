import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { yakinParcala } from "../src/oyun/dunya/bina";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
test("afis yalniz konuta asilir, pencereyi kapatmaz", async () => {
  const k = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad));
  let n = 0;
  for (const ad of ["2_-5", "5_-5"]) {
    const { planlar } = await k.kur(ad);
    for (const p of planlar) {
      const l = yakinParcala([p]).T.get("afis")?.m ?? [];
      if (p.tur !== "konut") expect(l.length).toBe(0);
      for (const { elements: e } of l) {
        n++;
        const c = p.cepheler.find(
          (c) =>
            Math.abs((e[12] - c.a[0]) * c.d[0] + (e[14] - c.a[1]) * c.d[1] + c.iceri - 0.012) < 0.02 &&
            e[8] * c.d[0] + e[10] * c.d[1] > 0,
        )!;
        const x = (e[12] - c.a[0]) * c.u[0] + (e[14] - c.a[1]) * c.u[1];
        for (const q of c.acikliklar.filter((q) => q.kat === 0)) expect(x + 0.46 < q.x0 || x - 0.46 > q.x1).toBe(true);
      }
    }
  }
  expect(n).toBeGreaterThan(5);
}, 60000);
