// Kayan tekerin yolda biraktigi iz: halka tampon, en eskisinin yerine yenisi yazilir.
import * as THREE from "three";
const ADIM = 0.28;
interface Uc {
  p: THREE.Vector3;
  sol: THREE.Vector3;
  sag: THREE.Vector3;
  a: number;
}
export class LastikIzi {
  readonly mesh: THREE.Mesh;
  private g = new THREE.BufferGeometry();
  private k: THREE.BufferAttribute;
  private c: THREE.BufferAttribute;
  private uc: (Uc | undefined)[] = [];
  private i = 0;
  private dolu = 0;
  constructor(private adet = 900) {
    this.k = new THREE.BufferAttribute(new Float32Array(adet * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.BufferAttribute(new Float32Array(adet * 16), 4).setUsage(THREE.DynamicDrawUsage);
    const s = new Uint16Array(adet * 6);
    for (let i = 0; i < adet; i++)
      s.set(
        [0, 1, 2, 1, 3, 2].map((q) => q + i * 4),
        i * 6,
      );
    this.g.setAttribute("position", this.k);
    this.g.setAttribute("color", this.c);
    this.g.setIndex(new THREE.BufferAttribute(s, 1));
    this.g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(
      this.g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -8,
        polygonOffsetUnits: -8,
      }),
    );
    this.mesh.name = "lastik-izi";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  /** t: teker sirasi; alfa 0 ise iz kesilir. */
  cek(t: number, p: THREE.Vector3, yon: THREE.Vector3, en: number, alfa: number) {
    const e = this.uc[t];
    if (alfa <= 0.02) return void (this.uc[t] = undefined);
    const u = e ? e.p.distanceTo(p) : 0;
    if (e && u < ADIM) return;
    const s = new THREE.Vector3(yon.z, 0, -yon.x).normalize().multiplyScalar(en / 2),
      y: Uc = { p: p.clone(), sol: p.clone().add(s), sag: p.clone().sub(s), a: alfa };
    y.sol.y += 0.012;
    y.sag.y += 0.012;
    this.uc[t] = y;
    if (!e || u > 3) return;
    const o = this.i * 4;
    [e.sol, e.sag, y.sol, y.sag].forEach((q, j) => {
      this.k.setXYZ(o + j, q.x, q.y, q.z);
      this.c.setXYZW(o + j, 0.012, 0.011, 0.01, j < 2 ? e.a : y.a);
    });
    this.k.addUpdateRange(o * 3, 12);
    this.c.addUpdateRange(o * 4, 16);
    this.k.needsUpdate = this.c.needsUpdate = true;
    this.i = (this.i + 1) % this.adet;
    this.dolu = Math.min(this.adet, this.dolu + 1);
    this.g.setDrawRange(0, this.dolu * 6);
  }
  kapat() {
    this.g.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.removeFromParent();
  }
}
