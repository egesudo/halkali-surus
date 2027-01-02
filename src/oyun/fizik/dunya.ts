import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { SINIR } from "../../ortak/geo";

export const ADIM = 1 / 120;
export const GRUP = {
  zemin: 0x0001ffff,
  arac: 0x0002ffff,
  yaya: 0x0004ffff,
  /** Dusen yayanin uzuvlari: birbirine carpmaz. */ bez: 0x0010000b,
  /** Trafikteki ve park etmis tasitlar: teker ve kamera isinlari bunlari gormez. */ tasit: 0x0008ffff,
  /** Yeni kopan parca: yalniz yere ve duvara carpar. */ kopan: 0x00200001,
};
let hazir: Promise<void> | undefined;
export class FizikDunya {
  static hazirla() {
    return (hazir ??= RAPIER.init());
  }
  readonly dunya = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  constructor() {
    this.dunya.timestep = ADIM;
  }
  yuzey(kose: Float32Array, sira: Uint32Array, surtunme = 0.35) {
    return this.dunya.createCollider(
      RAPIER.ColliderDesc.trimesh(kose, sira).setFriction(surtunme).setRestitution(0.05).setCollisionGroups(GRUP.zemin),
    );
  }
  silindir(x: number, y: number, z: number, r: number, h: number) {
    return this.dunya.createCollider(
      RAPIER.ColliderDesc.cylinder(h / 2, r)
        .setTranslation(x, y + h / 2, z)
        .setFriction(0.3)
        .setCollisionGroups(GRUP.zemin),
    );
  }
  kutu(x: number, y: number, z: number, w: number, h: number, d: number) {
    return this.dunya.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setFriction(0.3)
        .setCollisionGroups(GRUP.zemin),
    );
  }
  sil(c: RAPIER.Collider) {
    this.dunya.removeCollider(c, false);
  }
  adim() {
    this.dunya.step();
  }
  /** Zemin, duvar ve direklere isin; carpma uzakligi ve normali. */
  isin(
    b: { x: number; y: number; z: number },
    y: { x: number; y: number; z: number },
    boy: number,
  ): { u: number; n: { x: number; y: number; z: number } } | null {
    const h = this.dunya.castRayAndGetNormal(new RAPIER.Ray(b, y), boy, true, undefined, 0x00010001);
    return h ? { u: h.timeOfImpact, n: h.normal } : null;
  }
  /** Govdeye degen yerler: dunya noktasi, govdeye dogru normal, itki. */
  temaslar(c: RAPIER.Collider): { p: THREE.Vector3; n: THREE.Vector3; guc: number; oteki?: RAPIER.RigidBody }[] {
    const l: ReturnType<FizikDunya["temaslar"]> = [],
      m = new THREE.Vector3().copy(c.translation() as THREE.Vector3);
    this.dunya.contactPairsWith(c, (d) =>
      this.dunya.contactPair(c, d, (t) => {
        const w = t.normal();
        for (let i = 0; i < t.numSolverContacts(); i++) {
          const q = t.solverContactPoint(i);
          if (!q) continue;
          const p = new THREE.Vector3(q.x, q.y, q.z),
            n = new THREE.Vector3(w.x, w.y, w.z);
          if (n.dot(m.clone().sub(p)) < 0) n.negate();
          l.push({ p, n, guc: i < t.numContacts() ? t.contactImpulse(i) : 0, oteki: d.parent() ?? undefined });
        }
      }),
    );
    return l;
  }
  kapat() {
    this.dunya.free();
  }
}
/** Goruntu hizindan bagimsiz sabit adim; oran: son iki adim arasindaki yer. */
export class SabitAdim {
  private birikim = 0;
  get oran() {
    return this.birikim / ADIM;
  }
  ilerle(dt: number, adim: () => void) {
    this.birikim += Math.min(dt, 0.1);
    while (this.birikim >= ADIM - 1e-9) {
      adim();
      this.birikim -= ADIM;
    }
    if (this.birikim < 0) this.birikim = 0;
  }
}

/** Haritanin kenarina gorunmez dort duvar: -30 ile 210 m arasi, arazinin en alcak ve en yuksek yerini asar. */
export function sinirDuvarlari(f: FizikDunya) {
  const { x0, x1, z0, z1, en, boy } = SINIR;
  for (const x of [x0, x1]) f.kutu(x, 90, (z0 + z1) / 2, 2, 240, boy);
  for (const z of [z0, z1]) f.kutu((x0 + x1) / 2, 90, z, en, 240, 2);
}
