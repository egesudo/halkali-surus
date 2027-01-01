// Park eden ve parktan cikan araclar: iki yayli yol, bosluk denetimi, zamanlama. Yol iki yonde de aynidir; giren geri geri izler.
import * as THREE from "three";
import type { ParkAraclari, ParkEtmis, ParkYeri } from "../arac/park-araclari";
import { TASITLAR } from "../arac/tasitlar";
import type { Yaya } from "../yaya/ag";
import { carpar, type Kutu } from "./kutu";
import type { Hat } from "./serit";
import type { Trafik } from "./trafik";
import type { Engel, TrafikAraci, YolYayasi } from "./tur";
import type { Yolcular } from "./yolcu";

/** Yaylarin yaricapi: arka dingilin izi, m. */
const R = 5.4,
  HIZ = 1.5,
  ADIM = 0.1;
export interface Durus {
  x: number;
  z: number;
  yon: number;
}
/** Park yerinden seride, arka dingilin ADIM araliklarla yeri. */
export function parkYolu(arka: Durus, h: Hat, duz = 0): { yol: Durus[]; son: number } | undefined {
  const s0 = h.izdus(arka.x, arka.z),
    p = h.yer(s0, { x: 0, y: 0, z: 0 }),
    f = h.yon(s0),
    sn = Math.sin(f),
    cs = Math.cos(f),
    // Serit park yerinin solunda
    w = (p.x - arka.x) * cs - (p.z - arka.z) * sn,
    egri = Math.atan2(Math.sin(arka.yon - f), Math.cos(arka.yon - f));
  if (w < 1.2 || w > 3.9 || Math.abs(egri) > 0.14) return;
  const t = Math.acos(1 - w / (2 * R)),
    L = 2 * R * Math.sin(t),
    son = s0 + L + duz;
  if (son > h.boy || s0 < 1) return;
  // Serit bu boyda egriyse cizilen yol seride oturmaz
  const q = h.yer(son, { x: 0, y: 0, z: 0 }),
    fy = Math.atan2(Math.sin(h.yon(son) - f), Math.cos(h.yon(son) - f)),
    ex = q.x - (arka.x + sn * (L + duz) + cs * w),
    ez = q.z - (arka.z + cs * (L + duz) - sn * w);
  if (Math.hypot(ex, ez) > 0.6 || Math.abs(fy) > 0.12) return;
  const boy = 2 * R * t + duz,
    n = Math.ceil(boy / ADIM),
    yol: Durus[] = [];
  for (let i = 0; i <= n; i++) {
    const k = (boy * i) / n,
      o = i / n,
      e = o * o * (3 - 2 * o),
      a = Math.min(t, k / R),
      b = Math.max(0, Math.min(t, k / R - t)),
      d = Math.max(0, k - 2 * R * t),
      ileri = R * Math.sin(a) + R * (Math.sin(t) - Math.sin(t - b)) + d,
      sol = R * (1 - Math.cos(a)) + R * (Math.cos(t - b) - Math.cos(t)),
      yon = f + a - b + egri * (1 - Math.min(1, k / 2)) + fy * e;
    yol.push({ x: arka.x + sn * ileri + cs * sol + ex * e, z: arka.z + cs * ileri - sn * sol + ez * e, yon });
  }
  return { yol, son };
}
/** Park yerindeki kot, egim ve yana yatma. */
const yatis = (p: THREE.Vector3, q: THREE.Quaternion) => {
  const e = new THREE.Euler().setFromQuaternion(q, "YXZ");
  return { y: p.y, egim: e.x, yat: e.z };
};
interface Is {
  /** Yolun acilmasini bekledigi sure, sn. */ dur?: number;
  /** Vazgecti, geri donuyor. */ iptal?: boolean;
  a: TrafikAraci;
  yer?: ParkYeri;
  yol: Durus[];
  /** Yoldaki yer, adim. */ k: number;
  v: number;
  giren: boolean;
  bekle: number;
  serit: Hat;
  sure: number;
}
interface Aday {
  a: TrafikAraci;
  yer: ParkYeri;
  son: number;
  sure: number;
}
export class ParkOyunu {
  private isler: Is[] = [];
  private gelen?: Aday;
  /** Surucusu kapisina yuruyen arac. */ private surucu?: { p: ParkEtmis; y?: Yaya; sure: number; h: Hat };
  private cikSure = 6;
  private girSure = 4;
  readonly toplam = { giren: 0, cikan: 0 };
  constructor(
    private t: Trafik,
    private park: ParkAraclari,
    /** Ayni yone giden, yakindaki seritler. */ private yakin: (x: number, z: number) => number[],
    private yolcular: () => Yolcular | undefined,
    private yayalar: () => Yaya[],
  ) {}
  get calisan() {
    return this.isler.length;
  }
  private arka(p: { x: number; z: number }, yon: number, geri: number): Durus {
    return { x: p.x - Math.sin(yon) * geri, z: p.z - Math.cos(yon) * geri, yon };
  }
  /** Arka dingili verilen durustaki aracin kutusu. */
  private kutu(a: TrafikAraci, d: Durus): Kutu {
    const c = (a.dingil + a.onCikinti - (a.boy - a.dingil - a.onCikinti)) / 2;
    return { x: d.x + Math.sin(d.yon) * c, z: d.z + Math.cos(d.yon) * c, yon: d.yon, boy: a.boy, en: a.en };
  }
  /** Yol boyunca park etmis araca ya da kaldirimdaki esyaya degmez. */
  private yolBos(a: TrafikAraci, yol: Durus[], haric?: ParkEtmis): boolean {
    const m = yol[yol.length >> 1],
      l = this.park
        .cevredekiler(m.x, m.z, 16)
        .filter((q) => q !== haric)
        .map((q) => {
          const i = new THREE.Vector3(0, 0, 1).applyQuaternion(q.q),
            T = TASITLAR[q.ad].olcu;
          return { x: q.p.x, z: q.p.z, yon: Math.atan2(i.x, i.z), boy: T.boy, en: T.en };
        });
    for (let i = 0; i < yol.length; i += 3) {
      const K = this.kutu(a, yol[i]);
      if (l.some((o) => carpar(K, o, 0.08))) return false;
    }
    return true;
  }
  private serit(x: number, z: number, yon: number): Hat | undefined {
    const p = { x: 0, y: 0, z: 0 };
    let en = 3.9,
      s: Hat | undefined;
    for (const i of this.yakin(x, z)) {
      const h = this.t.serit[i],
        u = h.izdus(x, z);
      if (this.t.ag.s[i].s > 4 || Math.cos(h.yon(u) - yon) < 0.985 || Math.abs(h.yer(u, p).y) > 1) continue;
      const r = Math.hypot(p.x - x, p.z - z);
      if (r < en) [en, s] = [r, h];
    }
    return s;
  }
  adim(dt: number, m: { x: number; z: number }, engeller: Engel[], yayalar: YolYayasi[], oyuncuArac: boolean) {
    if ((this.cikSure -= dt) <= 0) this.cikSure = this.cikmayaBak(m) ? 16 + this.r() * 18 : 3;
    if (!this.gelen && (this.girSure -= dt) <= 0) this.girSure = this.girmeyeBak(m) ? 12 + this.r() * 14 : 1;
    if ((this.araSure -= dt) <= 0) {
      this.araSure = 30 + this.r() * 20;
      if (!this.gelen) this.yonlendir(m);
    }
    this.surucuAdimi(dt);
    this.gelenAdimi(dt);
    for (const i of this.isler) this.yuru(i, dt, engeller, yayalar, oyuncuArac ? undefined : m);
    this.isler = this.isler.filter((i) => i.k >= 0);
  }
  private araSure = 6;
  private tohum = 77;
  private r() {
    this.tohum = (this.tohum * 1664525 + 1013904223) >>> 0;
    return this.tohum / 4294967296;
  }
  // --- cikan
  private cikmayaBak(m: { x: number; z: number }): boolean {
    if (this.surucu || this.isler.length > 1) return false;
    const l = this.park
      .cevredekiler(m.x, m.z, 115)
      .filter((q) => !q.oynadi && q.parca && !q.b?.isMoving() && q.ad !== "motosiklet" && TASITLAR[q.ad].olcu.boy < 5.5);
    for (let k = 0; k < 6 && l.length; k++) {
      const p = l.splice(Math.floor(this.r() * l.length), 1)[0],
        i = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q),
        u = Math.hypot(p.p.x - m.x, p.p.z - m.z),
        h = this.serit(p.p.x, p.p.z, Math.atan2(i.x, i.z));
      if (u < 7 || !h || !this.cikisYolu(p, h)) continue;
      // Yakindaki bir yaya surucudur; yoksa arac goz onunde kendi kendine kalkmaz
      const y = this.yayalar().find(
        (y) =>
          !y.uyku &&
          !y.iceride &&
          y.tur !== "cocuk" &&
          y.hal === "yuru" &&
          !y.ugrak &&
          y.lider === undefined &&
          y.es === undefined &&
          Math.hypot(y.x - p.p.x, y.z - p.p.z) < 14,
      );
      if (!y && u < 60 && !this.t.gizli(p.p.x, p.p.z, u)) continue;
      if (y && !this.kapiya(y, p)) continue;
      this.surucu = { p, y, sure: 0, h };
      return true;
    }
    return false;
  }
  private kapiya(y: Yaya, p: ParkEtmis) {
    return !!this.yolcular()?.yurut(y, p.p, p.q, TASITLAR[p.ad].olcu.en);
  }
  private cikisYolu(p: ParkEtmis, h: Hat) {
    const i = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q),
      yon = Math.atan2(i.x, i.z),
      a = this.t.olculer(p.ad),
      r = parkYolu(this.arka(p.p, yon, a.arka), h);
    if (!r) return;
    const s = r.son + a.dingil + a.onCikinti;
    if (s > this.t.ag.s[h.no].dur / 10 - 1.5 || s < a.boy + 2 || !this.yolBos(a as TrafikAraci, r.yol, p)) return;
    return { yol: r.yol, s };
  }
  private surucuAdimi(dt: number) {
    const d = this.surucu;
    if (!d) return;
    d.sure += dt;
    if (d.y && !d.y.iceride) {
      if (d.sure > 20 || !d.y.ugrak) this.surucu = undefined;
      return;
    }
    if (d.y) this.yolcular()?.kaybol(d.y);
    this.surucu = undefined;
    const c = this.cikisYolu(d.p, d.h);
    // Oyuncu araca bu arada binmis ya da carpmis olabilir
    if (!c || d.p.oynadi || !this.park.cevredekiler(d.p.p.x, d.p.p.z, 0.5).includes(d.p)) return;
    const a = this.t.koy(d.p.ad, d.h.no, c.s, 0);
    if (!a) return;
    a.renk = d.p.renk.getHex();
    a.no = d.p.no;
    a.man = {
      ...c.yol[0],
      sinyal: 1,
      pay: 1,
      ilk: yatis(d.p.p, d.p.q),
    };
    this.park.cikart(d.p);
    const yer = this.park.yerler.find((y) => Math.hypot(y.p.x - d.p.p.x, y.p.z - d.p.p.z) < 0.3);
    this.isler.push({ a, yer, yol: c.yol, k: 0, v: 0, giren: false, bekle: 1.6, serit: d.h, sure: 0 });
  }
  // --- giren
  /** Cevredeki bir araci bos park yerinin onunden gecirir: yer arayan surucu. */
  private yonlendir(m: { x: number; z: number }) {
    const yer = this.park.yerler.filter((y) => Math.hypot(y.p.x - m.x, y.p.z - m.z) < 115);
    for (let k = 0; k < 4 && yer.length; k++) {
      const y = yer.splice(Math.floor(this.r() * yer.length), 1)[0],
        h = this.serit(y.p.x, y.p.z, y.yon);
      if (!h || !parkYolu(this.arka(y.p, y.yon, 1), h)) continue;
      const u = this.t.uzaklar(h.no);
      let en = 420,
        s: TrafikAraci | undefined;
      for (const a of this.t.liste) {
        if (a.hat.tur !== "serit" || a.dur || a.man || a.tut || a.itik || a.siren || a.boy > 5 || a.boy < 3 || a.rezerve)
          continue;
        const d = u[a.hat.no];
        if (a.hat !== h && d > 40 && d < en) [en, s] = [d, a];
      }
      if (!s) continue;
      this.t.yenidenSec(s, h.no);
      return;
    }
  }
  private girmeyeBak(m: { x: number; z: number }): boolean {
    for (const a of this.t.liste) {
      if (a.hat.tur !== "serit" || a.dur || a.man || a.itik || a.tut || a.siren || a.yolver || a.boy > 5 || a.boy < 3) continue;
      if (this.t.ag.s[a.hat.no].s > 4 || a.yana || a.yanaH || a.v < 1) continue;
      const K = this.t.kutu(a);
      if (Math.hypot(K.x - m.x, K.z - m.z) > 120) continue;
      for (const y of this.park.yerler) {
        if (Math.abs(y.p.x - K.x) > 70 || Math.abs(y.p.z - K.z) > 70) continue;
        const h = this.serit(y.p.x, y.p.z, y.yon);
        if (!h) continue;
        const r = parkYolu(this.arka(y.p, y.yon, a.arka), h);
        if (!r) continue;
        const s = r.son + a.dingil + a.onCikinti;
        if (!this.t.durulur(a, h.no, s + 1.4, 60) || this.t.yere(a, h.no, s) < 22 || !this.yolBos(a, r.yol)) continue;
        if (m && Math.hypot(y.p.x - m.x, y.p.z - m.z) < 5) continue;
        a.dur = { serit: h.no, s: s + 1.4, vardi: 0, isaret: true };
        this.gelen = { a, yer: y, son: s, sure: 0 };
        return true;
      }
    }
    return false;
  }
  private gelenAdimi(dt: number) {
    const g = this.gelen;
    if (!g) return;
    const { a } = g;
    g.sure += dt;
    const birak = () => {
      a.dur = a.arkaPay = undefined;
      this.gelen = undefined;
    };
    if (!this.t.liste.includes(a) || a.itik || !a.dur || g.sure > 40 || !this.park.yerler.includes(g.yer)) return birak();
    // Arkadaki geri gelecegini anlar: yer birakir
    a.arkaPay = Math.min(7.5, (a.arkaPay ?? 0) + dt * 2.5);
    if (a.dur.vardi < 0.5) return;
    const h = a.hat,
      duz = a.s - g.son;
    if (h.no !== a.dur.serit || duz < 0 || duz > 2) return birak();
    const r = parkYolu(this.arka(g.yer.p, g.yer.yon, a.arka), h, duz);
    if (!r || !this.yolBos(a, r.yol)) return birak();
    a.dur = undefined;
    a.man = { ...r.yol[r.yol.length - 1], sinyal: 2, pay: 0, ilk: yatis(g.yer.p, g.yer.q) };
    this.isler.push({ a, yer: g.yer, yol: r.yol, k: r.yol.length - 1, v: 0, giren: true, bekle: 0.8, serit: h, sure: 0 });
    this.gelen = undefined;
  }
  // --- manevra
  private yuru(i: Is, dt: number, engeller: Engel[], yayalar: YolYayasi[], oyuncu?: { x: number; z: number }) {
    const { a, yol } = i;
    i.sure += dt;
    if (a.itik || !this.t.liste.includes(a)) {
      a.man = a.arkaPay = undefined;
      i.k = -1;
      return;
    }
    if ((i.bekle -= dt) > 0) return;
    const yon = i.giren ? -1 : 1,
      tikali = !this.onuBos(i, yon, engeller, yayalar, oyuncu) || (!i.giren && i.k < 4 && !this.seritBos(i));
    i.dur = tikali ? (i.dur ?? 0) + dt : 0;
    if (i.dur > 14 && i.k > 4 && (i.giren || i.yer)) {
      // Yol acilmiyorsa vazgecer, geldigi yere doner
      i.giren = !i.giren;
      i.iptal = !i.iptal;
      i.dur = 0;
      a.arkaPay = undefined;
      a.man!.sinyal = i.giren ? 2 : 1;
      return;
    }
    i.v = tikali ? 0 : Math.min(HIZ, i.v + 1.1 * dt);
    a.v = i.v;
    a.a = tikali ? -1 : 0;
    i.k += (yon * i.v * dt) / ADIM;
    const k = Math.max(0, Math.min(yol.length - 1, i.k)),
      n = Math.min(yol.length - 2, Math.floor(k)),
      o = k - n,
      [p, q] = [yol[n], yol[n + 1]],
      e = Math.atan2(Math.sin(q.yon - p.yon), Math.cos(q.yon - p.yon));
    a.direksiyon += (Math.max(-0.55, Math.min(0.55, Math.atan((e / ADIM) * a.dingil))) - a.direksiyon) * Math.min(1, dt * 6);
    a.teker = (a.teker + (yon * i.v * dt) / TASITLAR[a.ad].ayar.tekerler[0].r) % (Math.PI * 2);
    Object.assign(a.man!, {
      x: p.x + (q.x - p.x) * o,
      z: p.z + (q.z - p.z) * o,
      yon: p.yon + e * o,
      pay: Math.max(0, 1 - (k * ADIM) / 2.4),
    });
    if (!i.giren && i.k >= yol.length - 1) {
      a.man = undefined;
      a.v = i.v;
      a.direksiyon = 0;
      if (!i.iptal) this.toplam.cikan++;
      a.arkaPay = undefined;
      i.k = -1;
    } else if (i.giren && i.k <= 0) {
      this.t.sil(this.t.liste.indexOf(a));
      this.park.parkEt(i.yer!, a.ad, a.renk, a.no);
      this.yolcular()?.inSurucu(i.yer!.p, i.yer!.q, a.en);
      if (!i.iptal) this.toplam.giren++;
      i.k = -1;
    }
  }
  /** Yolun onundeki bir iki metrede kimse yok. */
  private onuBos(i: Is, yon: number, engeller: Engel[], yayalar: YolYayasi[], oyuncu?: { x: number; z: number }): boolean {
    const { a, yol } = i;
    for (const d of [4, 10, 16]) {
      const n = Math.round(i.k) + yon * d;
      if (n < 0 || n >= yol.length) break;
      const K = this.kutu(a, yol[n]);
      for (const [o, q] of this.t.kutular()) if (o !== a && Math.abs(q.y) < 2.5 && carpar(K, q, 0.15)) return false;
      if (engeller.some((e) => e.kim !== a && carpar(K, e, 0.2))) return false;
      for (const y of oyuncu ? [...yayalar, oyuncu] : yayalar)
        if (Math.hypot(y.x - K.x, y.z - K.z) < 4 && carpar(K, { x: y.x, z: y.z, yon: 0, boy: 0.5, en: 0.5 }, 0.15)) return false;
    }
    return true;
  }
  /** Cikan arac seritte arkadan geleni bekler. */
  private seritBos(i: Is): boolean {
    for (const o of this.t.liste) {
      if (o === i.a || o.man || o.itik) continue;
      const u = this.t.yere(o, i.serit.no, i.a.s);
      if (u > -i.a.boy - 1 && u < i.a.boy + 6 + o.v * 4.5 && (o.v > 0.4 || u < i.a.boy + 2) && i.sure < 45) return false;
    }
    return true;
  }
}
