// Kaportadaki ezikler: aracin kendi olculerinde yer, yon ve derinlik. Aracla birlikte gider; cizim bunlari golgelendiricide uygular.
import * as THREE from "three";

export const IZ_SAYISI = 6;
const EN_DERIN = 0.28,
  EN_AZ = 2,
  BIRLESME = 0.6;
export interface Iz {
  yer: THREE.Vector3;
  /** Govdenin icine dogru birim yon. */ yon: THREE.Vector3;
  derinlik: number;
  r: number;
}
export class Hasar {
  readonly izler: Iz[] = [];
  /** Her degisiklikte artar; cizim yalniz o zaman yeniden yazar. */ surum = 0;
  /** siddet: carpmada yitirilen hiz, m/s. */
  ekle(yerel: THREE.Vector3, yon: THREE.Vector3, siddet: number) {
    if (!(siddet >= EN_AZ) || yon.lengthSq() < 1e-6) return;
    const d = Math.min(EN_DERIN, 0.03 + (siddet - EN_AZ) * 0.024),
      r = Math.min(0.95, 0.42 + siddet * 0.045),
      y = yon.clone().normalize(),
      yakin = this.izler.find((q) => q.yer.distanceTo(yerel) < BIRLESME && q.yon.dot(y) > 0.3);
    this.surum++;
    if (yakin) {
      const w = d / (d + yakin.derinlik);
      yakin.yer.lerp(yerel, w * 0.6);
      yakin.yon.lerp(y, w).normalize();
      yakin.derinlik = Math.min(EN_DERIN, Math.hypot(yakin.derinlik, d));
      yakin.r = Math.min(0.95, Math.max(yakin.r, r) + 0.04);
      return;
    }
    const iz = { yer: yerel.clone(), yon: y, derinlik: d, r };
    if (this.izler.length < IZ_SAYISI) return void this.izler.push(iz);
    let k = 0;
    this.izler.forEach((q, i) => q.derinlik < this.izler[k].derinlik && (k = i));
    if (this.izler[k].derinlik < d) this.izler[k] = iz;
  }
  onar() {
    if (!this.izler.length) return;
    this.izler.length = 0;
    this.surum++;
  }
}
/** Carpmanin dunyadaki yeri ve itme yonu aracin olculerine cevrilir; ezik cam cizgisinin altinda tutulur. */
export function carpmaYerel(
  konum: THREE.Vector3,
  donus: THREE.Quaternion,
  p: THREE.Vector3,
  itme: THREE.Vector3,
  olcu: { en: number; boy: number },
): [yer: THREE.Vector3, yon: THREE.Vector3] {
  const t = donus.clone().invert(),
    y = p.clone().sub(konum).applyQuaternion(t),
    n = itme.clone().normalize().applyQuaternion(t);
  y.set(
    THREE.MathUtils.clamp(y.x, -olcu.en / 2, olcu.en / 2),
    THREE.MathUtils.clamp(y.y, 0.35, Math.abs(n.y) > 0.6 ? 1.6 : 0.85),
    THREE.MathUtils.clamp(y.z, -olcu.boy / 2, olcu.boy / 2),
  );
  return [y, n];
}

/** Ezik verisi: satir basina bir arac, iz basina iki nokta (yer+yaricap, itme+derinlik). */
export class HasarDokusu {
  readonly satir = 64;
  private d = new Float32Array(IZ_SAYISI * 2 * this.satir * 4);
  readonly doku = new THREE.DataTexture(this.d, IZ_SAYISI * 2, this.satir, THREE.RGBAFormat, THREE.FloatType);
  private n = 0;
  private yazili: { h: Hasar; surum: number }[] = [];
  constructor() {
    this.doku.needsUpdate = true;
  }
  basla() {
    this.n = 0;
  }
  /** Aracin bu karedeki satiri; hasarsizsa 0. */
  al(h?: Hasar): number {
    if (!h?.izler.length || this.n >= this.satir - 1) return 0;
    const s = ++this.n,
      e = this.yazili[s];
    if (e?.h === h && e.surum === h.surum) return s;
    this.yazili[s] = { h, surum: h.surum };
    for (let i = 0; i < IZ_SAYISI; i++) {
      const o = (s * IZ_SAYISI * 2 + i * 2) * 4,
        q = h.izler[i];
      if (!q) this.d.fill(0, o, o + 8);
      else {
        q.yer.toArray(this.d, o);
        this.d[o + 3] = q.r;
        this.d[o + 4] = q.yon.x * q.derinlik;
        this.d[o + 5] = q.yon.y * q.derinlik;
        this.d[o + 6] = q.yon.z * q.derinlik;
        this.d[o + 7] = q.derinlik;
      }
    }
    this.doku.needsUpdate = true;
    return s;
  }
  kapat() {
    this.doku.dispose();
  }
}
/** Kose golgelendiricisi: `n` normali de ezige gore doner. */
export const HASAR_KOSE = /* glsl */ `uniform highp sampler2D uHasar;
vec3 ezik(vec3 p, float no, inout vec3 n) {
  int s = int(floor(no / 128.0 + 0.001)); vec3 k = vec3(0.0); if (s == 0) return k;
  for (int i = 0; i < ${IZ_SAYISI}; i++) {
    vec4 a = texelFetch(uHasar, ivec2(i * 2, s), 0), b = texelFetch(uHasar, ivec2(i * 2 + 1, s), 0); if (a.w <= 0.0) break;
    vec3 d = p - a.xyz; float u = dot(d, d) / (a.w * a.w); if (u >= 1.0) continue;
    float w = 1.0 - u; k += b.xyz * w * w * (0.8 + 0.3 * sin(p.x * 19.0) * sin(p.y * 23.0));
    n += dot(b.xyz, n) * 4.0 * w * d / (a.w * a.w);
  }
  n = normalize(n); return k;
}`;
/** Parca golgelendiricisi: 0 saglam, 1 en agir ezik. */
export const HASAR_PARCA = /* glsl */ `uniform highp sampler2D uHasar;
float ezikH(vec3 p, float no) {
  int s = int(floor(no / 128.0 + 0.001)); float h = 0.0; if (s == 0) return h;
  for (int i = 0; i < ${IZ_SAYISI}; i++) {
    vec4 a = texelFetch(uHasar, ivec2(i * 2, s), 0); if (a.w <= 0.0) break;
    vec3 d = p - a.xyz; float w = max(0.0, 1.0 - dot(d, d) / (a.w * a.w)); h += w * w * texelFetch(uHasar, ivec2(i * 2 + 1, s), 0).w * 3.6;
  }
  return min(1.0, h);
}
float ezG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.));vec4 a=fract(sin(q)*43758.5453),b=fract(sin(q+1.)*43758.5453);vec4 m=mix(a,b,f.x);vec2 r=mix(m.xz,m.yw,f.y);return mix(r.x,r.y,f.z);}`;
