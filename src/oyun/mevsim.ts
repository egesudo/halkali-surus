// Yilin gunu -> yaprak, ot, sicaklik, kar ve gunesin yolu. Yalniz hesap.
export type Mevsim = "ilkbahar" | "yaz" | "sonbahar" | "kis";
export type MevsimSecimi = Mevsim | "oto";
export const MEVSIM_ADLARI: Record<MevsimSecimi, string> = {
  oto: "Otomatik",
  ilkbahar: "İlkbahar",
  yaz: "Yaz",
  sonbahar: "Sonbahar",
  kis: "Kış",
};
/** Secilen mevsimi temsil eden gun (1 Ocak = 1): 22 Nisan, 20 Temmuz, 8 Kasim, 20 Ocak. */
const TEMSIL: Record<Mevsim, number> = { ilkbahar: 112, yaz: 201, sonbahar: 312, kis: 20 };
/** Takvim mevsimi: aralik, ocak, subat kis. */
const AYDAN: Mevsim[] = [
  "kis",
  "kis",
  "ilkbahar",
  "ilkbahar",
  "ilkbahar",
  "yaz",
  "yaz",
  "yaz",
  "sonbahar",
  "sonbahar",
  "sonbahar",
  "kis",
];
/** Yilin gunune gore noktalar; yil basi yil sonuna baglanir. */
const egri = (l: [number, number][], n: number) => {
  let [a, p] = [l[l.length - 1][0] - 365, l[l.length - 1][1]];
  for (const [b, q] of [...l, [l[0][0] + 365, l[0][1]]]) {
    if (n <= b) return p + ((q - p) * (n - a)) / (b - a);
    [a, p] = [b, q];
  }
  return p;
};
const EGRI = {
  /** Cinar ve ihlamur: nisanda yapraklanir, kasimda doker. */
  yaprak: [
    [1, 0],
    [82, 0],
    [100, 0.6],
    [118, 1],
    [290, 1],
    [315, 0.72],
    [335, 0.28],
    [350, 0],
  ],
  sararma: [
    [60, 0],
    [272, 0],
    [292, 0.35],
    [312, 0.85],
    [325, 1],
    [360, 1],
  ],
  /** Yeni yapragin ve otun acik yesili. */
  taze: [
    [60, 0.3],
    [90, 1],
    [125, 0.8],
    [160, 0],
    [330, 0],
  ],
  /** Erguvan Istanbul'da nisan ortasi ile mayis ortasi arasinda acar. */
  erguvan: [
    [96, 0],
    [105, 1],
    [125, 1],
    [138, 0],
  ],
  /** Yazin sararan ot; ilk yagmurla yesillenir. */
  kuru: [
    [150, 0],
    [190, 0.75],
    [225, 1],
    [262, 0.8],
    [295, 0.15],
    [320, 0],
  ],
  otBoy: [
    [20, 0.7],
    [110, 1.35],
    [150, 1.2],
    [220, 0.85],
    [300, 0.85],
  ],
  /** Istanbul'un aylik ortalamalarina yakin, derece. */
  sicaklik: [
    [15, 6],
    [46, 6],
    [75, 8],
    [105, 13],
    [135, 17],
    [166, 22],
    [196, 25],
    [227, 25],
    [258, 21],
    [288, 16],
    [319, 12],
    [349, 8],
  ],
  /** Yagisin kar olma payi. */
  kar: [
    [15, 0.5],
    [45, 0.5],
    [75, 0.12],
    [85, 0],
    [335, 0],
    [350, 0.25],
  ],
  /** Bulutlu havanin yagisa donme payi. */
  yagis: [
    [15, 0.65],
    [110, 0.45],
    [200, 0.18],
    [300, 0.5],
  ],
} satisfies Record<string, [number, number][]>;
export type MevsimHali = Record<keyof typeof EGRI, number> & {
  mevsim: Mevsim;
  /** Gunesin tutulum boylami, radyan: 0 ilkbahar ekinoksu. */ boylam: number;
};
export const yilinGunu = (t: Date) =>
  Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(t.getFullYear(), 0, 1)) / 864e5) + 1;
/** Otomatik gercek takvimi izler; secilen mevsim kendi temsil gunudur. */
export function mevsimHali(secim: MevsimSecimi, bugun = new Date()): MevsimHali {
  const oto = secim === "oto",
    n = oto ? yilinGunu(bugun) : TEMSIL[secim],
    d = {} as Record<keyof typeof EGRI, number>;
  for (const k of Object.keys(EGRI) as (keyof typeof EGRI)[]) d[k] = egri(EGRI[k] as [number, number][], n);
  return { ...d, mevsim: oto ? AYDAN[bugun.getMonth()] : secim, boylam: ((n - 80) * 2 * Math.PI) / 365.25 };
}
