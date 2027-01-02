// Parcadaki elle modellenen binalar ve sokak esyasi yerine gore tek yapida toplanir: ayni malzeme tek cizim cagrisidir.
import type { Nokta } from "../../../ortak/geo";
import type { UgrakYeri } from "../../yaya/ag";
import type { BinaPlani } from "../plan";
import { elleBinalar } from "./binalar";
import { meydanBina } from "./meydan/binalar";
import { meydanAdi } from "./meydan/plan";
import { meydanSokak } from "./meydan/sokak";
import { elleSokak, type ElleEsya } from "./sokak";
import { Yapi } from "./yuz";

export function elleKur(
  planlar: BinaPlani[],
  yukseklik: (x: number, z: number) => number,
  burada: (q: Nokta) => boolean,
  asfaltta: (x: number, z: number) => boolean,
): ElleEsya & { yapi: Yapi[]; kapi: UgrakYeri[] } {
  const y = new Yapi(),
    m = new Yapi("meydan");
  elleBinalar(planlar, y);
  const s = elleSokak(y, yukseklik, burada);
  for (const p of planlar) {
    const ad = p.elle && meydanAdi(p.i);
    if (ad) meydanBina(ad, m, p);
  }
  const t = meydanSokak(m, yukseklik, burada, asfaltta),
    e = s.duvar.k.length / 3;
  return {
    engeller: [...s.engeller, ...t.engeller],
    agac: [...s.agac, ...t.agac],
    direk: [...s.direk, ...t.direk],
    oturak: [...s.oturak, ...t.oturak],
    duvar: { k: [...s.duvar.k, ...t.duvar.k], s: [...s.duvar.s, ...t.duvar.s.map((i) => i + e)] },
    kapi: t.kapi,
    yapi: [y, m].filter((q) => q.ucgen),
  };
}
