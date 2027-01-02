// Aractan kopan parcalar: her biri kisa sure yasayan bagimsiz govde. Gorunumu aracin kendi modelinden gelir.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { GRUP, type FizikDunya } from "../fizik/dunya";
import type { Hasar, ParcaAdi } from "./hasar";
import type { Kimlik } from "./tasit";
import type { TasitAdi } from "./tasitlar";

export interface KopanParca {
  parca: ParcaAdi;
  tasit: Omit<Kimlik, "hasar"> & { hasar: Hasar };
  /** Aracin kopma anindaki yeri ve donusu. */ konum: THREE.Vector3;
  donus: THREE.Quaternion;
  hiz: THREE.Vector3;
}
const KUTLE: Record<ParcaAdi, number> = {
    onTampon: 22,
    arkaTampon: 22,
    kaput: 26,
    solKapi: 34,
    sagKapi: 34,
    solAyna: 1.5,
    sagAyna: 1.5,
  },
  EN_COK = 6,
  OMUR = 20,
  /** Bu sure icinde yalniz yere carpar: aracin govdesinden disari itilip firlamaz. */ AYRILMA = 0.7;
interface Yasayan {
  o: KopanParca;
  b: RAPIER.RigidBody;
  c: RAPIER.Collider;
  orta: THREE.Vector3;
  yas: number;
}
export class KopanParcalar {
  readonly liste: Yasayan[] = [];
  private M = new THREE.Matrix4();
  private K = new THREE.Matrix4();
  constructor(
    private f: FizikDunya,
    private kutu: (ad: TasitAdi, parca: ParcaAdi) => THREE.Box3 | undefined,
    private arazi: (x: number, z: number) => number = () => 0,
  ) {}
  dogur(o: KopanParca) {
    const k = this.kutu(o.tasit.ad, o.parca);
    if (!k) return;
    const orta = k.getCenter(new THREE.Vector3()),
      b = k.getSize(new THREE.Vector3()).multiplyScalar(0.5),
      yer = orta.clone().applyQuaternion(o.donus).add(o.konum),
      // Parca arac govdesinden disari dogru savrulur
      disa = yer.clone().sub(o.konum).setY(0).normalize(),
      v = o.hiz.clone().addScaledVector(disa, 1.2),
      r = () => (Math.random() - 0.5) * 2,
      govde = this.f.dunya.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(yer.x, yer.y + 0.05, yer.z)
          .setRotation(o.donus)
          .setLinvel(v.x, 1.4 + Math.random(), v.z)
          .setAngvel({ x: r() * 2.5, y: r() * 1.5, z: r() * 2.5 })
          .setAngularDamping(0.5)
          .setLinearDamping(0.12)
          .setCcdEnabled(true),
      ),
      c = this.f.dunya.createCollider(
        RAPIER.ColliderDesc.cuboid(Math.max(0.02, b.x), Math.max(0.02, b.y), Math.max(0.02, b.z))
          .setMass(KUTLE[o.parca])
          .setFriction(0.55)
          .setRestitution(0.2)
          .setCollisionGroups(GRUP.kopan),
        govde,
      );
    this.liste.push({ o, b: govde, c, orta, yas: 0 });
    if (this.liste.length > EN_COK) this.sil(0);
  }
  private sil(i: number) {
    this.f.dunya.removeRigidBody(this.liste[i].b);
    this.liste.splice(i, 1);
  }
  guncelle(dt: number) {
    for (let i = this.liste.length - 1; i >= 0; i--) {
      const q = this.liste[i],
        t = q.b.translation(),
        once = q.yas;
      q.yas += dt;
      if (once < AYRILMA && q.yas >= AYRILMA) q.c.setCollisionGroups(GRUP.tasit);
      if (q.yas > OMUR || t.y < this.arazi(t.x, t.z) - 15) this.sil(i);
    }
  }
  /** Her parca icin aracin koordinatlarindan dunyaya donusum. */
  ciz(f: (d: { ad: TasitAdi; parca: ParcaAdi; renk: THREE.Color; no: number; hasar: Hasar }, M: THREE.Matrix4) => void) {
    for (const { o, b, orta } of this.liste) {
      const t = b.translation(),
        r = b.rotation();
      this.M.makeRotationFromQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w))
        .setPosition(t.x, t.y, t.z)
        .multiply(this.K.makeTranslation(-orta.x, -orta.y, -orta.z));
      f({ ...o.tasit, parca: o.parca }, this.M);
    }
  }
}
