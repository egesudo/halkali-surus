// Ornek bolgenin gercek haritasi, ekransiz.
import { readFileSync } from "node:fs";
import { noktalar, type Parca, type Temel } from "../src/ortak/bicim";
import { icinde } from "../src/ortak/geo";
import { binaCarpisma } from "../src/oyun/dunya/bina";
import { esyaPlani } from "../src/oyun/dunya/esya";
import { gecitBaslari } from "../src/oyun/dunya/koridor";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { binaPlani } from "../src/oyun/dunya/plan";
import { yolKur, type AdliParca } from "../src/oyun/dunya/yol";
import { FizikDunya } from "../src/oyun/fizik/dunya";
export function bolge() {
  const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
    temel = oku<Temel>("temel"),
    ps: AdliParca[] = ["-2_-3", "-2_-2", "-1_-3", "-1_-2"].map((ad) => ({ ad, ...oku<Parca>(ad) }));
  const yol = yolKur(ps, bosMalzemeler(), temel.adlar),
    pl = binaPlani(
      ps.flatMap((p) => p.b),
      yol.kot,
      undefined,
      yol.arazi.oku,
    ),
    es = esyaPlani(ps, pl, yol.kot, (q) => pl.some((b) => icinde(q, b.ust)), gecitBaslari(ps)),
    sokaklar = ps.flatMap((p) => p.y.filter((y) => y.s <= 5 && y.ad !== undefined).map((y) => ({ p: noktalar(y.p) })));
  const fizik = () => {
    const f = new FizikDunya(),
      bd = binaCarpisma(pl);
    f.yuzey(yol.carpisma.kose, yol.carpisma.sira);
    f.yuzey(bd.kose, bd.sira);
    for (const e of es.engeller) f.silindir(e.x, yol.yukseklik(e.x, e.z) - 0.2, e.z, e.r, e.h);
    return f;
  };
  return { temel, ps, yol, pl, es, sokaklar, fizik };
}
