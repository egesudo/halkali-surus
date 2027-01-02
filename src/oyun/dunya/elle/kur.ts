// Parcadaki elle modellenen binalar ve sokak esyasi tek yapida toplanir: ayni malzeme tek cizim cagrisidir.
import type { Nokta } from "../../../ortak/geo";
import type { BinaPlani } from "../plan";
import { elleBinalar } from "./binalar";
import { elleSokak, type ElleEsya } from "./sokak";
import { Yapi } from "./yuz";

export function elleKur(
  planlar: BinaPlani[],
  yukseklik: (x: number, z: number) => number,
  burada: (q: Nokta) => boolean,
): ElleEsya & { yapi?: Yapi } {
  const y = new Yapi();
  elleBinalar(planlar, y);
  const s = elleSokak(y, yukseklik, burada);
  return { ...s, yapi: y.ucgen ? y : undefined };
}
