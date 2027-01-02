import { secenek } from "../yukle";
import type { KartTuru } from "./ekran-karti";
export type Basamak = "yuksek" | "orta" | "dusuk";
const SIRA: Basamak[] = ["dusuk", "orta", "yuksek"];
export interface KaliteAyari {
  doku: "yuksek" | "dusuk";
  golge: number;
  golgeAlani: number;
  /** Uzak bina golgesi haritasinin boyu; 0 = yok. */ uzakGolge: number;
  uzakGolgeAlani: number;
  yumusakGolge: boolean;
  /** Oyuncunun farindan dusen golge. */ farGolgesi: boolean;
  /** Arac boyasinda cevre, islak yerde ekran yansimasi. */ yansima: boolean;
  /** Iceriden bakarken arac aynalari. */ ayna: boolean;
  /** Yagmur cizgisi sayisi. */ damla: number;
  /** Coklu ornekleme: uzak pencere, tel ve cizgiler bir pikselden ince oldugunda titremesin. */ ornek: number;
  ao: boolean;
  isima: boolean;
  oran: number;
  yakin: number;
  /** parca yukleme uzakligi, metre */ yaricap: number;
  yaya: number;
  /** cevredeki yapay arac sayisi */ trafik: number;
  keskinlik: number;
  /** Cimdeki ot kumeleri: gorunen yaricap (metre) ve hucre basina kume. */ ot?: { r: number; n: number };
}
export const AYARLAR: Record<Basamak, KaliteAyari> = {
  yuksek: {
    doku: "yuksek",
    golge: 4096,
    golgeAlani: 150,
    uzakGolge: 2048,
    uzakGolgeAlani: 760,
    yumusakGolge: true,
    farGolgesi: true,
    yansima: true,
    ayna: true,
    damla: 5200,
    ornek: 4,
    ao: true,
    isima: true,
    oran: 1.5,
    yakin: 80,
    yaricap: 480,
    yaya: 34,
    trafik: 46,
    keskinlik: 16,
    ot: { r: 20, n: 32 },
  },
  orta: {
    doku: "dusuk",
    golge: 2048,
    golgeAlani: 90,
    uzakGolge: 1024,
    uzakGolgeAlani: 520,
    yumusakGolge: false,
    farGolgesi: false,
    yansima: false,
    ayna: true,
    damla: 2200,
    ornek: 0,
    ao: false,
    isima: false,
    oran: 1.5,
    yakin: 42,
    yaricap: 330,
    yaya: 18,
    trafik: 24,
    keskinlik: 4,
    ot: { r: 15, n: 8 },
  },
  dusuk: {
    doku: "dusuk",
    golge: 1024,
    golgeAlani: 70,
    uzakGolge: 0,
    uzakGolgeAlani: 0,
    yumusakGolge: false,
    farGolgesi: false,
    yansima: false,
    ayna: false,
    damla: 900,
    ornek: 0,
    ao: false,
    isima: false,
    oran: 1,
    yakin: 30,
    yaricap: 260,
    yaya: 8,
    trafik: 14,
    keskinlik: 2,
  },
};

/** Cozunurluk carpani: basamaktan once bunlar denenir. */
export const ORANLAR = [1, 0.9, 0.8, 0.7, 0.6, 0.5];
/** Basamak inmeden once cozunurlugun inebilecegi en alt yer: alt basamak tam cozunurlukte daha guzel durur. */
const EN_AZ: Record<Basamak, number> = { yuksek: 0.7, orta: 0.6, dusuk: 0.5 };
/** tam: adresten istenmis, hic degismez. elle: basamak degismez, oyun cok yavaslarsa yalniz cozunurluk iner. oto: ikisi de. */
export type KaliteSecimi = "oto" | "elle" | "tam";
export interface KaliteDegisimi {
  basamak?: Basamak;
  oran?: number;
  /** Elle secilen kalite bu bilgisayara agir geliyor. */ agir?: boolean;
}
const PENCERE = 1000,
  HEDEF = 16.7;
/** Bir saniyelik ortalamaya bakar; gereken cozunurlugu kare suresinden hesaplar, yetmezse basamagi degistirir. */
export class KaliteSecici {
  private sure = 0;
  private sayi = 0;
  private uzun = 0;
  /** Art arda yavas, akici ve cok hizli pencereler. */ private yavas = 0;
  private akici = 0;
  private hizli = 0;
  private cokYavas = 0;
  /** Degisiklikten sonraki pencere olculmez: golgelendiriciler yeniden derleniyor olabilir. */ private dinlen = 0;
  /** Son inisten onceki hal: inmek ise yaramadiysa geri alinir. */ private once?: { ms: number; oran: number };
  /** Darbogaz piksel degil: cozunurluk bosuna bozulmaz. */ private bosuna = false;
  private indi = false;
  /** Cozunurlugun geri cikmasi icin gereken akici sure; cikis tutmazsa ikiye katlanir. */ private bekle = 10;
  private cikti = false;
  private soylendi = false;
  constructor(
    public basamak: Basamak,
    private tavan: Basamak = "yuksek",
    private secim: KaliteSecimi = "oto",
    public oran = 1,
  ) {}
  private degis(oran: number, basamak?: Basamak): KaliteDegisimi {
    this.oran = oran;
    this.yavas = this.akici = this.hizli = 0;
    this.dinlen = 1;
    if (!basamak) return { oran };
    this.once = undefined;
    this.bosuna = false;
    return { basamak: (this.basamak = basamak), oran };
  }
  /** Yalniz degiseni dondurur. */
  kare(ms: number): KaliteDegisimi | undefined {
    if (this.secim === "tam") return;
    // Arka plandan donen tek uzun kare sayilmaz; art arda gelenler oyunun gercek halidir
    if (ms > 500) {
      if (++this.uzun < 3 || ms > 3000) return;
    } else this.uzun = 0;
    this.sure += ms;
    this.sayi++;
    if (this.sure < PENCERE) return;
    const ort = this.sure / this.sayi;
    this.sure = this.sayi = 0;
    if (this.dinlen > 0) {
      this.dinlen--;
      return;
    }
    return this.karar(ort);
  }
  private karar(ort: number): KaliteDegisimi | undefined {
    const i = SIRA.indexOf(this.basamak),
      oto = this.secim === "oto",
      o = this.once;
    this.once = undefined;
    if (o && ort > 22 && ort > o.ms * 0.95) {
      this.bosuna = true;
      return ort > 28 && oto && i > 0 ? this.indir(i) : this.degis(o.oran);
    }
    // 46 karenin alti akici degildir; elle secimde yalniz 25 karenin altinda karisilir
    if (ort > (oto ? 21.7 : 40)) {
      this.akici = this.hizli = 0;
      if (++this.yavas < (ort > 28 ? 2 : 4)) return;
      if (!oto && !this.soylendi) {
        this.soylendi = true;
        this.yavas = 1;
        return { agir: true };
      }
      const alt = oto ? EN_AZ[this.basamak] : 0.5,
        gereken = this.oran * Math.sqrt(HEDEF / ort),
        son = this.oran <= alt || this.bosuna;
      if (oto && i > 0 && ort > 28 && (son || gereken < alt * 0.8)) return this.indir(i, ort);
      if (son) return;
      if (this.cikti) this.bekle = Math.min(160, this.bekle * 2);
      this.cikti = false;
      this.once = { ms: ort, oran: this.oran };
      const yeni = ORANLAR.find((q) => q < this.oran - 0.01 && q <= Math.max(alt, gereken) + 1e-6)!;
      return this.degis(yeni);
    }
    this.yavas = 0;
    // 60 Hz ekranda kare 16,7 ms'den kisa olmaz
    this.akici = ort < 18 ? this.akici + 1 : 0;
    this.hizli = ort < 14 ? this.hizli + 1 : 0;
    if (this.oran < 1) {
      if (this.akici < this.bekle) return;
      this.cikti = true;
      return this.degis(ORANLAR.findLast((q) => q > this.oran + 0.01)!);
    }
    if (oto && this.hizli >= 10 && !this.indi && i < SIRA.indexOf(this.tavan)) return this.degis(1, SIRA[i + 1]);
  }
  /** Bir alt basamak ayni cozunurlukte yaklasik yari surede cizilir; kalan acik cozunurlukle kapatilir. Sure verilmezse darbogaz piksel degildir. */
  private indir(i: number, ort?: number) {
    this.indi = true;
    const alt = SIRA[i - 1],
      gereken = ort ? Math.max(EN_AZ[alt], this.oran * Math.sqrt(HEDEF / (ort * 0.5))) : 1;
    return this.degis(
      ORANLAR.find((q) => q <= gereken + 1e-6)!,
      alt,
    );
  }
}
export interface IlkKalite {
  ilk: Basamak;
  tavan: Basamak;
  secim: KaliteSecimi;
  oran: number;
}
/** Islemcinin icindeki grafik birimi ayri kartin onda biri kadar guclu olabilir: orta kaliteden ve kucuk cozunurlukten baslar. */
export function ilkBasamak(secim: "oto" | Basamak = "oto", kart: KartTuru = "bilinmiyor"): IlkKalite {
  const adres = SIRA.find(secenek);
  if (adres) return { ilk: adres, tavan: adres, secim: "tam", oran: 1 };
  if (secim !== "oto") return { ilk: secim, tavan: secim, secim: "elle", oran: 1 };
  const telefon = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  if (kart === "yazilim") return { ilk: "dusuk", tavan: "dusuk", secim: "oto", oran: 0.6 };
  if (kart === "tumlesik") return { ilk: "orta", tavan: "orta", secim: "oto", oran: 0.8 };
  return { ilk: telefon ? "orta" : "yuksek", tavan: telefon ? "orta" : "yuksek", secim: "oto", oran: 1 };
}
