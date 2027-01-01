// Havanin durumu: bulut, yagmur, sis ve yerin islakligi. Hedefe yavas yavas gider; otomatikte kendi degisir. Yalniz hesap.
import * as THREE from "three";
import type { IsikDurumu } from "./zaman";

export type HavaTuru = "acik" | "bulutlu" | "yagmurlu" | "sisli";
export type HavaSecimi = HavaTuru | "oto";
export const HAVA_ADLARI: Record<HavaSecimi, string> = {
  oto: "Otomatik",
  acik: "Açık",
  bulutlu: "Bulutlu",
  yagmurlu: "Yağmurlu",
  sisli: "Sisli",
};
const HEDEF: Record<HavaTuru, { kapali: number; yagmur: number; sis: number }> = {
  acik: { kapali: 0, yagmur: 0, sis: 0 },
  bulutlu: { kapali: 0.78, yagmur: 0, sis: 0.08 },
  yagmurlu: { kapali: 1, yagmur: 1, sis: 0.3 },
  sisli: { kapali: 0.6, yagmur: 0, sis: 1 },
};
/** Bir havadan sonra gelebilecekler ve paylari. */
const SONRA: Record<HavaTuru, [HavaTuru, number][]> = {
  acik: [
    ["bulutlu", 0.8],
    ["sisli", 0.2],
  ],
  bulutlu: [
    ["yagmurlu", 0.5],
    ["acik", 0.5],
  ],
  yagmurlu: [["bulutlu", 1]],
  sisli: [
    ["acik", 0.7],
    ["bulutlu", 0.3],
  ],
};
/** Otomatikte bir havanin suresi, saniye: en az ve ek. */
const SURE: Record<HavaTuru, [number, number]> = {
  acik: [420, 420],
  bulutlu: [150, 180],
  yagmurlu: [180, 240],
  sisli: [150, 150],
};
const git = (a: number, b: number, adim: number) => (a < b ? Math.min(b, a + adim) : Math.max(b, a - adim));

/** Yeniden kurulunca tasinan durum. */
export type HavaHali = Pick<Hava, "tur" | "kapali" | "yagmur" | "sis" | "islak">;

export class Hava {
  tur: HavaTuru = "acik";
  kapali = 0;
  yagmur = 0;
  sis = 0;
  islak = 0;
  private oto = true;
  private kalan: number;
  constructor(private zar: () => number = Math.random) {
    this.kalan = this.sure();
  }
  private sure() {
    const [a, b] = SURE[this.tur];
    return a + b * this.zar();
  }
  sec(t: HavaSecimi, hemen = false) {
    this.oto = t === "oto";
    if (t !== "oto") this.tur = t;
    this.kalan = this.sure();
    if (hemen) {
      Object.assign(this, HEDEF[this.tur]);
      this.islak = this.yagmur;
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
    const { tur, kapali, yagmur, sis, islak } = this;
    return { tur, kapali, yagmur, sis, islak };
  }
  /** degissin: otomatikte sira ilerlesin mi; saat durdurulunca durur. */
  ilerle(dt: number, degissin = true) {
    if (this.oto && degissin && (this.kalan -= dt) <= 0) {
      let z = this.zar();
      this.tur = (SONRA[this.tur].find(([, p]) => (z -= p) <= 0) ?? SONRA[this.tur][0])[0];
      this.kalan = this.sure();
    }
    const h = HEDEF[this.tur];
    this.kapali = git(this.kapali, h.kapali, dt / 28);
    this.sis = git(this.sis, h.sis, dt / 40);
    // Bulut kapanmadan yagmaz
    this.yagmur = git(this.yagmur, this.kapali > 0.85 ? h.yagmur : 0, dt / 12);
    if (this.yagmur > 0) this.islak = Math.min(1, this.islak + (1.15 - this.islak) * (dt / 20) * this.yagmur);
    else this.islak = Math.max(0, this.islak - dt / 330);
  }
}

/** Acilista hava hemen oturur; yeniden kurulumda kaldigi yerden surer. */
export function havaBaslat(secim: HavaSecimi, hal?: HavaHali): Hava {
  const h = new Hava();
  if (hal) Object.assign(h, hal);
  h.sec(secim, !hal);
  return h;
}

const GRI = new THREE.Color(),
  SEHIR = new THREE.Color(0x7d6a5c);
/** Havayi saatin isigina uygular; `d` degisir. */
export function havaUygula(d: IsikDurumu, h: Pick<Hava, "kapali" | "yagmur" | "sis">): IsikDurumu {
  const k = Math.max(h.kapali, h.sis * 0.85),
    don = (c: THREE.Color, pay: number, isik = 1) => {
      const l = (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722) * isik;
      c.lerp(GRI.setRGB(l * 0.97, l, l * 1.05), pay);
    };
  d.kapali = k;
  d.sisYogunlugu = 0.0016 + 0.0024 * h.yagmur + 0.0135 * h.sis ** 1.5;
  d.sisPayi = Math.min(1, h.sis * 0.9 + h.yagmur * 0.25);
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
