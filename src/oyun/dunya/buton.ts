// Yol butonlari: serit aralarinda beyaz, sol kenarda ve cift cizgi arasinda sari, sag kenarda kirmizi kedi gozleri.
import * as THREE from "three";

export type ButonRengi = "beyaz" | "sari" | "kirmizi";
export interface Buton {
  x: number;
  y: number;
  z: number;
  /** Gidis yonu (yatay birim) ve yolun egimi. */ u: [number, number];
  egim: number;
  renk: ButonRengi;
}
const EN = 0.14,
  BOY = 0.12,
  YUK = 0.027,
  RENK: Record<ButonRengi, number> = { beyaz: 0xf1efe6, sari: 0xf0aa12, kirmizi: 0xc4161a };

/** Kesik piramit, altsiz. uv.y 1 olan iki yuz yansiticidir: gelen ve giden araca bakar. */
export function butonGeo(): THREE.BufferGeometry {
  const [a, b, c, d] = [EN / 2, BOY / 2, EN * 0.36, BOY * 0.2],
    alt = [-0.004, YUK],
    k: number[] = [],
    t: number[] = [],
    s: number[] = [];
  const yuz = (q: [number, number, number][], yan: number) => {
    const o = k.length / 3;
    for (const p of q) k.push(...p);
    t.push(0, yan, 1, yan, 1, yan, 0, yan);
    s.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const [y0, y1] = alt;
  yuz([[-c, y1, d], [c, y1, d], [c, y1, -d], [-c, y1, -d]], 0); // prettier-ignore
  yuz([[-a, y0, b], [a, y0, b], [c, y1, d], [-c, y1, d]], 1); // prettier-ignore
  yuz([[a, y0, -b], [-a, y0, -b], [-c, y1, -d], [c, y1, -d]], 1); // prettier-ignore
  yuz([[a, y0, b], [a, y0, -b], [c, y1, -d], [c, y1, d]], 0); // prettier-ignore
  yuz([[-a, y0, -b], [-a, y0, b], [-c, y1, d], [-c, y1, -d]], 0); // prettier-ignore
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
  g.setIndex(s);
  g.computeVertexNormals();
  return g;
}
export function butonKur(l: Buton[], m: THREE.Material): THREE.InstancedMesh | undefined {
  if (!l.length) return;
  const o = new THREE.InstancedMesh(butonGeo(), m, l.length),
    e = new THREE.Matrix4(),
    [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    r = new THREE.Color();
  l.forEach((b, i) => {
    z.set(b.u[0], b.egim, b.u[1]).normalize();
    x.set(b.u[1], 0, -b.u[0]);
    y.crossVectors(z, x);
    o.setMatrixAt(i, e.makeBasis(x, y, z).setPosition(b.x, b.y, b.z));
    o.setColorAt(i, r.set(RENK[b.renk]));
  });
  o.name = "buton";
  o.computeBoundingSphere();
  return o;
}

/** Oyuncunun fari: konum ve guc (0..1), bakis yonu. Gece isiklari her karede yazar. */
export const BUTON_FARI = {
  farYer: { value: new THREE.Vector4() },
  farYon: { value: new THREE.Vector3(0, 0, 1) },
};
/** Yansitici, fari geldigi yone geri yollar: huzmenin icinde parlar, uzakta bir pikselden kuculmesin diye hafif buyur. */
export function butonMalzemesi(m: THREE.Material) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, BUTON_FARI);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec4 farYer;uniform vec3 farYon;varying float vGeri;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
vGeri = 0.;
#ifdef USE_INSTANCING
if (farYer.w > 0.) { vec3 o = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, d = o - farYer.xyz; float u = length(d); d /= max(u, .1);
  float g = farYer.w * smoothstep(.8, .95, dot(d, farYon)) * smoothstep(170., 40., u);
  transformed *= 1. + g * clamp((distance(o, cameraPosition) - 10.) * .07, 0., 4.);
  vGeri = g * uv.y * smoothstep(.1, .45, -dot(mat3(instanceMatrix) * normal, d)); }
#endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGeri;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGeri * 8.;",
      );
  };
}
