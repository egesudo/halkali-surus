// Ezilmis karin haritasi: oyuncuyla kayan, kenari basa sarilan (toroidal) doku. R: ezilme, G: kenara itilen kar.
// EzikHaritasi yalniz hesaptir ve fizigin okudugu kaba kopyayi tutar; KarIzi ayni damgalari dokuya basar.
import * as THREE from "three";

/** Haritanin eni, metre. */ export const KAR_BOY = 48;
const N = 1024,
  EN_COK = 2048,
  HUCRE = 0.25,
  KN = KAR_BOY / HUCRE,
  /** Pencere bu adimlarla kayar, metre. */ KAYMA = 4;
export const KAR_IZI = {
  karIzi: { value: null as THREE.Texture | null },
  /** xy: pencerenin merkezi, z: acik mi, w: oyuncunun kotu (ust ve alt yol karismasin). */
  karIziHal: { value: new THREE.Vector4(0, 0, 0, 0) },
};
/** x0, z0, x1, z1 */ export type Dikdortgen = [number, number, number, number];
const mod = (a: number, n: number) => ((a % n) + n) % n;

export class EzikHaritasi {
  private kaba = new Uint8Array(KN * KN);
  cx = NaN;
  cz = NaN;
  /** Basilacak damgalar, harita koordinatinda: x0 z0 x1 z1 yaricap guc. */ readonly damga = new Float32Array(EN_COK * 6);
  n = 0;
  get acik() {
    return !Number.isNaN(this.cx);
  }
  private yer(x: number, z: number) {
    return mod(Math.floor(z / HUCRE), KN) * KN + mod(Math.floor(x / HUCRE), KN);
  }
  /** Tekerin ya da ayagin gectigi yer. r: yari en (m), guc: 0..1. */
  bas(ax: number, az: number, bx: number, bz: number, r: number, guc = 1) {
    const L = KAR_BOY,
      y = L / 2 + 0.01;
    if (!(Math.abs(bx - this.cx) <= y && Math.abs(bz - this.cz) <= y)) return;
    // Isinlanan nesne arkasinda cizgi birakmaz
    if (!(Math.hypot(bx - ax, bz - az) <= 6)) [ax, az] = [bx, bz];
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
        this.damga.set([ax - mx + ox, az - mz + oz, bx - mx + ox, bz - mz + oz, r, guc], this.n++ * 6);
      }
    const adim = Math.ceil(Math.hypot(bx - ax, bz - az) / HUCRE) + 1;
    for (let i = 0; i <= adim; i++) {
      const k = this.yer(ax + ((bx - ax) * i) / adim, az + ((bz - az) * i) / adim);
      this.kaba[k] = Math.max(this.kaba[k], guc * 255);
    }
  }
  /** Ezilme, 0..1. Pencere disinda 0. */
  oku(x: number, z: number) {
    return Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz)) < KAR_BOY / 2 ? this.kaba[this.yer(x, z)] / 255 : 0;
  }
  /** Pencereyi kaydirir; bosaltilan dunya dikdortgenlerini dondurur. */
  kaydir(x: number, z: number): Dikdortgen[] {
    const nx = Math.round(x / KAYMA) * KAYMA,
      nz = Math.round(z / KAYMA) * KAYMA,
      H = KAR_BOY / 2,
      dx = nx - this.cx,
      dz = nz - this.cz,
      l: Dikdortgen[] = [];
    if (!dx && !dz && this.acik) return l;
    if (!(Math.abs(dx) < KAR_BOY && Math.abs(dz) < KAR_BOY)) l.push([nx - H, nz - H, nx + H, nz + H]);
    else {
      if (dx) l.push(dx > 0 ? [nx + H - dx, nz - H, nx + H, nz + H] : [nx - H, nz - H, nx - H - dx, nz + H]);
      if (dz) l.push(dz > 0 ? [nx - H, nz + H - dz, nx + H, nz + H] : [nx - H, nz - H, nx + H, nz - H - dz]);
    }
    this.cx = nx;
    this.cz = nz;
    for (const [x0, z0, x1, z1] of l)
      for (let a = x0; a < x1; a += HUCRE) for (let b = z0; b < z1; b += HUCRE) this.kaba[this.yer(a + 0.01, b + 0.01)] = 0;
    return l;
  }
  /** Yagan kar izi kapatir; kat: 1/255'lik adim sayisi. */
  kapan(kat: number) {
    for (let i = 0; i < this.kaba.length; i++) this.kaba[i] = Math.max(0, this.kaba[i] - kat);
  }
  sifirla() {
    this.cx = this.cz = NaN;
    this.n = 0;
  }
}

export class KarIzi {
  private hedef = new THREE.WebGLRenderTarget(N, N, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: false });
  private veri = new THREE.InstancedInterleavedBuffer(new Float32Array(EN_COK * 6), 6).setUsage(THREE.DynamicDrawUsage);
  private geo = new THREE.InstancedBufferGeometry();
  private sahne = new THREE.Scene();
  private dolgu = new THREE.Scene();
  private kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private malzeme: THREE.ShaderMaterial[];
  private birikim = 0;
  constructor(readonly harita: EzikHaritasi) {
    const t = this.hedef.texture;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute("uc", new THREE.InterleavedBufferAttribute(this.veri, 4, 0));
    this.geo.setAttribute("olcu", new THREE.InterleavedBufferAttribute(this.veri, 2, 4));
    const ortak = {
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
    } as const;
    const damga = new THREE.ShaderMaterial({
        ...ortak,
        // Ust uste gecen teker ezikligi toplamaz, en derini kalir
        blendEquation: THREE.MaxEquation,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `attribute vec4 uc; attribute vec2 olcu; varying vec2 p; varying float yb; varying vec2 o;
void main() {
  vec2 d = uc.zw - uc.xy; float l = length(d); vec2 t = l > 1e-4 ? d / l : vec2(0.0, 1.0); float pay = olcu.x * 1.9;
  yb = l * 0.5; o = olcu; p = vec2(position.x * pay, position.y * (yb + pay));
  vec2 w = (uc.xy + uc.zw) * 0.5 + vec2(t.y, -t.x) * p.x + t * p.y;
  gl_Position = vec4(w / ${KAR_BOY.toFixed(1)} * 2.0 - 1.0, 0.0, 1.0);
}`,
        fragmentShader: /* glsl */ `varying vec2 p; varying float yb; varying vec2 o;
void main() {
  float u = length(vec2(p.x, max(0.0, abs(p.y) - yb))) / o.x;
  gl_FragColor = vec4(smoothstep(1.3, 0.55, u), smoothstep(0.85, 1.35, u) * smoothstep(1.9, 1.4, u), 0.0, 1.0) * o.y;
}`,
      }),
      kapanis = new THREE.ShaderMaterial({
        ...ortak,
        blendEquation: THREE.ReverseSubtractEquation,
        uniforms: { k: { value: 0 } },
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "uniform float k;void main(){gl_FragColor=vec4(k);}",
      });
    this.malzeme = [damga, kapanis];
    for (const [s, g, m] of [
      [this.sahne, this.geo, damga],
      [this.dolgu, new THREE.PlaneGeometry(2, 2), kapanis],
    ] as const) {
      const q = new THREE.Mesh(g, m);
      q.frustumCulled = false;
      s.add(q);
    }
  }
  /** Kaymayla giren seritleri siler. */
  private temizle(r: THREE.WebGLRenderer, l: Dikdortgen[]) {
    const renk = r.getClearColor(new THREE.Color()),
      alfa = r.getClearAlpha(),
      t = this.hedef,
      o = N / KAR_BOY;
    r.setClearColor(0, 0);
    t.scissorTest = true;
    for (const [x0, z0, x1, z1] of l)
      for (let a = x0; a < x1;) {
        const u = mod(a, KAR_BOY),
          w = Math.min(x1 - a, KAR_BOY - u);
        for (let b = z0; b < z1;) {
          const v = mod(b, KAR_BOY),
            h = Math.min(z1 - b, KAR_BOY - v);
          t.scissor.set(u * o, v * o, w * o, h * o);
          r.setRenderTarget(t);
          r.clear(true, false, false);
          b += h;
        }
        a += w;
      }
    t.scissorTest = false;
    r.setClearColor(renk, alfa);
  }
  /** Karede bir kez. silinen: bu karede bosalan yerler; dolma: yagan karin izi kapatma hizi, birim/sn; kot: oyuncunun kotu. */
  ciz(r: THREE.WebGLRenderer, silinen: Dikdortgen[], dt: number, dolma: number, kot: number) {
    const { harita: h } = this;
    KAR_IZI.karIzi.value = this.hedef.texture;
    KAR_IZI.karIziHal.value.set(h.cx, h.cz, 1, kot);
    // 8 bitlik dokuda en kucuk adim 1/255'tir: kesir birikir
    this.birikim += dolma * dt * 255;
    const kat = Math.floor(this.birikim);
    this.birikim -= kat;
    if (!h.n && !kat && !silinen.length) return;
    const eski = r.getRenderTarget(),
      oto = r.autoClear;
    r.autoClear = false;
    if (silinen.length) this.temizle(r, silinen);
    r.setRenderTarget(this.hedef);
    if (kat) {
      this.malzeme[1].uniforms.k.value = kat / 255;
      r.render(this.dolgu, this.kam);
      h.kapan(kat);
    }
    if (h.n) {
      this.geo.instanceCount = h.n;
      this.veri.array.set(h.damga.subarray(0, h.n * 6));
      this.veri.clearUpdateRanges();
      this.veri.addUpdateRange(0, h.n * 6);
      this.veri.needsUpdate = true;
      r.render(this.sahne, this.kam);
      h.n = 0;
    }
    r.setRenderTarget(eski);
    r.autoClear = oto;
  }
  kapat() {
    this.hedef.dispose();
    this.geo.dispose();
    this.malzeme.forEach((m) => m.dispose());
    KAR_IZI.karIziHal.value.set(0, 0, 0, 0);
    KAR_IZI.karIzi.value = null;
  }
}

/** Ezilme (x), sirt (y) ve yuksekligin dunyadaki egimi (zw). */
export const KAR_IZI_GLSL = /* glsl */ `
uniform sampler2D karIzi; uniform vec4 karIziHal;
vec4 karIziOku(vec3 w) {
  if (karIziHal.z <= 0.0) return vec4(0.0);
  vec2 k = abs(w.xz - karIziHal.xy) / ${KAR_BOY.toFixed(1)}; float s = (1.0 - smoothstep(0.38, 0.47, max(k.x, k.y))) * (1.0 - smoothstep(3.6, 4.4, abs(w.y - karIziHal.w)));
  if (s <= 0.0) return vec4(0.0);
  const float T = ${(1 / N).toFixed(8)}; const vec2 Y = vec2(-1.0, 0.45);
  vec2 u = w.xz / ${KAR_BOY.toFixed(1)}, a = textureLod(karIzi, u, 0.0).rg, b = textureLod(karIzi, u + vec2(T, 0.0), 0.0).rg, c = textureLod(karIzi, u + vec2(0.0, T), 0.0).rg;
  return vec4(a, dot(b - a, Y), dot(c - a, Y)) * s;
}`;
