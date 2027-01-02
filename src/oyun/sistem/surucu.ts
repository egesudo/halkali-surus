// Oyuncunun aracinda oturan kisi: aracin hali surucunun iskeletine, direksiyonun donusu cizime gecer.
import * as THREE from "three";
import type { Arac } from "../fizik/arac";
import { SurucuIk, type Kokpit, type SurusHali } from "../arac/surucu";
import { Kadran } from "../arac/kadran";
import { TASITLAR } from "../arac/tasitlar";
import { OTURAN_KALCA } from "../yaya/insan";
import type { Baglam } from "./baglam";

/** Iceriden gorunumun takip kamerasindaki sirasi. */
export const ICERIDEN = 3;
const BIR = new THREE.Vector3(1, 1, 1),
  HIC = new THREE.Vector3(1e-3, 1e-3, 1e-3);
export class SurucuSistemi {
  private ik?: SurucuIk;
  private arac?: Arac;
  private kadran?: Kadran;
  private M = new THREE.Matrix4();
  private S = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private once = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private hal: SurusHali = { aci: 0, gaz: 0, fren: 0, vites: 1, elle: false, ivme: new THREE.Vector3() };
  constructor(private b: Baglam) {
    b.kapatilacak.push(
      b.olaylar.dinle("carpma", ({ guc }) => this.ik?.carp(guc)),
      () => this.kadran?.kapat(),
    );
  }
  /** Kisi su an oyuncunun aracinda mi: kaynasmis surucu ve direksiyon o zaman cizilmez. */
  get oturuyor() {
    return !!this.ik && this.arac === this.b.oy.arac;
  }
  private bin(a: Arac, k: Kokpit) {
    const kisi = this.b.kisi!;
    this.arac = a;
    this.otur(a, k.kalca[1]);
    // Yuruyusten oturusa gecis arabanin icinde gorunmesin
    kisi.tut = undefined;
    kisi.guncelle(3, 0, 0, 0, "otur");
    this.ik = new SurucuIk(kisi, k);
    this.once.copy(this.hizi(a));
  }
  private in() {
    if (!this.ik) return;
    if (this.kadran) this.kadran.grup.visible = false;
    this.ik = this.arac = undefined;
    const { kisi } = this.b;
    if (!kisi) return;
    kisi.kemik("Bip01_Head").scale.copy(BIR);
    kisi.grup.rotation.set(0, 0, 0);
    // Ayaga kalkis da disarida gorunmesin
    kisi.guncelle(3, 0, 0);
  }
  private hizi = (a: Arac) => {
    const h = a.govde.linvel();
    return this.v.set(h.x, h.y, h.z);
  };
  private otur(a: Arac, y: number) {
    const { kisi, saat } = this.b,
      k = TASITLAR[this.b.oy.kimlik.ad].kokpit!;
    this.M.compose(a.araKonum(saat.oran), this.q.copy(a.araDonus(saat.oran)), BIR);
    kisi!.grup.quaternion.copy(this.q);
    kisi!.grup.position.set(k.kalca[0], y - OTURAN_KALCA, k.kalca[2]).applyMatrix4(this.M);
  }
  guncelle(dt: number) {
    const { oy, kisi, takip } = this.b,
      a = oy.arac,
      k = a && TASITLAR[oy.kimlik.ad].kokpit;
    if (!kisi || !a || !k) return this.in();
    if (this.arac !== a) this.bin(a, k);
    const ik = this.ik!,
      { hal } = this;
    this.otur(a, k.kalca[1] + ik.sarsinti);
    kisi.grup.visible = true;
    const icten = takip.gorunum === ICERIDEN;
    kisi.guncelle(dt, 0, 0, 0, "otur");
    if (dt > 0) {
      const h = this.hizi(a);
      // Isinlanma ivme sayilmaz
      hal.ivme.copy(h).sub(this.once).divideScalar(dt);
      this.once.copy(h);
      if (hal.ivme.lengthSq() > 150 * 150) hal.ivme.set(0, 0, 0);
      hal.ivme.applyQuaternion(this.q.invert());
    }
    hal.aci = a.direksiyon;
    hal.gaz = a.pedal.gaz;
    hal.fren = a.pedal.fren;
    hal.vites = a.vites === "R" ? 0 : a.motor.vites;
    hal.elle = a.motor.elle;
    ik.guncelle(dt, hal, this.M);
    // Iceriden bakarken kamera basin icindedir
    kisi.kemik("Bip01_Head").scale.copy(icten ? HIC : BIR);
    takip.salla.set(0, ik.sarsinti, 0);
    if (!this.kadran && icten && k.kadran) this.b.s.add((this.kadran = new Kadran()).grup);
    if (this.kadran) {
      this.kadran.grup.visible = icten && !!k.kadran;
      if (k.kadran) this.kadran.guncelle(k.kadran, this.M, Math.abs(a.hizKmh), this.b.gun.lamba);
    }
  }
  /** Donen direksiyonun cizimi: aracin olculerinden dunyaya. */
  direksiyon(): THREE.Matrix4 | undefined {
    return this.oturuyor ? this.ik!.simitMatrisi(this.S).premultiply(this.M) : undefined;
  }
}
