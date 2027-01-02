// Kaportadaki ezikler: aracin kendi olculerinde yer, yon ve derinlik. Aracla birlikte gider; cizim bunlari golgelendiricide uygular.
import * as THREE from "three";

import type { TekerBozuklugu } from "../fizik/arac";

export const IZ_SAYISI = 6;
/** Kopabilen parcalar; sirasi modeldeki parca numarasidir (1'den baslar). */
export const PARCALAR = ["onTampon", "arkaTampon", "kaput", "solKapi", "sagKapi", "solAyna", "sagAyna"] as const;
export type ParcaAdi = (typeof PARCALAR)[number];
/** Modelde ayri numarasi olan her sey: kopabilenler ve donen direksiyon. */
export const MODEL_PARCALARI = [...PARCALAR, "direksiyon"] as const;
export type ModelParcasi = (typeof MODEL_PARCALARI)[number];
/** Parcayi koparan toplam siddet, m/s; 2 m/s'nin alti yormaz. */
const DAYANIM: Record<ParcaAdi, number> = {
  onTampon: 7,
  arkaTampon: 7,
  kaput: 13,
  solKapi: 11,
  sagKapi: 11,
  solAyna: 2.5,
  sagAyna: 2.5,
};
const EN_DERIN = 0.28,
  EN_AZ = 2,
  BIRLESME = 0.6;
export interface Iz {
  yer: THREE.Vector3;
  /** Govdenin icine dogru birim yon. */ yon: THREE.Vector3;
  derinlik: number;
  r: number;
}
const DUZ: TekerBozuklugu = { toe: 0, kamber: 0, yay: 1, sonum: 1 },
  sinirla = (v: number, e: number) => Math.max(-e, Math.min(e, v));
/** Hasarin bilmesi gereken: tekerlerin yeri ve govdenin olcusu. */
export interface HasarliTasit {
  ayar: { tekerler: readonly { x: number; z: number }[] };
  olcu: { en: number; boy: number };
  /** Modelde ayrilmis parcalar; yoksa hicbiri kopmaz. */ parcalar?: readonly ParcaAdi[];
}
export class Hasar {
  readonly izler: Iz[] = [];
  /** Her degisiklikte artar; cizim yalniz o zaman yeniden yazar. */ surum = 0;
  /** Aracin tekerleriyle ayni sirada. */ readonly tekerler: TekerBozuklugu[] = Array.from({ length: 6 }, () => ({ ...DUZ }));
  /** Kopan parcalarin bit maskesi, PARCALAR sirasiyla. */ kopan = 0;
  private yorgun = new Map<ParcaAdi, number>();
  /** Yakindaki tekeri yamultur; yon: itmenin araca gore birim yonu. */
  private bukul(yerel: THREE.Vector3, yon: THREE.Vector3, siddet: number, tekerler: readonly { x: number; z: number }[]) {
    tekerler.forEach((t, i) => {
      const u = Math.hypot(yerel.x - t.x, yerel.z - t.z),
        g = Math.min(1, Math.max(0, (siddet - 3) / 10)) * Math.max(0, 1 - u / 1.5),
        b = this.tekerler[i];
      if (!g || !b) return;
      // Yandan gelen darbe tekeri ittigi yere, onden gelen disariya cevirir
      const y = Math.abs(yon.x) > 0.4 ? Math.sign(yon.x) * (yerel.z >= t.z ? 1 : -1) : Math.sign(t.x || 1);
      b.toe = sinirla(b.toe + y * g * 0.05, 0.06);
      b.kamber = sinirla(b.kamber - Math.sign(t.x || 1) * g * 0.07, 0.08);
      b.yay = Math.max(0.7, b.yay - g * 0.25);
      b.sonum = Math.max(0.4, b.sonum - g * 0.5);
    });
  }
  /** Carpmanin yordugu parca; dayanimi asilinca kopar. */
  private yor(yerel: THREE.Vector3, yon: THREE.Vector3, siddet: number, { olcu, parcalar = [] }: HasarliTasit): ParcaAdi[] {
    const z = yerel.z / (olcu.boy / 2),
      sol = yerel.x > 0,
      yandan = Math.abs(yon.x) > 0.6,
      l: ParcaAdi[] = [];
    if (!yandan && z > 0.75) l.push("onTampon", "kaput");
    if (!yandan && z < -0.75) l.push("arkaTampon");
    if (yandan && Math.abs(z) < 0.45) l.push(sol ? "solKapi" : "sagKapi");
    if (yandan && z > -0.1 && z < 0.6) l.push(sol ? "solAyna" : "sagAyna");
    return l.flatMap((ad) => {
      const t = (this.yorgun.get(ad) ?? 0) + siddet - EN_AZ;
      this.yorgun.set(ad, t);
      return t < DAYANIM[ad] ? [] : this.kopar(ad, parcalar);
    });
  }
  private kopar(ad: ParcaAdi, parcalar: readonly ParcaAdi[]): ParcaAdi[] {
    const bit = 1 << PARCALAR.indexOf(ad);
    if (this.kopan & bit || !parcalar.includes(ad)) return [];
    this.kopan |= bit;
    // Ayna kapiya baglidir, onunla gider
    return ad === "solKapi"
      ? [ad, ...this.kopar("solAyna", parcalar)]
      : ad === "sagKapi"
        ? [ad, ...this.kopar("sagAyna", parcalar)]
        : [ad];
  }
  /** Kopan parcanin ezigi: govdeden ayrildigi andaki izler. */
  kopya(): Hasar {
    const h = new Hasar();
    h.izler.push(...this.izler.map((q) => ({ ...q, yer: q.yer.clone(), yon: q.yon.clone() })));
    return h;
  }
  /** siddet: carpmada yitirilen hiz, m/s. tasit verilirse yakin teker yamulur, yorulan parca kopar; kopanlari dondurur. */
  ekle(yerel: THREE.Vector3, yon: THREE.Vector3, siddet: number, tasit?: HasarliTasit): ParcaAdi[] {
    if (!(siddet >= EN_AZ) || yon.lengthSq() < 1e-6) return [];
    this.ez(yerel, yon, siddet);
    if (!tasit) return [];
    const y = yon.clone().normalize();
    this.bukul(yerel, y, siddet, tasit.ayar.tekerler);
    return this.yor(yerel, y, siddet, tasit);
  }
  private ez(yerel: THREE.Vector3, yon: THREE.Vector3, siddet: number) {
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
    this.tekerler.forEach((t) => Object.assign(t, DUZ));
    this.yorgun.clear();
    this.kopan = 0;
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

const SUTUN = IZ_SAYISI * 2 + 1;
/** Ezik verisi: satir basina bir arac, iz basina iki nokta (yer+yaricap, itme+derinlik), sonda kopan parcalar. */
export class HasarDokusu {
  readonly satir = 64;
  private d = new Float32Array(SUTUN * this.satir * 4);
  readonly doku = new THREE.DataTexture(this.d, SUTUN, this.satir, THREE.RGBAFormat, THREE.FloatType);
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
      const o = (s * SUTUN + i * 2) * 4,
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
    this.d[(s * SUTUN + IZ_SAYISI * 2) * 4] = h.kopan;
    this.doku.needsUpdate = true;
    return s;
  }
  kapat() {
    this.doku.dispose();
  }
}
/** Kose golgelendiricisi: `n` normali de ezige gore doner. */
export const HASAR_KOSE = /* glsl */ `uniform highp sampler2D uHasar;
// parca: modeldeki parca numarasi, 0 govde
bool koptu(int parca, float no) {
  int s = int(floor(no / 128.0 + 0.001)); if (s == 0 || parca == 0) return false;
  return ((int(texelFetch(uHasar, ivec2(${IZ_SAYISI * 2}, s), 0).x + 0.5) >> (parca - 1)) & 1) == 1;
}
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
