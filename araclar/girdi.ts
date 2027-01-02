import { readFileSync } from "node:fs";
import { bellekKur } from "./bellek";
import { binaKur, bosDuzeltme } from "./binalar";
import { ekBinalar, ekOku } from "./ek-bina";
import { elleOku, elleUygula, meydanDuzleri, meydanOku, meydanUygula } from "./elle";
import { gozlemDenetle, gozlemOku } from "./gozlem";
import { geriCek } from "./geri";
import { oku } from "./oku";
import { alanTuru, avluTuru, ormanTuru, sahaTuru } from "./parcala";
import odak from "../veri/odak.json";
import { alan as olcu, izdusur } from "../src/ortak/geo";
import { araziKur, demOku } from "./arazi";
import { acikYerler } from "./yerler";
import { yolKur } from "./yollar";
import { daralt, type Yuzey } from "./zemin";

/** Zemin hesabinin yan sureclere dosyayla gecen girdisi. */
export type ZeminIsi = Pick<ReturnType<typeof zeminGirdisi>, "yollar" | "binalar" | "yuzey" | "gecit">;
function binalariKur() {
  const h = oku("veri/ham"),
    d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
  const ekler = ekOku(),
    elleZemin = [...elleUygula(elleOku(), [...h.binalar, ...ekler], h.yollar), ...meydanUygula(meydanOku(), h.binalar, ekler)];
  // Tas doseli meydanlar: OSM parkinin etiketine alan turu eklenir
  for (const a of h.alanlar) if (odak.meydan.includes(a.kimlik)) a.etiket = { ...a.etiket, place: "square" };
  const yuzey: Yuzey[] = [
    ...elleZemin,
    // Genis avlular once: ustlerindeki park, saha ve otopark one gecer
    ...h.alanlar.flatMap((a) => {
      const t = avluTuru(a.etiket, Math.abs(olcu(a.p)));
      return t ? [{ t: t.t, p: a.p, ...(t.cit && { cit: true }) }] : [];
    }),
    ...h.alanlar.flatMap((a) => {
      const t = alanTuru(a.etiket);
      const o = sahaTuru(a.etiket);
      return t && !a.etiket.building ? [{ t: ormanTuru(a.etiket) === 2 ? ("orman" as const) : t, ...(o && { o }), p: a.p }] : [];
    }),
  ];
  const yol = yolKur(h, d),
    ek = ekBinalar(
      ekler,
      h.binalar,
      yol,
      yuzey.filter((q) => q.t === "yesil" || q.t === "orman" || q.t === "su" || q.t === "saha").map((q) => q.p),
    );
  h.binalar.push(...ek);
  const gozlem = gozlemOku(),
    binalar = binaKur(
      h,
      d,
      odak.alanlar.map((o) => ({ p: izdusur(o.enlem, o.boylam), r: o.r })),
      gozlem,
      acikYerler(),
    );
  gozlemDenetle(gozlem, new Set(binalar.map((b) => b.kimlik)));
  return { h, yuzey, yol, binalar, sabit: d.yolSabit };
}
/** Oyunun her OSM binasina verdigi yukseklik; gercek: haritada kati ya da yuksekligi yazili. */
export function binaYukseklikleri(): Map<string, { h: number; gercek: boolean }> {
  const { h, binalar } = binalariKur(),
    tip = new Map(h.binalar.map((b) => [b.kimlik, b.tip]));
  return new Map(binalar.map((b) => [`${tip.get(b.kimlik) ?? "ek"}/${b.kimlik}`, { h: b.h, gercek: b.gercek }]));
}
export function zeminGirdisi() {
  const { h, yuzey, yol, binalar, sabit } = binalariKur();
  // Once yol daralir, yetmezse asfalta tasan duvar geri cekilir
  const dar = daralt(yol, binalar, sabit),
    geri = geriCek(binalar, dar);
  const raylar = h.raylar
      .filter((r) => ["rail", "light_rail"].includes(r.etiket.railway) && (r.etiket.tunnel ?? "no") === "no")
      .map((r) => r.p),
    elle = meydanOku(),
    yerine = new Set(elle.duz.map((q) => q.yerine)),
    duzler = [
      ...meydanDuzleri(elle),
      ...yuzey.filter((q) => q.t === "su" || q.t === "saha" || q.t === "peron").map((q) => ({ p: q.p, su: q.t === "su" })),
      ...binalar.filter((b) => !b.taban && Math.abs(olcu(b.p)) > 1500 && !yerine.has(b.kimlik)).map((b) => ({ p: b.p })),
    ];
  const arazi = araziKur(dar, {
    dem: demOku(),
    raylar,
    duzler,
    bellek: bellekKur(
      [dar, raylar, duzler],
      [
        ...["veri/arazi.json", "araclar/arazi.ts", "araclar/yollar.ts"],
        ...["arazi", "zemin", "bicim", "geo"].map((d) => `src/ortak/${d}.ts`),
      ],
    ),
  });
  return {
    h,
    geri,
    binalar,
    arazi,
    yollar: arazi.yollar,
    yuzey,
    gecit: h.noktalar.filter((n) => n.etiket.highway === "crossing").map((n) => n.p[0]),
  };
}
