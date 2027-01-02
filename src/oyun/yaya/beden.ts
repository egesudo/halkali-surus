// Govdenin canliligi: hizlanirken one, frenlerken geriye, donerken ice yatar; bas bakilan yere doner.
// Hareket kliplerinin ustune eklenir ve her kare geri alinir; yalniz yakindaki kisilere uygulanir.
import * as THREE from "three";
import { dondur } from "./ik";

const sinirla = (v: number, e: number) => Math.max(-e, Math.min(e, v)),
  aci = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  UST = new THREE.Vector3(0, 1, 0),
  yan = new THREE.Vector3(),
  ileri = new THREE.Vector3(),
  v = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  r = new THREE.Quaternion();
/** Basin govdeye gore en cok donusu ve egilisi, radyan. */
export const BAS_DONUS = 1.15,
  BAS_EGIM = 0.42;
/** Bundan arkada kalana donup bakilmaz. */
const ARKA = 1.9;

/** Sonumlu yay: hedefe yumusakca varir, biraz asip oturur. */
class Yay {
  x = 0;
  private h = 0;
  constructor(
    private w: number,
    private z: number,
  ) {}
  guncelle(dt: number, hedef: number) {
    for (let k = Math.min(dt, 0.1); k > 1e-6; k -= 1 / 120) {
      const s = Math.min(k, 1 / 120);
      this.h += (this.w * this.w * (hedef - this.x) - 2 * this.z * this.w * this.h) * s;
      this.x += this.h * s;
    }
    return this.x;
  }
}
export class Beden {
  /** One egilme, ice yatma, basin donusu ve egimi, radyan. */
  readonly one = new Yay(8, 0.5);
  readonly yat = new Yay(7, 0.8);
  readonly don = new Yay(8, 0.95);
  readonly egim = new Yay(8, 0.95);
  private hiz = 0;
  private yon = NaN;
  private y = 0;
  private ivme = 0;
  private donme = 0;
  private yokus = 0;
  private eski: { k: THREE.Object3D; q: THREE.Quaternion }[];
  private uygulandi = false;
  constructor(private kemik: (ad: string) => THREE.Object3D) {
    this.eski = ["Spine", "Spine2", "Neck", "Head"].map((ad) => ({ k: kemik(`Bip01_${ad}`), q: new THREE.Quaternion() }));
  }
  /** Hareketten once: eklenen donusler kaldirilir; mikser degismeyen kemigi yeniden yazmaz. */
  geriAl() {
    if (!this.uygulandi) return;
    for (const e of this.eski) e.k.quaternion.copy(e.q);
    this.uygulandi = false;
  }
  /** grup yerine konduktan ve hareket uygulandiktan sonra; hiz m/s, bak dunyada bakilan nokta. */
  guncelle(dt: number, grup: THREE.Object3D, hiz: number, bak?: THREE.Vector3) {
    const yon = grup.rotation.y,
      dy = grup.position.y - this.y,
      dyon = aci(yon - this.yon);
    // Isinlanan ya da yeni gorunen kiside gecmis hiz sayilmaz
    if (dt > 0 && Math.abs(dyon) < 0.6 && Math.abs(dy) < 0.5) {
      const f = 1 - Math.exp(-dt * 10);
      this.ivme += (sinirla((hiz - this.hiz) / dt, 8) - this.ivme) * f;
      this.donme += (sinirla(dyon / dt, 6) - this.donme) * f;
      this.yokus += ((hiz > 0.3 ? sinirla(dy / (hiz * dt), 0.4) : 0) - this.yokus) * (1 - Math.exp(-dt * 3));
    } else if (dt > 0) this.ivme = this.donme = this.yokus = 0;
    if (dt > 0) [this.hiz, this.yon, this.y] = [hiz, yon, grup.position.y];
    const one = this.one.guncelle(dt, sinirla(this.ivme * 0.045, 0.16) + this.yokus * 0.35),
      // Saga donen saga yatar: savrulmayi agirligiyla karsilar
      yat = this.yat.guncelle(dt, sinirla((hiz * this.donme) / 9.81, 0.17));
    let don = sinirla(this.donme * 0.16, 0.5),
      egim = 0;
    grup.updateWorldMatrix(true, true);
    if (bak) {
      v.copy(bak).sub(this.kemik("Bip01_Head").getWorldPosition(ileri));
      const a = aci(Math.atan2(v.x, v.z) - yon);
      if (Math.abs(a) < ARKA) {
        don = sinirla(a, BAS_DONUS);
        egim = sinirla(-Math.atan2(v.y, Math.hypot(v.x, v.z)), BAS_EGIM);
      }
    }
    don = this.don.guncelle(dt, don);
    egim = this.egim.guncelle(dt, egim);
    if (Math.abs(one) + Math.abs(yat) + Math.abs(don) + Math.abs(egim) < 0.004) return;
    for (const e of this.eski) e.q.copy(e.k.quaternion);
    this.uygulandi = true;
    yan.set(Math.cos(yon), 0, -Math.sin(yon));
    ileri.set(Math.sin(yon), 0, Math.cos(yon));
    const [bel, gogus, boyun, bas] = this.eski.map((e) => e.k),
      // Bas dik kalir: govdenin yatmasini geri alir
      cevir = (k: THREE.Object3D, d: number, e: number, y: number) => {
        q.setFromAxisAngle(UST, d).multiply(r.setFromAxisAngle(yan, e)).multiply(r.setFromAxisAngle(ileri, y));
        dondur(k, q);
      };
    cevir(bel, don * 0.08, one, -yat);
    cevir(gogus, don * 0.17, 0, 0);
    cevir(boyun, don * 0.33, egim * 0.4 - one * 0.5, yat * 0.5);
    cevir(bas, don * 0.42, egim * 0.6 - one * 0.3, yat * 0.35);
  }
}
