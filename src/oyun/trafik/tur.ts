// Trafigin ortak turleri: isik, engel, yoldaki yaya, yapay arac.
import type { TasitAdi } from "../arac/tasitlar";
import type { Hat } from "./serit";

export type IsikRengi = "kirmizi" | "hazir" | "yesil" | "sari";
export interface Engel {
  x: number;
  z: number;
  y: number;
  yon: number;
  boy: number;
  en: number;
  vx: number;
  vz: number;
  /** Uzun suredir duruyor: yanindan gecilebilir. */ sabit?: boolean;
  /** Engel bir trafik araciysa kendisi. */ kim?: TrafikAraci;
  /** Sirene yol verip durmus arac: yalniz sirenli onun yanindan gecer. */ cekildi?: boolean;
}
export interface YolYayasi {
  x: number;
  z: number;
  /** Asfaltta mi. */ yolda: boolean;
  y?: number;
  bekliyor?: boolean;
}
export interface TrafikAraci {
  id: number;
  ad: TasitAdi;
  boy: number;
  en: number;
  dingil: number;
  onCikinti: number;
  arka: number;
  hat: Hat;
  /** On tamponun hattaki yeri. */ s: number;
  v: number;
  a: number;
  rota: Hat[];
  gecmis: Hat[];
  rezerve: boolean;
  /** Onceden izin alinan sonraki kisa seritler. */ zincir: Hat[];
  /** Izni birakip digerine yol verdigi sure. */ cekil: number;
  /** Izin aldigi halde kipirdayamadigi sure. */ izinli: number;
  bekle: number;
  durak: number;
  durakta: number;
  no: number;
  renk: number;
  teker: number;
  direksiyon: number;
  sinyal: number;
  istek: number;
  korna: number;
  /** Carpilan arac bir sure durur. */ kaza: number;
  engel: number;
  /** Serit ekseninden sola kayma, m; hedefi, egimi ve seride donmeye baslayacagi yer (alinan yol). */ yana: number;
  yanaH: number;
  yanaE: number;
  yanaU: number;
  yanaDene: number;
  /** Serit degistiriyor: 1 sola, -1 saga; bitince 0. */ degis: number;
  degisSure: number;
  /** Donus payi icin geri cekilecegi yol. */ geri: number;
  /** Aldigi yol ve o yol boyunca kayma: arka dingil onun izinden gelir. */ yol: number;
  yanaIz: [yol: number, yana: number][];
  /** Istenen yerde durur (yolcu, park): serit ve on tamponun duracagi yer; vardi: orada gecen sure, sn. */ dur?: {
    serit: number;
    s: number;
    vardi: number;
    /** Sagda isaret verir. */ isaret: boolean;
  };
  /** Park manevrasinda: arka dingilin yeri ve aracin yonu. */ man?: {
    x: number;
    z: number;
    yon: number;
    sinyal: number;
    /** Park yerindeki durusun payi: 1 yerinde, 0 yolda. */ pay: number;
    ilk?: { y: number; egim: number; yat: number };
  };
  /** Park edecek aracin arkasinda birakilan yer, m. */ arkaPay?: number;
  /** Silinmez: oyuncu icinde ya da onu bekliyor. */ tut?: boolean;
  /** Kapisina yuruyen yolcu sayisi; bitene kadar kalkmaz. */ binen?: number;
  /** Yol verir, sn; saga cekilir ve durur. */ yolver?: number;
  /** Dar geciste yavaslar, sn. */ dar?: number;
  /** Sireni acik. */ /** Arkasinda siren var: hizlanir, kirmizida beklemez; sn. */ acele?: number;
  siren?: boolean;
  /** Gidilecek serit: her kavsakta ona yaklastiran cikis secilir. */ varis?: number;
  /** Itilen arac yolundan ayri durur. */ itik?: { x: number; y: number; z: number; yon: number };
}
/** Bir seridin yanindaki, ayni yone giden serit; o: onun ortasindan bu seride olan kayma (sola arti). */
export interface Komsu {
  h: Hat;
  o: number;
}
