// Gokyuzu kubbesi: gunduz fotograf, alacakaranlikta ve gece ayni bulutlarin ustune saatin renkleri, gunes, ay ve yildizlar.
import * as THREE from "three";
import { AY, type IsikDurumu } from "./zaman";

export class Gokyuzu {
  readonly mesh: THREE.Mesh;
  private m: THREE.ShaderMaterial;
  constructor(gorselGunesi: THREE.Vector3) {
    this.m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        resim: { value: null },
        var_: { value: 0 },
        don: { value: new THREE.Vector2(1, 0) },
        gorsel: { value: 1 },
        ust: { value: new THREE.Color() },
        ufuk: { value: new THREE.Color() },
        bulut: { value: new THREE.Color() },
        gunes: { value: new THREE.Vector3() },
        ay: { value: AY },
        resimGunesi: { value: gorselGunesi },
        yildiz: { value: 0 },
      },
      vertexShader:
        "varying vec3 vYon;void main(){vYon=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
      fragmentShader: /* glsl */ `varying vec3 vYon;uniform sampler2D resim;uniform float var_,gorsel,yildiz;uniform vec2 don;uniform vec3 ust,ufuk,bulut,gunes,ay,resimGunesi;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec3 d=normalize(vYon);vec3 f=vec3(d.x*don.x-d.z*don.y,d.y,d.x*don.y+d.z*don.x);
 vec2 uv=vec2(atan(f.z,f.x)*.15915494+.5,asin(clamp(f.y,-1.,1.))*.31830989+.5);vec3 r=textureLod(resim,uv,0.).rgb;
 float y=max(d.y,0.);vec2 ga=normalize(gunes.xz+1e-5);float yan=.5+.5*dot(normalize(d.xz+1e-5),ga);
 vec3 g=mix(ufuk*(.55+.6*yan*yan),ust,pow(clamp(y*1.15,0.,1.),.42));
 float a=max(dot(d,gunes),0.),alt=smoothstep(-.12,.02,gunes.y);g+=ufuk*alt*(pow(a,12.)*.35+pow(a,180.)*.9);
 float m=(1.-smoothstep(.10,.62,(r.b-r.r)/max(r.b,.02)))*smoothstep(.10,.55,r.g)*(1.-smoothstep(.955,.985,dot(f,resimGunesi)))*smoothstep(-.01,.07,d.y);
 vec3 c=bulut*(.35+.75*r.g)*(.6+.55*yan*alt);
 if(yildiz>0.){vec3 q=d*170.;vec3 h=floor(q);float s=hs(h);float u=length(fract(q)-.5-(vec3(hs(h+3.),hs(h+7.),hs(h+11.))-.5)*.5);g+=vec3(.9,.95,1.)*step(.9935,s)*smoothstep(.34,.0,u)*yildiz*(.35+1.3*hs(h+19.))*smoothstep(.03,.3,d.y);
  float b=dot(d,ay);g+=vec3(.55,.62,.75)*yildiz*(smoothstep(.99985,.99990,b)*(1.7+.5*sin(d.x*700.)*sin(d.y*600.))+pow(max(b,0.),900.)*.16);}
 g=mix(g,c,m*.85);g+=vec3(1.,.72,.42)*smoothstep(.99990,.99997,dot(d,gunes))*alt*14.*(1.-m*.8);
 gl_FragColor=vec4(mix(g,r*1.25,gorsel*var_),1.);}`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), this.m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.mesh.name = "gokyuzu";
    this.mesh.castShadow = false;
  }
  resim(t: THREE.Texture) {
    this.m.uniforms.resim.value = t;
    this.m.uniforms.var_.value = 1;
  }
  kur(d: IsikDurumu, don: number) {
    const u = this.m.uniforms;
    u.don.value.set(Math.cos(don), Math.sin(don));
    u.gorsel.value = d.gorsel;
    u.ust.value.copy(d.ust);
    u.ufuk.value.copy(d.ufuk);
    u.bulut.value.copy(d.bulut);
    u.gunes.value.copy(d.gunes);
    u.yildiz.value = d.yildiz;
  }
  kapat() {
    this.mesh.geometry.dispose();
    this.m.dispose();
    this.mesh.removeFromParent();
  }
}
