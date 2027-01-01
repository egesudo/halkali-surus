// Golgelendirici ve doku isinmasi: surus sirasinda ilk kez gorunen malzeme derlenirken kare donmasin.
import * as THREE from "three";

type Ic = { properties: { get(m: THREE.Material): { uniforms?: Record<string, { value: unknown }> } } };
const malzemeler = (o: THREE.Object3D): THREE.Material[] => {
  const m = (o as THREE.Mesh).material;
  return m ? (Array.isArray(m) ? m : [m]) : [];
};

export class Isinma {
  /** Islik yalniz parcaya bakar; yuklenenler bir daha denenmez. */ private dokular = new WeakSet<THREE.Texture>();
  constructor(
    private r: THREE.WebGLRenderer,
    private s: THREE.Scene,
    private k: THREE.Camera,
    /** Sahnenin cizildigi tampon: renk uzayi programin parcasidir, ekrana gore derlenen program ise yaramaz. */
    private tampon: () => THREE.WebGLRenderTarget | null,
  ) {}
  /** Nesnenin butun malzemelerini arka planda derler, dokularini ekran kartina yollar. Yeni program yoksa beklenecek bir sey de yoktur. */
  isit(o: THREE.Object3D): Promise<unknown> | undefined {
    const { r, s } = this,
      eski = r.getRenderTarget(),
      n = r.info.programs!.length;
    r.setRenderTarget(this.tampon());
    let biter: Promise<unknown>;
    try {
      const hedef = o === s ? undefined : s;
      // Arka planda derleyemeyen kartta compileAsync her cagrida konsola uyari yazar; orada dogrudan derlenir
      if (r.extensions.has("KHR_parallel_shader_compile")) biter = r.compileAsync(o, this.k, hedef);
      else {
        r.compile(o, this.k, hedef);
        biter = Promise.resolve();
      }
    } finally {
      r.setRenderTarget(eski);
    }
    this.dokulariYolla(o);
    return r.info.programs!.length > n ? biter : undefined;
  }
  private dokulariYolla(o: THREE.Object3D) {
    const ozellik = (this.r as unknown as Ic).properties,
      gorulen = new Set<THREE.Material>();
    o.traverse((n) => {
      for (const m of malzemeler(n)) {
        if (gorulen.has(m)) continue;
        gorulen.add(m);
        const degerler = [...Object.values(m), ...Object.values(ozellik.get(m).uniforms ?? {}).map((u) => u?.value)];
        for (const t of degerler) {
          if (!(t instanceof THREE.Texture) || t.isRenderTargetTexture || !t.image || this.dokular.has(t)) continue;
          this.dokular.add(t);
          this.r.initTexture(t);
        }
      }
    });
  }
}
/** Soz belirtilen surede bitmezse beklenmez. */
export const enCok = (p: Promise<unknown>, ms: number) =>
  Promise.race([p.catch(() => undefined), new Promise((c) => setTimeout(c, ms))]);
