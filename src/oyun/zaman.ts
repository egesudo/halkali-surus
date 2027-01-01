// Gunun saati: gunesin yeri, isigin rengi, yanan pencere ve lambalar. Halkali (41,03 kuzey, 28,79 dogu, UTC+3).
import * as THREE from "three";

const R = Math.PI / 180,
  ENLEM = 41.03 * R,
  /** Yer ekseninin egikligi. */ EKSEN = Math.sin(23.44 * R),
  /** Gok gorselinin cekildigi gunler: nisan sonu. */ NISAN = Math.asin(Math.sin(12 * R) / EKSEN),
  OGLE = 13.07;
/** Baslangic saati: gokyuzu gorselindeki gunes bu saatte yerindedir. */
export const ILK_SAAT = 10.75;
/** Bir gun, dakika. */
const GUN = 48;
export const saatYaz = (s: number) => {
  const d = Math.floor((((s % 24) + 24) % 24) * 60 + 1e-6);
  return `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`;
};
/** Gunese dogru birim yon: x dogu, y yukari, z guney. boylam: gunesin tutulum boylami (mevsim). */
export function gunesYonu(saat: number, boylam = NISAN, o = new THREE.Vector3()): THREE.Vector3 {
  const H = (saat - OGLE) * 15 * R,
    e = Math.asin(EKSEN * Math.sin(boylam)),
    c = Math.cos(e);
  return o.set(
    -c * Math.sin(H),
    Math.sin(ENLEM) * Math.sin(e) + Math.cos(ENLEM) * c * Math.cos(H),
    -(Math.cos(ENLEM) * Math.sin(e) - Math.sin(ENLEM) * c * Math.cos(H)),
  );
}
/** Ay alcaktayken ve yeni ayda gece isiginin geldigi yon. */
const AY_YEDEK = new THREE.Vector3(-0.42, 0.62, 0.66).normalize();
const AY_AYI = 29.53;
/** Oyunun `gun`uncu gununde ay: evre 0 yeni, 0,5 dolunay. Oyun dolunaya yakin baslar. */
export function ayDurumu(gun: number): { evre: number; aydinlik: number } {
  const evre = (gun / AY_AYI + 0.44) % 1;
  return { evre, aydinlik: (1 - Math.cos(evre * 2 * Math.PI)) / 2 };
}
/** Ay gunesten evresi kadar geride dolanir; ayni tutulum cizgisi uzerinde sayilir. */
function ayYonu(saat: number, evre: number, gunes: number): THREE.Vector3 {
  const e = Math.asin(EKSEN * Math.sin(gunes + evre * 2 * Math.PI)),
    H = (saat - OGLE) * 15 * R - evre * 2 * Math.PI,
    c = Math.cos(e);
  return new THREE.Vector3(
    -c * Math.sin(H),
    Math.sin(ENLEM) * Math.sin(e) + Math.cos(ENLEM) * c * Math.cos(H),
    -(Math.cos(ENLEM) * Math.sin(e) - Math.sin(ENLEM) * c * Math.cos(H)),
  );
}
const ara = (l: [number, number][], x: number) => {
  if (x <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++)
    if (x <= l[i][0]) {
      const [a, p] = l[i - 1],
        [b, q] = l[i];
      return p + ((q - p) * (x - a)) / (b - a);
    }
  return l[l.length - 1][1];
};

export interface IsikDurumu {
  /** Isigin geldigi yon: gunes ya da ay. */ yon: THREE.Vector3;
  gunes: THREE.Vector3;
  ay: THREE.Vector3;
  isik: THREE.Color;
  guc: number;
  cevre: number;
  yari: number;
  yariUst: THREE.Color;
  yariAlt: THREE.Color;
  sis: THREE.Color;
  ust: THREE.Color;
  ufuk: THREE.Color;
  bulut: THREE.Color;
  /** 1: gokyuzu gorseli oldugu gibi. */ gorsel: number;
  yildiz: number;
  poz: number;
  /** Bu saatte siradan bir sokagin ortalama parlakligi; goz alismasinin olcusu. */ parlaklik: number;
  /** Sokak lambasi ve far, 0..1. */ lamba: number;
  /** Yanan ev penceresi payi. */ ev: number;
  dukkan: number;
  /** Tasit farlari, 0..1. */ far: number;
  /** Bulut ortusu, 0..1. */ kapali: number;
  sisYogunlugu: number;
  /** Gokyuzune karisan sis. */ sisPayi: number;
}
/** Gunes yuksekligi (derece) -> degerler. */
const TABLO: [
  number,
  {
    isik: number;
    guc: number;
    cevre: number;
    yari: number;
    yu: number;
    ya: number;
    sis: number;
    ust: number;
    ufuk: number;
    bulut: number;
    poz: number;
  },
][] = [
  [
    -16,
    {
      isik: 0x9db6e6,
      guc: 0.42,
      cevre: 0.09,
      yari: 0.72,
      yu: 0x3a4d78,
      ya: 0x3a3230,
      sis: 0x191b24,
      ust: 0x060a16,
      ufuk: 0x25232e,
      bulut: 0x1b1c26,
      poz: 1.85,
    },
  ],
  [
    -9,
    {
      isik: 0x9db6e6,
      guc: 0.36,
      cevre: 0.11,
      yari: 0.72,
      yu: 0x435688,
      ya: 0x3c3432,
      sis: 0x232638,
      ust: 0x0b1330,
      ufuk: 0x3a3548,
      bulut: 0x24243a,
      poz: 1.8,
    },
  ],
  [
    -5.5,
    {
      isik: 0xb08aa0,
      guc: 0,
      cevre: 0.2,
      yari: 0.62,
      yu: 0x5b6fae,
      ya: 0x4a4048,
      sis: 0x4c506c,
      ust: 0x1a2a5c,
      ufuk: 0xa8685c,
      bulut: 0x4f4560,
      poz: 1.7,
    },
  ],
  [
    -1,
    {
      isik: 0xff7a40,
      guc: 0,
      cevre: 0.45,
      yari: 0.72,
      yu: 0x8f93bc,
      ya: 0x75615c,
      sis: 0x9a8490,
      ust: 0x35518c,
      ufuk: 0xf0935a,
      bulut: 0xd8786a,
      poz: 1.6,
    },
  ],
  [
    3,
    {
      isik: 0xff8e4c,
      guc: 2.3,
      cevre: 0.68,
      yari: 0.62,
      yu: 0xb2adc4,
      ya: 0x86705f,
      sis: 0xc9a08c,
      ust: 0x4a70ac,
      ufuk: 0xf8b072,
      bulut: 0xffae7e,
      poz: 1.45,
    },
  ],
  [
    10,
    {
      isik: 0xffbe82,
      guc: 4.5,
      cevre: 0.85,
      yari: 0.45,
      yu: 0xb9c6dc,
      ya: 0x8a7c6c,
      sis: 0xcdb9a8,
      ust: 0x5a8ac6,
      ufuk: 0xf0cda4,
      bulut: 0xffe2c4,
      poz: 1.4,
    },
  ],
  [
    24,
    {
      isik: 0xffdcae,
      guc: 6.0,
      cevre: 0.98,
      yari: 0.36,
      yu: 0xbfd4ea,
      ya: 0x8a8378,
      sis: 0xb8c3ce,
      ust: 0x5c93d2,
      ufuk: 0xc6d6e2,
      bulut: 0xffffff,
      poz: 1.38,
    },
  ],
  [
    44,
    {
      isik: 0xffe9c4,
      guc: 6.6,
      cevre: 1.02,
      yari: 0.35,
      yu: 0xbfd4ea,
      ya: 0x8a8378,
      sis: 0xb4c3d2,
      ust: 0x5c93d2,
      ufuk: 0xc6d6e2,
      bulut: 0xffffff,
      poz: 1.36,
    },
  ],
];
/** Dukkan icinin isigi: [lamba, camdan giren gun]. Lamba hep yanar; goz disariya alisikken ici sonuk kalir. */
export const icIsigi = (d: Pick<IsikDurumu, "parlaklik" | "lamba">): [number, number] => [
  1.0 * d.parlaklik + 0.3 * d.lamba + 0.12,
  2.2 * d.parlaklik * (1 - d.lamba),
];
export function isikDurumu(saat: number, gun = 0, boylam = NISAN): IsikDurumu {
  const gunes = gunesYonu(saat, boylam),
    h = Math.asin(THREE.MathUtils.clamp(gunes.y, -1, 1)) / R;
  let i = 1;
  while (i < TABLO.length - 1 && h > TABLO[i][0]) i++;
  const [ha, a] = TABLO[i - 1],
    [hb, b] = TABLO[i],
    t = THREE.MathUtils.clamp((h - ha) / (hb - ha), 0, 1),
    s = (k: keyof typeof a) => a[k] + (b[k] - a[k]) * t,
    r = (k: keyof typeof a) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t),
    q = ((saat % 24) + 24) % 24,
    karanlik = ara(
      [
        [-4, 1],
        [1.5, 0],
      ],
      h,
    );
  const { evre, aydinlik } = ayDurumu(gun + q / 24),
    ay = ayYonu(q, evre, boylam),
    // Ay ufka yakinken ve inceyken gece isigi kaynagini yitirir; kaybi gokyuzu isigi karsilar
    ayPayi =
      h > -3
        ? 1
        : ara(
            [
              [0.04, 0],
              [0.2, 1],
            ],
            ay.y,
          ) *
          (0.12 + 0.88 * aydinlik);
  return {
    yon: h > -3 ? gunes : ay.y > 0.04 ? ay.clone() : AY_YEDEK.clone(),
    gunes,
    ay,
    far: karanlik,
    kapali: 0,
    sisYogunlugu: 0.0016,
    sisPayi: 0,
    isik: r("isik"),
    guc: s("guc") * ayPayi,
    cevre: s("cevre"),
    yari: s("yari") + 0.14 * (1 - ayPayi),
    yariUst: r("yu"),
    yariAlt: r("ya"),
    sis: r("sis"),
    ust: r("ust"),
    ufuk: r("ufuk"),
    bulut: r("bulut"),
    gorsel: ara(
      [
        [9, 0],
        [24, 1],
      ],
      h,
    ),
    yildiz: ara(
      [
        [-14, 1],
        [-6, 0],
      ],
      h,
    ),
    poz: s("poz"),
    parlaklik: ara(
      [
        [-9, 0.014],
        [-1, 0.022],
        [3, 0.042],
        [12, 0.065],
        [30, 0.11],
        [50, 0.16],
      ],
      h,
    ),
    lamba: karanlik,
    ev:
      karanlik *
      ara(
        [
          [0, 0.2],
          [2, 0.07],
          [5, 0.05],
          [6.5, 0.28],
          [8, 0.1],
          [17, 0.2],
          [19.5, 0.5],
          [21.5, 0.58],
          [23, 0.4],
          [24, 0.2],
        ],
        q,
      ),
    dukkan:
      karanlik *
      ara(
        [
          [0, 0.12],
          [6, 0.12],
          [7.5, 0.9],
          [21.5, 0.95],
          [23, 0.2],
          [24, 0.12],
        ],
        q,
      ),
  };
}
/** Saate gore trafik: sabah ve aksam is saatinde dorukta. */
export const trafikSaati = (saat: number) =>
  ara(
    [
      [0, 0.38],
      [3, 0.2],
      [5.5, 0.35],
      [8, 1.1],
      [10, 0.82],
      [16, 0.9],
      [18, 1.2],
      [20, 0.9],
      [22, 0.6],
      [24, 0.38],
    ],
    ((saat % 24) + 24) % 24,
  );
/** Saate gore kalabalik: gece sokak bosalir. */
export const kalabalik = (saat: number) =>
  ara(
    [
      [0, 0.3],
      [2, 0.18],
      [5, 0.2],
      [7.5, 0.9],
      [9, 1],
      [20, 1],
      [22, 0.65],
      [24, 0.3],
    ],
    ((saat % 24) + 24) % 24,
  );
export class Zaman {
  akis = true;
  /** Gecen gun; ayin evresi buna bakar. */ gun = 0;
  constructor(
    public saat = ILK_SAAT,
    /** Ilk gunun haftadaki yeri: 0 pazar; gercek takvimden. */ readonly ilkGun = new Date().getDay(),
  ) {}
  /** 0 pazar, 5 cuma. */
  get hafta() {
    return (this.ilkGun + this.gun) % 7;
  }
  ilerle(dt: number) {
    if (!this.akis) return;
    this.saat += (dt * 24) / (GUN * 60);
    if (this.saat >= 24) {
      this.saat -= 24;
      this.gun++;
    }
  }
}
