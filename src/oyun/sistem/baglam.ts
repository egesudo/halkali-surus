// Sistemlerin paylastigi durum. Her sistem yalniz kendi alanini degistirir; digerlerini okur.
import type * as THREE from "three";
import type { DizinKaydi } from "../../ortak/dizin";
import type { Donus, Rota } from "../rota";
import type { Yolculuk } from "./yolculuk";
import type { AmbulansGorseli } from "../trafik/ambulans";
import type { Etkilesim } from "./etkilesim";
import type { EzikHaritasi } from "../goruntu/kar-izi";
import type { Olaylar } from "./olaylar";
import type { Rehber } from "./rehber";
import type { Cevre } from "../dunya/cevre";
import type { Otlar } from "../dunya/ot";
import type { Yasam } from "../dunya/yasam";
import type { Arac } from "../fizik/arac";
import type { FizikDunya, SabitAdim } from "../fizik/dunya";
import type { GeceIsiklari } from "../goruntu/gece";
import type { GirdiOkuyucu } from "../girdi/girdi";
import type { OyunKolu } from "../girdi/oyun-kolu";
import type { Yogunluk } from "../ayarlar";
import type { Defter } from "../defter";
import type { Hava, HavaHali } from "../hava";
import type { MevsimHali } from "../mevsim";
import type { Isik } from "../goruntu/isik";
import type { TakipKamera } from "../kamera";
import type { EkranKarti } from "../goruntu/ekran-karti";
import type { KaliteSecici } from "../goruntu/kalite";
import type { HaritaResmi } from "../kroki";
import type { Kimlik, Oyuncu } from "../oyuncu";
import type { ParkAraclari } from "../arac/park-araclari";
import type { Ses } from "../ses";
import type { TasitCizer, TasitCizimi } from "../arac/tasit";
import type { IsikDirekleri, TrafikAraclari } from "../trafik/gorsel";
import type { TrafikAgi } from "../trafik/serit";
import type { Insan } from "../yaya/insan";
import type { Insanlar } from "../yaya/insanlar";
import type { IsikDurumu, Zaman } from "../zaman";

export interface Durum {
  yukleme: number;
  hiz: number;
  sokak: string;
  vites?: string;
  hata?: string;
  bilgi?: string;
  /** Yavas ekran karti uyarisi. */ kart?: string;
  /** Oyunu cizen kart; ayarlarda gosterilir. */ cizen?: EkranKarti;
  /** Elle secilen kalite bu bilgisayara agir geliyor. */ agir?: boolean;
  mod?: "arac" | "yaya";
  /** Inme/binme onerisi. */
  oneri?: string;
  uyari?: string;
  sessiz?: boolean;
  /** Onunden gecilen gercek yer. */ yer?: { ad: string; tur: string; /** Ilk kez goruldu. */ yeni?: boolean };
  /** Yol tarifi; varinca bosalir. */
  yol?: { metin: string; sokak?: string; tur: Donus; hedef: string; kalan: number };
  saat?: string;
  /** Yeni acilan pencere; kapaninca bosalir. */
  pencere?: "harita" | "ayar" | "defter";
  /** Harita resmi hazir. */
  harita?: boolean;
  /** Ekran karti baglami koptu: oyun yeniden kurulmali. */
  koptu?: boolean;
}
/** Yeniden kurulunca kaldigi yer ve tasit. */
export interface Devam {
  x: number;
  z: number;
  yon: number;
  kimlik?: Kimlik;
  gun?: number;
  hava?: HavaHali;
}
export interface HaritaBilgisi {
  resim: HaritaResmi;
  /** yon: harita saat yonunde, 0 kuzey. */
  konum(): { x: number; z: number; yon: number };
  /** Yol tarifinin cizgisi ve gidilen payi. */ rota(): { rota: Rota; s: number } | undefined;
  /** Aranabilir yerler; inmediyse bos. */ dizin(): DizinKaydi[];
}

export interface Baglam {
  readonly kok: string;
  readonly r: THREE.WebGLRenderer;
  readonly s: THREE.Scene;
  readonly k: THREE.PerspectiveCamera;
  readonly isik: Isik;
  readonly f: FizikDunya;
  readonly cevre: Cevre;
  readonly park: ParkAraclari;
  readonly oy: Oyuncu;
  readonly yasam: Yasam;
  /** Cimdeki otlar; kaliteyle yeniden kurulur, dusukte yoktur. */ readonly otlar: () => Otlar | undefined;
  readonly gece: GeceIsiklari;
  readonly zaman: Zaman;
  readonly hava: Hava;
  /** Yilin gununun degerleri; ayardan degisir. */ mevsim: MevsimHali;
  readonly ses: Ses;
  readonly girdi: GirdiOkuyucu;
  readonly kol: OyunKolu;
  readonly takip: TakipKamera;
  readonly secici: KaliteSecici;
  readonly kart: EkranKarti;
  /** Fizik adiminin birikimi; ara konumlar bununla hesaplanir. */
  readonly saat: SabitAdim;
  /** Acilistaki doku kalitesi; oyun boyunca degismez. */
  readonly doku: "yuksek" | "dusuk";
  readonly bildir: (d: Partial<Durum>) => void;
  readonly kapatilacak: (() => void)[];
  kapaliMi(): boolean;
  /** Gunun o anki isigi. */
  gun: IsikDurumu;
  /** Cizilen kare sayisi. */
  sayac: number;
  /** Karda ezilen yerler. */ readonly ezik: EzikHaritasi;
  /** Ani olaylar: carpma, kopan parca. */ readonly olaylar: Olaylar;
  serit: TrafikAgi["s"];
  /** Sinama araclarinin sahneye ekledigi tasitlar. */
  readonly ek: TasitCizimi[];
  harita?: HaritaBilgisi;
  trafik?: TrafikAraclari;
  direkler?: IsikDirekleri;
  yogunluk: Yogunluk;
  /** Ayarlarda aynalar acik mi. */ ayna: boolean;
  insanlar?: Insanlar;
  /** Araçtan inince gorunen oyuncu. */
  kisi?: Insan;
  cizer?: TasitCizer;
  /** Oturan oyuncunun yeri; ayaktayken bos. */
  oturma?: { x: number; y: number; z: number; yon: number };
  rehber: Rehber;
  defter: Defter;
  /** Siradaki kare deftere fotograf olarak girer. */ fotoIste?: boolean;
  etkilesim: Etkilesim;
  /** Oyuncunun yolcu oldugu otobus, minibus, taksi. */ yolculuk: Yolculuk;
  ambulans?: AmbulansGorseli;
}
export type AracGovdesi = Arac["a"]["govde"];
