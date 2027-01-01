// Carpinca savrulan hafif esya: cop konteyneri ve meyve kasalari. Duragan carpisma silindiri kalkar, yerine gercek govde gelir.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { GRUP, type FizikDunya } from "../fizik/dunya";

export type HafifAd = "konteyner" | "kasa";
export interface HafifEsya {
  ad: HafifAd;
  x: number;
  z: number;
  aci: number;
}
export interface EsyaKaynagi {
  hafifEsya(x: number, z: number, r: number): HafifEsya[];
  /** Esyayi yerinden kaldirir; durdugu kotu dondurur. */ esyaAl(e: HafifEsya): number;
}
const KUTU: Record<HafifAd, { w: number; h: number; d: number; kutle: number; r: number }> = {
    konteyner: { w: 1.44, h: 1.22, d: 1.03, kutle: 55, r: 0.75 },
    kasa: { w: 1.82, h: 0.8, d: 0.42, kutle: 22, r: 0.6 },
  },
  EN_COK = 14,
  EN_AZ_HIZ = 2,
  UZAK = 140;
interface Parca {
  e: HafifEsya;
  b: RAPIER.RigidBody;
}
export class Savrulan {
  readonly grup = new THREE.Group();
  readonly liste: Parca[] = [];
  private mesh = new Map<HafifAd, THREE.InstancedMesh>();
  constructor(
    private f: FizikDunya,
    private kaynak: EsyaKaynagi,
    gorsel?: (ad: HafifAd) => [THREE.BufferGeometry, THREE.Material],
    private arazi: (x: number, z: number) => number = () => 0,
  ) {
    if (gorsel)
      for (const ad of ["konteyner", "kasa"] as const) {
        const o = new THREE.InstancedMesh(...gorsel(ad), EN_COK);
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
        o.count = 0;
        this.mesh.set(ad, o);
        this.grup.add(o);
      }
  }
  /** Fizik adimindan once: aracin onundeki esya serbest kalir. Kac tanesinin savruldugunu dondurur. */
  vur(konum: THREE.Vector3, yon: number, govde: readonly number[], hiz: THREE.Vector3): HafifEsya[] {
    const v = Math.hypot(hiz.x, hiz.z);
    if (v < EN_AZ_HIZ) return [];
    const s = Math.sin(yon),
      c = Math.cos(yon),
      vuran = this.kaynak.hafifEsya(konum.x, konum.z, govde[2] / 2 + 2.5).filter((e) => {
        const dx = e.x - konum.x,
          dz = e.z - konum.z,
          u = dx * s + dz * c - govde[4],
          w = dx * c - dz * s,
          K = KUTU[e.ad];
        return Math.abs(u) < govde[2] / 2 + K.r + v * 0.03 && Math.abs(w) < govde[0] / 2 + K.r && dx * hiz.x + dz * hiz.z > 0;
      });
    for (const e of vuran) {
      const K = KUTU[e.ad],
        y = this.kaynak.esyaAl(e),
        b = this.f.dunya.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(e.x, y + K.h / 2 + 0.01, e.z)
            .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.aci))
            .setAngularDamping(0.6)
            .setLinearDamping(0.15)
            .setCcdEnabled(true),
        );
      this.f.dunya.createCollider(
        RAPIER.ColliderDesc.cuboid(K.w / 2, K.h / 2, K.d / 2)
          .setMass(K.kutle)
          .setFriction(0.5)
          .setRestitution(0.22)
          .setCollisionGroups(GRUP.tasit),
        b,
      );
      this.liste.push({ e, b });
      if (this.liste.length > EN_COK) this.sil(0);
    }
    return vuran;
  }
  /** Yatik ya da donuk duran esyanin yerdeki izi: trafik ve yayalar buna carpmaz. */
  engeller() {
    return this.liste.map(({ e, b }) => {
      const K = KUTU[e.ad],
        t = b.translation(),
        r = b.rotation(),
        h = b.linvel(),
        q = new THREE.Quaternion(r.x, r.y, r.z, r.w),
        eksen = [new THREE.Vector3(K.w / 2, 0, 0), new THREE.Vector3(0, K.h / 2, 0), new THREE.Vector3(0, 0, K.d / 2)].map((v) =>
          v.applyQuaternion(q),
        ),
        u = eksen.reduce((a, v) => (Math.hypot(v.x, v.z) > Math.hypot(a.x, a.z) ? v : a)),
        yon = Math.atan2(u.x, u.z),
        [s, c] = [Math.sin(yon), Math.cos(yon)],
        topla = (f: (v: THREE.Vector3) => number) => eksen.reduce((a, v) => a + Math.abs(f(v)), 0);
      return {
        x: t.x,
        z: t.z,
        y: t.y - topla((v) => v.y),
        yon,
        boy: 2 * topla((v) => v.x * s + v.z * c),
        en: 2 * topla((v) => v.x * c - v.z * s),
        hiz: Math.hypot(h.x, h.z),
      };
    });
  }
  private sil(i: number) {
    this.f.dunya.removeRigidBody(this.liste[i].b);
    this.liste.splice(i, 1);
  }
  ciz(m: { x: number; z: number }) {
    for (let i = this.liste.length - 1; i >= 0; i--) {
      const t = this.liste[i].b.translation();
      if (t.y < this.arazi(t.x, t.z) - 15 || Math.hypot(t.x - m.x, t.z - m.z) > UZAK) this.sil(i);
    }
    const M = new THREE.Matrix4(),
      B = new THREE.Vector3(1, 1, 1);
    for (const [ad, o] of this.mesh) {
      let n = 0;
      for (const p of this.liste) {
        if (p.e.ad !== ad) continue;
        const t = p.b.translation(),
          r = p.b.rotation(),
          q = new THREE.Quaternion(r.x, r.y, r.z, r.w),
          k = new THREE.Vector3(0, -KUTU[ad].h / 2, 0).applyQuaternion(q).add(t as THREE.Vector3);
        o.setMatrixAt(n++, M.compose(k, q, B));
      }
      o.count = n;
      o.visible = n > 0;
      if (n) o.instanceMatrix.needsUpdate = true;
    }
  }
  kapat() {
    this.mesh.forEach((o) => o.dispose());
    this.grup.removeFromParent();
  }
}
