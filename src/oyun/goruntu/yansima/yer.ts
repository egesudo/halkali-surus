// Islak yerin ekrandaki goruntuyu yansitmasi. Yalniz yer islakken calisir.
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import * as THREE from "three";
import { ISLAK, KAR_GLSL, SU_GLSL } from "./islak";

const GOVDE = /* glsl */ `uniform mat4 ters;uniform mat4 gor;uniform mat4 iz;uniform vec3 goz;uniform vec4 suHali;uniform vec4 karHali;${SU_GLSL}${KAR_GLSL}
vec3 yeri(vec2 u,float d){vec4 p=ters*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
 outputColor=inputColor;if(depth>=.99999)return;
 vec3 p=yeri(uv,depth),up=(gor*vec4(0.,1.,0.,0.)).xyz,n=normalize(cross(dFdx(p),dFdy(p)));n*=-sign(dot(n,p));
 float uz=length(p),duz=smoothstep(.92,.965,dot(n,up))*(1.-smoothstep(60.,95.,uz));if(duz<=0.)return;
 up=normalize(mix(up,n,1.-smoothstep(25.,60.,uz)));
 vec3 w=(vec4(p,0.)*gor).xyz+goz,v=p/uz;
 float g=max(su(w.xz,suHali.x),.3*suHali.x*suHali.x),F=.03+.97*pow(1.-max(dot(-v,up),0.),4.),k=F*g*duz*(1.-karOrtu(w.xz+w.y*.37,karHali.x*karPay(.5,karHali.x)));if(k<.012)return;
 if(suHali.y>.01&&uz<28.){vec2 h=damla(w.xz,suHali.z,suHali.y);up=normalize(up+(gor*vec4(h.x,0.,h.y,0.)).xyz*.05);}
 vec3 r=reflect(v,up);if(r.z>.25)return;
 float s=.1*(1.+fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))),t=.12;
 for(int i=0;i<34;i++){s*=1.165;t+=s;vec3 q=p+r*t;vec4 c=iz*vec4(q,1.);if(c.w<=.1)return;vec2 u=c.xy/c.w*.5+.5;
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return;
  float d=readDepth(u),f=yeri(u,d).z-q.z;
  if(d<.99999&&f>0.&&f<s*1.6+.25){
   float a=t-s,b=t;for(int j=0;j<4;j++){float m=(a+b)*.5;vec4 e=iz*vec4(p+r*m,1.);vec2 l=e.xy/e.w*.5+.5;if(yeri(l,readDepth(l)).z>(p+r*m).z){b=m;u=l;}else a=m;}
   vec2 kn=smoothstep(vec2(0.),vec2(.08),u)*(1.-smoothstep(vec2(.92),vec2(1.),u));
   outputColor.rgb=mix(inputColor.rgb,min(texture2D(inputBuffer,u).rgb,vec3(12.)),k*kn.x*kn.y*(1.-smoothstep(50.,90.,t)));return;}
 }
}`;
export class YerYansimasi extends Effect {
  constructor(private k: THREE.PerspectiveCamera) {
    super("YerYansimasi", GOVDE, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["ters", new THREE.Uniform(new THREE.Matrix4())],
        ["gor", new THREE.Uniform(new THREE.Matrix4())],
        ["iz", new THREE.Uniform(new THREE.Matrix4())],
        ["goz", new THREE.Uniform(new THREE.Vector3())],
        ["suHali", new THREE.Uniform(ISLAK.suHali.value)],
        ["karHali", new THREE.Uniform(ISLAK.karHali.value)],
      ]),
    });
  }
  override update() {
    const u = this.uniforms;
    u.get("ters")!.value.copy(this.k.projectionMatrixInverse);
    u.get("gor")!.value.copy(this.k.matrixWorldInverse);
    u.get("iz")!.value.copy(this.k.projectionMatrix);
    u.get("goz")!.value.setFromMatrixPosition(this.k.matrixWorld);
  }
}
