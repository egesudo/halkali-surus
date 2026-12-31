// Dusen yaya: govde birkac saniye bez bebek gibi fizige birakilir, sonra toparlanip ayaga kalkar.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { GRUP, type FizikDunya } from "../fizik/dunya";
import type { Insan } from "./insan";

interface Uzuv {
  /** Uzvun surdugu kemik ve bittigi kemik. */ kemik: string;
  son?: string;
  ek: number;
  r: number;
  kutle: number;
  bagli?: number;
  /** Tek eksenli eklemin one arkaya siniri; yoksa kure eklem. */ sinir?: [number, number];
}
const yan = (y: "L" | "R", o: number): Uzuv[] => [
    { kemik: `${y}_UpperArm`, son: `${y}_Forearm`, ek: 0, r: 0.05, kutle: 2.2, bagli: 1 },
    { kemik: `${y}_Forearm`, son: `${y}_Hand`, ek: 0.08, r: 0.045, kutle: 1.6, bagli: o, sinir: [-2.1, 0.12] },
    { kemik: `${y}_Thigh`, son: `${y}_Calf`, ek: 0, r: 0.075, kutle: 8, bagli: 0, sinir: [-1.5, 0.45] },
    { kemik: `${y}_Calf`, son: `${y}_Foot`, ek: 0.08, r: 0.055, kutle: 4.5, bagli: o + 2, sinir: [-0.1, 2.1] },
  ],
  UZUV: Uzuv[] = [
    { kemik: "", son: "Spine1", ek: 0, r: 0.13, kutle: 14 },
    { kemik: "Spine1", son: "Neck", ek: 0, r: 0.14, kutle: 20, bagli: 0, sinir: [-0.3, 0.6] },
    { kemik: "Head", ek: 0.17, r: 0.09, kutle: 4.5, bagli: 1, sinir: [-0.4, 0.5] },
    ...yan("L", 3),
    ...yan("R", 7),
  ],
  EN_AZ = 1.3,
  EN_COK = 3.2,
  KALKIS = 2,
  X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0);
const ad = (k: string) => (k ? `Bip01_${k}` : "Bip01"),
  yumusak = (x: number) => x * x * (3 - 2 * x);
interface Durus {
  q: THREE.Quaternion[];
  kok: THREE.Vector3;
}
export class Dusus {
  bitti = false;
  /** Kalcanin dunyadaki yeri; yayanin haritadaki yeri buna uyar. */ readonly yer = new THREE.Vector3();
  yon = 0;
  private t = 0;
  private govdeler: { b: RAPIER.RigidBody; ofset: THREE.Quaternion }[] = [];
  private kemikler: THREE.Object3D[] = [];
  private dusen?: Durus;
  private comelen?: Durus;
  constructor(
    private f: FizikDunya,
    private insan: Insan,
    /** Ayagin basacagi kot. */ private kot: (x: number, z: number) => number,
  ) {}
  get govdeSayisi() {
    return this.govdeler.length;
  }
  baslat(hiz: THREE.Vector3) {
    const { insan, f } = this,
      kok = insan.grup.quaternion.clone(),
      ters = kok.clone().invert(),
      yer: THREE.Vector3[] = [];
    this.yon = insan.grup.rotation.y;
    insan.grup.updateMatrixWorld(true);
    UZUV.forEach((u, i) => {
      const k = insan.kemik(ad(u.kemik)),
        p = k.getWorldPosition(new THREE.Vector3()),
        q = k.getWorldQuaternion(new THREE.Quaternion()),
        son = u.son ? insan.kemik(ad(u.son)).getWorldPosition(new THREE.Vector3()) : p.clone().addScaledVector(Y, u.ek);
      if (u.son && u.ek) son.addScaledVector(son.clone().sub(p).normalize(), u.ek);
      const e = son.sub(p).applyQuaternion(ters),
        boy = e.length() || 0.1,
        ust = Math.min(1, Math.max(0, p.y - insan.grup.position.y) / 1.5);
      this.kemikler.push(k);
      yer.push(p);
      const b = f.dunya.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(p.x, p.y, p.z)
          .setRotation(kok)
          .setLinvel(hiz.x * (1.05 - 0.25 * ust), hiz.y, hiz.z * (1.05 - 0.25 * ust))
          .setLinearDamping(0.15)
          .setAngularDamping(1.6)
          .setCcdEnabled(i < 3),
      );
      f.dunya.createCollider(
        RAPIER.ColliderDesc.capsule(Math.max(0.01, boy / 2 - u.r * 0.6), u.r)
          .setTranslation(e.x / 2, e.y / 2, e.z / 2)
          .setRotation(new THREE.Quaternion().setFromUnitVectors(Y, e.clone().normalize()))
          .setMass(u.kutle)
          .setFriction(0.75)
          .setRestitution(0.02)
          .setCollisionGroups(GRUP.bez),
        b,
      );
      this.govdeler.push({ b, ofset: ters.clone().multiply(q) });
      if (u.bagli === undefined) return;
      const a = p.clone().sub(yer[u.bagli]).applyQuaternion(ters),
        O = { x: 0, y: 0, z: 0 },
        j = u.sinir ? RAPIER.JointData.revolute(a, O, X) : RAPIER.JointData.spherical(a, O);
      if (u.sinir) {
        j.limitsEnabled = true;
        j.limits = u.sinir;
      }
      f.dunya.createImpulseJoint(j, this.govdeler[u.bagli].b, b, true);
    });
    this.yer.copy(yer[0]);
  }
  /** Her karede: fizikteki govdeyi iskelete yazar, sonra ayaga kaldirir. */
  adim(dt: number) {
    if (this.bitti) return;
    this.t += dt;
    if (this.govdeler.length) {
      this.fizikten();
      const v = this.govdeler[0].b.linvel(),
        dusuk = this.yer.y < this.kot(this.yer.x, this.yer.z) - 3;
      if (dusuk || (this.t > EN_AZ && Math.hypot(v.x, v.y, v.z) < 0.35) || this.t > EN_COK) this.toparlan();
      return;
    }
    const u = Math.min(1, this.t / KALKIS),
      { insan } = this;
    insan.guncelle(dt, 0, 0);
    if (u >= 1) return void (this.bitti = true);
    const s = this.al(),
      [a, b, o] = u < 0.55 ? [this.dusen!, this.comelen!, yumusak(u / 0.55)] : [this.comelen!, s, yumusak((u - 0.55) / 0.45)];
    this.kemikler.forEach((k, i) => k.quaternion.slerpQuaternions(a.q[i], b.q[i], o));
    this.kemikler[0].position.lerpVectors(a.kok, b.kok, o);
  }
  private fizikten() {
    const q = new THREE.Quaternion(),
      w = new THREE.Quaternion();
    this.govdeler.forEach(({ b, ofset }, i) => {
      const k = this.kemikler[i],
        r = b.rotation();
      q.set(r.x, r.y, r.z, r.w).multiply(ofset);
      k.quaternion.copy(k.parent!.getWorldQuaternion(w).invert()).multiply(q);
      if (!i) {
        const t = b.translation();
        this.yer.set(t.x, t.y, t.z);
        k.position.copy(k.parent!.worldToLocal(this.yer.clone()));
      }
      k.updateMatrixWorld(true);
    });
  }
  private al(): Durus {
    return { q: this.kemikler.map((k) => k.quaternion.clone()), kok: this.kemikler[0].position.clone() };
  }
  private toparlan() {
    const { insan, kemikler } = this,
      kalca = kemikler[0],
      wq = kalca.getWorldQuaternion(new THREE.Quaternion()),
      wp = this.yer.clone(),
      bas = kemikler[2].getWorldPosition(new THREE.Vector3()).sub(wp),
      r = this.govdeler[1].b.rotation(),
      gogus = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w));
    this.birak();
    // Sirtustu yatan ayaklarina dogru, yuzustu yatan basina dogru kalkar
    if (Math.hypot(bas.x, bas.z) > 0.2) this.yon = gogus.y > 0 ? Math.atan2(-bas.x, -bas.z) : Math.atan2(bas.x, bas.z);
    insan.grup.position.set(wp.x, this.kot(wp.x, wp.z), wp.z);
    insan.grup.rotation.set(0, this.yon, 0);
    insan.grup.updateMatrixWorld(true);
    kalca.quaternion.copy(kalca.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(wq);
    kalca.position.copy(kalca.parent!.worldToLocal(wp));
    this.dusen = this.al();
    for (let i = 0; i < 30; i++) insan.guncelle(1 / 30, 0, 0);
    this.comelen = this.comel();
    this.dusen.q.forEach((q, i) => kemikler[i].quaternion.copy(q));
    kalca.position.copy(this.dusen.kok);
    this.t = 0;
  }
  /** Ayakta durustan comelmeye: ayaklar yerde kalir. */
  private comel(): Durus {
    const { insan, kemikler } = this,
      eksen = X.clone().applyQuaternion(insan.grup.quaternion),
      ayak = () => Math.min(...["L", "R"].map((y) => insan.kemik(`Bip01_${y}_Foot`).getWorldPosition(new THREE.Vector3()).y)),
      cevir = (k: string, aci: number) => {
        const o = insan.kemik(ad(k)),
          a = o.parent!.getWorldQuaternion(new THREE.Quaternion()),
          d = new THREE.Quaternion().setFromAxisAngle(eksen, (aci * Math.PI) / 180);
        o.quaternion.premultiply(a.clone().invert().multiply(d).multiply(a));
        o.updateMatrixWorld(true);
      };
    insan.grup.updateMatrixWorld(true);
    const y0 = ayak();
    cevir("Spine1", 38);
    cevir("Head", -22);
    for (const [y, s] of [
      ["L", 1],
      ["R", 0],
    ] as const) {
      cevir(`${y}_Thigh`, -98 + s * 14);
      cevir(`${y}_Calf`, 128 - s * 8);
      cevir(`${y}_UpperArm`, -34);
      cevir(`${y}_Forearm`, -40);
    }
    const kok = kemikler[0],
      p = kok.getWorldPosition(new THREE.Vector3());
    p.y -= ayak() - y0;
    kok.position.copy(kok.parent!.worldToLocal(p));
    return this.al();
  }
  private birak() {
    for (const { b } of this.govdeler) this.f.dunya.removeRigidBody(b);
    this.govdeler.length = 0;
  }
  kapat() {
    this.birak();
    this.bitti = true;
  }
}
