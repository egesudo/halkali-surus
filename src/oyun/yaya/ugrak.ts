// Yayalarin ugradigi yerler: dukkan, apartman, okul ve cami kapilari, odalar, duraklar, banklar, vitrinler, cami avlusu.
import { TURLER } from "../../ortak/dukkan";
import type { Nokta } from "../../ortak/geo";
import { dukkanlari, kapiX } from "../dunya/dukkanlar";
import { odaAcisi, odaYeri, odaYolu } from "../dunya/ic-mekan";
import type { BinaPlani } from "../dunya/plan";
import { DUKKAN_CINSI, type Cins } from "./niyet";
import type { UgrakYeri } from "./yuruyus";

/** Esigi yerle bir olan kapilar; merdivenli girise yuruyen yaya cikamaz. */
const ESIK = 0.3,
  /** Odada oyuncuya birakilan bos sandalye. */ BOS_SANDALYE = 2;
const SINIF: Partial<Record<BinaPlani["sinif"], Cins>> = {
  okul: "okul",
  universite: "okul",
  hastane: "saglik",
  isMerkezi: "is",
  sanayi: "is",
  cami: "cami",
};
const dukkanCinsi = (t: number): Cins => DUKKAN_CINSI[TURLER[t]?.ad] ?? "dukkan";
export function kapilar(planlar: BinaPlani[], yukseklik: (x: number, z: number) => number): UgrakYeri[] {
  const l: UgrakYeri[] = [];
  for (const b of planlar)
    b.cepheler.forEach((c, ci) => {
      const yer = (x: number, o: number): Nokta => [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o],
        esikte = (q: Nokta, y: number) => Math.abs(yukseklik(q[0], q[1]) - (b.kot0 + y)) <= ESIK,
        kapi = (x: number, cins: Cins): UgrakYeri => {
          const on = yer(x, 0.62),
            ic = yer(x, -c.iceri - 0.45);
          return { tur: "kapi", cins, x: on[0], z: on[1], ix: ic[0], iz: ic[1], yon: 0 };
        };
      for (const q of c.acikliklar) {
        const x = (q.x0 + q.x1) / 2;
        if (q.t === "giris" && esikte(yer(x, 0.62), q.y0)) l.push(kapi(x, SINIF[b.sinif] ?? "ev"));
      }
      dukkanlari(b).forEach((d, di) => {
        if (d.cephe !== ci || !esikte(yer(kapiX(d), 0.62), d.taban)) return;
        const k = kapi(kapiX(d), dukkanCinsi(d.tur)),
          oda = b.odalar?.find((o) => o.dukkan === di);
        if (oda) {
          // Icine girilen dukkan: kapidan tezgaha ya da bos sandalyeye yurunur, gozden kaybolunmaz
          let bos = 0;
          oda.nokta.forEach((n) => {
            if (n.tur === "koltuk" || (n.tur === "otur" && bos++ < BOS_SANDALYE)) return;
            const yol = odaYolu(oda, n);
            if (!yol) return;
            l.push({
              ...k,
              oda: b.i * 10 + di,
              yon: odaAcisi(b, oda, n.aci),
              yol: yol.map(([x, o]) => [...odaYeri(b, oda, x, o), b.kot0 + oda.y0]),
              ...(n.tur === "otur" && { tur: "bank" as const }),
            });
          });
          return;
        }
        l.push(k);
        // Vitrinin onu: kapinin yaninda kalan gozler
        const v = d.vitrinler[0],
          x = v.x0 + (v.x1 - v.x0) / 3,
          q = yer(x, 0.95);
        l.push({
          tur: "vitrin",
          cins: k.cins,
          x: q[0],
          z: q[1],
          ix: q[0],
          iz: q[1],
          yon: Math.atan2(-c.d[0], -c.d[1]),
        });
      });
    });
  return l;
}
/** Her durakta uc kisilik yer: camin onunde, yola donuk. */
export const duraklar = (l: { x: number; z: number; aci: number }[]): UgrakYeri[] =>
  l.flatMap(({ x, z, aci }) =>
    [-1.15, 0.1, 1.2].map((o, i) => {
      const c = Math.cos(aci),
        s = Math.sin(aci),
        yer = (u: number, v: number) => [x + c * u + s * v, z - s * u + c * v],
        ic = yer(o, 0.06 + (i % 2) * 0.12),
        on = yer(o, 0.62);
      return {
        tur: "durak",
        cins: "durak",
        x: on[0],
        z: on[1],
        ix: ic[0],
        iz: ic[1],
        yon: aci + (i - 1) * 0.35,
      } satisfies UgrakYeri;
    }),
  );
/** Bos oturaklar [x, z, yon]; cins: cay ocaginin taburesi kahve, geri kalani park. */
export const banklar = (l: number[], cins: Cins = "park"): UgrakYeri[] =>
  Array.from({ length: l.length / 3 }, (_, i) => {
    const [x, z, yon] = l.slice(i * 3, i * 3 + 3);
    const o = cins === "park" ? 1.05 : 0.62;
    return { tur: "bank", cins, x: x + Math.sin(yon) * o, z: z + Math.cos(yon) * o, ix: x, iz: z, yon };
  });
/** Sadirvanin cevresi: cemaat ikiserli bekler, ortaya bakar. */
export const avlular = (l: Nokta[]): UgrakYeri[] =>
  l.flatMap((m) =>
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i >> 1) * 1.57 + 0.5 + (i % 2) * 0.3,
        q = [m[0] + Math.sin(a) * 3.3, m[1] + Math.cos(a) * 3.3];
      return {
        tur: "avlu",
        cins: "cami",
        x: q[0],
        z: q[1],
        ix: q[0],
        iz: q[1],
        yon: a + (i % 2 ? -1.4 : 1.4),
      } satisfies UgrakYeri;
    }),
  );
/** Kapi cephesi ve kot verilen cami: gerekirse basamaktan cikilip girilir. */
export function camiGirisi(p: Pick<BinaPlani, "cepheler" | "kot0">, cephe: number, basamak: number): UgrakYeri | undefined {
  const c = p.cepheler[cephe];
  if (!c) return;
  const yer = (o: number): Nokta => [c.a[0] + (c.u[0] * c.L) / 2 + c.d[0] * o, c.a[1] + (c.u[1] * c.L) / 2 + c.d[1] * o],
    on = yer(1.35 + basamak),
    y = p.kot0 + 0.15,
    ic = yer(-0.9);
  return {
    tur: "kapi",
    cins: "cami",
    x: on[0],
    z: on[1],
    ix: ic[0],
    iz: ic[1],
    yon: 0,
    kapali: true,
    yol: [
      [...yer(0.7), y],
      [...ic, y],
    ],
  };
}
