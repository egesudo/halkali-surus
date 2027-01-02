// Iki kemikli ters kinematik: kosinus teoremi dirsegin yerini, kutup noktasi yonunu verir. Yineleme yok.
import * as THREE from "three";

const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  D = new THREE.Vector3(),
  P = new THREE.Vector3(),
  E = new THREE.Vector3(),
  F = new THREE.Vector3(),
  G = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  pq = new THREE.Quaternion(),
  tq = new THREE.Quaternion();

/** Kemige dunyadaki donusu uygular. */
export function dondur(k: THREE.Object3D, donus: THREE.Quaternion) {
  tq.copy(donus);
  k.parent!.getWorldQuaternion(pq);
  k.quaternion.premultiply(q.copy(pq).invert().multiply(tq).multiply(pq));
  k.updateWorldMatrix(false, true);
}
/** Kemigi dunyada `bu` birim yonunden `su` birim yonune cevirir. */
export function cevir(k: THREE.Object3D, bu: THREE.Vector3, su: THREE.Vector3) {
  dondur(k, q.setFromUnitVectors(bu, su));
}
/** ust-alt-uc zinciri (omuz-dirsek-bilek ya da kalca-diz-bilek) hedefe uzanir; kutup: dirsegin bakacagi yer. Hepsi dunya uzayinda. */
export function ikiKemik(
  ust: THREE.Object3D,
  alt: THREE.Object3D,
  uc: THREE.Object3D,
  hedef: THREE.Vector3,
  kutup: THREE.Vector3,
) {
  ust.updateWorldMatrix(true, true);
  A.setFromMatrixPosition(ust.matrixWorld);
  B.setFromMatrixPosition(alt.matrixWorld);
  C.setFromMatrixPosition(uc.matrixWorld);
  const a = A.distanceTo(B),
    b = B.distanceTo(C),
    // Kol hic tam gerilmez: duz kolda dirsegin yonu belirsizdir
    d = Math.min((a + b) * 0.999, Math.max(Math.abs(a - b) * 1.001 + 1e-5, A.distanceTo(hedef)));
  D.subVectors(hedef, A).normalize();
  if (!D.lengthSq()) return;
  P.subVectors(kutup, A);
  P.addScaledVector(D, -P.dot(D));
  // Kutup cizginin ustundeyse yana, cizgi dikse one bukulur
  if (P.lengthSq() < 1e-8) P.set(D.y, -D.x, D.x * D.x + D.y * D.y < 1e-8 ? 1 : 0);
  P.normalize();
  const c = (a * a + d * d - b * b) / (2 * a * d);
  E.copy(A)
    .addScaledVector(D, a * c)
    .addScaledVector(P, a * Math.sqrt(Math.max(0, 1 - c * c)));
  cevir(ust, F.subVectors(B, A).normalize(), G.subVectors(E, A).normalize());
  B.setFromMatrixPosition(alt.matrixWorld);
  C.setFromMatrixPosition(uc.matrixWorld);
  E.copy(A).addScaledVector(D, d);
  cevir(alt, F.subVectors(C, B).normalize(), G.subVectors(E, B).normalize());
}
