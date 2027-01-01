// Oyuncu yolcu: minibuse ve taksiye el kaldirir, duraktaki otobuse biner, gider, istedigi yerde iner.
import * as THREE from "three";
import { TASITLAR } from "../arac/tasitlar";
import { YAYA_KAMERA, type Hedef, type KameraAyari } from "../kamera";
import { kapiYeri, yolcuTasir } from "../trafik/yolcu";
import type { TrafikAraci } from "../trafik/trafik";
import type { Baglam } from "./baglam";

/** Binilebilecek en uzak kapi, m. */
const KAPI = 3.2,
  /** El kaldirilan aracin seridine en cok uzaklik, m. */ SERIT = 7.5,
  /** Cagrilan arac bu kadar bekler, sn. */ BEKLER = 25;
const AD: Partial<Record<TrafikAraci["ad"], [binis: string, ek: string]>> = {
  otobus: ["Otobüse bin", "Otobüs"],
  minibus: ["Minibüse bin", "Minibüs"],
  taksi: ["Taksiye bin", "Taksi"],
};
export class Yolculuk {
  /** Oyuncunun icinde oldugu arac. */ a?: TrafikAraci;
  private cagri?: { a: TrafikAraci; sure: number };
  private istek = false;
  private gecen = 0;
  private yakinda?: TrafikAraci;
  private gelen?: TrafikAraci;
  private sira = 0;
  private yer = new THREE.Vector3();
  constructor(private b: Baglam) {}
  get icinde() {
    return !!this.a;
  }
  kamera(): KameraAyari | undefined {
    const k = this.a && TASITLAR[this.a.ad];
    // Son gorunum koltuktan disari bakar
    return (
      k && { ...k.kamera, goz: this.a!.ad === "otobus" ? [1.95, 2.3] : this.a!.ad === "minibus" ? [1.72, -0.1] : [1.2, -0.35] }
    );
  }
  hedef(): Hedef | undefined {
    const o = this.a && this.b.trafik?.poz(this.a);
    return o && { konum: o.p, donus: o.q, hiz: this.a!.v };
  }
  private durdu(a: TrafikAraci) {
    return a.v < 0.25 && (a.durak > 0.3 || (a.dur?.vardi ?? 0) > 0.2);
  }
  /** Kapisi acik arac yaninda mi: park etmis tasittan once gelir. */
  get kapida() {
    return !!this.a || !!this.yakinda;
  }
  oneri(): string | undefined {
    const { a } = this;
    if (a)
      return a.v < 0.25 && (this.durdu(a) || a.ad === "taksi")
        ? "İn"
        : this.istek
          ? undefined
          : a.ad === "otobus"
            ? "Durak düğmesine bas"
            : "“Müsait bir yerde” de";
    if (this.yakinda) return AD[this.yakinda.ad]![0];
    if (this.cagri) return;
    return this.gelen && `El kaldır: ${AD[this.gelen.ad]![1]}`;
  }
  /** E: is yapildiysa yazisi, is yoksa undefined. */
  kullan(): string | undefined {
    const { a } = this;
    if (a) {
      if (a.v < 0.25 && (this.durdu(a) || a.ad === "taksi")) return this.in() ? "" : "Kapının önü dolu, biraz bekle";
      if (this.istek) return "";
      this.istek = true;
      this.gecen = 0;
      return a.ad === "otobus" ? "Duracak ışığı yandı, otobüs ilk durakta durur" : "Şoför uygun yerde duracak";
    }
    if (this.yakinda) return this.bin(this.yakinda);
    if (this.gelen && !this.cagri) {
      const g = this.gelen,
        s = this.durmaYeri(g);
      if (s === undefined) return "Geçti, sonrakini bekle";
      g.dur = { serit: s[0], s: s[1], vardi: 0, isaret: true };
      g.tut = true;
      this.cagri = { a: g, sure: 0 };
      this.b.etkilesim.elKaldir();
      return `${AD[g.ad]![1]} seni gördü, duruyor`;
    }
  }
  private bin(a: TrafikAraci): string {
    const { takip, ses } = this.b;
    this.a = a;
    this.cagri = undefined;
    this.istek = false;
    this.gecen = 0;
    a.tut = true;
    ses.kapi();
    if (a.ad === "otobus" || a.ad === "minibus" || a.ad === "taksi") this.b.defter.an(a.ad);
    const h = this.b.rehber.hedef;
    let yazi = a.ad === "otobus" ? "Kartını okuttun, iyi yolculuklar" : "Hoş geldin, buyur geç";
    if (a.ad === "taksi") {
      const v = h && this.seritYeri(h.x, h.z);
      if (v) this.b.trafik!.t.yenidenSec(a, v[0]);
      yazi = v ? `${h!.ad}, hemen gidelim` : "Nereye gidelim? Haritadan bir yer seç";
    }
    if (a.dur && a.ad !== "otobus") a.dur = undefined;
    takip.ayarla(this.kamera()!, TASITLAR[a.ad].olcu);
    takip.sifirla(this.hedef()!);
    return yazi;
  }
  /** Kapinin onunde bos bir yere iner. */
  private in(): boolean {
    const { a } = this,
      { oy, cevre, trafik, takip, ses } = this.b;
    if (!a || !trafik || !oy.yuruyen) return false;
    const k = kapiYeri(trafik.t, a),
      [nx, nz] = [k.dis[0] - k.ic[0], k.dis[1] - k.ic[1]],
      L = Math.hypot(nx, nz);
    // Once kaldirima, yoksa yolun kenarina
    for (const [u, kaldirim] of [
      ...[0.9, 1.4, 1.9, 2.5, 3.2].map((u) => [u, true] as const),
      ...[0.9, 1.4, 2, 2.8, -a.en - 1.1, -a.en - 1.8].map((u) => [u, false] as const),
    ]) {
      const x = k.ic[0] + (nx / L) * u,
        z = k.ic[1] + (nz / L) * u,
        y = cevre.katta(x, z, trafik.t.kutu(a).y ?? 0);
      if (kaldirim && cevre.asfaltta(x, z)) continue;
      if (!oy.bosMu(x, z, y)) continue;
      oy.yuruyen.yerlestir(this.yer.set(x, y + 0.05, z));
      oy.yuruyen.yon = Math.atan2(nx, nz);
      this.ayril();
      ses.kapi();
      takip.sifirla({
        konum: oy.yuruyen.konum,
        donus: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), oy.yuruyen.yon),
        hiz: 0,
        yaya: true,
      });
      return true;
    }
    return false;
  }
  private ayril() {
    const { a } = this;
    if (!a) return;
    a.tut = undefined;
    a.dur = undefined;
    a.varis = undefined;
    this.a = undefined;
    this.istek = false;
    this.b.takip.ayarla(YAYA_KAMERA);
  }
  /** Isinlanma, tasita binme, kaza: yolculuk ve cagri biter. */
  birak() {
    if (this.cagri) {
      this.cagri.a.tut = this.cagri.a.dur = undefined;
      this.cagri = undefined;
    }
    this.ayril();
  }
  /** Noktaya en yakin serit ve yeri. */
  private seritYeri(x: number, z: number, en = 60): [number, number] | undefined {
    const t = this.b.trafik!.t,
      p = { x: 0, y: 0, z: 0 };
    let s: [number, number] | undefined;
    for (const i of t.yakinSeritler(x, z)) {
      const u = t.serit[i].izdus(x, z),
        r = Math.hypot(t.serit[i].yer(u, p).x - x, p.z - z);
      if (r < en) [en, s] = [r, [i, u]];
    }
    return s;
  }
  /** Cagrilan arac oyuncunun onunde, orada durulmazsa biraz ileride durur. */
  private durmaYeri(a: TrafikAraci): [number, number] | undefined {
    const { x, z } = this.b.oy.konum,
      t = this.b.trafik!.t;
    for (const h of [a.hat, ...a.rota]) {
      if (h.tur !== "serit") continue;
      const u = h.izdus(x, z),
        p = h.yer(u, { x: 0, y: 0, z: 0 });
      if (Math.hypot(p.x - x, p.z - z) > SERIT) continue;
      for (let k = a.ad === "taksi" ? 2.2 : 1.6; k < 26; k += 2) if (t.durulur(a, h.no, u + k, 90)) return [h.no, u + k];
    }
  }
  /** Inmek isteyen icin yolun uygun yeri. */
  private uygunYer(a: TrafikAraci) {
    const t = this.b.trafik!.t;
    for (const h of [a.hat, ...a.rota].slice(0, 5)) {
      if (h.tur !== "serit") continue;
      const u0 = a.hat === h ? a.s : 0;
      for (let u = u0 + 10; u < h.boy; u += 3)
        if (t.durulur(a, h.no, u, 90)) return { serit: h.no, s: u, vardi: 0, isaret: true };
    }
  }
  /** Fizik adiminda: yolcu aracla birlikte gider. */
  adim() {
    const o = this.a && this.b.trafik?.poz(this.a);
    if (o) this.b.oy.yuruyen?.yerlestir(this.yer.copy(o.p).setY(o.p.y + 0.5));
  }
  guncelle(dt: number): string | undefined {
    const { oy, trafik } = this.b,
      t = trafik?.t;
    if (!t) return;
    const c = this.cagri;
    if (c) {
      c.sure += dt;
      if (!t.liste.includes(c.a) || c.a.itik || (!c.a.dur && c.sure > 1) || (c.a.dur?.vardi ?? 0) > BEKLER || c.sure > 60) {
        c.a.tut = c.a.dur = undefined;
        this.cagri = undefined;
      }
    }
    const { a } = this;
    if (a) {
      this.gecen += dt;
      if (!t.liste.includes(a) || a.itik) {
        // Kazada herkes iner
        if (!this.in()) this.ayril();
        return "Araç kaza yaptı, indin";
      }
      const h = this.b.rehber.hedef;
      if (a.ad === "taksi" && h && a.varis === undefined) {
        const v = this.seritYeri(h.x, h.z);
        if (v) {
          t.yenidenSec(a, v[0]);
          return `${h.ad}, hemen gidelim`;
        }
      }
      if (a.ad === "taksi" && h && !this.istek && Math.hypot(oy.konum.x - h.x, oy.konum.z - h.z) < 45) {
        this.istek = true;
        return "Geldik, uygun yerde duruyorum";
      }
      // Otobuste durak gelmezse sofor yine de indirir
      if (this.istek && !a.dur && a.durak <= 0 && (a.ad !== "otobus" || this.gecen > 60)) a.dur = this.uygunYer(a);
      if (a.dur && a.dur.vardi > 40) [a.dur, this.istek] = [undefined, false];
      if (a.durak > 0) a.binen = this.istek && a.durak < 20 ? Math.max(1, a.binen ?? 0) : 0;
      return;
    }
    if (this.sira++ % 8) return;
    this.yakinda = this.gelen = undefined;
    const y = oy.yuruyen;
    if (!y || this.b.oturma) return;
    const kat = y.konum.y - this.b.cevre.arazi.oku(y.konum.x, y.konum.z);
    let en = KAPI,
      on = 85;
    for (const q of t.liste) {
      if (!AD[q.ad] || q.itik || q.man || q.siren) continue;
      const K = t.kutu(q),
        u = Math.hypot(K.x - y.konum.x, K.z - y.konum.z);
      if (u > 90 || Math.abs((K.y ?? 0) - kat) > 2.5) continue;
      if (this.durdu(q)) {
        const k = kapiYeri(t, q).dis,
          r = Math.hypot(k[0] - y.konum.x, k[1] - y.konum.z);
        // Cagrilan arac oyuncuyu bekler: birkac adim uzaktan da binilir
        if (r - (q === c?.a ? 1.5 : 0) < en) [en, this.yakinda] = [r, q];
      } else if (!yolcuTasir(q) && q.ad !== "taksi") continue;
      if (q.ad === "otobus" || q.dur || q.v < 1) continue;
      const s = this.durmaYeri(q);
      if (!s) continue;
      const g = t.yere(q, s[0], s[1]);
      if (g < on) [on, this.gelen] = [g, q];
    }
  }
}
