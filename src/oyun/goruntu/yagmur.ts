// Yagmur damlalari ve kar taneleri: gozun cevresindeki kutuda donen cizgi ya da benekler. Butun hareket ekran kartinda, tek cizim.
import * as THREE from "three";
const KUTU = new THREE.Vector3(26, 15, 26),
  /** Tane savrularak iner; hizlanan gozun onunde cizgiye uzar. */
  KAR_KOSE = `attribute vec4 tohum;uniform float zaman;uniform vec3 goz,hiz,kutu;varying float a;varying vec2 x;
void main(){vec3 v=vec3(.55,-(1.05+.7*tohum.w),.35);vec3 c=tohum.xyz*kutu+v*zaman;c.xz+=.35*vec2(sin(zaman*(.7+tohum.w)+tohum.x*40.),cos(zaman*(.6+tohum.z)+tohum.y*40.));c=mod(c-goz,kutu)-kutu*.5+goz;
 float u=distance(c,cameraPosition),r=(.0065+.008*tohum.w)+.00042*u;vec3 b=(v-hiz)*.03;float l=length(b);vec3 g=normalize(cameraPosition-c),d=l>.0001?b/l:vec3(0.,1.,0.);d=normalize(d-g*dot(d,g)+vec3(0.,.0001,0.));vec3 s=cross(d,g);
 x=vec2(position.x,position.y*2.-1.);a=smoothstep(.5,1.6,u)*(1.-smoothstep(9.5,13.,u))/(1.+l*9.);gl_Position=projectionMatrix*viewMatrix*vec4(c+d*x.y*(r+l*.5)+s*x.x*r,1.);}`,
  KAR_RENK = `uniform vec3 renk;uniform float guc;varying float a;varying vec2 x;void main(){float r=dot(x,x);if(r>1.)discard;gl_FragColor=vec4(renk,guc*a*(1.-r*r));}`;
export class Yagmur {
  readonly mesh: THREE.Mesh;
  private m: THREE.ShaderMaterial;
  private g = new THREE.InstancedBufferGeometry();
  private ortu = 0;
  constructor(
    private adet: number,
    private kar = false,
  ) {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    const t = new Float32Array(adet * 4);
    for (let i = 0; i < t.length; i++) t[i] = Math.random();
    this.g.setAttribute("tohum", new THREE.InstancedBufferAttribute(t, 4));
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        zaman: { value: 0 },
        goz: { value: new THREE.Vector3() },
        hiz: { value: new THREE.Vector3() },
        renk: { value: new THREE.Color() },
        guc: { value: 0 },
        kutu: { value: KUTU },
      },
      vertexShader: kar
        ? KAR_KOSE
        : `attribute vec4 tohum;uniform float zaman;uniform vec3 goz,hiz,kutu;varying float a;varying float x;
void main(){vec3 v=vec3(1.1,-(8.5+2.5*tohum.w),.7);vec3 c=mod(tohum.xyz*kutu+v*zaman-goz,kutu)-kutu*.5+goz;
 vec3 b=v-hiz*.75;vec3 d=normalize(b)*(.26+.2*tohum.w+length(hiz)*.012);vec3 g=normalize(cameraPosition-c),s=normalize(cross(d,g));
 float u=distance(c,cameraPosition);vec3 p=c+d*position.y+s*position.x*(.0022+.00055*u);x=position.x;
 a=smoothstep(.6,2.2,u)*(1.-smoothstep(9.,13.,u));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      // Cizgi pikselden ince: kenar ornegi cizginin disina duser, x 1'i asar; kisilmazsa saydamlik eksiye gecip siyah benek birakir
      fragmentShader: kar
        ? KAR_RENK
        : `uniform vec3 renk;uniform float guc;varying float a;varying float x;void main(){gl_FragColor=vec4(renk,guc*a*clamp(1.-x*x,.3,1.));}`,
    });
    this.mesh = new THREE.Mesh(this.g, this.m);
    this.mesh.name = kar ? "kar" : "yagmur";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
    this.mesh.visible = false;
  }
  /** guc: yagmurun siddeti 0..1; ortulu: gozun ustu kapali (kopru alti). */
  guncelle(dt: number, k: THREE.Vector3, hiz: THREE.Vector3, guc: number, ortulu: boolean, renk: THREE.Color, isik: number) {
    this.ortu += ((ortulu ? 1 : 0) - this.ortu) * Math.min(1, dt * 7);
    const g = guc * (1 - this.ortu),
      u = this.m.uniforms;
    this.mesh.visible = g > 0.01;
    // Kutunun tam kati: uzun oyunda kayan nokta payi kaybolmasin
    u.zaman.value = (u.zaman.value + dt) % 2600;
    u.goz.value.copy(k);
    u.hiz.value.lerp(hiz, Math.min(1, dt * 6));
    u.renk.value.copy(renk).multiplyScalar(1.5).addScalar(isik);
    u.guc.value = (this.kar ? 0.85 : 0.34) * Math.min(1, g * 1.5);
    this.g.instanceCount = Math.ceil(this.adet * g);
  }
  kapat() {
    this.g.dispose();
    this.m.dispose();
    this.mesh.removeFromParent();
  }
}
