import * as THREE from "three";
export interface Hedef {
  konum: THREE.Vector3;
  donus: THREE.Quaternion;
  hiz: number;
  /** Yuruyen oyuncuda kamera yonu serbesttir. */ yaya?: boolean;
}
type Isin = (b: THREE.Vector3, yon: THREE.Vector3, boy: number) => number | null;
/** Tasıta gore: takip uzakligi, bakis yuksekligi ve kaput gorunumunun yeri (y, z). */
export interface KameraAyari {
  uzak: number;
  yuk: number;
  goz: [y: number, z: number];
  /** Surucunun gozu: aracin olculerinde x, y, z. */ ic?: readonly [number, number, number];
}
export const YAYA_KAMERA: KameraAyari = { uzak: 3.9, yuk: 1.75, goz: [1.62, 0.12] };
/** Tasitin dis olculeri: kamera icine girmez. */
type Olcu = { en: number; boy: number; yuk: number };
const PAY = 0.3,
  /** Gorunumler arasi gecis, sn; kamera goze bu kadar yaklasinca bas cizilmez, m. */ GECIS = 0.6,
  BAS = 0.34,
  UST = new THREE.Vector3(0, 1, 0),
  YAN = new THREE.Vector3(1, 0, 0),
  ASAGI = new THREE.Vector3(0, -1, 0);

/** Aracin arkasindan yumusak takip; duvar araya girerse yaklasir. */
export class TakipKamera {
  gorunum = 0;
  private olcu?: Olcu;
  /** Surucunun gozundeki sarsinti, aracin eksenlerinde. */ readonly salla = new THREE.Vector3();
  private ic?: readonly [number, number, number];
  private g: [number, number, number][] = [];
  private q = new THREE.Quaternion();
  private yon = 0;
  private uzak = 5.7;
  private y = 0;
  private aci = 58;
  private sapma = 0;
  private egim = 0;
  /** Yolun egimi: bakis bunun yarisini izler. */ private yokus = 0;
  private elde = 0;
  /** Gorunum degisince onceki bakistan yenisine gecis; p, q: aracin eksenlerinde. */ private gecis = {
    t: 1,
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
  };
  private sonHedef = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  /** Kamera surucunun basinin icinde mi: bas o zaman cizilmez. */ gozde = false;
  /** Surucunun donulen yana kaymis bakisi, radyan. */ viraj = 0;
  constructor(
    private k: THREE.PerspectiveCamera,
    private isin: Isin,
    a: KameraAyari,
    olcu?: Olcu,
  ) {
    this.ayarla(a, olcu);
  }
  /** Uzak, yakin ve kaput gorunumleri: uzaklik, yukseklik, bakis yuksekligi. */
  ayarla(a: KameraAyari, olcu?: Olcu) {
    this.olcu = olcu;
    this.g = [
      [a.uzak - 0.5, a.yuk * 1.3, a.yuk * 0.7],
      [a.uzak * 1.4, a.yuk * 2.05, a.yuk * 0.67],
      [-a.goz[1], a.goz[0], a.goz[0] - 0.1],
    ];
    this.ic = a.ic;
    if (this.gorunum >= this.sayi) this.gorunum = 0;
  }
  /** Fareyle ya da parmakla cevreye bakma; suruste birakinca one doner. */
  bak(dx: number, dy: number) {
    this.sapma -= dx * 0.0052;
    this.egim = Math.max(-0.42, Math.min(0.75, this.egim + dy * 0.0036));
    this.elde = 1.6;
  }
  get bakisYonu() {
    return this.yon + this.sapma;
  }
  private get sayi() {
    return this.g.length + (this.ic ? 1 : 0);
  }
  degistir() {
    const g = this.gecis,
      ters = this.sonHedef.q.clone().invert();
    g.t = 0;
    g.p.copy(this.k.position).sub(this.sonHedef.p).applyQuaternion(ters);
    g.q.copy(ters).multiply(this.k.quaternion);
    this.gorunum = (this.gorunum + 1) % this.sayi;
    this.uzak = Math.abs(this.g[this.gorunum]?.[0] ?? 0);
  }
  private yonu(h: Hedef) {
    const i = new THREE.Vector3(0, 0, 1).applyQuaternion(h.donus);
    return Math.atan2(i.x, i.z);
  }
  private egimi(h: Hedef) {
    return h.yaya ? 0 : Math.max(-0.3, Math.min(0.3, new THREE.Vector3(0, 0, 1).applyQuaternion(h.donus).y));
  }
  sifirla(h: Hedef) {
    this.yon = this.yonu(h);
    this.sapma = 0;
    this.egim = 0;
    this.y = h.konum.y;
    this.yokus = this.egimi(h);
    this.uzak = Math.abs(this.g[this.gorunum]?.[0] ?? 0);
    this.gecis.t = 1;
    this.guncelle(h, 0);
  }
  guncelle(h: Hedef, dt: number) {
    this.yerlestir(h, dt);
    this.sonHedef.p.copy(h.konum);
    this.sonHedef.q.copy(h.donus);
    const g = this.gecis;
    if (g.t < 1) {
      g.t = Math.min(1, g.t + dt / GECIS);
      const e = g.t ** 3 * (g.t * (g.t * 6 - 15) + 10),
        p = g.p.clone().applyQuaternion(h.donus).add(h.konum);
      // Yol hafifce yukseklerden gecer: kamera bagaji ve koltuklari yarip gecmez
      p.y += Math.sin(Math.PI * e) * 0.3;
      this.k.position.lerpVectors(p, this.k.position, e);
      this.k.quaternion.slerpQuaternions(this.q.copy(h.donus).multiply(g.q), this.k.quaternion, e);
    }
    this.gozde =
      !!this.ic &&
      !h.yaya &&
      new THREE.Vector3(...this.ic).applyQuaternion(h.donus).add(h.konum).distanceTo(this.k.position) < BAS;
  }
  private yerlestir(h: Hedef, dt: number) {
    const [u, yuk, bak] = this.g[this.gorunum] ?? [0, 0, 0],
      hizli = Math.min(1, Math.abs(h.hiz) / 38),
      yumusa = (s: number) => 1 - Math.exp(-dt * s),
      hy = this.yonu(h);
    let f = hy - this.yon;
    f = Math.atan2(Math.sin(f), Math.cos(f));
    this.elde -= dt;
    if (h.yaya) {
      this.yon += this.sapma;
      this.sapma = 0;
      if (this.elde <= 0) this.yon += f * yumusa(1.5 * Math.min(1, h.hiz) * Math.max(0, Math.cos(f / 1.25)));
    } else {
      this.yon += f * yumusa(3.2 + hizli * 3.5);
      if (this.elde <= 0 && Math.abs(h.hiz) > 1.5) {
        this.sapma = Math.atan2(Math.sin(this.sapma), Math.cos(this.sapma)) * (1 - yumusa(2.4));
        this.egim *= 1 - yumusa(1.6);
      }
    }
    const Y = this.yon + this.sapma;
    this.y += (h.konum.y - this.y) * yumusa(14);
    this.yokus += (this.egimi(h) - this.yokus) * yumusa(2.5);
    const yar = this.yokus * 0.5 * Math.cos(this.sapma);
    const icten = this.gorunum === this.g.length;
    this.aci += ((icten ? 66 + 6 * hizli : 56 + 15 * hizli) - this.aci) * (dt ? yumusa(2.5) : 1);
    if (this.k.fov !== this.aci) {
      this.k.fov = this.aci;
      this.k.updateProjectionMatrix();
    }
    if (icten) {
      // Gozler aracla birlikte yatar; arkaya omuzun ustunden bakilir
      const [x, y, z] = this.ic!,
        s = Math.max(-2.5, Math.min(2.5, Math.atan2(Math.sin(this.sapma), Math.cos(this.sapma))));
      this.k.position.set(x, y, z).add(this.salla).applyQuaternion(h.donus).add(h.konum);
      this.k.quaternion
        .copy(h.donus)
        .multiply(this.q.setFromAxisAngle(UST, Math.PI + s + this.viraj * Math.max(0, Math.cos(s))))
        .multiply(this.q.setFromAxisAngle(YAN, -0.15 - this.egim));
      return;
    }
    if (u < 0) {
      const Q = h.donus.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UST, this.sapma));
      this.k.position.set(0, yuk, -u).applyQuaternion(h.donus).add(h.konum);
      this.k.lookAt(new THREE.Vector3(0, bak - Math.tan(this.egim) * 30, 30).applyQuaternion(Q).add(h.konum));
      return;
    }
    const goz = new THREE.Vector3(h.konum.x, this.y + bak + 0.35, h.konum.z),
      geri = new THREE.Vector3(
        -Math.sin(Y) * u,
        Math.max(-0.9, yuk - bak - 0.35 + Math.tan(this.egim) * u) - yar * u,
        -Math.cos(Y) * u,
      ),
      boy = geri.length();
    geri.normalize();
    // Goz cevresinden dort isin: kamera koseye de girmesin
    const yan = new THREE.Vector3().crossVectors(UST, geri).normalize();
    let en: number = boy;
    for (const [a, b] of [
      [0, 0],
      [0.35, 0],
      [-0.35, 0],
      [0, 0.25],
    ]) {
      const c = this.isin(goz.clone().addScaledVector(yan, a).addScaledVector(UST, b), geri, boy + PAY);
      if (c !== null) en = Math.min(en, Math.max(0.6, c - PAY));
    }
    this.uzak = en < this.uzak ? en : this.uzak + (en - this.uzak) * yumusa(2.5);
    this.k.position.copy(goz).addScaledVector(geri, this.uzak);
    // Yerden en az 0,6 m
    const alt = this.isin(this.k.position.clone().setY(this.k.position.y + 1), ASAGI, 1.6);
    if (alt !== null) this.k.position.y += 1.6 - alt;
    // Arkasi kapaliyken kamera tasitin icine girecek kadar yaklasir: tavanin ustune cikar, daha ileriye bakar
    const ust = this.ustuneCik(h),
      o = h.yaya ? 0.4 : (2.5 + ust * (2.5 + (this.olcu?.boy ?? 0) / 2)) * Math.max(0, 1 - Math.abs(this.sapma)),
      yy = h.yaya ? Y : hy;
    this.k.lookAt(h.konum.x + Math.sin(yy) * o, this.y + bak + yar * o, h.konum.z + Math.cos(yy) * o);
  }
  /** Govdeye yaklastikca kamerayi tavanin ustune kaldirir; 0 uzakta, 1 govdenin uzerinde. */
  private ustuneCik(h: Hedef): number {
    if (h.yaya || !this.olcu) return 0;
    const { en, boy, yuk } = this.olcu,
      p = this.k.position.clone().sub(h.konum).applyQuaternion(h.donus.clone().invert()),
      pay = Math.max(Math.abs(p.x) - en / 2, Math.abs(p.z) - boy / 2),
      oran = Math.max(0, Math.min(1, 1.25 - pay)),
      kalk = (yuk + 0.7 - p.y) * oran;
    if (kalk <= 0) return 0;
    const tavan = this.isin(this.k.position, UST, kalk + PAY);
    this.k.position.y += tavan === null ? kalk : Math.max(0, tavan - PAY);
    return oran;
  }
}
