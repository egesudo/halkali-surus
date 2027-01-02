// Agac taci: yaprak obegi resimli yuzler, normalleri tacin disina bakar; isik tek tek yapraklara degil hacme duser.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sabitRastgele } from "../../ortak/geo";
import { matYap } from "./malzeme";
import type { MevsimHali } from "../mevsim";

export interface TacAyari {
  /** Obek yuzunun kenari, m. */ boy: number;
  /** Yaklasik obek sayisi. */ sayi: number;
  /** Dokudaki gozler (2 x 2). */ goz: number[];
  /** Obek yukari uzar ve dik durur (servi): boyunun enine orani. */ dik?: number;
  /** Yesilin koyulugu. */ koyu?: number;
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
    K = new Float32Array(n * 4),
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
    // Servinin surgunu tepede de yukari bakar, yatik yaprak tabagi olusmaz
    const don = r(10) * Math.PI * 2,
      yuz = a.dik ? new THREE.Vector3(dis.x + Math.cos(don) * 0.25, dis.y * 0.1, dis.z + Math.sin(don) * 0.25).normalize() : dis;
    // Yuz disari bakar ama her biri baska egik: hangi yonden bakilsa dolu gorunur
    q.setFromUnitVectors(
      Z,
      v
        .copy(yuz)
        .add(new THREE.Vector3(r(1) - 0.5, r(2) - 0.5, r(3) - 0.5).multiplyScalar(a.dik ? 0.8 : 1.7))
        .normalize(),
    ).multiply(new THREE.Quaternion().setFromAxisAngle(Z, (r(4) - 0.5) * (a.dik ? 0.5 : 2.4)));
    const s = a.boy * (0.78 + r(5) * 0.44),
      g = a.goz[Math.floor(r(6) * a.goz.length)],
      ters = r(7) < 0.5,
      // Icte ve altta golge birikir
      ao = (0.42 + 0.58 * derin ** 1.5) * (0.74 + 0.26 * Math.min(1, Math.max(0, (dis.y + 0.7) / 1.2))),
      ton = r(8),
      // Dik surgunler birbirinin ustunde pul gibi durmasin: her biri baska koyulukta
      golge = a.dik ? 0.66 + 0.5 * r(9) : 1,
      K0 = a.koyu ?? 1;
    [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ].forEach(([x, y], j) => {
      v.set((x * s) / (a.dik ?? 1), y * s, 0).applyQuaternion(q);
      const o = i * 12 + j * 3;
      P.set([k.x + v.x, k.y + v.y, k.z + v.z], o);
      v.multiplyScalar(0.9 / a.boy)
        .add(dis)
        .normalize();
      v.y += 0.25;
      v.normalize();
      N.set([v.x, v.y, v.z], o);
      C.set(
        [ao * (0.94 + ton * 0.14) * K0 * golge, ao * K0 * golge, ao * (1.02 - ton * 0.16) * K0 * golge * (a.dik ? 1.25 : 1)],
        o,
      );
      K[i * 4 + j] = g === 3 ? 1 : 0;
      U.set([((g % 2) + (ters ? 0.5 - x : x + 0.5)) / 2, 1 - (Math.floor(g / 2) + 0.5 - y) / 2], i * 8 + j * 2);
    });
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setAttribute("dokmez", new THREE.BufferAttribute(K, 1));
  g.setIndex(I);
  return g;
}
const SAAT = { value: 0 },
  /** Yaprak payi, sararma, taze yesil, erguvan. */ YAPRAK = { value: new THREE.Vector4(1, 0, 0, 0) },
  /** Obek sirasi ve agacin yeri bellidir: dokulen yaprak hep aynidir, yerinde ince dal kalir. Fistik cami dokmez. */
  DOKUM = `
      { float yb = 0.35;
      #ifdef USE_INSTANCING
        yb = fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
      #endif
        float no = fract(float(gl_VertexID / 4) * 0.61803399), yk = clamp(yMevsim.x + (yb - 0.5) * 0.9 * yMevsim.x * (1.0 - yMevsim.x), 0.0, 1.0);
        vDal = dokmez < 0.5 && no >= yk ? 1.0 : 0.0; if (vDal > 0.5 && fract(no * 37.7) > 0.42) transformed = vec3(0.0, 1.0, 0.0); vDalUv = vec2(fract(uv.x * 1.998 + 0.001), fract(uv.y * 1.998 + 0.001));
        YAPRAK_RENGI }`;
export const yaprakMevsimi = (m: Pick<MevsimHali, "yaprak" | "sararma" | "taze" | "erguvan">) =>
  YAPRAK.value.set(m.yaprak, m.sararma, m.taze, m.erguvan);
/** Yapraksiz dal: kokten uca catallanan ince cizgiler. */
function dalDokusu(): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const N = 512,
    t = document.createElement("canvas"),
    c = t.getContext("2d")!;
  t.width = t.height = N;
  c.lineCap = "round";
  let no = 0;
  const dal = (x: number, y: number, a: number, boy: number, kalin: number) => {
    if (kalin < 1.6) return;
    const r = () => sabitRastgele(no++, 77),
      k = 62 + r() * 30;
    c.strokeStyle = `rgb(${k * 1.06},${k * 0.96},${k * 0.86})`;
    // Her dal biraz kivrilir, boyunca iki yana surgun verir
    const ADIM = 5;
    for (let i = 0; i < ADIM; i++) {
      const x1 = x + (Math.sin(a) * boy) / ADIM,
        y1 = y - (Math.cos(a) * boy) / ADIM;
      c.lineWidth = kalin * (1 - (0.5 * i) / ADIM);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x1, y1);
      c.stroke();
      [x, y] = [x1, y1];
      a += (r() - 0.5) * 0.42;
      if (i > 0 && r() < 0.82) dal(x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), boy * (0.38 + r() * 0.24), kalin * 0.55);
    }
  };
  dal(N * 0.5, N * 0.99, 0, N * 0.86, 13);
  dal(N * 0.48, N * 0.9, -0.62, N * 0.56, 9);
  dal(N * 0.52, N * 0.86, 0.66, N * 0.56, 9);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  d.anisotropy = 4;
  return d;
}
let DAL: { value: THREE.Texture } | undefined;
const dal = () => (DAL ??= { value: dalDokusu() });
const DAL_KOSE = "\nattribute float dokmez;uniform vec4 yMevsim;varying float vDal;varying vec2 vDalUv;",
  DAL_PARCA = "\nuniform sampler2D uDal;varying float vDal;varying vec2 vDalUv;",
  DAL_OKU = "#include <map_fragment>\nif (vDal > 0.5) { diffuseColor = texture2D(uDal, vDalUv); diffuseColor.a *= 1.12; }";
/** Dusen yaprak golgede de gorunmez. */
export function tacGolgesi(doku: THREE.Texture): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: doku,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { yMevsim: YAPRAK, uDal: dal() });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>${DAL_KOSE}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>${DOKUM.replace("YAPRAK_RENGI", "")}`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>${DAL_PARCA}`)
      .replace("#include <map_fragment>", DAL_OKU);
  };
  m.customProgramCacheKey = () => "tac-golge";
  return m;
}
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
    Object.assign(s.uniforms, { yMevsim: YAPRAK, uDal: dal() });
    matYap(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uSaat;varying vec3 vYaprak;${DAL_KOSE}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float f = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23, k = smoothstep(1.2, 4.0, position.y);
        transformed.x += (sin(uSaat * 1.1 + f + position.y * 0.8) * 0.035 + sin(uSaat * 3.1 + position.x * 4.0 + f) * 0.012) * k;
        transformed.z += (sin(uSaat * 0.9 + f * 1.7) * 0.025 + sin(uSaat * 2.7 + position.z * 4.0 + f) * 0.012) * k; }
      #endif
${DOKUM.replace("YAPRAK_RENGI", "vYaprak = vec3(no, yb, dokmez);")}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec4 yMevsim;varying vec3 vYaprak;${DAL_PARCA}`)
      .replace("#include <map_fragment>", DAL_OKU)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;")
      // Uzakta kuculen resim yapraklari eritmesin
      // Kirec gibi acilan yaprak uclarini kisar, yesili koyultur
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\nif (vDal > 0.5) diffuseColor.rgb *= 1.25 / max(vColor.g, 0.35); else { float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(l), diffuseColor.rgb, 1.02)) * vec3(0.95, 1.05, 0.72) / (1.0 + 2.2 * l);
  if (vYaprak.z < 0.5 && vDal < 0.5) { float yl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), h = fract(vYaprak.x * 7.3 + vYaprak.y * 3.1);
    diffuseColor.rgb = mix(diffuseColor.rgb, yl * vec3(1.35, 1.55, 0.35), 0.55 * yMevsim.z);
    vec3 gz = mix(vec3(2.5, 1.45, 0.16), mix(vec3(2.6, 0.95, 0.10), vec3(1.5, 0.72, 0.24), smoothstep(0.4, 0.9, h)), smoothstep(0.15, 0.6, fract(vYaprak.y * 5.7)));
    diffuseColor.rgb = mix(diffuseColor.rgb, yl * gz * 1.15, yMevsim.y * smoothstep(0.0, 0.45, yMevsim.y * 1.3 - h * 0.55));
    if (vYaprak.y > 0.9) diffuseColor.rgb = mix(diffuseColor.rgb, yl * vec3(2.2, 0.95, 1.65), yMevsim.w * step(0.12, h)); } }`,
      )
      .replace(
        "#include <alphatest_fragment>",
        `{ vec2 b = vMapUv * 1024.0; float d = max(dot(dFdx(b), dFdx(b)), dot(dFdy(b), dFdy(b)));
          diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(d)) * (vDal > 0.5 ? 0.11 : 0.22); }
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

/** Servi: kisa govdenin ustunde tepeye incelen sutun tac; 12 m. */
export function serviKur(): { govde: THREE.BufferGeometry; nokta: THREE.Vector3[] } {
  const govde = new THREE.CylinderGeometry(0.05, 0.2, 7, 8, 1, true).translate(0, 3.3, 0),
    uv = govde.attributes.uv,
    nokta: THREE.Vector3[] = [];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 2.4);
  for (let i = 0; i < 1300; i++) {
    const t = (i + 0.5) / 1300,
      a = i * 2.39996,
      // Altta dar, ucte birde en genis, ucu sivri; yuzeyi dalgali
      e = Math.min(1, 0.5 + t * 2) * (1 - t ** 2.6),
      r = 1.28 * e * (0.86 + 0.2 * Math.sin(a * 3 + t * 9)) * (0.72 + 0.28 * sabitRastgele(i, 6));
    nokta.push(new THREE.Vector3(Math.cos(a) * r, 1.35 + t * 10.3, Math.sin(a) * r));
  }
  return { govde, nokta };
}
/** Cali: yere oturan, tepesi basik obek. */
export function caliKur(): THREE.Vector3[] {
  return Array.from({ length: 420 }, (_, i) => {
    const a = i * 2.39996,
      y = 1 - (i + 0.5) / 420,
      r = Math.sqrt(1 - y * y) * (0.72 + 0.3 * Math.sin(a * 2 + 1) * y + 0.16 * sabitRastgele(i, 8));
    return new THREE.Vector3(Math.cos(a) * r, 0.16 + y * 0.95, Math.sin(a) * r * 0.9);
  });
}
