// Islak yuzeyler ve arac boyasinin yansimasi: butun malzemelerin paylastigi degerler ve golgelendirici parcalari.
import * as THREE from "three";

/** Yansima haritasina giren nesnelerin katmani. */
export const YANSIMA_KATMANI = 4;
export const ISLAK = {
  /** x: islaklik, y: yagmur, z: zaman (sn), w: bulut ortusu. */ suHali: { value: new THREE.Vector4(0, 0, 0, 0) },
  kupDoku: { value: null as THREE.Texture | null },
  /** xyz: yansima haritasinin yeri, w: acik mi. */ kupYer: { value: new THREE.Vector4(0, 0, 0, 0) },
};
/** Su birikintisinin yeri: zemin malzemesi ve ekran yansimasi ayni sonucu gorur. */
export const SU_GLSL = /* glsl */ `
float suH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float suG(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(suH(i),suH(i+vec2(1,0)),f.x),mix(suH(i+vec2(0,1)),suH(i+vec2(1,1)),f.x),f.y);}
float su(vec2 p,float w){float n=suG(p*.21)*.62+suG(p*.67+7.3)*.28+suG(p*2.1)*.1,e=.82-.235*w;return smoothstep(e,e+.07,n)*smoothstep(.02,.2,w);}
vec2 damla(vec2 p,float z,float y){vec2 r=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(2.6+float(k)*1.3)+float(k)*17.,i=floor(q);float s=suH(i),t=fract(z*(.9+.5*s)+s*7.);if(s>y*.85)continue;vec2 d=fract(q)-.3-.4*vec2(suH(i+5.),suH(i+9.));float u=length(d);r+=d/max(u,.02)*sin((u-t*.42)*46.)*smoothstep(.07,.0,abs(u-t*.42))*(1.-t);}return r;}`;
const TANIM = `\nuniform vec4 suHali;uniform vec4 kupYer;uniform samplerCube kupDoku;${SU_GLSL}`,
  SU = /* glsl */ `
if (suHali.x > 0.002) {
  vec3 sw = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz, sn = (vec4(normal, 0.0) * viewMatrix).xyz;
  float yu = smoothstep(0.3, 0.85, sn.y), w = suHali.x * mix(0.3, 1.0, yu);
#ifdef SU_TUTAR
  float g = su(sw.xz, suHali.x) * smoothstep(0.9, 0.97, sn.y);
  diffuseColor.rgb *= 1.0 - 0.42 * w - 0.2 * g * w;
  roughnessFactor = mix(roughnessFactor, mix(0.34, 0.045, g), w * yu);
  // Yokusta su yolun yuzune paraleldir
  vec3 up = normalize(mix((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, normalize(vNormal), step(0.9, sn.y)));
  if (suHali.y > 0.01 && length(vViewPosition) < 28.0) { vec2 h = damla(sw.xz, suHali.z, suHali.y); up = normalize(up + (viewMatrix * vec4(h.x, 0.0, h.y, 0.0)).xyz * 0.16); }
  normal = normalize(mix(normal, up, g * 0.94 + 0.25 * w * yu));
#else
  diffuseColor.rgb *= 1.0 - 0.22 * w;
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.62), w * yu);
#endif
}
#include <lights_physical_fragment>`,
  KUP = /* glsl */ `#include <lights_fragment_maps>
#if defined( RE_IndirectDiffuse ) && defined( RE_IndirectSpecular )
// Cevre resmi acik gokten: kapali havada mavisi alinir
if (suHali.w > 0.0) {
  const vec3 PA = vec3(0.2126, 0.7152, 0.0722);
  iblIrradiance = mix(iblIrradiance, vec3(0.98, 1.0, 1.03) * dot(iblIrradiance, PA), suHali.w);
  radiance = mix(radiance, vec3(0.98, 1.0, 1.03) * dot(radiance, PA), suHali.w);
  clearcoatRadiance = mix(clearcoatRadiance, vec3(0.98, 1.0, 1.03) * dot(clearcoatRadiance, PA), suHali.w);
}
#endif
#ifdef USE_CLEARCOAT
if (kupYer.w > 0.0) {
  vec3 kv = -(vec4(vViewPosition, 0.0) * viewMatrix).xyz; float kk = kupYer.w * (1.0 - smoothstep(9.0, 26.0, distance(kv + cameraPosition, kupYer.xyz)));
  if (kk > 0.0) {
    kv = normalize(kv);
    clearcoatRadiance = mix(clearcoatRadiance, textureLod(kupDoku, reflect(kv, normalize((vec4(geometryClearcoatNormal, 0.0) * viewMatrix).xyz)), 0.4).rgb, kk);
    radiance = mix(radiance, textureLod(kupDoku, reflect(kv, normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz)), 7.0 * sqrt(material.roughness)).rgb, kk);
  }
}
#endif`;
/** Standart malzemenin golgelendiricisine islaklik ve arac yansimasi ekler. suTutar: birikinti olusan zemin. */
export function islakEkle(s: THREE.WebGLProgramParametersWithUniforms, suTutar: boolean) {
  Object.assign(s.uniforms, ISLAK);
  s.fragmentShader = (suTutar ? "#define SU_TUTAR\n" : "") + s.fragmentShader;
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>${TANIM}`)
    .replace("#include <lights_physical_fragment>", SU)
    .replace("#include <lights_fragment_maps>", KUP);
}
