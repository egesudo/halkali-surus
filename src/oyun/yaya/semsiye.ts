// Yagmurda acilan semsiye: tek geometri; sag kol onu tutacak durusta sabitlenir.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { InsanModeli } from "./insan";

export interface KolDurusu {
  /** Kemigin yerel donusu. */ q: Map<string, THREE.Quaternion>;
  /** Elin govdeye gore yeri. */ el: THREE.Vector3;
}
const RENK = [0x1b1d22, 0x23324f, 0x6d1f28, 0x2f4a3a, 0x8b8f96],
  BOY = 0.62;
let geo: THREE.BufferGeometry | undefined, mt: THREE.Material[] | undefined;
function kur() {
  const boya = (g: THREE.BufferGeometry, r: number, k: number) => {
    const c = new THREE.Color(r);
    g.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(
        Array.from({ length: g.attributes.position.count }, () => [c.r * k, c.g * k, c.b * k]).flat(),
        3,
      ),
    );
    return g;
  };
  // Sekiz dilimli kubbe: dilim ortalari ice cokuk
  const kubbe = new THREE.SphereGeometry(0.72, 16, 4, 0, Math.PI * 2, 0, 0.82).toNonIndexed(),
    p = kubbe.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      r = Math.hypot(p.getX(i), p.getZ(i)),
      ara = Math.abs(Math.sin(a * 4));
    p.setY(i, p.getY(i) - 0.72 + BOY + ara * r * r * 0.12);
  }
  kubbe.computeVertexNormals();
  geo = mergeGeometries([
    boya(kubbe, 0xffffff, 1),
    boya(new THREE.CylinderGeometry(0.007, 0.007, BOY + 0.12, 6).translate(0, BOY / 2, 0).toNonIndexed(), 0xb8bbbf, 1.6),
    boya(new THREE.CylinderGeometry(0.014, 0.012, 0.13, 8).translate(0, -0.02, 0).toNonIndexed(), 0x2a211a, 1),
  ])!;
  mt = RENK.map(
    (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }),
  );
}
export function semsiyeYap(no: number, el: THREE.Vector3): THREE.Mesh {
  if (!geo) kur();
  const o = new THREE.Mesh(geo, mt![no % RENK.length]);
  o.name = "semsiye";
  o.castShadow = true;
  o.position.copy(el);
  // Kubbe elin degil basin ustune gelsin
  o.rotation.set(0.06, no, Math.sign(el.x) * 0.36, "ZXY");
  return o;
}
/** Sag kolun onde, dirsekten bukulu durusu. */
export function kolDurusu(model: InsanModeli): KolDurusu {
  const ic = clone(model.sahne),
    kok = new THREE.Group(),
    m = new THREE.AnimationMixer(ic),
    q: KolDurusu["q"] = new Map();
  ic.rotation.y = model.don;
  ic.position.y = model.pay;
  kok.add(ic);
  m.clipAction(model.hareket.get(`${model.cins}_dur`)!).play();
  m.setTime(1);
  kok.updateMatrixWorld(true);
  for (const [ad, eksen, a] of [
    ["R_UpperArm", new THREE.Vector3(1, 0, 0), -24],
    ["R_Forearm", new THREE.Vector3(1, 0, 0), -98],
    ["R_Forearm", new THREE.Vector3(0, 1, 0), 14],
  ] as const) {
    const k = ic.getObjectByName(`Bip01_${ad}`)!,
      e = k.parent!.getWorldQuaternion(new THREE.Quaternion()),
      d = new THREE.Quaternion().setFromAxisAngle(eksen, (a * Math.PI) / 180);
    k.quaternion.premultiply(e.clone().invert().multiply(d).multiply(e));
    kok.updateMatrixWorld(true);
    q.set(k.name, k.quaternion.clone());
  }
  const el = ic.getObjectByName("Bip01_R_Hand")!.getWorldPosition(new THREE.Vector3()),
    dirsek = ic.getObjectByName("Bip01_R_Forearm")!.getWorldPosition(new THREE.Vector3());
  // Avuc bilegin biraz ilerisinde
  el.addScaledVector(el.clone().sub(dirsek).normalize(), 0.08);
  m.uncacheRoot(ic);
  return { q, el };
}
