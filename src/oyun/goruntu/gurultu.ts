// Butun yuzeylerin paylastigi gurultu dokusu: lekeler, yipranma ve bulut golgesi her pikselde yeniden hesaplanmaz,
// tek dokudan okunur. Uzakta doku kuculur: gurultu titremez, ortalamaya doner.
import * as THREE from "three";

const BOY = 512,
  /** Dokuda yinelenen alan: uc katli gurultu 32, tek katli 128 birim. */ UC = 32,
  TEK = 128;
const karma = (x: number, y: number, t: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(t, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Yinelenen deger gurultusu: n birimde bir kendini tekrarlar. */
function katman(n: number, t: number): Float32Array {
  const d = new Float32Array(BOY * BOY),
    k = Float32Array.from({ length: n * n }, (_, i) => karma(i % n, Math.floor(i / n), t)),
    a = new Int32Array(BOY),
    f = new Float32Array(BOY);
  for (let i = 0; i < BOY; i++) {
    const u = ((i + 0.5) * n) / BOY;
    a[i] = Math.floor(u);
    f[i] = (u - a[i]) ** 2 * (3 - 2 * (u - a[i]));
  }
  for (let y = 0, o = 0; y < BOY; y++) {
    const A = a[y] * n,
      B = ((a[y] + 1) % n) * n;
    for (let x = 0; x < BOY; x++, o++) {
      const i = a[x],
        j = (i + 1) % n,
        p = k[A + i] + (k[A + j] - k[A + i]) * f[x],
        q = k[B + i] + (k[B + j] - k[B + i]) * f[x];
      d[o] = p + (q - p) * f[y];
    }
  }
  return d;
}
/** Kirmizi: uc katli gurultu (0,5 + 0,3 + 0,2). Yesil: tek katli gurultu. */
export function gurultuVerisi(): Uint8Array<ArrayBuffer> {
  const [a, b, c, t] = [katman(UC, 1), katman(UC * 2, 2), katman(UC * 4, 3), katman(TEK, 4)],
    v = new Uint8Array(BOY * BOY * 2);
  for (let i = 0; i < BOY * BOY; i++) {
    v[i * 2] = Math.round(255 * (a[i] * 0.5 + b[i] * 0.3 + c[i] * 0.2));
    v[i * 2 + 1] = Math.round(255 * t[i]);
  }
  return v;
}
let doku: THREE.DataTexture | undefined;
/** Ilk okunusta uretilir; sayfa boyunca yasar. */
export const GURULTU = {
  get value() {
    if (!doku) {
      doku = new THREE.DataTexture(gurultuVerisi(), BOY, BOY, THREE.RGFormat);
      doku.wrapS = doku.wrapT = THREE.RepeatWrapping;
      doku.magFilter = THREE.LinearFilter;
      doku.minFilter = THREE.LinearMipmapLinearFilter;
      doku.generateMipmaps = true;
      doku.needsUpdate = true;
    }
    return doku;
  },
};
/** gr: tek katli, fb: uc katli gurultu; ikisi de 0..1. */
export const GURULTU_GLSL = /* glsl */ `
#ifndef GURULTU_VAR
#define GURULTU_VAR
uniform sampler2D gurDoku;
float gr(vec2 p){return texture2D(gurDoku,p*${(1 / TEK).toFixed(8)}).g;}
float fb(vec2 p){return texture2D(gurDoku,p*${(1 / UC).toFixed(8)}).r;}
#endif`;
