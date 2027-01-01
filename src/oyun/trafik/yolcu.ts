// Duraktaki yasam: duran otobuse ve minibuse yurüyerek binenler, inenler; okul kapisinda ogrenci alan servis.
import * as THREE from "three";
import type { Yaya } from "../yaya/ag";
import { okulCikisi, okulGirisi } from "../yaya/niyet";
import type { Yayalar } from "../yaya/yuruyus";
import type { Trafik } from "./trafik";
import type { TrafikAraci } from "./tur";

/** Kapilar: govdede ileri, m. Ilki binis kapisidir. */
const KAPI: Record<string, number[]> = { otobus: [4.66, 0.86], minibus: [0.39] },
  /** Duraktan bu kadar uzaktaki yaya binmeye gelir. */ CAGRI = 15,
  ARALIK = 1.15;
export const yolcuTasir = (a: TrafikAraci) => a.ad === "otobus" || a.ad === "minibus";
/** Kapinin iki yani: esigin ici ve kaldirima basilan yer. */
export function kapiYeri(t: Trafik, a: TrafikAraci, z = KAPI[a.ad]?.[0] ?? 0.25) {
  const d = t.durus(a),
    s = Math.sin(d.yon),
    c = Math.cos(d.yon),
    yer = (x: number): [number, number] => [d.x + c * x + s * z, d.z - s * x + c * z];
  return { ic: yer(-a.en / 2 + 0.1), dis: yer(-a.en / 2 - 0.55), yon: d.yon };
}
interface Duran {
  inecek: number;
  sira: number;
}
interface Binen {
  y: Yaya;
  a: TrafikAraci;
  sure: number;
}
export class Yolcular {
  private duran = new Map<TrafikAraci, Duran>();
  private binen: Binen[] = [];
  /** Aractaki yayalar: cizilmez, bir durakta iner. */ private icinde: Binen[] = [];
  private servis = new WeakSet<TrafikAraci>();
  private say = 0;
  /** Simdiye kadar binen ve inen; sinama icin. */ readonly toplam = { binen: 0, inen: 0 };
  constructor(
    private t: Trafik,
    private y: Yayalar,
    private kot: (x: number, z: number) => number,
  ) {}
  /** Yaya kapidan girer; girince arac onu tasir. */
  bindir(y: Yaya, a: TrafikAraci, z?: number): boolean {
    const k = kapiYeri(this.t, a, z);
    if (!this.y.kapiya(y, [...k.dis, this.kot(...k.dis)], [...k.ic, this.kot(...k.dis) + 0.3])) return false;
    a.binen = (a.binen ?? 0) + 1;
    this.binen.push({ y, a, sure: 0 });
    return true;
  }
  /** Kapidan kaldirima biri iner; inecek kimse yoksa false. */
  indir(a: TrafikAraci, z?: number, uygun: (y: Yaya) => boolean = () => true): boolean {
    const k = kapiYeri(this.t, a, z),
      i = this.icinde.findIndex((b) => b.a === a && uygun(b.y)),
      y = i >= 0 ? this.icinde[i].y : this.y.liste.find((y) => uygun(y) && this.bosta(y));
    if (!y || !this.y.kapidan(y, [...k.dis, this.kot(...k.dis)], [...k.ic, this.kot(...k.dis) + 0.3])) return false;
    if (i >= 0) this.icinde.splice(i, 1);
    this.toplam.inen++;
    return true;
  }
  /** Surucu kaldirim yanindaki kapidan girer. */
  yurut(y: Yaya, p: THREE.Vector3, q: THREE.Quaternion, en: number): boolean {
    const [dis, ic] = this.yanKapi(p, q, en);
    return this.y.kapiya(y, dis, ic);
  }
  /** Park eden aractan biri iner. */
  inSurucu(p: THREE.Vector3, q: THREE.Quaternion, en: number) {
    const y = this.y.liste.find((y) => y.tur !== "cocuk" && this.bosta(y)),
      [dis, ic] = this.yanKapi(p, q, en);
    if (y) this.y.kapidan(y, dis, ic);
  }
  kaybol(y: Yaya) {
    this.y.uzaga(y);
  }
  private yanKapi(p: THREE.Vector3, q: THREE.Quaternion, en: number): [number, number, number][] {
    return [-en / 2 - 0.5, -en / 2 + 0.2].map((x) => {
      const v = new THREE.Vector3(x, 0, 0.25).applyQuaternion(q).add(p);
      return [v.x, v.z, this.kot(v.x, v.z)];
    });
  }
  /** Goze gorunmeyen, isi olmayan yaya: inen yolcu olabilir. */
  private bosta(y: Yaya) {
    if (y.uyku || y.hal === "dustu" || y.lider !== undefined || y.es !== undefined || this.icinde.some((b) => b.y === y))
      return false;
    if (this.binen.some((b) => b.y === y)) return false;
    return y.iceride
      ? !y.ugrak?.yol && !y.ugrak?.oda && (y.sure ?? 0) > 1
      : Math.hypot(y.x - this.m.x, y.z - this.m.z) > 48 && this.t.gizli(y.x, y.z, Math.hypot(y.x - this.m.x, y.z - this.m.z));
  }
  private m = { x: 0, z: 0 };
  adim(dt: number, m: { x: number; z: number }) {
    this.m = m;
    for (const b of this.binen) {
      b.sure += dt;
      const gitti = b.a.v > 0.6 || !!b.a.itik || !this.t.liste.includes(b.a);
      if (b.y.iceride) {
        this.toplam.binen++;
        b.y.sure = 1e9;
        this.icinde.push({ ...b, sure: 0 });
      } else if (gitti || b.sure > 20 || b.y.hal !== "yuru" || !b.y.ugrak) {
        this.y.vazgec(b.y);
      } else continue;
      b.a.binen = Math.max(0, (b.a.binen ?? 0) - 1);
      b.sure = -1;
    }
    this.binen = this.binen.filter((b) => b.sure >= 0);
    // Inmeyen yolcu bir sure sonra sokagin baska yerinden yeniden cikar
    this.icinde = this.icinde.filter((b) => {
      b.sure += dt;
      if (!b.y.iceride) return false;
      if (b.sure < 45 && this.t.liste.includes(b.a)) return true;
      this.y.uzaga(b.y);
      return false;
    });
    for (const a of this.t.liste) {
      if (!yolcuTasir(a) || a.itik || a.man) continue;
      const durdu = a.v < 0.3 && (a.durak > 0.4 || (a.dur?.vardi ?? 0) > 0.4);
      if (!durdu) {
        this.duran.delete(a);
        continue;
      }
      const u = Math.hypot(this.t.durus(a).x - m.x, this.t.durus(a).z - m.z);
      if (u > 110) continue;
      let d = this.duran.get(a);
      if (!d)
        this.duran.set(a, (d = { inecek: Math.floor((((a.id * 7919) % 97) / 97) * (a.ad === "otobus" ? 4 : 3)), sira: 0.3 }));
      if ((d.sira -= dt) > 0) continue;
      d.sira = ARALIK;
      const okulda = this.servis.has(a);
      if (d.inecek > 0 && a.durak < 16) {
        d.inecek--;
        const k = KAPI[a.ad];
        if (this.indir(a, k[k.length - 1], okulda ? (y) => y.rol === "ogrenci" : undefined)) continue;
      }
      if (a.durak > 16 || (a.dur?.vardi ?? 0) > 16) continue;
      const k = kapiYeri(this.t, a).dis;
      let en = CAGRI,
        s: Yaya | undefined;
      for (const y of this.y.liste) {
        const bekleyen = y.ugrak?.tur === "durak" && y.asama === 2,
          ogrenci = okulda && y.rol === "ogrenci" && !y.ugrak && y.lider === undefined;
        if (y.uyku || y.iceride || (!bekleyen && !ogrenci)) continue;
        const r = Math.hypot(y.x - k[0], y.z - k[1]);
        if (r < en) [en, s] = [r, y];
      }
      if (s) this.bindir(s, a);
      else if (a.dur && !a.binen && !a.tut && a.dur.vardi > 7) {
        a.dur = undefined;
        this.servis.delete(a);
      }
    }
    if (this.say++ % 40 === 0) this.okulServisi();
  }
  /** Giris ve cikis saatinde okulun onunden gecen minibus kapida durur. */
  private okulServisi() {
    const { saat, hafta } = this.y;
    if (saat === undefined || !(okulGirisi(saat, hafta) || okulCikisi(saat, hafta))) return;
    const p = { x: 0, y: 0, z: 0 };
    for (const a of this.t.liste) {
      if (a.ad !== "minibus" || a.dur || a.man || a.tut || a.hat.tur !== "serit" || this.servis.has(a)) continue;
      for (const u of this.y.ag.ugrak ?? []) {
        if (u.cins !== "okul" || u.tur !== "kapi") continue;
        const s = a.hat.izdus(u.x, u.z) + 2;
        a.hat.yer(s, p);
        if (Math.hypot(p.x - u.x, p.z - u.z) > 24 || !this.t.durulur(a, a.hat.no, s)) continue;
        a.dur = { serit: a.hat.no, s, vardi: 0, isaret: true };
        this.servis.add(a);
        break;
      }
    }
  }
}
