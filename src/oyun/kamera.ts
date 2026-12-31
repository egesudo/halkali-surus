import * as THREE from "three";
export interface Hedef { konum: THREE.Vector3; donus: THREE.Quaternion; hiz: number }
type Isin = (b: THREE.Vector3, yon: THREE.Vector3, boy: number) => number | null;
/** Tasıta gore: takip uzakligi, bakis yuksekligi ve kaput gorunumunun yeri (y, z). */
export interface KameraAyari { uzak: number; yuk: number; goz: [y: number, z: number] }
const PAY = 0.3, UST = new THREE.Vector3(0, 1, 0);

/** Aracin arkasindan yumusak takip; duvar araya girerse yaklasir. */
export class TakipKamera {
  gorunum = 0; private g: [number, number, number][] = []; private yon = 0; private uzak = 5.7; private y = 0; private aci = 58;
  constructor(private k: THREE.PerspectiveCamera, private isin: Isin, a: KameraAyari) { this.ayarla(a); }
  /** Uzak, yakin ve kaput gorunumleri: uzaklik, yukseklik, bakis yuksekligi. */
  ayarla(a: KameraAyari) { this.g = [[a.uzak - 0.5, a.yuk * 1.3, a.yuk * 0.7], [a.uzak * 1.4, a.yuk * 2.05, a.yuk * 0.67], [-a.goz[1], a.goz[0], a.goz[0] - 0.1]]; }
  degistir() { this.gorunum = (this.gorunum + 1) % this.g.length; this.uzak = Math.abs(this.g[this.gorunum][0]); }
  private yonu(h: Hedef) { const i = new THREE.Vector3(0, 0, 1).applyQuaternion(h.donus); return Math.atan2(i.x, i.z); }
  sifirla(h: Hedef) { this.yon = this.yonu(h); this.y = h.konum.y; this.uzak = Math.abs(this.g[this.gorunum][0]); this.guncelle(h, 0); }
  guncelle(h: Hedef, dt: number) {
    const [u, yuk, bak] = this.g[this.gorunum], hizli = Math.min(1, Math.abs(h.hiz) / 38), yumusa = (s: number) => 1 - Math.exp(-dt * s), hy = this.yonu(h); let f = hy - this.yon; f = Math.atan2(Math.sin(f), Math.cos(f));
    this.yon += f * yumusa(3.2 + hizli * 3.5); this.y += (h.konum.y - this.y) * yumusa(9); this.aci += (56 + 15 * hizli - this.aci) * (dt ? yumusa(2.5) : 1);
    if (this.k.fov !== this.aci) { this.k.fov = this.aci; this.k.updateProjectionMatrix(); }
    if (u < 0) { this.k.position.set(0, yuk, -u).applyQuaternion(h.donus).add(h.konum); this.k.lookAt(new THREE.Vector3(0, bak, 30).applyQuaternion(h.donus).add(h.konum)); return; }
    const goz = new THREE.Vector3(h.konum.x, this.y + bak + 0.35, h.konum.z), geri = new THREE.Vector3(-Math.sin(this.yon) * u, yuk - bak - 0.35, -Math.cos(this.yon) * u), boy = geri.length(); geri.normalize();
    // Goz cevresinden dort isin: kamera koseye de girmesin
    const yan = new THREE.Vector3().crossVectors(UST, geri).normalize(); let en: number = boy; for (const [a, b] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.25]]) { const c = this.isin(goz.clone().addScaledVector(yan, a).addScaledVector(UST, b), geri, boy + PAY); if (c !== null) en = Math.min(en, Math.max(0.6, c - PAY)); }
    this.uzak = en < this.uzak ? en : this.uzak + (en - this.uzak) * yumusa(2.5); this.k.position.copy(goz).addScaledVector(geri, this.uzak);
    this.k.lookAt(h.konum.x + Math.sin(hy) * 2.5, this.y + bak, h.konum.z + Math.cos(hy) * 2.5);
  }
}
