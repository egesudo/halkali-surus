// Gok payi: dar sokakta duvarlar gogun bir kismini kapatir. Yapilar degismedigi icin pay onceden hesaplanir, tek dokudan okunur.
import * as THREE from "three";
import type { GokYeri } from "../../ortak/bicim";
import { ikili } from "../yukle";

const BOS = new THREE.DataTexture(new Uint8Array([0, 128, 128, 1]), 1, 1);
BOS.needsUpdate = true;
export const GOK_PAYI = {
  gokDoku: { value: BOS as THREE.Texture },
  /** xz: kosesi, zw: 1 / en ve boy; 0 ise kapali. */ gokYer: { value: new THREE.Vector4() },
  gokAlt: { value: 0 },
  /** Gunesin yonu. */ gokYon: { value: new THREE.Vector3(0, 1, 0) },
  /** Gunes alan duvarlardan sekip golgeye dusen isik. */ gokSeken: { value: new THREE.Color(0, 0, 0) },
};
export const GOK_TANIM =
    "uniform sampler2D gokDoku;uniform vec4 gokYer;uniform float gokAlt;uniform vec3 gokYon;uniform vec3 gokSeken;",
  GOK_GOVDE = /* glsl */ `
if (gokYer.z > 0.0) { vec3 gw = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz, gn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec4 gp = texture2D(gokDoku, (gw.xz + gn.xz * 3.0 - gokYer.xy) * gokYer.zw);
  float gk = clamp((gp.a * 255.0 + gokAlt - gw.y) / 15.0, 0.0, 1.0), gc = 1.0 - gp.r * gk, gf = clamp(gc + dot((gp.gb * 255.0 - 128.0) / 127.0, gn.xz) * gk, 0.0, 1.0);
  // Yukari bakan yuzey ufku egik gorur: ayni duvar ondan daha az gok kapatir
  gf = mix(gf, 1.0 - pow(1.0 - gc, 2.8), max(gn.y, 0.0) * max(gn.y, 0.0));
  vec3 gs = mix(vec3(0.34) + gokSeken * gc * (0.55 - 0.45 * dot(gn, gokYon)), vec3(1.0), gf);
  reflectedLight.indirectDiffuse *= gs;
  reflectedLight.indirectSpecular *= mix(vec3(1.0), gs, smoothstep(0.25, 0.7, material.roughness)); }`;
/** Gunesin yonu, rengi ve acikligi (0..1) degistikce cagrilir. */
export function sekenIsik(yon: THREE.Vector3, renk: THREE.Color, guc: number) {
  GOK_PAYI.gokYon.value.copy(yon);
  GOK_PAYI.gokSeken.value.copy(renk).multiplyScalar(0.55 * guc * Math.min(1, Math.max(0, yon.y) * 2.5));
}
export async function gokPayiYukle(kok: string, yer: GokYeri): Promise<() => void> {
  const d = await ikili(`${kok}harita/gok.webp`, (a) => new THREE.TextureLoader().loadAsync(a));
  d.flipY = false;
  d.generateMipmaps = false;
  d.minFilter = THREE.LinearFilter;
  GOK_PAYI.gokDoku.value = d;
  GOK_PAYI.gokAlt.value = yer[4];
  GOK_PAYI.gokYer.value.set(yer[0], yer[1], 1 / yer[2], 1 / yer[3]);
  return () => {
    GOK_PAYI.gokYer.value.set(0, 0, 0, 0);
    GOK_PAYI.gokDoku.value = BOS;
    d.dispose();
  };
}
