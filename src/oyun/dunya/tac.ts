// Agac taci: yaprak obegi resimli yuzler, normalleri tacin disina bakar; isik tek tek yapraklara degil hacme duser.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sabitRastgele } from "../../ortak/geo";
import { matYap } from "./malzeme";

export interface TacAyari {
  /** Obek yuzunun kenari, m. */ boy: number;
  /** Yaklasik obek sayisi. */ sayi: number;
  /** Dokudaki gozler (2 x 2). */ goz: number[];
}
/** Noktalardan birbirine en uzak n tanesini secer: tac her yerinde esit dolar. */
export function seyrekSec(p: THREE.Vector3[], n: number): THREE.Vector3[] {
  if (p.length <= n) return p.slice();
  const u = new Float32Array(p.length).fill(Infinity),
    s: THREE.Vector3[] = [];
  let i = 0;
  while (s.length < n) {
    s.push(p[i]);
    let en = -1;
    p.forEach((q, j) => {
      u[j] = Math.min(u[j], q.distanceToSquared(p[i]));
      if (u[j] > en) en = u[j];
    });
    i = u.indexOf(en);
  }
  return s;
}
export function tacGeo(noktalar: THREE.Vector3[], a: TacAyari): THREE.BufferGeometry {
  const l = seyrekSec(noktalar, a.sayi),
    kutu = new THREE.Box3().setFromPoints(l),
    m = kutu.getCenter(new THREE.Vector3()),
    b = kutu.getSize(new THREE.Vector3()).multiplyScalar(0.5),
    n = l.length,
    P = new Float32Array(n * 12),
    N = new Float32Array(n * 12),
    U = new Float32Array(n * 8),
    C = new Float32Array(n * 12),
    I: number[] = [],
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    dis = new THREE.Vector3(),
    Z = new THREE.Vector3(0, 0, 1);
  m.y -= b.y * 0.25;
  l.forEach((k, i) => {
    const r = (t: number) => sabitRastgele(i * 13 + 7, t);
    dis.set((k.x - m.x) / b.x, (k.y - m.y) / b.y, (k.z - m.z) / b.z);
    const derin = Math.min(1, dis.length());
    if (dis.lengthSq() < 1e-4) dis.set(0, 1, 0);
    dis.normalize();
    // Yuz disari bakar ama her biri baska egik: hangi yonden bakilsa dolu gorunur
    q.setFromUnitVectors(
      Z,
      v
        .copy(dis)
        .add(new THREE.Vector3(r(1) - 0.5, r(2) - 0.5, r(3) - 0.5).multiplyScalar(1.7))
        .normalize(),
    ).multiply(new THREE.Quaternion().setFromAxisAngle(Z, (r(4) - 0.5) * 2.4));
    const s = a.boy * (0.78 + r(5) * 0.44),
      g = a.goz[Math.floor(r(6) * a.goz.length)],
      ters = r(7) < 0.5,
      // Icte ve altta golge birikir
      ao = (0.42 + 0.58 * derin ** 1.5) * (0.74 + 0.26 * Math.min(1, Math.max(0, (dis.y + 0.7) / 1.2))),
      ton = r(8);
    [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ].forEach(([x, y], j) => {
      v.set(x * s, y * s, 0).applyQuaternion(q);
      const o = i * 12 + j * 3;
      P.set([k.x + v.x, k.y + v.y, k.z + v.z], o);
      v.multiplyScalar(0.9 / a.boy)
        .add(dis)
        .normalize();
      v.y += 0.25;
      v.normalize();
      N.set([v.x, v.y, v.z], o);
      C.set([ao * (0.94 + ton * 0.14), ao, ao * (1.02 - ton * 0.16)], o);
      U.set([((g % 2) + (ters ? 0.5 - x : x + 0.5)) / 2, 1 - (Math.floor(g / 2) + 0.5 - y) / 2], i * 8 + j * 2);
    });
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
const SAAT = { value: 0 };
/** Iki yuzu de ayni normalle isiklanan, hafifce sallanan yaprak malzemesi. */
export function tacMalzemesi(doku: THREE.Texture): THREE.MeshStandardMaterial {
  const mt = new THREE.MeshStandardMaterial({
    map: doku,
    vertexColors: true,
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0,
  });
  mt.onBeforeCompile = (s) => {
    s.uniforms.uSaat = SAAT;
    matYap(s);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uSaat;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float f = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23, k = smoothstep(1.2, 4.0, position.y);
        transformed.x += (sin(uSaat * 1.1 + f + position.y * 0.8) * 0.035 + sin(uSaat * 3.1 + position.x * 4.0 + f) * 0.012) * k;
        transformed.z += (sin(uSaat * 0.9 + f * 1.7) * 0.025 + sin(uSaat * 2.7 + position.z * 4.0 + f) * 0.012) * k; }
      #endif`,
    );
    s.fragmentShader = s.fragmentShader
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;")
      // Uzakta kuculen resim yapraklari eritmesin
      // Kirec gibi acilan yaprak uclarini kisar, yesili koyultur
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(l), diffuseColor.rgb, 1.02)) * vec3(0.95, 1.05, 0.72) / (1.0 + 2.2 * l); }",
      )
      .replace(
        "#include <alphatest_fragment>",
        `{ vec2 b = vMapUv * 1024.0; float d = max(dot(dFdx(b), dFdx(b)), dot(dFdy(b), dFdy(b)));
          diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(d)) * 0.22; }
        #include <alphatest_fragment>`,
      );
  };
  mt.customProgramCacheKey = () => "tac";
  return mt;
}
export const tacSaati = () => {
  SAAT.value = (performance.now() / 1000) % 3600;
};
/** Fistik cami: egri govde, tepede acilan dallar ve semsiye tac. */
export function camKur(): { govde: THREE.BufferGeometry; nokta: THREE.Vector3[] } {
  const g: THREE.BufferGeometry[] = [],
    cubuk = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, n: number) => {
      const L = a.distanceTo(b),
        s = new THREE.CylinderGeometry(r1, r0, L, n, 1, true).translate(0, L / 2, 0),
        uv = s.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * L * 0.35);
      s.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
      ).translate(a.x, a.y, a.z);
      g.push(s);
    },
    n = [
      [0, -0.2, 0, 0.19],
      [0.05, 1.3, 0.02, 0.165],
      [0.16, 2.7, -0.05, 0.145],
      [0.12, 3.9, -0.02, 0.125],
      [0.02, 4.7, 0.05, 0.1],
    ].map(([x, y, z, r]) => ({ p: new THREE.Vector3(x, y, z), r }));
  for (let i = 1; i < n.length; i++) cubuk(n[i - 1].p, n[i].p, n[i - 1].r, n[i].r, 9);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 1 + sabitRastgele(i, 3) * 0.7,
      b = n[i % 2 ? 3 : 4].p;
    cubuk(b, new THREE.Vector3(b.x + Math.cos(a) * r, 5 + sabitRastgele(i, 4) * 0.45, b.z + Math.sin(a) * r), 0.06, 0.025, 5);
  }
  const nokta: THREE.Vector3[] = [];
  for (let i = 0; i < 900; i++) {
    const a = i * 2.39996,
      r = Math.sqrt((i + 0.5) / 900) * 2.35,
      ust = 0.95 * Math.sqrt(Math.max(0, 1 - (r / 2.5) ** 2)),
      y = 4.95 + sabitRastgele(i, 5) ** 0.6 * ust - 0.12 * r;
    nokta.push(new THREE.Vector3(0.05 + Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return { govde: mergeGeometries(g)!, nokta };
}
