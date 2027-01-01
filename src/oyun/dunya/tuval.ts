// Tarayicida cizilen dokular.
import * as THREE from "three";

export type Ciz = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export function tuval(w: number, h: number, ciz: Ciz, renk = true): THREE.CanvasTexture {
  const t = document.createElement("canvas");
  t.width = w;
  t.height = h;
  ciz(t.getContext("2d")!, w, h);
  const d = new THREE.CanvasTexture(t);
  d.anisotropy = 8;
  if (renk) d.colorSpace = THREE.SRGBColorSpace;
  return d;
}
