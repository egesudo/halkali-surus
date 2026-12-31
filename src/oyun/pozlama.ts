// Gozun isiga alismasi: goruntunun ortalama parlakligini olcer, pozu yavasca ona uydurur.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

export const POZ_ALT = 0.75,
  POZ_UST = 1.35;
/** Olculen parlakliga gore poz carpani; karanliktan aydinliga hizli, tersine yavas alisir. */
export class Alisma {
  carpan = 1;
  adim(dt: number, olculen: number, beklenen: number): number {
    if (!(olculen > 0) || !(beklenen > 0)) return this.carpan;
    const h = Math.min(POZ_UST, Math.max(POZ_ALT, Math.pow(beklenen / olculen, 0.42)));
    this.carpan += (h - this.carpan) * (1 - Math.exp(-dt * (h < this.carpan ? 2.6 : 1.1)));
    return this.carpan;
  }
}
const EN = 32,
  BOY = 18;
/** Isik tamponunu 32x18'e indirip bekletmeden okur. */
export class IsikOlcer {
  /** Ortalama parlaklik (geometrik); ilk olcume kadar 0. */ deger = 0;
  private hedef = new THREE.WebGLRenderTarget(EN, BOY, { depthBuffer: false });
  private v = new Uint8Array(EN * BOY * 4);
  private mesgul = false;
  private son = 0;
  private kapali = false;
  private q = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { t: { value: null } },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
      // log2 parlaklik -12..4 arasi 0..1'e yazilir
      fragmentShader:
        "uniform sampler2D t;varying vec2 u;void main(){float l=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i/2)-.5,mod(float(i),2.)-.5)*vec2(.016,.028);l+=log2(max(dot(texture2D(t,u+o).rgb,vec3(.2126,.7152,.0722)),2.5e-4));}gl_FragColor=vec4(clamp((l*.25+12.)/16.,0.,1.),0.,0.,1.);}",
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  olc(r: THREE.WebGLRenderer, t: THREE.Texture, dt: number) {
    this.son += dt;
    if (this.mesgul || this.son < 0.2) return;
    this.son = 0;
    this.mesgul = true;
    const eski = r.getRenderTarget();
    (this.q.material as THREE.ShaderMaterial).uniforms.t.value = t;
    r.setRenderTarget(this.hedef);
    this.q.render(r);
    r.setRenderTarget(eski);
    r.readRenderTargetPixelsAsync(this.hedef, 0, 0, EN, BOY, this.v)
      .then(() => {
        let s = 0,
          w = 0;
        for (let j = 0; j < BOY; j++)
          for (let i = 0; i < EN; i++) {
            // Ortasi ve alti (yol) gokten cok sayilir
            const k = 1.2 - Math.abs(i / (EN - 1) - 0.5) - (j / (BOY - 1)) * 0.6;
            s += this.v[(j * EN + i) * 4] * k;
            w += k;
          }
        this.deger = 2 ** ((s / w / 255) * 16 - 12);
      })
      .catch(() => {})
      .finally(() => {
        this.mesgul = false;
        if (this.kapali) this.hedef.dispose();
      });
  }
  kapat() {
    this.kapali = true;
    if (!this.mesgul) this.hedef.dispose();
    (this.q.material as THREE.Material).dispose();
    this.q.dispose();
  }
}
