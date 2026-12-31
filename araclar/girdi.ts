import { readFileSync } from "node:fs";
import { binaKur, bosDuzeltme } from "./binalar";
import { ekBinalar, ekOku } from "./ek-bina";
import { oku } from "./oku";
import { alanTuru } from "./parcala";
import odak from "../veri/odak.json";
import { izdusur } from "../src/ortak/geo";
import { yolKur } from "./yollar";
import { daralt, type Yuzey } from "./zemin";

export function zeminGirdisi() {
  const h = oku("veri/ham"),
    d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
  // Tas doseli meydanlar: OSM parkinin etiketine alan turu eklenir
  for (const a of h.alanlar) if (odak.meydan.includes(a.kimlik)) a.etiket = { ...a.etiket, place: "square" };
  const yuzey: Yuzey[] = h.alanlar.flatMap((a) => {
    const t = alanTuru(a.etiket);
    return t && !a.etiket.building ? [{ t, p: a.p }] : [];
  });
  const yol = yolKur(h, d),
    ek = ekBinalar(
      ekOku(),
      h.binalar,
      yol,
      yuzey.filter((q) => q.t === "yesil" || q.t === "su" || q.t === "saha").map((q) => q.p),
    );
  h.binalar.push(...ek);
  const binalar = binaKur(
    h,
    d,
    odak.alanlar.map((o) => ({ p: izdusur(o.enlem, o.boylam), r: o.r })),
  );
  return {
    h,
    binalar,
    yollar: daralt(yol, binalar),
    yuzey,
    gecit: h.noktalar.filter((n) => n.etiket.highway === "crossing").map((n) => n.p[0]),
  };
}
