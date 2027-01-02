// Binalarin arkasinda kalan hicbir sey cizilmesin: gozden her yone isin yurutulur, 10 metrelik her kare icin
// "en az su yukseklikteki nesne gorunur" esigi cikar. Binanin izi 2 m daraltilir; gozun oynadigi 2,5 m'lik karenin
// her noktasindan gorunen sey, daraltilmis binalarla ortadan da gorunur. Yanilma hep fazla cizmekten yanadir.
import type * as THREE from "three";
import { PARCA } from "../../ortak/bicim";
import type { BinaPlani } from "./plan";

/** Bina izgarasinin gozu, esik karesinin kenari ve gozun yenilenme adimi, metre. */
const GOZ = 2,
  BLOK = 10,
  ADIM = 2.5;
/** Parcanin kenarindaki goz; PAY: parcadan tasan binalar icin iki yana eklenen. */
const KARE = PARCA / GOZ,
  PAY = 20,
  EN = KARE + 2 * PAY;
/** Dunya bu boylarda basa sarar: 2048 ve 2560 m. */
const N = 1024,
  B = 256;
const MENZIL = 850,
  YON = 1024,
  YAKIN = 150;
/** Bina tepesi ve zemin bu kadar alcak sayilir: korkuluk, cati kenari; ince tumsek. */ const CATI = 1,
  ZEMIN = 0.5;

export interface OrtenVerisi {
  /** Gozun 4 x 4 alt noktasindan binada kalanlar. */ maske: Uint16Array;
  /** Gozdeki en alcak bina tepesi, mutlak. */ h: Float32Array;
  /** Parcanin gozlerindeki en alcak zemin; yuzeyi olmayan goz sonsuz. Tepenin ardini zemin kapatir. */ yer: Float32Array;
}
type Halka = readonly (readonly [number, number])[];
const tara = (p: Halka, z: number, f: (a: number, b: number) => void) => {
  const k: number[] = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[j],
      b = p[i];
    if (a[1] > z !== b[1] > z) k.push(a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  }
  k.sort((a, b) => a - b);
  for (let i = 0; i + 1 < k.length; i += 2) f(k[i], k[i + 1]);
};
/** Parcanin binalarini izgaraya isler; iscide calisir. u, v: parcanin sirasi. */
export function ortenKur(
  planlar: Pick<BinaPlani, "zemin" | "taban" | "kot0" | "h">[],
  u: number,
  v: number,
  yuzey?: { kose: ArrayLike<number>; sira: ArrayLike<number> },
): OrtenVerisi {
  const maske = new Uint16Array(EN * EN),
    h = new Float32Array(EN * EN).fill(Infinity),
    X = u * PARCA - PAY * GOZ,
    Z = v * PARCA - PAY * GOZ,
    alt = GOZ / 4;
  for (const p of planlar) {
    if (p.taban) continue;
    const zs = p.zemin.map((q) => q[1]),
      t = p.kot0 + p.h - CATI,
      s0 = Math.max(0, Math.floor((Math.min(...zs) - Z) / alt)),
      s1 = Math.min(EN * 4 - 1, Math.ceil((Math.max(...zs) - Z) / alt));
    for (let s = s0; s <= s1; s++)
      tara(p.zemin, Z + (s + 0.5) * alt, (a, b) => {
        const i0 = Math.max(0, Math.ceil((a - X) / alt - 0.5)),
          i1 = Math.min(EN * 4 - 1, Math.floor((b - X) / alt - 0.5));
        for (let i = i0; i <= i1; i++) {
          const k = (s >> 2) * EN + (i >> 2);
          maske[k] |= 1 << ((s & 3) * 4 + (i & 3));
          if (t < h[k]) h[k] = t;
        }
      });
  }
  return { maske, h, yer: yuzey ? yerKur(yuzey.kose, yuzey.sira, u, v) : new Float32Array(KARE * KARE).fill(Infinity) };
}
/** Her gozdeki en alcak yuzey: kopru altinda alttaki yol, tunelde tunelin kendisi kalir. */
function yerKur(kose: ArrayLike<number>, sira: ArrayLike<number>, u: number, v: number): Float32Array {
  const yer = new Float32Array(KARE * KARE).fill(Infinity),
    X = u * PARCA,
    Z = v * PARCA;
  for (let t = 0; t < sira.length; t += 3) {
    const [a, b, c] = [sira[t] * 3, sira[t + 1] * 3, sira[t + 2] * 3],
      x0 = Math.min(kose[a], kose[b], kose[c]) - X,
      x1 = Math.max(kose[a], kose[b], kose[c]) - X,
      z0 = Math.min(kose[a + 2], kose[b + 2], kose[c + 2]) - Z,
      z1 = Math.max(kose[a + 2], kose[b + 2], kose[c + 2]) - Z,
      en = Math.min(kose[a + 1], kose[b + 1], kose[c + 1]),
      // Ucgenin duzlemi: y = y0 + egimX * x + egimZ * z
      [ux, uy, uz] = [0, 1, 2].map((i) => kose[b + i] - kose[a + i]),
      [wx, wy, wz] = [0, 1, 2].map((i) => kose[c + i] - kose[a + i]),
      n = uz * wx - ux * wz,
      dik = Math.abs(n) < 1e-4,
      ex = dik ? 0 : -(uy * wz - uz * wy) / n,
      ez = dik ? 0 : -(ux * wy - uy * wx) / n;
    for (let j = Math.max(0, Math.floor(z0 / GOZ)); j <= Math.min(KARE - 1, Math.floor(z1 / GOZ)); j++)
      for (let i = Math.max(0, Math.floor(x0 / GOZ)); i <= Math.min(KARE - 1, Math.floor(x1 / GOZ)); i++) {
        const px = (i + (ex > 0 ? 0 : 1)) * GOZ + X - kose[a],
          pz = (j + (ez > 0 ? 0 : 1)) * GOZ + Z - kose[a + 2],
          y = dik ? en : Math.max(en, kose[a + 1] + ex * px + ez * pz);
        if (y < yer[j * KARE + i]) yer[j * KARE + i] = y;
      }
  }
  return yer;
}

/** Agin dokundugu kareler ve oradaki en yuksek noktasi: [kare x, kare z, tepe]*. Ornekler kutulariyla sayilir. */
export function bloklar(kose: ArrayLike<number>, sira?: ArrayLike<number>, ornek?: ArrayLike<number>): Float32Array {
  const m = new Map<number, number>(),
    koy = (x0: number, x1: number, z0: number, z1: number, y: number) => {
      for (let i = Math.floor(x0 / BLOK); i <= Math.floor(x1 / BLOK); i++)
        for (let j = Math.floor(z0 / BLOK); j <= Math.floor(z1 / BLOK); j++) {
          const k = (i + 4096) * 8192 + j + 4096;
          if (y > (m.get(k) ?? -Infinity)) m.set(k, y);
        }
    };
  if (ornek) {
    const a = [Infinity, Infinity, Infinity],
      b = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < kose.length; i++) {
      a[i % 3] = Math.min(a[i % 3], kose[i]);
      b[i % 3] = Math.max(b[i % 3], kose[i]);
    }
    for (let o = 0; o < ornek.length; o += 16) {
      // Donmus kutunun yari boyu: matrisin mutlak degeriyle
      const q = [0, 1, 2].map((s) => {
        let c = ornek[o + 12 + s],
          y = 0;
        for (let t = 0; t < 3; t++) {
          const e = ornek[o + t * 4 + s];
          c += (e * (a[t] + b[t])) / 2;
          y += (Math.abs(e) * (b[t] - a[t])) / 2;
        }
        return [c - y, c + y];
      });
      koy(q[0][0], q[0][1], q[2][0], q[2][1], q[1][1]);
    }
  } else {
    const n = sira ? sira.length : kose.length / 3;
    for (let t = 0; t < n; t += 3) {
      const [a, b, c] = [0, 1, 2].map((i) => (sira ? sira[t + i] : t + i) * 3);
      koy(
        Math.min(kose[a], kose[b], kose[c]),
        Math.max(kose[a], kose[b], kose[c]),
        Math.min(kose[a + 2], kose[b + 2], kose[c + 2]),
        Math.max(kose[a + 2], kose[b + 2], kose[c + 2]),
        Math.max(kose[a + 1], kose[b + 1], kose[c + 1]),
      );
    }
  }
  const l = new Float32Array(m.size * 3);
  let i = 0;
  for (const [k, y] of m) {
    l[i++] = Math.floor(k / 8192) - 4096;
    l[i++] = (k % 8192) - 4096;
    l[i++] = y;
  }
  return l;
}

/** Kutunun dokundugu kareler, hepsi ayni tepeyle. Cikmalar icin iki yana 1,5 m eklenir. */
export function kutuKareleri(x0: number, x1: number, z0: number, z1: number, tepe: number): Float32Array {
  const l: number[] = [];
  for (let i = Math.floor((x0 - 1.5) / BLOK); i <= Math.floor((x1 + 1.5) / BLOK); i++)
    for (let j = Math.floor((z0 - 1.5) / BLOK); j <= Math.floor((z1 + 1.5) / BLOK); j++) l.push(i, j, tepe);
  return Float32Array.from(l);
}

const SIN = Float32Array.from({ length: YON }, (_, i) => Math.sin((i / YON) * Math.PI * 2)),
  COS = Float32Array.from({ length: YON }, (_, i) => Math.cos((i / YON) * Math.PI * 2));

/** Karenin yari kosegeni ve gozun kare icindeki oynamasi. */
const KARE_BOYU = BLOK * 0.7072 + ADIM * 0.7072;
/** a'dan b'ye kadar olan yonleri 64 dilimlik maskeye isler; radyan. */
function dilimle(m: Uint32Array, a: number, b: number) {
  for (let i = Math.floor((a / (Math.PI * 2)) * 64), s = Math.floor((b / (Math.PI * 2)) * 64); i <= s; i++)
    m[(i >> 5) & 1] |= 1 << (i & 31);
}
export class Orten {
  /** Sonuc degistikce artar: bagli listeler yeniden kurulur. */ surum = 0;
  acik = true;
  private maske = new Uint16Array(N * N);
  private yer0 = new Float32Array(N * N).fill(Infinity);
  private ham = new Float32Array(N * N).fill(Infinity);
  /** Komsulariyla birlikte dolu gozlerin en alcak tepesi; degilse -sonsuz. */
  private tepe = new Float32Array(N * N).fill(-Infinity);
  private esik = new Float32Array(B * B).fill(-Infinity);
  private genis = new Float32Array(B * B).fill(-Infinity);
  private ara = new Float32Array(B * B);
  private yon = new Uint32Array(B * B * 2);
  private hazir = new Uint8Array(B * B);
  private yer = [NaN, NaN, NaN];
  private kirli = true;
  /** Parcalarin en yuksek noktalari: isin bunu astiktan sonra yurumez. */ private tavanlar = new Map<string, number>();
  private tavan = 0;
  ekle(ad: string, v: OrtenVerisi, tavan: number) {
    const [u, w] = ad.split("_").map(Number),
      x0 = u * KARE - PAY,
      z0 = w * KARE - PAY;
    for (let j = 0; j < EN; j++)
      for (let i = 0; i < EN; i++) {
        const a = j * EN + i;
        if (!v.maske[a]) continue;
        const k = ((z0 + j) & (N - 1)) * N + ((x0 + i) & (N - 1));
        this.maske[k] |= v.maske[a];
        if (v.h[a] < this.ham[k]) this.ham[k] = v.h[a];
      }
    for (let j = 0; j < KARE; j++)
      for (let i = 0; i < KARE; i++) this.yer0[((w * KARE + j) & (N - 1)) * N + ((u * KARE + i) & (N - 1))] = v.yer[j * KARE + i];
    this.daralt(x0 - 1, z0 - 1, EN + 2);
    for (const y of v.yer) if (y !== Infinity && y > tavan) tavan = y;
    this.tavanlar.set(ad, tavan);
    this.tavan = Math.max(...this.tavanlar.values());
    this.kirli = true;
  }
  cikar(ad: string) {
    if (!this.tavanlar.delete(ad)) return;
    const [u, w] = ad.split("_").map(Number);
    for (let j = 0; j < KARE; j++)
      for (let i = 0; i < KARE; i++) {
        const k = ((w * KARE + j) & (N - 1)) * N + ((u * KARE + i) & (N - 1));
        this.maske[k] = 0;
        this.ham[k] = Infinity;
        this.yer0[k] = Infinity;
      }
    this.daralt(u * KARE - 1, w * KARE - 1, KARE + 2);
    this.tavan = Math.max(0, ...this.tavanlar.values());
    this.kirli = true;
  }
  private daralt(x0: number, z0: number, n: number) {
    const { maske, ham, tepe, yer0 } = this;
    for (let j = z0; j < z0 + n; j++)
      for (let i = x0; i < x0 + n; i++) {
        let h = Infinity,
          y = Infinity;
        for (let b = -1; b < 2; b++)
          for (let a = -1; a < 2; a++) {
            const k = ((j + b) & (N - 1)) * N + ((i + a) & (N - 1));
            if (maske[k] !== 0xffff) h = -Infinity;
            else if (ham[k] < h) h = ham[k];
            if (yer0[k] < y) y = yer0[k];
          }
        tepe[(j & (N - 1)) * N + (i & (N - 1))] = Math.max(h, y === Infinity ? -Infinity : y - ZEMIN);
      }
  }
  /** Goz yeni bir kareye gectiyse esikleri yeniden cikarir. */
  hesapla(goz: { x: number; y: number; z: number }): boolean {
    const cx = Math.floor(goz.x / ADIM),
      cz = Math.floor(goz.z / ADIM),
      cy = Math.ceil(goz.y);
    if (!this.kirli && this.yer[0] === cx && this.yer[1] === cy && this.yer[2] === cz) return false;
    this.kirli = false;
    this.yer = [cx, cy, cz];
    this.surum++;
    const { esik, tepe } = this,
      x = (cx + 0.5) * ADIM,
      z = (cz + 0.5) * ADIM,
      // Goz yukseldikce gordugu artar: kare icindeki en yuksek goz
      y = cy;
    // Bina icinden (oda, duvara giren kamera) bakarken eleme yapilmaz
    if (!this.acik || this.icinde(goz.x, goz.z)) {
      esik.fill(-Infinity);
      this.genis.fill(-Infinity);
      this.hazir.fill(0);
      return true;
    }
    esik.fill(Infinity);
    const tavan = this.tavan - y,
      // Dizin artiya kaydirilir: tam sayiya kirpma, yuvarlamadan hizlidir
      gx = x / GOZ + N * 64,
      gz = z / GOZ + N * 64,
      bx = x / BLOK + B * 64,
      bz = z / BLOK + B * 64;
    for (let i = 0; i < YON; i++) {
      const dx = SIN[i],
        dz = COS[i];
      // Once yakin adimlar, sonra iki kat uzun adimlar
      let egim = -1e9,
        adim = GOZ;
      for (let s = 0; s < MENZIL; s += adim) {
        if (s >= YAKIN) adim = GOZ * 2;
        const k = ((bz + (dz * s) / BLOK) & (B - 1)) * B + ((bx + (dx * s) / BLOK) & (B - 1)),
          // Ornekler arasinda kalan nokta biraz daha alcaktan gorunebilir
          e = egim < 0 ? egim * (s + adim) : egim * (s - adim);
        if (e > tavan) break;
        if (y + e < esik[k]) esik[k] = y + e;
        const q = (tepe[((gz + (dz * s) / GOZ) & (N - 1)) * N + ((gx + (dx * s) / GOZ) & (N - 1))] - y) / (s || 1e-9);
        if (q > egim && s > 0) egim = q;
      }
    }
    this.hazir.fill(0);
    this.genislet();
    return true;
  }
  private uzak(i: number, j: number) {
    const x = (i + 0.5) * BLOK - this.yer[0] * ADIM,
      z = (j + 0.5) * BLOK - this.yer[2] * ADIM;
    return x * x + z * z > (MENZIL - BLOK * 2.5) ** 2;
  }
  private kare(l: Float32Array, i: number, j: number, tepe: number) {
    const e = l[(j & (B - 1)) * B + (i & (B - 1))];
    // Isinin hic ugramadigi kare: menzilin disiysa bilinmez
    return tepe > e || (e === Infinity && (tepe > this.tavan || this.uzak(i, j)));
  }
  /** Agin karelerinden biri gorunuyor mu; cevre: bir kare otesi de sayilir, golgesi gorunen yere dusebilir. */
  gorunur(l: Float32Array, cevre = false): boolean {
    const e = cevre ? this.genis : this.esik;
    for (let i = 0; i < l.length; i += 3) if (this.kare(e, l[i], l[i + 1], l[i + 2] + 0.3)) return true;
    return false;
  }
  /** Agin gorunen karelerinin yonleri, 64 dilimde iki sayi; ikisi de 0 ise ag hic gorunmez. */
  yonler(l: Float32Array, m: Uint32Array) {
    let p = 0,
      q = 0;
    const { esik, tavan } = this;
    for (let i = 0; i < l.length; i += 3) {
      const a = l[i],
        b = l[i + 1],
        k = (b & (B - 1)) * B + (a & (B - 1)),
        e = esik[k],
        t = l[i + 2] + 0.3;
      if (!(t > e || (e === Infinity && (t > tavan || this.uzak(a, b))))) continue;
      if (!this.hazir[k]) this.yonHazirla(a, b, k);
      p |= this.yon[k * 2];
      q |= this.yon[k * 2 + 1];
      if ((p & q) === -1) break;
    }
    m[0] = p;
    m[1] = q;
  }
  /** Bir karenin gozden gorundugu yonler; ayni kareyi paylasan aglar icin bir kez hesaplanir. */
  private yonHazirla(i: number, j: number, k: number) {
    const dx = (i + 0.5) * BLOK - (this.yer[0] + 0.5) * ADIM,
      dz = (j + 0.5) * BLOK - (this.yer[2] + 0.5) * ADIM,
      u = Math.hypot(dx, dz),
      m = this.yon.subarray(k * 2, k * 2 + 2);
    this.hazir[k] = 1;
    if (u < KARE_BOYU * 1.05) return void m.fill(0xffffffff);
    const a = Math.atan2(dx, dz),
      y = Math.asin(KARE_BOYU / u);
    m.fill(0);
    dilimle(m, a - y, a + y);
  }
  /** Kameranin gordugu yonler, ayni dilimlerle. */
  bakis(k: THREE.PerspectiveCamera, m: Uint32Array) {
    const e = k.matrixWorld.elements,
      ty = Math.tan((k.fov * Math.PI) / 360) / k.zoom,
      tx = ty * k.aspect,
      on = Math.atan2(-e[8], -e[10]);
    m.fill(0xffffffff);
    // Dimdik asagi ya da yukari bakan kamera her yonu gorur
    if (Math.acos(Math.min(1, Math.abs(e[9]))) < Math.atan(Math.hypot(tx, ty)) + 0.05) return;
    let en = 0;
    for (const a of [-tx, tx])
      for (const b of [-ty, ty]) {
        const f = Math.atan2(-e[8] + e[0] * a + e[4] * b, -e[10] + e[2] * a + e[6] * b) - on;
        en = Math.max(en, Math.abs(Math.atan2(Math.sin(f), Math.cos(f))));
      }
    if (en > 1.7) return;
    m.fill(0);
    dilimle(m, on - en, on + en);
  }
  /** Tepesi verilen nokta tam o karede gorunur mu. */
  nokta(x: number, z: number, tepe: number): boolean {
    return this.kare(this.esik, Math.floor(x / BLOK), Math.floor(z / BLOK), tepe);
  }
  /** Nesnenin govdesi ya da golgesi gorunebilir mi: en az 10 m cevresine bakar. */
  nesne = (x: number, z: number, tepe: number): boolean =>
    this.kare(this.genis, Math.floor(x / BLOK), Math.floor(z / BLOK), tepe);
  kutu(x0: number, x1: number, z0: number, z1: number, tepe: number): boolean {
    for (let i = Math.floor(x0 / BLOK); i <= Math.floor(x1 / BLOK); i++)
      for (let j = Math.floor(z0 / BLOK); j <= Math.floor(z1 / BLOK); j++) if (this.kare(this.genis, i, j, tepe)) return true;
    return false;
  }
  /** Nokta bir binanin izinde mi. */
  icinde(x: number, z: number): boolean {
    return this.maske[(Math.floor(z / GOZ) & (N - 1)) * N + (Math.floor(x / GOZ) & (N - 1))] !== 0;
  }
  sec(acik: boolean) {
    this.acik = acik;
    this.kirli = true;
  }
  /** Esiklerin komsu karelerle en dusugu. */
  private genislet() {
    const { esik: e, genis: g, ara: a } = this,
      M = B - 1;
    for (let j = 0; j < B; j++)
      for (let i = 0; i < B; i++) {
        const k = j * B;
        a[k + i] = Math.min(e[k + i], e[k + ((i + 1) & M)], e[k + ((i - 1) & M)]);
      }
    for (let j = 0; j < B; j++) {
      const k = j * B,
        u = ((j + 1) & M) * B,
        v = ((j - 1) & M) * B;
      for (let i = 0; i < B; i++) g[k + i] = Math.min(a[k + i], a[u + i], a[v + i]);
    }
  }
}
/** Ana goruntude gizli, golgesi gorunebilen nesnelerin katmani; yalniz golge cizilirken acilir. */
export const GOLGE_KATMANI = 5;
/** Nesneyi ana cizimden, golge de istenmiyorsa golgeden ceker; yansima ve uzak golge katmanlari yerinde kalir. */
export function anaKatman(o: THREE.Object3D, acik: boolean, golge = false) {
  if (acik) o.layers.enable(0);
  else o.layers.disable(0);
  if (golge && !acik) o.layers.enable(GOLGE_KATMANI);
  else o.layers.disable(GOLGE_KATMANI);
}
/** Golge haritasi cizilirken kamera golge katmanini da gorur. */
export function golgeKatmaniAc(r: THREE.WebGLRenderer) {
  const s = r.shadowMap as unknown as { render(l: THREE.Light[], s: THREE.Scene, k: THREE.Camera): void },
    // three golge ayarlarini this uzerinden okur
    ciz = s.render;
  s.render = (l, sahne, k) => {
    k.layers.enable(GOLGE_KATMANI);
    ciz.call(s, l, sahne, k);
    k.layers.disable(GOLGE_KATMANI);
  };
}
