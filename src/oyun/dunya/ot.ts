// Cimin uzerindeki ot kumeleri: kameranin cevresinde kayan kare izgara, tek cizim. Kare basina az sayida hucre yenilenir.
import * as THREE from "three";
import { sabitRastgele } from "../../ortak/geo";
import { CIM_GLSL, ekle, matYap } from "./malzeme";

/** Hucre kenari, metre. */
const HUCRE = 2;
/** Bir karede yenilenen en cok hucre. */
const BUTCE = 28;

/** Alti yapraktan bir ot kumesi; yaprak dibi genis, ucu sivri ve disa egik. */
function kume(): THREE.BufferGeometry {
  const P: number[] = [],
    N: number[] = [],
    S: number[] = [],
    K = 6;
  for (let i = 0; i < K; i++) {
    const a = (i / K) * Math.PI * 2 + sabitRastgele(i, 3) * 0.9,
      u = 0.03 + 0.09 * sabitRastgele(i, 4),
      h = 0.6 + 0.4 * sabitRastgele(i, 5),
      e = 0.1 + 0.16 * sabitRastgele(i, 6),
      c = Math.cos(a),
      s = Math.sin(a),
      w = 0.0075,
      o = P.length / 3;
    for (const [y, g, d] of [
      [0, w, 0],
      [h * 0.55, w * 0.8, e * 0.3],
      [h, 0, e],
    ]) {
      P.push(c * (u + d) - s * g, y, s * (u + d) + c * g);
      N.push(c * 0.25, 0.95, s * 0.25);
      if (g) {
        P.push(c * (u + d) + s * g, y, s * (u + d) - c * g);
        N.push(c * 0.25, 0.95, s * 0.25);
      }
    }
    S.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(S);
  return g;
}

export interface OtAyari {
  /** Gorunen yaricap, metre. */ r: number;
  /** Hucre basina kume. */ n: number;
}

export class Otlar {
  readonly mesh: THREE.InstancedMesh;
  private yuva: string[];
  private kenar: number;
  private zaman = { value: 0 };
  private menzil = { value: 1 };
  private bos = new THREE.Matrix4().makeScale(0, 0, 0);
  constructor(
    private a: OtAyari,
    private kot: (x: number, z: number) => number | undefined,
    private hazir: (x: number, z: number) => boolean,
  ) {
    this.kenar = Math.ceil((a.r * 2) / HUCRE);
    this.yuva = new Array<string>(this.kenar * this.kenar).fill("");
    this.menzil.value = a.r;
    const m = new THREE.MeshStandardMaterial({ name: "ot", roughness: 0.8, side: THREE.DoubleSide });
    ekle(
      m,
      "ot",
      "diffuseColor.rgb=cimRengi(vDunya.xz)*mix(.55,1.75,vBoyu)*vec3(1.05,1.,.9);",
      `${CIM_GLSL}\nvarying float vBoyu;`,
      { otZaman: this.zaman, otMenzil: this.menzil },
      `vBoyu=position.y;{vec3 ip=instanceMatrix[3].xyz;float k=1.-smoothstep(otMenzil*.62,otMenzil*.97,distance(ip.xz,cameraPosition.xz));
float e=position.y*position.y*.16;transformed.xz+=e*vec2(sin(otZaman*1.7+ip.x*.35+ip.z*.2),cos(otZaman*1.3+ip.z*.4))+e*.5*sin(otZaman*5.+ip.x*3.);transformed.y*=otMevsim.z;transformed*=k*(1.-.7*smoothstep(.3,.95,otMevsim.w));}`,
      "\nuniform float otZaman;uniform float otMenzil;uniform vec4 otMevsim;varying float vBoyu;",
    );
    m.userData.kar = 0.75;
    // Yapragin arka yuzu de gogu gorur: normal cevrilmez
    const once = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      once.call(m, s, r);
      matYap(s);
      s.fragmentShader = s.fragmentShader.replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal = normalize(vNormal);",
      );
    };
    this.mesh = new THREE.InstancedMesh(kume(), m, this.yuva.length * a.n);
    for (let i = 0; i < this.mesh.count; i++) this.mesh.setMatrixAt(i, this.bos);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.name = "otlar";
  }
  guncelle(dt: number, k: THREE.Vector3, hepsi = false) {
    this.zaman.value = (this.zaman.value + dt) % 1000;
    const K = this.kenar,
      cx = Math.floor(k.x / HUCRE) - (K >> 1),
      cz = Math.floor(k.z / HUCRE) - (K >> 1),
      kat = (v: number) => ((v % K) + K) % K,
      o = new THREE.Object3D();
    let kalan = hepsi ? Infinity : BUTCE;
    for (let i = cx; i < cx + K && kalan; i++)
      for (let j = cz; j < cz + K && kalan; j++) {
        const y = kat(i) * K + kat(j),
          ad = `${i},${j}`;
        if (this.yuva[y] === ad || !this.hazir(i * HUCRE, j * HUCRE)) continue;
        this.yuva[y] = ad;
        kalan--;
        const t = ((i * 73856093) ^ (j * 19349663)) >>> 0;
        for (let q = 0; q < this.a.n; q++) {
          const x = (i + sabitRastgele(t, q * 4)) * HUCRE,
            z = (j + sabitRastgele(t, q * 4 + 1)) * HUCRE,
            h = this.kot(x, z);
          if (h === undefined) this.mesh.setMatrixAt(y * this.a.n + q, this.bos);
          else {
            const b = 0.07 + 0.13 * sabitRastgele(t, q * 4 + 2) ** 2;
            o.position.set(x, h - 0.01, z);
            o.rotation.y = sabitRastgele(t, q * 4 + 3) * 6.283;
            o.scale.set(0.8 + b * 2.2, b, 0.8 + b * 2.2);
            o.updateMatrix();
            this.mesh.setMatrixAt(y * this.a.n + q, o.matrix);
          }
        }
        this.mesh.instanceMatrix.addUpdateRange(y * this.a.n * 16, this.a.n * 16);
        this.mesh.instanceMatrix.needsUpdate = true;
      }
  }
  kapat() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
