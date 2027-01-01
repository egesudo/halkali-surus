// Binadaki dukkanlarin tek listesi: yeri, turu, tabelasi, biliniyorsa gercek adi. Cephe, kapi onu esyasi ve yer tanima buradan okur.
import { TABELALAR, tabelaSec } from "../../ortak/dukkan";
import { sabitRastgele } from "../../ortak/geo";
import { BODRUM_H, type Aciklik, type BinaPlani } from "./plan";

export interface Dukkan {
  /** Cephenin sirasi; x0 ve x1 cephe boyunca metre. */ cephe: number;
  x0: number;
  x1: number;
  /** Vitrinleri; kapi sonuncunun sag gozundedir. */ vitrinler: Aciklik[];
  tur: number;
  /** Kurmaca tabelanin sirasi; gercek adi varsa yalniz rengi kullanilir. */ tabela: number;
  ad?: string;
  /** Dukkan tabaninin binaya gore yuksekligi, m; yokusta bodrum kati. */ taban: number;
  /** Turu gercek kayittan gelir. */ bilinen: boolean;
}
const ONCE = new WeakMap<BinaPlani, Dukkan[]>();
/** Aralari bundan dar iki vitrin tek dukkandir, metre. */
const ARA = 0.7;
export function dukkanlari(p: BinaPlani): Dukkan[] {
  const v = ONCE.get(p);
  if (v) return v;
  const l: Dukkan[] = [];
  let bilinen = 0;
  p.cepheler.forEach((c, ci) => {
    let son: Dukkan | undefined,
      no = 0,
      onceki: number | undefined;
    for (const q of c.acikliklar) {
      if (q.t !== "vitrin") continue;
      if (son && son.vitrinler.length === 1 && son.vitrinler[0].kat === q.kat && q.x0 > son.x1 && q.x0 - son.x1 < ARA) {
        son.vitrinler.push(q);
        son.x1 = q.x1;
        continue;
      }
      const sira = bilinen++,
        tur = p.dukkanTurleri?.[sira],
        ad = p.dukkanAdlari?.[sira],
        n = tabelaSec(sabitRastgele(p.i, 50 + ci * 7 + no), sabitRastgele(p.i, 700 + ci * 7 + no), tur, onceki);
      no++;
      onceki = TABELALAR[n][2];
      const d: Dukkan = {
        cephe: ci,
        x0: q.x0,
        x1: q.x1,
        vitrinler: [q],
        taban: q.kat * BODRUM_H,
        tur: onceki,
        tabela: n,
        bilinen: tur !== undefined,
        ...(ad && { ad }),
      };
      l.push((son = d));
    }
  });
  ONCE.set(p, l);
  return l;
}

/** Kapinin ortasi, cephe boyunca m: son vitrinin uc gozunden sagdaki. */
export function kapiX(d: Dukkan): number {
  const v = d.vitrinler.at(-1)!;
  return v.x1 - (v.x1 - v.x0) / 6;
}

/** Yazisi sonradan cizilen tabelalar: gercek adlar, kamu levhalari. Sira numarasi oyun boyunca degismez. */
export interface AdLevhasi {
  ad: string;
  /** Dukkan turu; KAMU ya da ACIL. */ tur: number;
}
export const KAMU = -1,
  ACIL = -2;
export const LEVHALAR: AdLevhasi[] = [];
const SIRA = new Map<string, number>();
export function levhaNo(ad: string, tur: number): number {
  const k = `${tur}|${ad}`;
  let n = SIRA.get(k);
  if (n === undefined) {
    SIRA.set(k, (n = LEVHALAR.length));
    LEVHALAR.push({ ad, tur });
  }
  return n;
}
