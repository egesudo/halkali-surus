import { secenek } from "./yukle";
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
    ot: { r: 24, n: 24 },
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
    damla: 2200,
    ornek: 2,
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
const ORANLAR = [1, 0.85, 0.7];
/** Kare surelerine bakip once cozunurlugu, yetmezse basamagi degistirir. */
export class KaliteSecici {
  private yavas = 0;
  private hizli = 0;
  private indi = false;
  private kacinci = 0;
  /** Cozunurlugun geri cikmasi icin birikmesi gereken sure; cikis tutmazsa ikiye katlanir. */ private bekle = 10000;
  private akici = 0;
  private cikti = false;
  /** Saniyede 48 karenin alti: oynanir ama akici degildir; yalniz cozunurluk denenir. */ private agir = 0;
  private agirKare = 0;
  /** Cozunurluk inmeden onceki ortalama kare; inmek ise yaramazsa geri alinir. */ private once = 0;
  private bosuna = false;
  constructor(
    public basamak: Basamak,
    private tavan: Basamak = "yuksek",
    /** Elle secilen kalite: ne basamak ne cozunurluk kendiliginden degisir. */ private sabit = false,
  ) {}
  get oran() {
    return ORANLAR[this.kacinci];
  }
  /** 30 ile 48 kare arasi: cozunurluk bir kademe iner. Darbogaz ekran karti degilse (kare kisalmazsa) goruntu bosuna bozulmaz. */
  private inceAyar(ms: number): { oran: number } | undefined {
    if (this.bosuna || ms > 33.4 || ms < 20.8) {
      this.agir = Math.max(0, this.agir - ms * 2);
      if (!this.agir) this.agirKare = 0;
      return;
    }
    this.agir += ms;
    this.agirKare++;
    if (this.agir < 4000) return;
    const ort = this.agir / this.agirKare;
    this.agir = this.agirKare = 0;
    if (this.once && ort > this.once * 0.95) {
      this.bosuna = true;
      this.kacinci = 0;
      return { oran: this.oran };
    }
    if (this.kacinci >= ORANLAR.length - 1) return;
    this.once = ort;
    this.akici = 0;
    this.kacinci++;
    return { oran: this.oran };
  }
  /** Yalniz degiseni dondurur. */
  kare(ms: number): { basamak?: Basamak; oran?: number } | undefined {
    if (this.sabit || ms > 500) return;
    this.yavas = ms > 33.4 ? this.yavas + ms : Math.max(0, this.yavas - ms * 2);
    this.hizli = ms < 14 ? this.hizli + ms : 0;
    // 60 Hz ekranda kare 16,7 ms'den kisa olmaz
    this.akici = ms < 18 ? this.akici + ms : Math.max(0, this.akici - ms * 4);
    const i = SIRA.indexOf(this.basamak),
      ince = this.inceAyar(ms);
    if (ince) return ince;
    if (this.yavas >= 2000) {
      this.yavas = 0;
      this.akici = 0;
      if (this.kacinci < ORANLAR.length - 1) {
        if (this.cikti) this.bekle = Math.min(160_000, this.bekle * 2);
        this.cikti = false;
        this.kacinci++;
        return { oran: this.oran };
      }
      if (i > 0) {
        this.indi = true;
        this.kacinci = 0;
        return { basamak: (this.basamak = SIRA[i - 1]), oran: 1 };
      }
    }
    if (this.kacinci > 0) {
      this.hizli = 0;
      if (this.akici < this.bekle) return;
      this.akici = 0;
      this.cikti = true;
      this.kacinci--;
      return { oran: this.oran };
    }
    if (this.hizli >= 10000) {
      this.hizli = 0;
      if (!this.indi && i < SIRA.indexOf(this.tavan)) return { basamak: (this.basamak = SIRA[i + 1]) };
    }
  }
}
export const ilkBasamak = (secim: "oto" | Basamak = "oto"): [ilk: Basamak, tavan: Basamak, sabit: boolean] => {
  const istek = SIRA.find(secenek) ?? (secim === "oto" ? undefined : secim);
  if (istek) return [istek, istek, true];
  const telefon = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600;
  return telefon ? ["orta", "orta", false] : ["yuksek", "yuksek", false];
};
