// Yayanin ustundeki kucuk esya: telefon, torba, koli, okul cantasi, bere, atki, sapka. Bicimler ortaktir, yeri bedene gore bir kez olculur.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { InsanModeli } from "./insan";

export type UstEsya = "telefon" | "telefonda" | "torba" | "koli" | "canta" | "bere" | "atki" | "sapka";
const boya = (g: THREE.BufferGeometry, r: number) => {
  const c = new THREE.Color(r),
    q = g.index ? g.toNonIndexed() : g;
  q.deleteAttribute("uv");
  q.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3),
  );
  return q;
};
const kutu = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
  boya(new THREE.BoxGeometry(w, h, d).translate(x, y, z), r);
/** Koseleri yuvarlak kutu. */
const yumusak = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) => {
  const g = new THREE.BoxGeometry(w, h, d, 4, 5, 3),
    p = g.attributes.position,
    R = Math.min(w, h, d) * 0.42,
    a = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i);
    b.set(
      THREE.MathUtils.clamp(a.x, R - w / 2, w / 2 - R),
      THREE.MathUtils.clamp(a.y, R - h / 2, h / 2 - R),
      THREE.MathUtils.clamp(a.z, R - d / 2, d / 2 - R),
    );
    a.sub(b).normalize().multiplyScalar(R).add(b);
    p.setXYZ(i, a.x, a.y, a.z);
  }
  g.computeVertexNormals();
  return boya(g.translate(x, y, z), r);
};
const halka = (R: number, r: number, x: number, y: number, z: number, renk: number) =>
  boya(new THREE.TorusGeometry(R, r, 5, 12, Math.PI).translate(x, y, z), renk);
/** Merkez elde ya da sirtta; torba elden asagi sarkar. */
const BICIM: Record<UstEsya, () => THREE.BufferGeometry[]> = {
  telefon: () => [kutu(0.072, 0.15, 0.009, 0, 0.03, 0, 0x17191c), kutu(0.064, 0.136, 0.002, 0, 0.03, 0.0055, 0x9fc4e6)],
  telefonda: () => [kutu(0.072, 0.15, 0.009, 0, 0.02, 0, 0x17191c)],
  torba: () => {
    const g = new THREE.BoxGeometry(0.27, 0.3, 0.13, 3, 4, 2).translate(0, -0.28, 0),
      p = g.attributes.position;
    // Dolu torba altta siser, agizda toplanir
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 0.43) / 0.3,
        k = 1.08 - t * t * 0.45;
      p.setX(i, p.getX(i) * k + Math.sin(i * 2.1) * 0.006);
      p.setZ(i, p.getZ(i) * k + Math.cos(i * 1.7) * 0.006);
    }
    g.computeVertexNormals();
    return [boya(g, 0xe9e7df), halka(0.06, 0.006, 0, -0.14, 0.02, 0xd8d5ca), halka(0.06, 0.006, 0, -0.14, -0.02, 0xd8d5ca)];
  },
  koli: () => [
    kutu(0.42, 0.28, 0.3, 0, 0.1, 0.1, 0xb08a5b),
    kutu(0.425, 0.004, 0.05, 0, 0.241, 0.1, 0xd9c9a0),
    kutu(0.05, 0.1, 0.004, 0, 0.19, 0.252, 0xd9c9a0),
  ],
  canta: () => [
    yumusak(0.29, 0.4, 0.15, 0, 0, -0.09, 0xffffff),
    yumusak(0.22, 0.17, 0.07, 0, -0.08, -0.185, 0xd0d0d0),
    kutu(0.24, 0.012, 0.155, 0, 0.1, -0.092, 0x444444),
    halka(0.035, 0.008, 0, 0.195, -0.06, 0x555555),
  ],
  // Basin ortasina gore: kubbe ve katlanan kenar
  bere: () => [
    boya(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.53).scale(0.107, 0.137, 0.124), 0xffffff),
    boya(new THREE.CylinderGeometry(0.109, 0.111, 0.045, 18, 1, true).scale(1, 1, 1.15).translate(0, 0.004, 0), 0xc4c4c4),
  ],
  atki: () => [
    boya(new THREE.TorusGeometry(0.08, 0.031, 8, 18).rotateX(Math.PI / 2 - 0.28).scale(1.02, 1.1, 1.05), 0xffffff),
    boya(
      new THREE.TorusGeometry(0.086, 0.028, 8, 18)
        .rotateX(Math.PI / 2 - 0.12)
        .scale(1, 1.1, 1.05)
        .translate(0, -0.03, 0.004),
      0xdadada,
    ),
  ],
  sapka: () => [
    boya(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.108, 0.125, 0.124), 0xffffff),
    boya(
      new THREE.CylinderGeometry(0.095, 0.095, 0.008, 16, 1, false, -Math.PI / 2, Math.PI)
        .scale(1, 1, 1.05)
        .rotateX(0.14)
        .translate(0, 0.006, 0.105),
      0xd9d9d9,
    ),
  ],
};
const RENK: Partial<Record<UstEsya, number[]>> = {
  canta: [0x2b4a7d, 0xa23b3b, 0x3f6f4f, 0x2a2b30, 0x6b3f7a],
  bere: [0x2a2c33, 0x6e2b2f, 0x5c5f66, 0x24395c, 0x7a6a4f],
  atki: [0x7c2f33, 0x3d4756, 0x8b7b5c, 0x2c2f36, 0x4a5d46],
  sapka: [0xd8d2c2, 0x2b3a55, 0x8f2f2f, 0x3a3c40],
};
const GEO = new Map<UstEsya, THREE.BufferGeometry>(),
  MT = new Map<number, THREE.Material>();
export function ustEsya(ad: UstEsya, no: number): THREE.Mesh {
  let g = GEO.get(ad);
  if (!g) GEO.set(ad, (g = mergeGeometries(BICIM[ad]())!));
  const renk = RENK[ad]?.[no % RENK[ad].length] ?? 0xffffff;
  let m = MT.get(renk);
  if (!m) MT.set(renk, (m = new THREE.MeshStandardMaterial({ color: renk, vertexColors: true, roughness: 0.82 })));
  const o = new THREE.Mesh(g, m);
  o.name = `yuk-${ad}`;
  o.castShadow = ad !== "telefon" && ad !== "telefonda";
  return o;
}

/** Durustaki bedenin kosula uyan koselerinin kutusu. */
function kose(ic: THREE.Object3D, al: (q: THREE.Vector3) => boolean): THREE.Box3 {
  const k = new THREE.Box3(),
    q = new THREE.Vector3();
  ic.traverse((o) => {
    const s = o as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh) return;
    s.skeleton.update();
    for (let i = 0; i < s.geometry.attributes.position.count; i++)
      if (al(s.getVertexPosition(i, q).applyMatrix4(s.matrixWorld))) k.expandByPoint(q);
  });
  return k;
}
/** Esyanin baglanacagi kemik ve kemige gore yeri; model basina bir kez olculur. */
export interface Baglama {
  kemik: string;
  m: THREE.Matrix4;
}
export function baglama(model: InsanModeli, ad: UstEsya): Baglama {
  const ic = clone(model.sahne),
    kok = new THREE.Group(),
    m = new THREE.AnimationMixer(ic),
    hareket = ad === "telefon" || ad === "telefonda" ? ad : "dur";
  ic.rotation.y = model.don;
  kok.add(ic);
  m.clipAction(model.hareket.get(`${model.cins}_${hareket}`)!).play();
  m.setTime(1);
  kok.updateMatrixWorld(true);
  const yer = (k: string) => ic.getObjectByName(`Bip01_${k}`)!.getWorldPosition(new THREE.Vector3()),
    avuc = (y: string) => {
      const e = yer(`${y}_Hand`);
      return e.addScaledVector(
        e
          .clone()
          .sub(yer(`${y}_Forearm`))
          .normalize(),
        0.08,
      );
    },
    M = new THREE.Matrix4();
  let kemik = "Bip01_R_Hand";
  if (ad === "telefon" || ad === "telefonda") {
    const e = avuc("R"),
      b = yer("Head").add(new THREE.Vector3(0, 0.08, ad === "telefon" ? 0.08 : 0));
    // Ekran yuze doner
    M.lookAt(b, e, new THREE.Vector3(0, 1, ad === "telefon" ? 0.2 : -0.5)).setPosition(e.lerp(b, 0.06));
  } else if (ad === "canta") {
    kemik = "Bip01_Spine2";
    const o = yer("Spine2"),
      n = yer("Neck");
    M.makeScale(1, model.boy / 1.75, 1).setPosition(0, (o.y + n.y) / 2 - 0.06, o.z - 0.06);
  } else if (ad === "bere" || ad === "sapka") {
    kemik = "Bip01_Head";
    const b = yer("Head"),
      bas = kose(ic, (q) => q.y > b.y && Math.hypot(q.x - b.x, q.z - b.z) < 0.17),
      // Sapkanin oturdugu dilim: kas hizasindan tepeye
      d = kose(ic, (q) => q.y > bas.max.y - 0.11 && Math.hypot(q.x - b.x, q.z - b.z) < 0.17),
      o = d.getCenter(new THREE.Vector3()),
      w = d.getSize(new THREE.Vector3());
    M.makeScale((w.x / 2 + 0.007) / 0.107, 0.94, Math.min(1.1, (w.z / 2 + 0.007) / 0.124)).setPosition(
      o.x,
      bas.max.y - 0.112,
      o.z,
    );
  } else if (ad === "atki") {
    kemik = "Bip01_Neck";
    const n = yer("Neck");
    M.setPosition(n.x, n.y + 0.012, n.z + 0.014);
  } else {
    kemik = "Bip01_L_Hand";
    M.setPosition(avuc("L"));
  }
  M.premultiply(ic.getObjectByName(kemik)!.matrixWorld.clone().invert());
  m.uncacheRoot(ic);
  return { kemik, m: M };
}
