// Ezilmis karin haritasi: oyuncuyla kayan, kenari basa sarilan (toroidal) doku. R: ezilme, G: kenara itilen kar.
import * as THREE from "three";

export const KAR_IZI = {
  karIzi: { value: null as THREE.Texture | null },
  /** xy: pencerenin merkezi, z: boyu (m), w: bir texel (uv); z = 0 ise kapali. */
  karIziHal: { value: new THREE.Vector4(0, 0, 0, 0) },
};
const EN_COK = 512,
  /** Pencere bu adimlarla kayar, metre. */ KAYMA = 4;

export class KarIzi {
  /** CPU'daki kaba kopya: fizik ekran kartindan okuyamaz. */
  private kaba: Uint8Array;
  private readonly kn: number;
  private hedef: THREE.WebGLRenderTarget;
  private veri = new THREE.InstancedBufferAttribute(new Float32Array(EN_COK * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private ek = new THREE.InstancedBufferAttribute(new Float32Array(EN_COK * 2), 2).setUsage(THREE.DynamicDrawUsage);
  private geo = new THREE.InstancedBufferGeometry();
  private sahne = new THREE.Scene();
  private dolgu = new THREE.Scene();
  private kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private kapat_: THREE.ShaderMaterial;
  private n = 0;
  private cx = NaN;
  private cz = NaN;
  private iyilesme = 0;
  constructor(
    readonly boy = 48,
    readonly N = 1024,
    private hucre = 0.25,
  ) {
    this.kn = Math.round(boy / hucre);
    this.kaba = new Uint8Array(this.kn * this.kn);
    this.hedef = new THREE.WebGLRenderTarget(N, N, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: false });
    const t = this.hedef.texture;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute("uc", this.veri);
    this.geo.setAttribute("olcu", this.ek);
    const damga = new THREE.ShaderMaterial({
      // Ust uste gecen teker ezikligi toplamaz, en derini kalir
      blending: THREE.CustomBlending,
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { boy: { value: boy } },
      vertexShader: /* glsl */ `attribute vec4 uc; attribute vec2 olcu; uniform float boy; varying vec2 p; varying float yb; varying vec2 o;
void main() {
  vec2 d = uc.zw - uc.xy; float l = length(d); vec2 t = l > 1e-4 ? d / l : vec2(0.0, 1.0); float pay = olcu.x * 1.9;
  yb = l * 0.5; o = olcu; p = vec2(position.x * pay, position.y * (yb + pay));
  vec2 w = (uc.xy + uc.zw) * 0.5 + vec2(t.y, -t.x) * p.x + t * p.y;
  gl_Position = vec4(w / boy * 2.0 - 1.0, 0.0, 1.0);
}`,
      fragmentShader: /* glsl */ `varying vec2 p; varying float yb; varying vec2 o;
void main() {
  float u = length(vec2(p.x, max(0.0, abs(p.y) - yb))) / o.x;
  gl_FragColor = vec4(smoothstep(1.3, 0.55, u), smoothstep(0.85, 1.35, u) * smoothstep(1.9, 1.4, u), 0.0, 1.0) * o.y;
}`,
    });
    const q = new THREE.Mesh(this.geo, damga);
    q.frustumCulled = false;
    this.sahne.add(q);
    this.kapat_ = new THREE.ShaderMaterial({
      blending: THREE.CustomBlending,
      blendEquation: THREE.ReverseSubtractEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      uniforms: { k: { value: 0 } },
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: "uniform float k;void main(){gl_FragColor=vec4(k);}",
    });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.kapat_);
    f.frustumCulled = false;
    this.dolgu.add(f);
  }
  private mod(a: number, n: number) {
    return ((a % n) + n) % n;
  }
  /** Tekerin ya da ayagin bu karede gectigi yer. r: yari en (m), guc: 0..1. */
  bas(ax: number, az: number, bx: number, bz: number, r: number, guc = 1) {
    const L = this.boy,
      y = L / 2 - r * 2;
    if (Math.abs(bx - this.cx) > y || Math.abs(bz - this.cz) > y) return;
    if (Math.hypot(bx - ax, bz - az) > 6) [ax, az] = [bx, bz];
    // Dikise denk gelen damga karsi kenara da yazilir
    const mx = Math.floor((ax + bx) / 2 / L) * L,
      mz = Math.floor((az + bz) / 2 / L) * L,
      p = r * 2;
    for (const ox of [0, -L, L])
      for (const oz of [0, -L, L]) {
        const x0 = Math.min(ax, bx) - mx + ox - p,
          x1 = Math.max(ax, bx) - mx + ox + p,
          z0 = Math.min(az, bz) - mz + oz - p,
          z1 = Math.max(az, bz) - mz + oz + p;
        if (x1 < 0 || x0 > L || z1 < 0 || z0 > L || this.n >= EN_COK) continue;
        this.veri.setXYZW(this.n, ax - mx + ox, az - mz + oz, bx - mx + ox, bz - mz + oz);
        this.ek.setXY(this.n++, r, guc);
      }
    const adim = Math.ceil(Math.hypot(bx - ax, bz - az) / this.hucre) + 1;
    for (let i = 0; i <= adim; i++) {
      const k = this.yer(ax + ((bx - ax) * i) / adim, az + ((bz - az) * i) / adim);
      this.kaba[k] = Math.max(this.kaba[k], guc * 255);
    }
  }
  private yer(x: number, z: number) {
    return this.mod(Math.floor(z / this.hucre), this.kn) * this.kn + this.mod(Math.floor(x / this.hucre), this.kn);
  }
  /** Fizigin okudugu ezilme, 0..1. Pencere disinda 0. */
  oku(x: number, z: number) {
    return Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz)) < this.boy / 2 ? this.kaba[this.yer(x, z)] / 255 : 0;
  }
  /** Pencereyi kaydirir, giren seritleri bosaltir; yeni: bosaltilan dunya dikdortgeni (serit izleri buraya on basilir). */
  merkez(r: THREE.WebGLRenderer, x: number, z: number, yeni?: (x0: number, z0: number, x1: number, z1: number) => void) {
    const nx = Math.round(x / KAYMA) * KAYMA,
      nz = Math.round(z / KAYMA) * KAYMA,
      H = this.boy / 2,
      l: [number, number, number, number][] = [];
    if (nx === this.cx && nz === this.cz) return;
    const dx = nx - this.cx,
      dz = nz - this.cz;
    if (!(Math.abs(dx) < this.boy && Math.abs(dz) < this.boy)) l.push([nx - H, nz - H, nx + H, nz + H]);
    else {
      if (dx) l.push(dx > 0 ? [nx + H - dx, nz - H, nx + H, nz + H] : [nx - H, nz - H, nx - H - dx, nz + H]);
      if (dz) l.push(dz > 0 ? [nx - H, nz + H - dz, nx + H, nz + H] : [nx - H, nz - H, nx + H, nz - H - dz]);
    }
    this.cx = nx;
    this.cz = nz;
    const eski = r.getRenderTarget(),
      renk = r.getClearColor(new THREE.Color()),
      alfa = r.getClearAlpha(),
      t = this.hedef,
      o = this.N / this.boy;
    r.setClearColor(0, 0);
    t.scissorTest = true;
    for (const [x0, z0, x1, z1] of l) {
      for (let a = x0; a < x1;) {
        const u = this.mod(a, this.boy),
          w = Math.min(x1 - a, this.boy - u);
        for (let b = z0; b < z1;) {
          const v = this.mod(b, this.boy),
            h = Math.min(z1 - b, this.boy - v);
          t.scissor.set(u * o, v * o, w * o, h * o);
          r.setRenderTarget(t);
          r.clear(true, false, false);
          b += h;
        }
        a += w;
      }
      for (let a = x0; a < x1; a += this.hucre)
        for (let b = z0; b < z1; b += this.hucre) this.kaba[this.yer(a + 0.01, b + 0.01)] = 0;
      yeni?.(x0, z0, x1, z1);
    }
    t.scissorTest = false;
    r.setRenderTarget(eski);
    r.setClearColor(renk, alfa);
    KAR_IZI.karIzi.value = t.texture;
    KAR_IZI.karIziHal.value.set(nx, nz, this.boy, 1 / this.N);
  }
  /** Karede bir kez: birikenleri basar; kar yagiyorsa (dolma: birim/sn) izler yavas yavas kapanir. */
  ciz(r: THREE.WebGLRenderer, dt: number, dolma: number) {
    this.iyilesme += dolma * dt * 255;
    const kat = Math.floor(this.iyilesme);
    if (!this.n && !kat) return;
    const eski = r.getRenderTarget(),
      oto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(this.hedef);
    if (kat) {
      // 8 bitlik dokuda en kucuk adim 1/255'tir: kesir birikir
      this.iyilesme -= kat;
      this.kapat_.uniforms.k.value = kat / 255;
      r.render(this.dolgu, this.kam);
      for (let i = 0; i < this.kaba.length; i++) this.kaba[i] = Math.max(0, this.kaba[i] - kat);
    }
    if (this.n) {
      this.geo.instanceCount = this.n;
      this.veri.needsUpdate = this.ek.needsUpdate = true;
      r.render(this.sahne, this.kam);
      this.n = 0;
    }
    r.setRenderTarget(eski);
    r.autoClear = oto;
  }
  kapat() {
    this.hedef.dispose();
    this.geo.dispose();
    KAR_IZI.karIziHal.value.set(0, 0, 0, 0);
  }
}

/** Ezilme (x), sirt (y) ve yuksekligin dunyadaki egimi (zw). KAR_GLSL'den sonra gelir. */
export const KAR_IZI_GLSL = /* glsl */ `
uniform sampler2D karIzi; uniform vec4 karIziHal;
vec4 karIziOku(vec2 p) {
  if (karIziHal.z <= 0.0) return vec4(0.0);
  vec2 k = abs(p - karIziHal.xy) / karIziHal.z; float s = 1.0 - smoothstep(0.36, 0.46, max(k.x, k.y));
  if (s <= 0.0) return vec4(0.0);
  vec2 u = p / karIziHal.z, a = textureLod(karIzi, u, 0.0).rg, b = textureLod(karIzi, u + vec2(karIziHal.w, 0.0), 0.0).rg, c = textureLod(karIzi, u + vec2(0.0, karIziHal.w), 0.0).rg;
  const vec2 Y = vec2(-1.0, 0.45);
  return vec4(a, dot(b - a, Y), dot(c - a, Y)) * s;
}`;
/** islakEkle'nin urettigi govdeye uc kucuk ek: ortu incelir, renk koyulasir, kenar kabarir. */
export function karIziEkle(s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, KAR_IZI);
  const tak = (ara: string, koy: string) => {
    if (!s.fragmentShader.includes(ara)) throw new Error("kar izi: golgelendirici degismis: " + ara.slice(0, 40));
    s.fragmentShader = s.fragmentShader.replace(ara, koy);
  };
  tak("float karOrtu(", KAR_IZI_GLSL + "\nfloat karOrtu(");
  tak("karli = kc;", "vec4 kz = karIziOku(kw.xz); kc *= 1.0 - 0.72 * kz.x; karli = kc;");
  tak(
    "diffuseColor.rgb = mix(diffuseColor.rgb, kr, kc);",
    "kr *= mix(vec3(1.0), vec3(0.50, 0.52, 0.56), kz.x); kr *= 1.0 + 0.10 * kz.y; diffuseColor.rgb = mix(diffuseColor.rgb, kr, kc);",
  );
  tak(
    "normal = normalize(mix(normal, normalize(vNormal), kc));",
    "normal = normalize(mix(normal, normalize(vNormal), kc)); normal = normalize(normal - (viewMatrix * vec4(kz.z, 0.0, kz.w, 0.0)).xyz * 0.6 * ku);",
  );
}
