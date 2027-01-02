// Arac aynalari: surucunun gozu aynaya gore yansitilir, arkadaki sahne oradan kucuk bir dokuya cizilir.
// Her iki karede bir tek ayna yenilenir; ana goruntunun cizim sayisi boylece sinirli kalir.
import * as THREE from "three";

export interface AynaYeri {
  /** Camin ortasi, aracin olculerinde. */ yer: readonly [x: number, y: number, z: number];
  en: number;
  boy: number;
  /** Aynanin ortasinda gorunen dogrultu. */ bakis: readonly [x: number, y: number, z: number];
  /** Bombeli ayna daha genis alan gosterir: duz aynaya orani. */ bombe: number;
  /** Carpinca kopabilen ayna. */ parca?: "solAyna" | "sagAyna";
}
/** Ana kameranin gormedigi ama aynada gorunen nesneler. */
export const AYNA_KATMANI = 6;
const ARA = 2,
  MENZIL = 260,
  PIKSEL = 2600,
  kesitler: THREE.Frustum[] = [];
/** Kure bir aynada gorunebilir mi; arac, agac ve insan listeleri bunu ana kadraja ekler. */
export const aynada = (k: THREE.Sphere) => kesitler.some((f) => f.intersectsSphere(k));

const n = new THREE.Vector3(),
  c = new THREE.Vector3(),
  e = new THREE.Vector3(),
  sag = new THREE.Vector3(),
  ust = new THREE.Vector3(),
  P = new THREE.Matrix4();

/** Gozu aynanin arkasina yansitir ve kamerayi camin cercevesine oturtur; yer ve goz aracin olculerinde, M arac -> dunya. */
export function aynaKamerasi(k: THREE.PerspectiveCamera, a: AynaYeri, goz: THREE.Vector3, M: THREE.Matrix4) {
  c.set(...a.yer);
  // Ayna, goz ile bakilan dogrultunun tam ortasina donuktur
  n.subVectors(goz, c)
    .normalize()
    .add(e.set(...a.bakis).normalize())
    .normalize();
  const d = e.subVectors(goz, c).dot(n);
  e.copy(goz).addScaledVector(n, -2 * d);
  sag.crossVectors(n, ust.set(0, 1, 0)).normalize();
  ust.crossVectors(sag, n);
  c.sub(e);
  const x = c.dot(sag),
    y = c.dot(ust),
    w = (a.en * a.bombe) / 2,
    h = (a.boy * a.bombe) / 2;
  k.near = d;
  k.far = MENZIL;
  k.projectionMatrix.makePerspective(x - w, x + w, y + h, y - h, d, MENZIL);
  k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
  // Yon diliminin hesabi icin: kaymis kadraji saran duzgun kadraj
  k.fov = (Math.atan((Math.abs(y) + h) / d) * 360) / Math.PI;
  k.aspect = (Math.abs(x) + w) / (Math.abs(y) + h);
  k.matrixWorld.makeBasis(sag, ust, n.negate()).setPosition(e).premultiply(M);
  k.matrixWorldInverse.copy(k.matrixWorld).invert();
}
interface Ayna {
  a: AynaYeri;
  levha: THREE.Mesh;
  hedef: THREE.WebGLRenderTarget;
  k: THREE.PerspectiveCamera;
  f: THREE.Frustum;
}
export class Aynalar {
  private l: Ayna[] = [];
  private grup = new THREE.Group();
  private yerler?: readonly AynaYeri[];
  private kare = 0;
  private sira = 0;
  /** Son yenilenen aynanin cizim sayisi. */ cizim = 0;
  constructor(private s: THREE.Scene) {
    this.grup.matrixAutoUpdate = false;
    this.grup.visible = false;
    s.add(this.grup);
  }
  get acik() {
    return this.grup.visible;
  }
  private kur(yerler: readonly AynaYeri[]) {
    this.bosalt();
    this.yerler = yerler;
    for (const a of yerler) {
      const hedef = new THREE.WebGLRenderTarget(Math.round(a.en * PIKSEL), Math.round(a.boy * PIKSEL), {
          type: THREE.HalfFloatType,
          samples: 4,
        }),
        g = (a.parca ? new THREE.CircleGeometry(0.5, 32).scale(a.en, a.boy, 1) : new THREE.PlaneGeometry(a.en, a.boy)).rotateY(
          Math.PI,
        ),
        uv = g.attributes.uv,
        k = new THREE.PerspectiveCamera();
      // Dokunun sagi aracin solu: ayna goruntusu
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const levha = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: hedef.texture, color: 0xdfe5e8, fog: false }));
      levha.position.set(...a.yer);
      levha.name = "ayna";
      levha.userData.hedef = hedef;
      k.matrixAutoUpdate = k.matrixWorldAutoUpdate = false;
      k.layers.enable(AYNA_KATMANI);
      this.grup.add(levha);
      this.l.push({ a, levha, hedef, k, f: new THREE.Frustum() });
    }
  }
  /** Her karede, arac ve surucu yerine oturduktan sonra. goz aracin olculerinde; eksik: kopmus parcalar. */
  yerlestir(yerler: readonly AynaYeri[], M: THREE.Matrix4, goz: THREE.Vector3, eksik: (ad: string) => boolean) {
    if (this.yerler !== yerler) this.kur(yerler);
    this.grup.visible = true;
    this.grup.matrix.copy(M);
    this.grup.matrixWorldNeedsUpdate = true;
    kesitler.length = 0;
    for (const q of this.l) {
      q.levha.visible = !(q.a.parca && eksik(q.a.parca));
      if (!q.levha.visible) continue;
      aynaKamerasi(q.k, q.a, goz, M);
      q.f.setFromProjectionMatrix(P.multiplyMatrices(q.k.projectionMatrix, q.k.matrixWorldInverse));
      kesitler.push(q.f);
    }
  }
  gizle() {
    if (!this.grup.visible) return;
    this.grup.visible = false;
    kesitler.length = 0;
  }
  /** Sirasi gelen aynayi cizer; once: ana goruntunun gizlediklerini ac, surucunun basini goster; sonra: geri al. */
  ciz(r: THREE.WebGLRenderer, once: (k: THREE.PerspectiveCamera) => void, sonra: () => void) {
    if (!this.acik || this.kare++ % ARA) return;
    const l = this.l.filter((q) => q.levha.visible),
      q = l[this.sira++ % Math.max(1, l.length)];
    if (!q) return;
    once(q.k);
    const eski = r.getRenderTarget(),
      g = r.shadowMap.autoUpdate,
      a = r.autoClear,
      ilk = r.info.render.calls;
    this.grup.visible = false;
    r.shadowMap.autoUpdate = false;
    r.autoClear = true;
    r.setRenderTarget(q.hedef);
    r.render(this.s, q.k);
    r.setRenderTarget(eski);
    r.shadowMap.autoUpdate = g;
    r.autoClear = a;
    this.grup.visible = true;
    this.cizim = r.info.render.calls - ilk;
    sonra();
  }
  private bosalt() {
    for (const { levha, hedef } of this.l) {
      this.grup.remove(levha);
      levha.geometry.dispose();
      (levha.material as THREE.Material).dispose();
      hedef.dispose();
    }
    this.l = [];
    kesitler.length = 0;
  }
  kapat() {
    this.bosalt();
    this.s.remove(this.grup);
  }
}
