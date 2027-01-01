// Gercek adli tabelalar: yalniz yakindaki levhalarin yazisi cizilir ve sinirli sayida gozde tutulur.
// Butun adlar tek atlasa sigmaz; katmanli dokuda her goz ayri guncellenir.
import * as THREE from "three";
import { LEVHALAR } from "./dukkanlar";
import { adLevhasiCiz } from "./dukkan-yuzu";
import { sigdir } from "./levha-ciz";

const EN = 512,
  BOY = 96;
/** Ayni anda yazisi hazir levha sayisi. */
export const GOZ = 128;
/** Ad sirasi en cok bu kadar; arama dokusunun boyu. */
const AD_EN_COK = 2048;
/** Bir karede cizilen en cok yeni yazi: takilma olmasin. */
const KARE_BASINA = 3;

/** Hangi levha hangi gozde: istenen kalir, bos yer yoksa istenmeyenlerin en eskisi cikar. */
export class GozDagitici {
  readonly yer = new Map<number, number>();
  private bos: number[];
  constructor(n: number) {
    this.bos = Array.from({ length: n }, (_, i) => n - 1 - i);
  }
  /** Yeni goz verilen levhalar: [levha, goz, cikan levha]. */
  iste(istenen: Set<number>, enCok = Infinity): [number, number, number | undefined][] {
    const yeni: [number, number, number | undefined][] = [];
    // Map ekleme sirasini tutar: istenen sona tasinir, bastaki en uzun suredir istenmeyendir
    for (const i of istenen) {
      const g = this.yer.get(i);
      if (g === undefined) continue;
      this.yer.delete(i);
      this.yer.set(i, g);
    }
    for (const i of istenen) {
      if (this.yer.has(i)) continue;
      if (yeni.length >= enCok) break;
      let g = this.bos.pop(),
        cikan: number | undefined;
      if (g === undefined) {
        for (const [k, v] of this.yer)
          if (!istenen.has(k)) {
            [cikan, g] = [k, v];
            break;
          }
        if (g === undefined) break;
        this.yer.delete(cikan!);
      }
      this.yer.set(i, g);
      yeni.push([i, g, cikan]);
    }
    return yeni;
  }
}

export class TabelaBellegi {
  readonly malzeme = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  private doku = new THREE.DataArrayTexture(new Uint8Array(EN * BOY * 4 * GOZ), EN, BOY, GOZ);
  /** Levha sirasi -> goz + 1; 0: yazi henuz yok. */
  private ara = new THREE.DataTexture(new Uint8Array(AD_EN_COK), AD_EN_COK, 1, THREE.RedFormat);
  private dagitici = new GozDagitici(GOZ);
  private c?: CanvasRenderingContext2D;
  constructor() {
    const d = this.doku;
    d.colorSpace = THREE.SRGBColorSpace;
    d.wrapS = d.wrapT = THREE.ClampToEdgeWrapping;
    d.magFilter = THREE.LinearFilter;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    d.generateMipmaps = true;
    d.anisotropy = 8;
    d.needsUpdate = true;
    this.ara.needsUpdate = true;
    const l = this.malzeme,
      oran = EN / BOY;
    l.customProgramCacheKey = () => "levha-ad";
    l.onBeforeCompile = (s) => {
      s.uniforms.uAd = { value: d };
      s.uniforms.uAra = { value: this.ara };
      const ortak = "varying float vYan;varying vec2 vIc;flat varying int vGoz;";
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform sampler2D uAra;${ortak}`).replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
  int sira = 0;
  #ifdef USE_INSTANCING_COLOR
  sira = int(instanceColor.r * 255.0 + 0.5) + 256 * int(instanceColor.g * 255.0 + 0.5);
  #endif
  vGoz = int(texelFetch(uAra, ivec2(sira, 0), 0).r * 255.0 + 0.5);
  vYan = 1.0 - step(0.5, normal.z);
  float oran = length(instanceMatrix[0].xyz) / length(instanceMatrix[1].xyz) / ${oran.toFixed(3)};
  vIc = (uv - 0.5) * vec2(max(oran, 1.0), max(1.0 / oran, 1.0));`,
      );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uAd;${ortak}`)
        .replace(
          "#include <color_fragment>",
          `vec3 yz = vGoz > 0 ? textureGrad(uAd, vec3(0.5 + clamp(vIc, vec2(-0.494, -0.475), vec2(0.494, 0.475)), float(vGoz - 1)), dFdx(vIc), dFdy(vIc)).rgb : vec3(0.32);
  diffuseColor.rgb = mix(yz, vec3(0.42, 0.43, 0.44), step(0.5, vYan)); totalEmissiveRadiance += diffuseColor.rgb * (1.0 - step(0.5, vYan)) * geceIsik * 0.75;`,
        );
    };
  }
  /** Yakindaki levhalar. Degisiklik varsa yazilari cizer; her karede en cok birkac tane. */
  iste(istenen: Set<number>) {
    for (const [i, g, cikan] of this.dagitici.iste(istenen, KARE_BASINA)) {
      this.ciz(i, g);
      const a = this.ara.image.data as Uint8Array;
      if (cikan !== undefined) a[cikan] = 0;
      if (i < AD_EN_COK) a[i] = g + 1;
      this.ara.needsUpdate = true;
    }
  }
  private ciz(i: number, g: number) {
    this.c ??= Object.assign(document.createElement("canvas"), { width: EN, height: BOY }).getContext("2d", {
      willReadFrequently: true,
    })!;
    const c = this.c,
      { ad, tur } = LEVHALAR[i];
    c.clearRect(0, 0, EN, BOY);
    adLevhasiCiz(c, ad, tur, EN, BOY, sigdir);
    const v = c.getImageData(0, 0, EN, BOY).data,
      h = this.doku.image.data as Uint8Array,
      bas = g * EN * BOY * 4;
    // Doku alttan uste dizilir
    for (let y = 0; y < BOY; y++) h.set(v.subarray(y * EN * 4, (y + 1) * EN * 4), bas + (BOY - 1 - y) * EN * 4);
    this.doku.addLayerUpdate(g);
    this.doku.needsUpdate = true;
  }
  kapat() {
    this.malzeme.dispose();
    this.doku.dispose();
    this.ara.dispose();
  }
}
