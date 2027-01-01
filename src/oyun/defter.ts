// Kesif defteri: gorulen yerler, yasanan anlar, cekilen fotograflar. Yalniz bu tarayicida durur; gorev ve puan yoktur.
import { DIZIN_TUR, type DizinKaydi } from "../ortak/dizin";

/** Oyunda yasanabilenler: ad ve nerede oldugu. */
export const ANLAR = {
  cay: ["Çay içtin", "Çay ocağında ya da pastanede bir sandalyeye otur"],
  simit: ["Simit aldın", "Caddelerdeki simit arabalarına bak"],
  pogaca: ["Sıcak poğaça aldın", "1. Karadut Sokağı'ndaki pastanenin tezgâhında"],
  ayran: ["Köpüklü ayran içtin", "Lokantanın tezgâhında"],
  su: ["Bakkaldan su aldın", "Bakkalın tezgâhında"],
  bank: ["Bir bankta soluklandın", "Parklarda ve kaldırımlarda"],
  berber: ["Berber koltuğuna oturdun", "Erkek kuaförünün içinde"],
  otobus: ["Otobüse bindin", "Durakta bekle, kapı açılınca bin"],
  minibus: ["Minibüse bindin", "Kaldırımdan gelen minibüse el kaldır"],
  taksi: ["Taksiye bindin", "Kaldırımdan gelen taksiye el kaldır"],
  dogum: ["Güneşin doğuşunu gördün", "Sabah erken, dışarıda"],
  batim: ["Güneşin batışını gördün", "Akşamüstü, dışarıda"],
  yagmur: ["Yağmura yakalandın", "Hava kendiliğinden döner"],
  sis: ["Siste yolunu buldun", "Hava kendiliğinden döner"],
  kar: ["Karı gördün", "Yalnız kışın"],
  ilkbahar: ["Halkalı'da ilkbahar", "Erguvanlar açınca"],
  yaz: ["Halkalı'da yaz", "Otlar sararınca"],
  sonbahar: ["Halkalı'da sonbahar", "Yapraklar dönünce"],
  kis: ["Halkalı'da kış", "Dallar çıplakken"],
} as const;
export type An = keyof typeof ANLAR;

const BOLUM: [ad: string, turler: string[]][] = [
  ["Camiler", ["Cami"]],
  ["Okullar", ["Okul", "Üniversite"]],
  ["Hastane ve eczaneler", ["Hastane", "Eczane"]],
  ["Parklar, meydan, sahalar", ["Park", "Meydan", "Spor sahası"]],
  ["Yeme içme", ["Fırın", "Çay ocağı", "Lokanta", "Döner", "Pastane", "Kafe"]],
  ["Dükkânlar", []],
  ["Duraklar ve istasyonlar", ["Otobüs durağı", "İstasyon"]],
  ["Kamu binaları", ["Kamu binası", "Sağlık merkezi", "Kültür merkezi"]],
  ["Sokaklar", ["Sokak"]],
];
const DIGER = 5,
  SOKAK = DIZIN_TUR.indexOf("Sokak"),
  /** Turun bolumu. */ TUR_BOLUM = DIZIN_TUR.map((t) => {
    const i = BOLUM.findIndex(([, l]) => l.includes(t));
    return i < 0 ? DIGER : i;
  });

export interface Foto {
  gun: number;
  /** Nerede. */ yer: string;
  /** Mevsim ve saat. */ an: string;
  /** data: adresi, JPEG. */ resim: string;
}
export const EN_COK_FOTO = 40;
type YerNotu = [ad: string, tur: string, x: number, z: number, gun: number];
interface Kayit {
  yer: YerNotu[];
  sokak: [string, number][];
  an: [An, number][];
}
export interface Bolum {
  ad: string;
  toplam: number;
  /** En yeni basta. */ gorulen: { ad: string; gun: number; k?: DizinKaydi }[];
  /** En yakin gorulmemis yer. */ yakin?: { k: DizinKaydi; u: number };
}
type Depo = Pick<Storage, "getItem" | "setItem">;
const YER = "halkali-defter",
  FOTO = "halkali-foto",
  /** Harita yeniden uretilince ya da kapiya tasininca yer bu kadar kayabilir, m. */ KAYMA = 60;
const sayi = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v),
  dizi = (v: unknown): unknown[] => (Array.isArray(v) ? v : []),
  anahtar = (k: DizinKaydi) => `${k[0]}|${DIZIN_TUR[k[1]]}`;

/** Bozuk kayitta saglam satirlar kalir. */
function coz(s: string | null): Kayit {
  let v: Partial<Record<keyof Kayit, unknown>> | null = null;
  try {
    v = JSON.parse(s ?? "null");
  } catch {}
  return {
    yer: dizi(v?.yer).filter(
      (y): y is YerNotu =>
        Array.isArray(y) && typeof y[0] === "string" && typeof y[1] === "string" && sayi(y[2]) && sayi(y[3]) && sayi(y[4]),
    ),
    sokak: dizi(v?.sokak).filter((y): y is [string, number] => Array.isArray(y) && typeof y[0] === "string" && sayi(y[1])),
    an: dizi(v?.an).filter((y): y is [An, number] => Array.isArray(y) && Object.hasOwn(ANLAR, String(y[0])) && sayi(y[1])),
  };
}
const tarayici = (): Depo | undefined => {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
};

export class Defter {
  private v: Kayit;
  private dizin: DizinKaydi[] = [];
  private gorulen = new Map<DizinKaydi, number>();
  private sokakAdlari = new Set<string>();
  private fotolar?: Foto[];
  constructor(private depo: Depo | undefined = tarayici()) {
    this.v = coz(this.oku(YER));
  }
  private oku(ad: string) {
    try {
      return this.depo?.getItem(ad) ?? null;
    } catch {
      return null;
    }
  }
  /** Yazilamazsa false: gizli pencere ya da dolu depo. */
  private yaz(ad: string, v: unknown): boolean {
    try {
      this.depo?.setItem(ad, JSON.stringify(v));
      return !!this.depo;
    } catch {
      return false;
    }
  }
  /** Yer dizini inince eski kayitlar bugunku yerlere baglanir. */
  dizinKoy(l: DizinKaydi[]) {
    this.dizin = l.filter((k) => k[1] !== SOKAK);
    this.sokakAdlari = new Set(l.filter((k) => k[1] === SOKAK).map((k) => k[0]));
    this.gorulen.clear();
    const ayni = new Map<string, DizinKaydi[]>();
    for (const k of this.dizin) {
      const a = anahtar(k),
        q = ayni.get(a);
      if (q) q.push(k);
      else ayni.set(a, [k]);
    }
    for (const [ad, tur, x, z, gun] of this.v.yer) {
      let en = KAYMA,
        s: DizinKaydi | undefined;
      for (const k of ayni.get(`${ad}|${tur}`) ?? []) {
        const u = Math.hypot(k[2] - x, k[3] - z);
        if (u < en && !this.gorulen.has(k)) [en, s] = [u, k];
      }
      if (s) this.gorulen.set(s, gun);
    }
  }
  /** Yer taninsa da varilsa da; ilk kezse true. */
  yerGor(k: DizinKaydi, gun = Date.now()): boolean {
    if (k[1] === SOKAK) return this.sokakGor(k[0], gun);
    if (this.gorulen.has(k)) return false;
    this.gorulen.set(k, gun);
    this.v.yer.push([k[0], DIZIN_TUR[k[1]], Math.round(k[2]), Math.round(k[3]), gun]);
    this.yaz(YER, this.v);
    return true;
  }
  sokakGor(ad: string, gun = Date.now()): boolean {
    if (!this.sokakAdlari.has(ad) || this.v.sokak.some(([a]) => a === ad)) return false;
    this.v.sokak.push([ad, gun]);
    this.yaz(YER, this.v);
    return true;
  }
  an(a: An, gun = Date.now()): boolean {
    if (this.v.an.some(([b]) => a === b)) return false;
    this.v.an.push([a, gun]);
    this.yaz(YER, this.v);
    return true;
  }
  /** Yasanan an: gunu; yasanmadiysa undefined. */
  anGunu(a: An): number | undefined {
    return this.v.an.find(([b]) => a === b)?.[1];
  }
  /** Gorulen yerlerin noktalari. */
  noktalar(): DizinKaydi[] {
    return [...this.gorulen.keys()];
  }
  bolumler(x: number, z: number): Bolum[] {
    const l: Bolum[] = BOLUM.map(([ad]) => ({ ad, toplam: 0, gorulen: [] }));
    for (const k of this.dizin) {
      const b = l[TUR_BOLUM[k[1]]],
        gun = this.gorulen.get(k);
      b.toplam++;
      if (gun !== undefined) b.gorulen.push({ ad: k[0], gun, k });
      else {
        const u = Math.hypot(k[2] - x, k[3] - z);
        if (u < (b.yakin?.u ?? Infinity)) b.yakin = { k, u };
      }
    }
    const s = l[TUR_BOLUM[SOKAK]];
    s.toplam = this.sokakAdlari.size;
    s.gorulen = this.v.sokak.filter(([ad]) => this.sokakAdlari.has(ad)).map(([ad, gun]) => ({ ad, gun }));
    for (const b of l) b.gorulen.sort((a, c) => c.gun - a.gun);
    return l;
  }
  get fotograflar(): readonly Foto[] {
    return (this.fotolar ??= (() => {
      try {
        return dizi(JSON.parse(this.oku(FOTO) ?? "[]")).filter((f): f is Foto => {
          const q = f as Partial<Foto> | null;
          return (
            sayi(q?.gun) && typeof q.yer === "string" && typeof q.an === "string" && !!q.resim?.startsWith?.("data:image/jpeg")
          );
        });
      } catch {
        return [];
      }
    })());
  }
  /** Ekrana yazilacak sonuc. Eski fotograf kendiliginden silinmez. */
  fotoEkle(f: Foto): string {
    if (this.fotograflar.length >= EN_COK_FOTO) return "Defterde fotoğrafa yer kalmadı, K ile açıp birini sil";
    const l = [f, ...this.fotograflar];
    if (!this.yaz(FOTO, l)) return "Fotoğraf kaydedilemedi, tarayıcı depolamaya izin vermiyor";
    this.fotolar = l;
    return "Fotoğraf deftere girdi, K ile bak";
  }
  fotoSil(f: Foto) {
    this.fotolar = this.fotograflar.filter((q) => q !== f);
    this.yaz(FOTO, this.fotolar);
  }
}
/** Tuvalin ortasindan 16:9 kucuk resim; cizimden hemen sonra cagrilir. */
export function fotoCek(t: HTMLCanvasElement): string {
  const k = document.createElement("canvas"),
    w = Math.min(t.width, (t.height * 16) / 9),
    h = (w * 9) / 16;
  k.width = 512;
  k.height = 288;
  k.getContext("2d")!.drawImage(t, (t.width - w) / 2, (t.height - h) / 2, w, h, 0, 0, k.width, k.height);
  return k.toDataURL("image/jpeg", 0.82);
}
