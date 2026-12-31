// Arazi yuksekligi: parca basina 2,5 metrelik izgara; parca yoksa butun haritayi asan 50 metrelik kaba alan.
import { PARCA, type KabaArazi } from "./bicim";

export const ARALIK = 2.5;
export const KENAR = PARCA / ARALIK + 1;
/** Metre dizisini dosya bicimine cevirir: cm tam sayi, her deger soldakinden (satir basinda usttekinden) fark. */
export function araziYaz(h: ArrayLike<number>): number[] {
  const v = Array.from(h, (q) => Math.round(q * 100));
  return v.map((q, i) => q - (i % KENAR ? v[i - 1] : i ? v[i - KENAR] : 0));
}
const cozulen = new WeakMap<number[], Float32Array>();
export function araziCoz(e: number[]): Float32Array {
  const var_ = cozulen.get(e);
  if (var_) return var_;
  const cm = new Int32Array(e.length),
    r = new Float32Array(e.length);
  for (let i = 0; i < e.length; i++) {
    cm[i] = e[i] + (i % KENAR ? cm[i - 1] : i ? cm[i - KENAR] : 0);
    r[i] = cm[i] / 100;
  }
  cozulen.set(e, r);
  return r;
}
const YAN = 4096;
export class Arazi {
  private p = new Map<number, Float32Array>();
  constructor(private kaba?: KabaArazi) {}
  private no(ad: string) {
    const [u, v] = ad.split("_").map(Number);
    return (u + YAN / 2) * YAN + v + YAN / 2;
  }
  ekle(ad: string, e?: number[] | Float32Array) {
    if (e) this.p.set(this.no(ad), e instanceof Float32Array ? e : araziCoz(e));
  }
  cikar(ad: string) {
    this.p.delete(this.no(ad));
  }
  oku = (x: number, z: number): number => {
    const u = Math.floor(x / PARCA),
      v = Math.floor(z / PARCA),
      h = this.p.get((u + YAN / 2) * YAN + v + YAN / 2);
    if (h) return ara(h, KENAR, KENAR, (x - u * PARCA) / ARALIK, (z - v * PARCA) / ARALIK);
    const k = this.kaba;
    return k ? ara(k.h, k.en, k.h.length / k.en, (x - k.x0) / k.adim, (z - k.z0) / k.adim) / 10 : 0;
  };
  /** Metre basina yukselme: dogu ve guney yonunde. */
  egim(x: number, z: number, d = 1.5): [dx: number, dz: number] {
    return [(this.oku(x + d, z) - this.oku(x - d, z)) / (2 * d), (this.oku(x, z + d) - this.oku(x, z - d)) / (2 * d)];
  }
}
function ara(h: ArrayLike<number>, en: number, boy: number, u: number, v: number): number {
  u = Math.max(0, Math.min(en - 1, u));
  v = Math.max(0, Math.min(boy - 1, v));
  const i = Math.min(en - 2, Math.floor(u)),
    j = Math.min(boy - 2, Math.floor(v)),
    a = u - i,
    b = v - j,
    o = j * en + i;
  return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + en] * (1 - a) + h[o + en + 1] * a) * b;
}
