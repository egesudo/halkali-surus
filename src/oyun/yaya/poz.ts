// Yurumeyen insanlar: iskelet bir kez poza sokulur, kose kose pisirilir, sonra ornek olarak ucuza cizilir.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { InsanModeli } from "./insan";

export type PozAdi = "otur" | "cay" | "satici" | "bakan" | "koli" | "torba" | "el";
/** Oyuncunun durusu: kemiklerin yerel donusu, sag elin ve govdenin yeri. */
export interface Durus {
  q: Map<string, THREE.Quaternion>;
  /** Sag avuc, grup uzayinda. */ el: THREE.Vector3;
  /** Govdenin kaldirilacagi pay, m; oturma yuksekligi OTURMA iken. */ y: number;
}
export interface PozParcasi {
  geo: THREE.BufferGeometry;
  mt: THREE.Material;
  govde: boolean;
}
/** Pozdaki oturma yuksekligi, m. */
export const OTURMA = 0.46;
/** Oturanin kalcasi bu yukseklige gelir, metre. */
const KALCA = 0.56,
  X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1);

/** Iskeleti poza sokar; degen: donen kemiklerin adi. */
function pozla(model: InsanModeli, poz: PozAdi, an: number) {
  const ic = clone(model.sahne),
    kok = new THREE.Group(),
    m = new THREE.AnimationMixer(ic),
    degen = new Set<THREE.Object3D>();
  ic.rotation.y = model.don;
  kok.add(ic);
  m.clipAction(model.hareket.get(`${model.cins}_dur`)!).play();
  m.setTime(an);
  kok.updateMatrixWorld(true);
  const cevir = (ad: string, eksen: THREE.Vector3, aci: number) => {
    const k = ic.getObjectByName(`Bip01_${ad}`);
    if (!k) return;
    const a = k.parent!.getWorldQuaternion(new THREE.Quaternion()),
      d = new THREE.Quaternion().setFromAxisAngle(eksen, (aci * Math.PI) / 180);
    degen.add(k);
    k.quaternion.premultiply(a.clone().invert().multiply(d).multiply(a));
    kok.updateMatrixWorld(true);
  };
  if (poz === "otur" || poz === "cay") {
    for (const [y, s] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      cevir(`${y}_Thigh`, X, -84);
      cevir(`${y}_Thigh`, Y, s * 9);
      cevir(`${y}_Calf`, X, 80 + s * 5);
    }
    cevir("Spine", X, poz === "cay" ? 5 : 9);
    for (const [y, s] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const cay = poz === "cay" && y === "R";
      cevir(`${y}_UpperArm`, X, cay ? -46 : -30);
      cevir(`${y}_UpperArm`, Z, s * -5);
      cevir(`${y}_Forearm`, X, cay ? -88 : -46);
      cevir(`${y}_Forearm`, Y, s * -(cay ? 22 : 16));
    }
    cevir("Head", X, poz === "cay" ? 3 : -4);
    cevir("Head", Y, 9);
  } else if (poz === "satici") {
    cevir("Spine", X, 7);
    for (const [y, s] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      cevir(`${y}_UpperArm`, X, y === "L" ? -34 : -22);
      cevir(`${y}_Forearm`, X, y === "L" ? -38 : -56);
      cevir(`${y}_Forearm`, Y, s * -10);
    }
    cevir("Head", X, 5);
  } else if (poz === "koli") {
    for (const [y, s] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      cevir(`${y}_UpperArm`, X, -22);
      cevir(`${y}_Forearm`, X, -62);
      cevir(`${y}_Forearm`, Y, s * -12);
    }
  } else if (poz === "el") {
    cevir("R_UpperArm", X, -128);
    cevir("R_UpperArm", Z, -14);
    cevir("R_Forearm", X, -22);
    cevir("Head", Y, 12);
  } else if (poz === "torba") {
    cevir("L_UpperArm", Z, 6);
    cevir("L_Forearm", X, 8);
  } else {
    cevir("Spine", X, 6);
    cevir("Head", X, 17);
    cevir("R_UpperArm", X, -26);
    cevir("R_Forearm", X, -44);
  }
  const taban =
    poz === "otur" || poz === "cay"
      ? KALCA - ic.getObjectByName("Bip01_L_Thigh")!.getWorldPosition(new THREE.Vector3()).y
      : model.pay;
  return { ic, kok, m, degen, taban };
}
/** Kemikli govdeye uygulanacak durus. */
export function durusKur(model: InsanModeli, poz: PozAdi): Durus {
  const { ic, m, degen, taban } = pozla(model, poz, 1),
    q: Durus["q"] = new Map([...degen].map((k) => [k.name, k.quaternion.clone()])),
    yer = (ad: string) => ic.getObjectByName(ad)!.getWorldPosition(new THREE.Vector3()),
    el = yer("Bip01_R_Hand"),
    dirsek = yer("Bip01_R_Forearm");
  el.addScaledVector(el.clone().sub(dirsek).normalize(), 0.09);
  el.y += model.pay;
  m.uncacheRoot(ic);
  return { q, el, y: taban - model.pay };
}
export function pozKur(model: InsanModeli, poz: PozAdi, an = 1): PozParcasi[] {
  const { ic, kok, m, taban } = pozla(model, poz, an),
    l: PozParcasi[] = [];
  kok.traverse((o) => {
    const q = o as THREE.SkinnedMesh;
    if (!q.isMesh) return;
    const g = q.geometry,
      n = g.attributes.position.count,
      p = new Float32Array(n * 3),
      nn = new Float32Array(n * 3),
      v = new THREE.Vector3(),
      w = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      B = new THREE.Matrix4(),
      r = new THREE.BufferGeometry();
    if (q.isSkinnedMesh) q.skeleton.update();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i);
      w.fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, i);
      if (q.isSkinnedMesh) {
        M.elements.fill(0);
        for (let k = 0; k < 4; k++) {
          const a = g.attributes.skinWeight.getComponent(i, k);
          if (!a) continue;
          B.multiplyMatrices(
            q.skeleton.bones[g.attributes.skinIndex.getComponent(i, k)].matrixWorld,
            q.skeleton.boneInverses[g.attributes.skinIndex.getComponent(i, k)],
          );
          for (let e = 0; e < 16; e++) M.elements[e] += B.elements[e] * a;
        }
        M.multiply(q.bindMatrix);
      } else M.copy(q.matrixWorld);
      v.applyMatrix4(M);
      w.transformDirection(M);
      p.set([v.x, v.y + taban, v.z], i * 3);
      nn.set([w.x, w.y, w.z], i * 3);
    }
    r.setAttribute("position", new THREE.BufferAttribute(p, 3));
    r.setAttribute("normal", new THREE.BufferAttribute(nn, 3));
    if (g.attributes.uv) r.setAttribute("uv", g.attributes.uv);
    if (g.index) r.setIndex(g.index);
    const mt = q.material as THREE.Material;
    l.push({ geo: r, mt, govde: /body/i.test(mt.name) });
  });
  m.uncacheRoot(ic);
  return l;
}
