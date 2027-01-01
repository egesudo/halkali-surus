// Havanin durumu: bulut, yagmur, kar, sis ve yerin hali. Hedefe yavas yavas gider; otomatikte kendi degisir. Yalniz hesap.
import * as THREE from "three";
import { mevsimHali, type MevsimHali } from "./mevsim";
import type { IsikDurumu } from "./zaman";

export type HavaTuru = "acik" | "bulutlu" | "yagmurlu" | "karli" | "sisli";
export type HavaSecimi = HavaTuru | "oto";
export const HAVA_ADLARI: Record<HavaSecimi, string> = {
  oto: "Otomatik",
  acik: "Açık",
  bulutlu: "Bulutlu",
  yagmurlu: "Yağmurlu",
  karli: "Karlı",
  sisli: "Sisli",
};
const HEDEF: Record<HavaTuru, { kapali: number; yagmur: number; kar: number; sis: number }> = {
  acik: { kapali: 0, yagmur: 0, kar: 0, sis: 0 },
  bulutlu: { kapali: 0.78, yagmur: 0, kar: 0, sis: 0.08 },
  yagmurlu: { kapali: 1, yagmur: 1, kar: 0, sis: 0.3 },
  karli: { kapali: 1, yagmur: 0, kar: 1, sis: 0.42 },
  sisli: { kapali: 0.6, yagmur: 0, kar: 0, sis: 1 },
};
/** Hava, mevsimin yagis ve kar payini bilir. */
export type Iklim = Pick<MevsimHali, "yagis" | "kar" | "sicaklik">;
/** Bir havadan sonra gelebilecekler ve paylari. */
const sonra = (t: HavaTuru, k: Iklim): [HavaTuru, number][] =>
  t === "acik"
    ? [
        ["bulutlu", 0.8],
        ["sisli", 0.2],
      ]
    : t === "bulutlu"
      ? [
          ["yagmurlu", k.yagis * (1 - k.kar)],
          ["karli", k.yagis * k.kar],
          ["acik", 1 - k.yagis],
        ]
      : t === "sisli"
        ? [
            ["acik", 0.7],
            ["bulutlu", 0.3],
          ]
        : [["bulutlu", 1]];
/** Otomatikte bir havanin suresi, saniye: en az ve ek. */
const SURE: Record<HavaTuru, [number, number]> = {
  acik: [420, 420],
  bulutlu: [150, 180],
  yagmurlu: [180, 240],
  karli: [260, 300],
  sisli: [150, 150],
};
const git = (a: number, b: number, adim: number) => (a < b ? Math.min(b, a + adim) : Math.max(b, a - adim));

const HAL = ["tur", "kapali", "yagmur", "kar", "sis", "islak", "ortu", "buz"] as const;
/** Yeniden kurulunca tasinan durum. */
export type HavaHali = Pick<Hava, (typeof HAL)[number]>;

export class Hava {
  tur: HavaTuru = "acik";
  kapali = 0;
  yagmur = 0;
  /** Yagan kar. */ kar = 0;
  sis = 0;
  islak = 0;
  /** Yerdeki kar, 0..1. */ ortu = 0;
  /** Gece donan islaklik ve ezilmis kar, 0..1. */ buz = 0;
  private oto = true;
  private kalan: number;
  constructor(
    private zar: () => number = Math.random,
    private iklim: Iklim = mevsimHali("ilkbahar"),
  ) {
    this.kalan = this.sure();
  }
  private sure() {
    const [a, b] = SURE[this.tur];
    return a + b * this.zar();
  }
  /** Yagmurdan sonra ilik yerden kalkan ince bugu, 0..1. */
  get bugu() {
    return this.yagmur > 0.05 || this.ortu > 0.05 || this.iklim.sicaklik < 9 ? 0 : Math.min(1, this.islak * 1.4);
  }
  /** Kar tutmayan mevsimde yerdeki kar kalkar, karli hava buluta doner. */
  mevsim(k: Iklim) {
    this.iklim = k;
    if (k.kar > 0) return;
    this.ortu = this.kar = this.buz = 0;
    if (this.tur === "karli") this.tur = "bulutlu";
  }
  sec(t: HavaSecimi, hemen = false) {
    this.oto = t === "oto";
    if (t !== "oto") this.tur = t === "karli" && !(this.iklim.kar > 0) ? "bulutlu" : t;
    this.kalan = this.sure();
    if (hemen) {
      Object.assign(this, HEDEF[this.tur]);
      this.islak = Math.max(this.yagmur, 0.3 * this.kar);
      this.ortu = this.kar;
    }
  }
  /** Simdiki hali ve secimi saklar; donen islev geri koyar. */
  sakla(): () => void {
    const { oto, kalan } = this,
      hal = this.hal();
    return () => {
      Object.assign(this, hal);
      this.oto = oto;
      this.kalan = kalan;
    };
  }
  hal(): HavaHali {
    return Object.fromEntries(HAL.map((k) => [k, this[k]])) as unknown as HavaHali;
  }
  /** degissin: otomatikte sira ilerlesin mi; saat durdurulunca durur. gunes: gunesin yuksekligi (birim yonun y'si). */
  ilerle(dt: number, degissin = true, gunes = 0.5) {
    if (this.oto && degissin && (this.kalan -= dt) <= 0) {
      let z = this.zar();
      const l = sonra(this.tur, this.iklim);
      this.tur = (l.find(([, p]) => (z -= p) <= 0) ?? l[0])[0];
      this.kalan = this.sure();
    }
    const h = HEDEF[this.tur];
    this.kapali = git(this.kapali, h.kapali, dt / 28);
    this.sis = git(this.sis, h.sis, dt / 40);
    // Bulut kapanmadan yagmaz
    this.yagmur = git(this.yagmur, this.kapali > 0.85 ? h.yagmur : 0, dt / 12);
    this.kar = git(this.kar, this.kapali > 0.85 ? h.kar : 0, dt / 16);
    // Kar bir iki dakikada yeri kaplar; gunes ve yagmur eritir
    this.ortu = this.kar
      ? Math.min(1, this.ortu + (dt / 110) * this.kar)
      : Math.max(0, this.ortu - dt * (1 / 1500 + Math.max(0, gunes) * (1 - this.kapali) * 0.0022 + this.yagmur / 120));
    if (this.yagmur > 0) this.islak = Math.min(1, this.islak + (1.15 - this.islak) * (dt / 20) * this.yagmur);
    else if (this.ortu > 0.02)
      this.islak = git(this.islak, 0.3, dt / 80); // erime suyu
    else this.islak = Math.max(0, this.islak - dt / 330);
    const donar = this.iklim.kar > 0.05 && gunes < 0.05 && !this.yagmur ? Math.max(this.ortu, Math.min(1, this.islak * 2)) : 0;
    this.buz = git(this.buz, donar, dt / 90);
  }
}

/** Acilista hava hemen oturur; yeniden kurulumda kaldigi yerden surer. */
export function havaBaslat(secim: HavaSecimi, hal?: HavaHali, iklim?: Iklim): Hava {
  const h = new Hava(undefined, iklim);
  if (hal) Object.assign(h, hal);
  h.sec(secim, !hal);
  return h;
}

const GRI = new THREE.Color(),
  KAR = new THREE.Color(0xe4ebf4),
  SEHIR = new THREE.Color(0x7d6a5c);
/** Havayi saatin isigina uygular; `d` degisir. */
export function havaUygula(
  d: IsikDurumu,
  h: Pick<Hava, "kapali" | "yagmur" | "sis"> & Partial<Pick<Hava, "ortu" | "bugu">>,
): IsikDurumu {
  const k = Math.max(h.kapali, h.sis * 0.85),
    don = (c: THREE.Color, pay: number, isik = 1) => {
      const l = (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722) * isik;
      c.lerp(GRI.setRGB(l * 0.97, l, l * 1.05), pay);
    };
  d.kapali = k;
  d.sisYogunlugu = 0.0016 + 0.0024 * h.yagmur + 0.0135 * h.sis ** 1.5 + 0.0022 * (h.bugu ?? 0);
  d.sisPayi = Math.min(1, h.sis * 0.9 + h.yagmur * 0.25);
  const o = h.ortu ?? 0;
  if (o) {
    // Karli yer isigi yukari geri verir
    d.yariAlt.lerp(KAR, 0.75 * o);
    d.yari *= 1 + 0.45 * o;
    d.parlaklik *= 1 + 0.7 * o;
  }
  if (!k) return d;
  d.guc *= 1 - 0.94 * k;
  d.cevre *= 1 - 0.28 * k;
  d.yari *= 1 + 1.5 * k;
  d.gorsel *= 1 - k;
  d.yildiz *= 1 - k;
  d.parlaklik *= 1 - 0.45 * k;
  don(d.isik, k);
  don(d.yariUst, k * 0.9);
  don(d.sis, k * 0.9, 0.92);
  don(d.ust, k, 1.25);
  don(d.ufuk, k * 0.85, 0.9);
  don(d.bulut, k, 0.8);
  // Sehrin isigi alcak buluttan geri vurur: kapali gece zifiri karanlik olmaz
  d.yariUst.lerp(SEHIR, 0.55 * k * d.lamba);
  d.yariAlt.lerp(SEHIR, 0.2 * k * d.lamba);
  // Kapali ve yagisli gunde farlar yanar
  d.far = Math.max(d.lamba, Math.min(1, h.yagmur * 1.2), h.sis);
  return d;
}
