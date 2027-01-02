// Tekerin yolda biraktigi iz (yanik lastik, topraktan tasinan camur, toprakta ezik): halka tampon, en eskisinin yerine yenisi yazilir.
import * as THREE from "three";
const ADIM = 0.28;
/** Izin rengi, dogrusal: yanik lastik, asfalta tasinan toprak, toprak ve cimde ezik. */
export const IZ = {
  lastik: [0.012, 0.011, 0.01],
  camur: [0.115, 0.082, 0.05],
  ezik: [0.052, 0.04, 0.024],
} as const;
interface Uc {
  p: THREE.Vector3;
  sol: THREE.Vector3;
  sag: THREE.Vector3;
  a: number;
  /** Bastan beri alinan yol, m: dis deseni bununla surer. */ yol: number;
  renk: readonly [number, number, number];
}
export class LastikIzi {
  readonly mesh: THREE.Mesh;
  private g = new THREE.BufferGeometry();
  private k: THREE.BufferAttribute;
  private c: THREE.BufferAttribute;
  private u: THREE.BufferAttribute;
  private uc: (Uc | undefined)[] = [];
  private i = 0;
  private dolu = 0;
  constructor(private adet = 900) {
    this.k = new THREE.BufferAttribute(new Float32Array(adet * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.BufferAttribute(new Float32Array(adet * 16), 4).setUsage(THREE.DynamicDrawUsage);
    this.u = new THREE.BufferAttribute(new Float32Array(adet * 8), 2).setUsage(THREE.DynamicDrawUsage);
    const n = new Float32Array(adet * 12);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    const s = new Uint16Array(adet * 6);
    for (let i = 0; i < adet; i++)
      s.set(
        [0, 1, 2, 1, 3, 2].map((q) => q + i * 4),
        i * 6,
      );
    this.g.setAttribute("position", this.k);
    this.g.setAttribute("color", this.c);
    this.g.setAttribute("iz", this.u);
    this.g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    this.g.setIndex(new THREE.BufferAttribute(s, 1));
    this.g.setDrawRange(0, 0);
    // Isik alan malzeme: camur gece parlamaz, golgede kararir
    const m = new THREE.MeshStandardMaterial({
      roughness: 1,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -8,
      polygonOffsetUnits: -8,
    });
    // Toprak izinde lastigin disleri okunur; yanik lastik duz bir seride yakindir
    m.onBeforeCompile = (q) => {
      q.vertexShader = q.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 iz;varying vec2 vIz;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIz=iz;");
      q.fragmentShader = q.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vIz;").replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{float c=abs(vIz.x-.5)*2.,f=vIz.y*11.+c*1.4,w=fwidth(f),d=mix(smoothstep(.28-w,.28+w,abs(fract(f)-.5)*2.),.72,smoothstep(.25,.7,w)),t=step(.03,vColor.r);
diffuseColor.a*=mix(1.,(.35+.65*d)*(.6+.4*fract(sin(floor(vIz.y*3.)*12.99)*437.5)),t)*(1.-smoothstep(.82,1.,c));}`,
      );
    };
    this.mesh = new THREE.Mesh(this.g, m);
    this.mesh.receiveShadow = true;
    this.mesh.name = "lastik-izi";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  /** t: teker sirasi; alfa 0 ise iz kesilir. */
  cek(t: number, p: THREE.Vector3, yon: THREE.Vector3, en: number, alfa: number, renk: Uc["renk"] = IZ.lastik) {
    const e = this.uc[t];
    if (alfa <= 0.02) return void (this.uc[t] = undefined);
    const u = e ? e.p.distanceTo(p) : 0;
    if (e && u < ADIM) return;
    const s = new THREE.Vector3(yon.z, 0, -yon.x).normalize().multiplyScalar(en / 2),
      y: Uc = { p: p.clone(), sol: p.clone().add(s), sag: p.clone().sub(s), a: alfa, yol: (e?.yol ?? 0) + u, renk };
    y.sol.y += 0.012;
    y.sag.y += 0.012;
    this.uc[t] = y;
    if (!e || u > 3) return;
    const o = this.i * 4;
    [e.sol, e.sag, y.sol, y.sag].forEach((q, j) => {
      this.k.setXYZ(o + j, q.x, q.y, q.z);
      const w = j < 2 ? e : y;
      this.c.setXYZW(o + j, ...w.renk, w.a);
      this.u.setXY(o + j, j % 2, w.yol);
    });
    this.k.addUpdateRange(o * 3, 12);
    this.c.addUpdateRange(o * 4, 16);
    this.u.addUpdateRange(o * 2, 8);
    this.k.needsUpdate = this.c.needsUpdate = this.u.needsUpdate = true;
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
