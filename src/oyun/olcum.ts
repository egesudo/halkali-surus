// Hiz olcumu: oyuncuyu bes duraga goturur, kamerayi bir tam tur dondurur, kare surelerini ozetler, sonra her seyi geri koyar.
export interface DurakSonucu {
  ad: string;
  ort: number;
  dusuk: number;
  enUzun: number;
  cagri: number;
  ucgen: number;
  /** Ekran kartinin kare basina suresi, is is, ms; kart bildirmiyorsa yok. */ gpu?: Record<string, number>;
}
export interface OlcumSonucu {
  kart: string;
  kalite: string;
  /** Cozunurluk carpani, 0-1. */ oran: number;
  ekran: [number, number];
  duraklar: DurakSonucu[];
}
export interface Durak {
  ad: string;
  x: number;
  z: number;
  saat: number;
  hava: "acik" | "yagmurlu";
}
export const DURAKLAR: Durak[] = [
  { ad: "Halkalı Meydan, öğle", x: 672, z: -1022, saat: 13, hava: "acik" },
  { ad: "Halkalı Meydan, gece yağmur", x: 672, z: -1022, saat: 22, hava: "yagmurlu" },
  { ad: "1. Karadut Sokak", x: 1377, z: -1022, saat: 13, hava: "acik" },
  { ad: "Kent Hastanesi", x: 1148, z: -950, saat: 13, hava: "acik" },
  { ad: "İkitelli kavşağı", x: -795, z: -761, saat: 13, hava: "acik" },
];
/** Parcalar bu surede gelmezse durak yine olculur; oturma ve olcme suresi, ms. */
const EN_COK_BEKLE = 25_000,
  OTUR = 2000,
  OLC = 6000;

/** ort: kare/sn; dusuk: en yavas yuzde bir karenin kare/sn'si; enUzun: ms. */
export function ozetle(ms: number[]): Pick<DurakSonucu, "ort" | "dusuk" | "enUzun"> {
  if (!ms.length) return { ort: 0, dusuk: 0, enUzun: 0 };
  const s = [...ms].sort((a, b) => b - a),
    hiz = (l: number[]) => Math.round((l.length * 10_000) / Math.max(0.001, l.reduce((t, v) => t + v, 0))) / 10; // prettier-ignore
  return { ort: hiz(s), dusuk: hiz(s.slice(0, Math.max(1, Math.round(s.length / 100)))), enUzun: Math.round(s[0]) };
}
const ondalik = (v: number) => Math.round(v * 10) / 10;
export function gpuOrt(l: [string, number][]): Pick<DurakSonucu, "gpu"> {
  if (!l.length) return {};
  const m = new Map<string, number[]>();
  for (const [ad, ms] of l) m.set(ad, [...(m.get(ad) ?? []), ms]);
  return { gpu: Object.fromEntries([...m].map(([ad, q]) => [ad, ondalik(q.reduce((t, v) => t + v, 0) / q.length)])) };
}
const gpuYaz = (g: Record<string, number>) => {
  const y = (v: number) => ondalik(v).toLocaleString("tr");
  return `, ekran kartı ${y(Object.values(g).reduce((t, v) => t + v, 0))} ms (${Object.entries(g)
    .map(([ad, v]) => `${ad} ${y(v)}`)
    .join(" + ")})`;
};
export function metin(s: OlcumSonucu): string {
  const t = (v: number) => Math.round(v).toLocaleString("tr");
  return [
    `Ekran kartı: ${s.kart || "bilinmiyor"}`,
    `Görüntü: ${s.kalite}, çözünürlük %${Math.round(s.oran * 100)}, ekran ${s.ekran.join("×")}`,
    ...s.duraklar.map(
      (d) =>
        `${d.ad}: ${t(d.ort)} kare/sn, en yavaş anlarda ${t(d.dusuk)}, en uzun kare ${t(d.enUzun)} ms, ${t(d.cagri)} çizim, ${t(d.ucgen / 1000)} bin üçgen${d.gpu ? gpuYaz(d.gpu) : ""}`,
    ),
  ].join("\n");
}

/** Olcumun oyundan istedigi isler. */
export interface OlcumKapisi {
  durakta(d: Durak): void;
  hazir(d: Durak): boolean;
  /** Son karenin cizim sayisi ve ucgeni. */ sayac(): {
    cagri: number;
    ucgen: number;
    /** Son sorudan beri biten kareler, ms. */ gpu?: [ad: string, ms: number][];
  };
  geriKoy(): void;
}
/** Her kare bir kez cagrilir. Bitince sonuc, iptalde bos doner; ikisinde de once eski hal geri gelir. */
export class Olcum {
  readonly bitis: Promise<DurakSonucu[] | undefined>;
  private coz!: (s: DurakSonucu[] | undefined) => void;
  private sonuc: DurakSonucu[] = [];
  private no = -1;
  private sure = 0;
  private asama: "bekle" | "otur" | "olc" | "bitti" = "bekle";
  private ms: number[] = [];
  private cagri = 0;
  private ucgen = 0;
  private gpu: [string, number][] = [];
  constructor(
    private kapi: OlcumKapisi,
    private bildir: (durak: number, toplam: number) => void,
    private duraklar = DURAKLAR,
  ) {
    this.bitis = new Promise((c) => (this.coz = c));
    this.sonraki();
  }
  get suruyor() {
    return this.asama !== "bitti";
  }
  /** Kameranin donme acisi: olcme suresince bir tam tur. */
  get aci() {
    return this.asama === "olc" ? Math.min(1, this.sure / OLC) * Math.PI * 2 : 0;
  }
  private sonraki() {
    const d = this.duraklar[++this.no];
    if (!d) return this.bitir(this.sonuc);
    this.asama = "bekle";
    this.sure = this.cagri = this.ucgen = 0;
    this.ms = [];
    this.gpu = [];
    this.bildir(this.no + 1, this.duraklar.length);
    this.kapi.durakta(d);
  }
  private bitir(s: DurakSonucu[] | undefined) {
    this.asama = "bitti";
    this.kapi.geriKoy();
    this.coz(s);
  }
  iptal() {
    if (this.suruyor) this.bitir(undefined);
  }
  kare(ms: number) {
    if (!this.suruyor) return;
    const d = this.duraklar[this.no];
    this.sure += ms;
    if (this.asama === "bekle") {
      if (!this.kapi.hazir(d) && this.sure < EN_COK_BEKLE) return;
      this.asama = "otur";
      this.sure = 0;
    } else if (this.asama === "otur") {
      if (this.sure < OTUR) return;
      this.asama = "olc";
      this.sure = 0;
    } else {
      this.ms.push(ms);
      const { cagri, ucgen, gpu = [] } = this.kapi.sayac();
      this.gpu.push(...gpu);
      this.cagri = Math.max(this.cagri, cagri);
      this.ucgen = Math.max(this.ucgen, ucgen);
      if (this.sure < OLC) return;
      this.sonuc.push({ ad: d.ad, ...ozetle(this.ms), cagri: this.cagri, ucgen: this.ucgen, ...gpuOrt(this.gpu) });
      this.sonraki();
    }
  }
}
