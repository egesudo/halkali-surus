// Kivilcim, kirinti, lastik dumani, toz ve su serpintisi: tek cizim, hareket ekran kartinda.
import * as THREE from "three";

export const TUR = { duman: 0, toz: 1, su: 2, kivilcim: 3, kirinti: 4, cam: 5, meyve: 6 } as const;
const RENK =
  "vec3[7](vec3(.82,.83,.86),vec3(.62,.52,.4),vec3(.78,.84,.92),vec3(1.),vec3(.06),vec3(.75,.85,.88),vec3(.85,.3,.06))";
export class Parcacik {
  readonly mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private m: THREE.ShaderMaterial;
  private a: THREE.InstancedBufferAttribute[];
  private i = 0;
  private bitis = 0;
  private zaman = 1;
  private kirli = false;
  constructor(private adet: number) {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ["aP", "aV", "aE"].map((ad) => {
      const q = new THREE.InstancedBufferAttribute(new Float32Array(adet * 4), 4).setUsage(THREE.DynamicDrawUsage);
      this.g.setAttribute(ad, q);
      return q;
    });
    this.g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { zaman: { value: 0 }, isik: { value: new THREE.Color() } },
      vertexShader: `attribute vec4 aP,aV,aE;uniform float zaman;varying vec2 u;varying float o;varying float alfa;flat varying int tur;
void main(){float y=zaman-aP.w;o=y/max(aV.w,.001);u=position.xy;alfa=aE.y;tur=int(aE.z+.5);if(aV.w<=0.||o<0.||o>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 c,sag=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),yuk=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float b=aE.x;
 if(tur<3){c=aP.xyz+aV.xyz*(1.-exp(-2.4*y))/2.4+vec3(0.,tur==2?-1.6*y*y:.3*y,0.);b*=1.+(tur==2?2.2:3.4)*sqrt(o);}
 else{c=aP.xyz+aV.xyz*y+vec3(0.,-4.9*y*y,0.);c.y=max(c.y,aE.w+.012);
  if(tur==3){vec3 h=aV.xyz+vec3(0.,-9.8*y,0.);yuk=normalize(h+vec3(0.,.001,0.))*(.6+length(h)*.9);sag=normalize(cross(yuk,cameraPosition-c));}
  else{float q=aP.x*7.+y*17.;vec3 s=sag;sag=s*cos(q)+yuk*sin(q);yuk=yuk*cos(q*.7)-s*sin(q*.7);}}
 gl_Position=projectionMatrix*viewMatrix*vec4(c+(sag*u.x+yuk*u.y)*b,1.);}`,
      fragmentShader: `uniform vec3 isik;varying vec2 u;varying float o;varying float alfa;flat varying int tur;
void main(){if(tur==3){float k=max(0.,1.-abs(u.x))*max(0.,1.-o);gl_FragColor=vec4(mix(vec3(9.,4.2,1.3),vec3(4.,.7,.08),o)*k*alfa,0.);return;}
 vec3 r=${RENK}[tur]*isik;if(tur>3){gl_FragColor=vec4(r,1.);return;}
 float d=dot(u,u);if(d>1.)discard;float a=alfa*(1.-d)*(1.-d)*(1.-o)*smoothstep(0.,.08,o);gl_FragColor=vec4(r*a,a);}`,
    });
    this.mesh = new THREE.Mesh(this.g, this.m);
    this.mesh.name = "parcacik";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    this.mesh.visible = false;
  }
  at(
    tur: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    omur: number,
    boy: number,
    alfa = 1,
    zemin = y - 1,
  ) {
    const i = this.i,
      [p, v, e] = this.a;
    this.i = (i + 1) % this.adet;
    p.setXYZW(i, x, y, z, this.zaman);
    v.setXYZW(i, vx, vy, vz, omur);
    e.setXYZW(i, boy, alfa, tur, zemin);
    this.bitis = Math.max(this.bitis, this.zaman + omur);
    this.g.instanceCount = Math.max(this.g.instanceCount, i + 1);
    this.kirli = true;
  }
  guncelle(dt: number, isik: THREE.Color, ek: number) {
    this.zaman += dt;
    this.m.uniforms.zaman.value = this.zaman;
    this.m.uniforms.isik.value.copy(isik).addScalar(ek);
    this.mesh.visible = this.zaman < this.bitis;
    if (!this.mesh.visible) this.i = this.g.instanceCount = 0;
    if (this.kirli) this.a.forEach((q) => (q.needsUpdate = true));
    this.kirli = false;
  }
  kapat() {
    this.g.dispose();
    this.m.dispose();
    this.mesh.removeFromParent();
  }
}
