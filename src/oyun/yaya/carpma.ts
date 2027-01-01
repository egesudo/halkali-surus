// Aracin yayaya degmesi: itme, savrulma ve aracin yayalarin gordugu hali.
import * as THREE from "three";
import type { Nokta } from "../../ortak/geo";
import type { Arac } from "../fizik/arac";
import { ayniKat, type AracDurumu, type Yaya } from "./ag";

/** Nokta aracin (paylı) dikdortgeni icinde mi; disina en yakin itme. */
export function itme(a: AracDurumu, x: number, z: number, pay: number): Nokta | null {
  const c = Math.cos(a.yon),
    s = Math.sin(a.yon),
    dx = x - a.x,
    dz = z - a.z,
    u = dx * s + dz * c,
    w = dx * c - dz * s,
    U = a.boy / 2 + pay - Math.abs(u),
    W = a.en / 2 + pay - Math.abs(w);
  if (U <= 0 || W <= 0) return null;
  if (W < U) {
    const t = W * (Math.sign(w) || 1);
    return [c * t, -s * t];
  }
  const t = U * (Math.sign(u) || 1);
  return [s * t, c * t];
}

/** Bu hizin altinda (m/s) arac yayayi yalniz iter. */
const DUSURME = 3;
/** Aracin degdigi yayalar ve her birine gececek hiz. Kuvvetlerden sonra, dunya adimindan once cagrilir. */
export function yayaCarp(
  a: Arac,
  yayalar: { x: number; z: number; y?: number; hal?: Yaya["hal"]; uyku?: boolean }[],
  dt: number,
  /** Aracin araziye goreli kotu; yayanin y'si de goreli. */ kot = a.konum.y,
): { i: number; hiz: THREE.Vector3 }[] {
  const h = a.govde.linvel(),
    w = a.govde.angvel(),
    [en, , boyu, , mz] = a.a.govde,
    c = Math.cos(a.yon),
    s = Math.sin(a.yon),
    l: { i: number; hiz: THREE.Vector3 }[] = [];
  yayalar.forEach((y, i) => {
    const dx = y.x - a.konum.x,
      dz = y.z - a.konum.z;
    if (y.uyku || y.hal === "dustu" || dx * dx + dz * dz > 100 || (y.y !== undefined && !ayniKat(y.y, kot))) return;
    // Yayaya en yakin govde noktasi ve onun hizi
    const u = dx * s + dz * c,
      q = dx * c - dz * s,
      pu = Math.max(mz - boyu / 2, Math.min(mz + boyu / 2, u)),
      pq = Math.max(-en / 2, Math.min(en / 2, q)),
      rx = pu * s + pq * c,
      rz = pu * c - pq * s,
      vx = h.x + w.y * rz,
      vz = h.z - w.y * rx,
      v = Math.hypot(vx, vz);
    let nx = dx - rx,
      nz = dz - rz;
    const d = Math.hypot(nx, nz);
    if (v < DUSURME || d > 0.24 + v * dt) return;
    if (d > 1e-3) {
      nx /= d;
      nz /= d;
      if (vx * nx + vz * nz < 1.2) return;
    }
    // Aracin onunden, yakin oldugu yana dogru savrulur
    const k = Math.min(11, v * 1.02) / v,
      t = (Math.sign(q) || 1) * Math.min(3, 1.2 + v * 0.14);
    l.push({ i, hiz: new THREE.Vector3(vx * k + c * t, Math.min(2.2, 0.7 + v * 0.1), vz * k - s * t) });
  });
  return l;
}
export const aracDurumu = (a: Arac): AracDurumu => {
  const h = a.hizVektoru(new THREE.Vector3()),
    mz = a.a.govde[4];
  return {
    y: a.konum.y,
    x: a.konum.x + Math.sin(a.yon) * mz,
    z: a.konum.z + Math.cos(a.yon) * mz,
    yon: a.yon,
    hiz: [h.x, h.z],
    boy: a.a.govde[2],
    en: a.a.govde[0],
  };
};
