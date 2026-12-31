import { N8AOPostPass } from "n8ao";
import { BloomEffect, BrightnessContrastEffect, EffectComposer, EffectPass, HueSaturationEffect, RenderPass, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import type { KaliteAyari } from "./kalite";
import { ikili } from "./yukle";

// Camdaki gunes parlamasi yarim duyarlikli tamponu tasirir; tasan tek piksel isimayla butun ekrani karartir.
if (!THREE.ShaderChunk.opaque_fragment.includes("vec3( 40.0 )")) THREE.ShaderChunk.opaque_fragment += "\ngl_FragColor.rgb = clamp( gl_FragColor.rgb, vec3( 0.0 ), vec3( 40.0 ) );";

/** Gunes yonu gokyuzu gorselindeki gunesle aynidir (isik.hdr'nin en parlak noktasi). */
export const GUNES = new THREE.Vector3(0.553, 0.743, 0.377).normalize();

export class Isik {
  readonly gunes = new THREE.DirectionalLight(0xffe9c4, 4.1);
  private birlesim?: EffectComposer; private alan = 100; private boyut = 2048; private atik: { dispose(): void }[] = [];
  constructor(private r: THREE.WebGLRenderer, private s: THREE.Scene, private k: THREE.PerspectiveCamera) {
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
    const g = this.gunes; g.castShadow = true; g.shadow.bias = -0.00025; g.shadow.normalBias = 0.035; g.shadow.camera.near = 1; g.shadow.camera.far = 320; s.add(g, g.target);
    s.fog = new THREE.FogExp2(0xb4c3d2, 0.0016); s.background = new THREE.Color(0xa9bfd6); s.add(new THREE.HemisphereLight(0xbfd4ea, 0x8a8378, 0.35));
  }
  /** Gokyuzu ve cevre isigi; inmezse duz gokyuzu kalir. */
  async yukle(kok: string, doku: "yuksek" | "dusuk") {
    const [h, g] = await Promise.all([ikili(kok + "gok/isik.hdr", (a) => new HDRLoader().loadAsync(a)), ikili(`${kok}gok/gorunum-${doku}.webp`, (a) => new THREE.TextureLoader().loadAsync(a))]);
    h.mapping = g.mapping = THREE.EquirectangularReflectionMapping; g.colorSpace = THREE.SRGBColorSpace; const p = new THREE.PMREMGenerator(this.r), c = p.fromEquirectangular(h); h.dispose(); p.dispose();
    this.s.environment = c.texture; this.s.environmentIntensity = 0.85; this.s.background = g; this.s.backgroundIntensity = 1.25; this.atik.push(c, g);
  }
  kur(a: KaliteAyari) {
    const g = this.gunes.shadow; this.alan = a.golgeAlani; this.boyut = a.golge; g.mapSize.set(a.golge, a.golge); g.map?.dispose(); g.map = null; const y = a.golgeAlani / 2; Object.assign(g.camera, { left: -y, right: y, top: y, bottom: -y }); g.camera.updateProjectionMatrix();
    this.birlesim?.dispose(); const b = (this.birlesim = new EffectComposer(this.r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }));
    const w = this.r.domElement.clientWidth || 1, h = this.r.domElement.clientHeight || 1;
    b.addPass(new RenderPass(this.s, this.k));
    if (a.ao) { const n = new N8AOPostPass(this.s, this.k, w, h); Object.assign(n.configuration, { aoRadius: 1.6, distanceFalloff: 0.8, intensity: 2.6, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false }); n.setQualityMode("Medium"); b.addPass(n); }
    b.addPass(new EffectPass(this.k, ...(a.isima ? [new BloomEffect({ luminanceThreshold: 1.1, luminanceSmoothing: 0.3, intensity: 0.35, mipmapBlur: true })] : []), new ToneMappingEffect({ mode: ToneMappingMode.AGX }), new BrightnessContrastEffect({ brightness: 0.035, contrast: 0.17 }), new HueSaturationEffect({ saturation: 0.24 }), new SMAAEffect({ preset: a.ao ? SMAAPreset.HIGH : SMAAPreset.MEDIUM }), new VignetteEffect({ darkness: 0.32, offset: 0.35 })));
    this.r.toneMappingExposure = 1.42; b.setSize(w, h, false);
  }
  boyutla(w: number, h: number) { this.birlesim?.setSize(w, h, false); }
  /** Golge kutusunu bakilan yone kaydirir; doku karesine oturtulur ki golge kenari titremesin. */
  ciz(dt: number) {
    const o = new THREE.Vector3(); this.k.getWorldDirection(o); o.y = 0; o.normalize().multiplyScalar(this.alan * 0.36).add(this.k.position); o.y = 0;
    const kare = this.alan / this.boyut, sag = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), GUNES).normalize(), ust = new THREE.Vector3().crossVectors(GUNES, sag), a = Math.round(o.dot(sag) / kare) * kare, b = Math.round(o.dot(ust) / kare) * kare, c = o.dot(GUNES);
    this.gunes.target.position.set(0, 0, 0).addScaledVector(sag, a).addScaledVector(ust, b).addScaledVector(GUNES, c); this.gunes.position.copy(this.gunes.target.position).addScaledVector(GUNES, 150); this.gunes.target.updateMatrixWorld();
    this.birlesim?.render(dt);
  }
  kapat() { this.birlesim?.dispose(); this.gunes.dispose(); this.atik.forEach((a) => a.dispose()); }
}
