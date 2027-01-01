// Kucuk cozunurlukte cizilen kare buyurken bulanir: kenarlar komsu piksellere gore keskinlestirilir, parlak noktalar tasmaz.
import { Effect } from "postprocessing";
import * as THREE from "three";

const GOVDE = /* glsl */ `
uniform float guc;
vec3 sik(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
void mainImage(const in vec4 g,const in vec2 uv,out vec4 o){
  if(guc<=0.){o=g;return;}
  vec3 m=sik(g.rgb),a=sik(texture2D(inputBuffer,uv+vec2(0.,texelSize.y)).rgb),b=sik(texture2D(inputBuffer,uv-vec2(0.,texelSize.y)).rgb),c=sik(texture2D(inputBuffer,uv+vec2(texelSize.x,0.)).rgb),d=sik(texture2D(inputBuffer,uv-vec2(texelSize.x,0.)).rgb);
  vec3 en=min(m,min(min(a,b),min(c,d))),ust=max(m,max(max(a,b),max(c,d)));
  vec3 w=sqrt(clamp(min(en,1.-ust)/max(ust,1e-4),0.,1.))*-guc;
  vec3 r=clamp((m+(a+b+c+d)*w)/(1.+4.*w),0.,.995);
  o=vec4(r/(1.-min(vec3(max(r.r,max(r.g,r.b))),.995)),g.a);
}`;
export class Keskinlik extends Effect {
  constructor(oran = 1) {
    super("Keskinlik", GOVDE, { uniforms: new Map([["guc", new THREE.Uniform(0)]]) });
    this.ayarla(oran);
  }
  /** Tam cozunurlukte kapali; kare kuculdukce artar. */
  ayarla(oran: number) {
    this.uniforms.get("guc")!.value = oran > 0.95 ? 0 : 0.1 + 0.16 * (1 - oran);
  }
}
