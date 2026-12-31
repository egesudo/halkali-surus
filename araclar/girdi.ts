import { readFileSync } from "node:fs";
import { binaKur, bosDuzeltme } from "./binalar";
import { oku } from "./oku";
import { alanTuru } from "./parcala";
import { yolKur } from "./yollar";
import { daralt, type Yuzey } from "./zemin";

export function zeminGirdisi() {
  const h = oku("veri/ham"),
    d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
  const yuzey: Yuzey[] = h.alanlar.flatMap((a) => {
    const t = alanTuru(a.etiket);
    return t && !a.etiket.building ? [{ t, p: a.p }] : [];
  });
  const binalar = binaKur(h, d);
  return {
    h,
    binalar,
    yollar: daralt(yolKur(h, d), binalar),
    yuzey,
    gecit: h.noktalar.filter((n) => n.etiket.highway === "crossing").map((n) => n.p[0]),
  };
}
