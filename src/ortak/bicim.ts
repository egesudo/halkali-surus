// Harita araci ile oyun arasindaki dosya bicimi. Koordinatlar desimetre tam sayi, [x,z,x,z...].
import type { Nokta } from "./geo";

export const PARCA = 250;
export type BinaTuru = "konut" | "cami" | "sanayi" | "kamu";
export interface BinaKaydi {
  i: number;
  t: BinaTuru;
  p: number[];
  d?: number[][];
  a?: number;
  h: number;
  /** Alti dukkan: bilinen turleri (ortak/dukkan.ts'teki sira), en guvenilir basta; bos dizi: turu bilinmiyor. */ s?: number[];
  /** Bilinen dukkanlarin gercek adlari, `s` ile ayni sirada; 0: adi yazilmaz. */ ad?: (string | 0)[];
  /** Okul, hastane, cami gibi kamu yapisinin adi. */ kad?: string;
  /** Yuksekligin kaynagi, KAYNAKLAR sirasi: 0 gozlem, 1 OSM; yoksa kuralla tahmin. */ k?: 0 | 1;
  /** Sinifi, ortak/sinif.ts sirasi. */ c?: number;
  /** Site ya da kampus numarasi: ayni grubun bloklari benzer gorunur. */ g?: number;
}
/** once/sonra: komsu dugum (ek yerinde kose acisi ayni ciksin); m0: yolun basindan uzaklik, metre. */
export interface YolParcasi {
  i: number;
  s: number;
  g: number;
  k: -1 | 0 | 1;
  t: 0 | 1;
  n: number;
  ad?: number;
  p: number[];
  y?: number[];
  once?: [number, number];
  sonra?: [number, number];
  m0: number;
  /** Kilit tasi kapli. */ z?: 1;
}
/** Uc veya daha cok kolun birlestigi dugum. */
export interface Kavsak {
  p: [number, number];
  y: number;
  r: number;
  s: number;
  n: number;
}
export type NoktaTuru = "agac" | "isik" | "durak" | "gecit" | "gar";
export interface NoktaKaydi {
  t: NoktaTuru;
  p: [number, number];
  ad?: string;
}
export type ZeminTuru =
  | "asfalt"
  | "tas"
  | "bordur"
  | "kaldirim"
  | "yaya"
  | "avlu"
  | "cim"
  | "arsa"
  | "dokme"
  | "kaucuk"
  | "toprak"
  | "saha"
  | "su"
  | "plaka";
/** Halkalar [x, z, kot, ...]: x ve z parcanin kosesinden cm, kot mm. Ilk halka dis sinir, digerleri delik. */
export interface ZeminKaydi {
  m: ZeminTuru;
  r: number[][];
}
/** Yaya gecidi: orta nokta ve yolun yonu (radyan), asfalt eni; olcu cm, dunya koordinati. */
export interface GecitKaydi {
  p: [number, number];
  a: number;
  g: number;
}
/** Yer cizgisi: tur (0 bahce duvari, 1 santiye perdesi, 2 duvar ustu parmaklik, 3 saha tel orgusu), sonra parcanin kosesinden cm olarak x, z. */
export type CizgiKaydi = number[];
/** w: yer cizgileri; z: zemin yuzeyleri; k: bordur cizgileri (asfalt kenari, halka bicimiyle ayni uclu, kot = bordur ustu); c: gecitler. */
/** Yolun kasisi. 0 lastik kasis, 1 tumsek, 2 titresim seridi, 3 yukseltilmis gecit. Yer ve en cm, a yolun yonu. */
export interface KasisKaydi {
  p: [number, number];
  a: number;
  g: number;
  t: 0 | 1 | 2 | 3;
}
export interface Parca {
  b: BinaKaydi[];
  y: YolParcasi[];
  d: Kavsak[];
  n: NoktaKaydi[];
  z?: ZeminKaydi[];
  k?: number[][];
  c?: GecitKaydi[];
  w?: CizgiKaydi[];
  h?: KasisKaydi[];
  /** Arazi yuksekligi, bkz. arazi.ts */
  e?: number[];
}
/** Seyrek arazi: h dm, satirlar kuzeyden guneye. */
export interface KabaArazi {
  x0: number;
  z0: number;
  adim: number;
  en: number;
  h: number[];
}
export type AlanTuru = "meydan" | "su" | "yesil" | "saha" | "otopark" | "toprak" | "peron";
/** Donatimi olan alan: oyun parki, yesil park, spor aleti kosesi, sahalar. */
export type SahaTuru = "oyun" | "park" | "spor" | "basket" | "futbol" | "tenis" | "voleybol";
export interface AlanKaydi {
  t: AlanTuru;
  o?: SahaTuru;
  /** Agaclik; 2: zemini toprak, servisi bol Camlik. */ orman?: 1 | 2;
  /** Haritada yaya alani olarak cizilmis meydan: havuz ve saat konmaz, cunku orada ne oldugu haritada yazar. */ yalin?: 1;
  p: number[];
}
/** Gok payi dokusunun yeri: kose x, z, en, boy (m) ve en alcak kot. */
export type GokYeri = [x0: number, z0: number, en: number, boy: number, alt: number];
export interface Temel {
  surum: number;
  parcalar: string[];
  adlar: string[];
  alanlar: AlanKaydi[];
  raylar: number[][];
  bariyer: [x: number, z: number, aci: number][];
  sinirlar: { ad: string; p: number[] }[];
  kaba: KabaArazi;
  gok?: GokYeri;
}

/** Oyun ici harita: y = [sinif, ad ya da -1, x, z...] metre; g = duraklar. */
export interface Kroki {
  y: number[][];
  g: [number, number, string][];
}

export const parcaAdi = (x: number, z: number) => `${Math.floor(x / PARCA)}_${Math.floor(z / PARCA)}`;
export const duz = (p: Nokta[]) => p.flatMap((q) => [Math.round(q[0] * 10), Math.round(q[1] * 10)]);
export function noktalar(d: number[]): Nokta[] {
  const r: Nokta[] = [];
  for (let i = 0; i < d.length; i += 2) r.push([d[i] / 10, d[i + 1] / 10]);
  return r;
}
