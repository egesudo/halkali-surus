import { readdirSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { Cevre } from "../src/oyun/dunya/cevre";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { camiKapisi } from "../src/oyun/dunya/simge";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { Yuruyen } from "../src/oyun/oyuncu";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
  temel = oku<Temel>("temel"),
  kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad));
beforeAll(() => FizikDunya.hazirla());

test("cami kapilarina yuruyerek varilir: onunde duvar yok, basamaga cikilir", async () => {
  const camili = readdirSync("public/harita")
    .filter((a) => /^-?\d+_-?\d+\.json$/.test(a))
    .filter((a) => readFileSync(`public/harita/${a}`, "utf8").includes('"t":"cami"'))
    .map((a) => a.slice(0, -5));
  const olmaz: string[] = [];
  let say = 0;
  for (const ad of camili) {
    const [X, Z] = ad.split("_").map((v) => Number(v) * 250 + 125),
      f = new FizikDunya(),
      c = new Cevre(temel, bosMalzemeler(), { iste: (a) => kurucu.kur(a), kapat() {} }, f, 1);
    for (let i = 0, n = 0; i < 4000 && n < 6; i++) {
      c.akit(X, Z, 50);
      if (i % 8 === 7) await new Promise<void>((r) => setTimeout(r, 0));
      n = !c["isler"].length && ![...c["yolda"].values()].some((t) => t > 0) ? n + 1 : 0;
    }
    f.dunya.step();
    const planlar = c.parcalar.get(ad)!.v.planlar;
    for (const p of planlar.filter((b) => b.tur === "cami")) {
      const k = p.cepheler[camiKapisi(p, planlar)];
      if (!k) continue;
      say++;
      const on = (u: number) => [k.a[0] + (k.u[0] * k.L) / 2 + k.d[0] * u, k.a[1] + (k.u[1] * k.L) / 2 + k.d[1] * u] as const,
        [x, z] = on(5),
        yon = Math.atan2(-k.d[0], -k.d[1]),
        y = new Yuruyen(f, new THREE.Vector3(x, c.yukseklik(x, z) + 0.1, z), yon),
        g = { gaz: 1, fren: 0, direksiyon: 0, elFreni: false };
      for (let i = 0; i < 120 * 6; i++) {
        y.adim(g, yon);
        f.dunya.step();
      }
      const u = (y.konum.x - on(0)[0]) * k.d[0] + (y.konum.z - on(0)[1]) * k.d[1];
      if (u > 1.1)
        olmaz.push(`${ad} ${on(0).map((v) => v.toFixed(0))} kapiya ${u.toFixed(1)} m, kot ${(y.konum.y - p.kot0).toFixed(2)}`);
      y.kapat();
    }
    c.kapat();
    f.kapat();
  }
  expect(say).toBeGreaterThan(3);
  expect(olmaz).toEqual([]);
}, 120_000);
