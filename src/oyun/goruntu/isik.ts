import { N8AOPostPass } from "n8ao";
import {
  BloomEffect,
  BrightnessContrastEffect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  type Pass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import * as THREE from "three";
import { sekenIsik } from "./gok-pay";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import type { KaliteAyari } from "./kalite";
import "./gece";
import { GOLGE, UzakGolge } from "./golge";
import { Gokyuzu } from "./gokyuzu";
import { Keskinlik } from "./keskin";
import { Alisma, IsikOlcer } from "./pozlama";
import { golgeKatmaniAc } from "../dunya/orten";
import { ISLAK, YANSIMA_KATMANI } from "./yansima/islak";
import { KupYansima } from "./yansima/kup";
import { YerYansimasi } from "./yansima/yer";
import { ikili } from "../yukle";
import { ILK_SAAT, isikDurumu, type IsikDurumu } from "../zaman";

// Camdaki gunes parlamasi yarim duyarlikli tamponu tasirir; tasan tek piksel isimayla butun ekrani karartir.
if (!THREE.ShaderChunk.opaque_fragment.includes("vec3( 40.0 )"))
  THREE.ShaderChunk.opaque_fragment += "\ngl_FragColor.rgb = clamp( gl_FragColor.rgb, vec3( 0.0 ), vec3( 40.0 ) );";

/** Gunes yonu gokyuzu gorselindeki gunesle aynidir (isik.hdr'nin en parlak noktasi). */
export const GUNES = new THREE.Vector3(0.553, 0.743, 0.377).normalize();

export class Isik {
  readonly gunes = new THREE.DirectionalLight(0xffe9c4, 4.1);
  private birlesim?: EffectComposer;
  /** Hiz olcumunde her gecisin basinda cagrilir. */ gecis?: (ad: string) => void;
  private alan = 100;
  private boyut = 2048;
  private uzak?: UzakGolge;
  private kup?: KupYansima;
  private yer?: EffectPass;
  /** Yansima haritasinin merkezi: oyuncu. */ readonly merkez = new THREE.Vector3();
  private zaman = 0;
  readonly alisma = new Alisma();
  readonly olcer = new IsikOlcer();
  private keskin = new Keskinlik();
  /** Saatin pozu ve o saatte beklenen ortalama parlaklik. */ private poz: [number, number] = [1, 0];
  private atik: { dispose(): void }[] = [];
  private yari = new THREE.HemisphereLight(0xbfd4ea, 0x8a8378, 0.35);
  private gok = new Gokyuzu(GUNES);
  private yon = GUNES.clone();
  constructor(
    private r: THREE.WebGLRenderer,
    private s: THREE.Scene,
    private k: THREE.PerspectiveCamera,
  ) {
    r.shadowMap.enabled = true;
    golgeKatmaniAc(r);
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    // Kare icinde sahne birkac kez cizilir (yansima kupu, uzak golge); golge haritasi yalniz ana cizimde yenilenir
    r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.NoToneMapping;
    const g = this.gunes;
    g.castShadow = true;
    g.shadow.bias = -0.00025;
    g.shadow.normalBias = 0.035;
    g.shadow.camera.near = 1;
    g.shadow.camera.far = 320;
    // Isiklar yansima katmaninda da olmali: isik sayisi degisirse butun malzemeler yeniden derlenir
    g.layers.enable(YANSIMA_KATMANI);
    this.yari.layers.enable(YANSIMA_KATMANI);
    s.add(g, g.target);
    s.fog = new THREE.FogExp2(0xb4c3d2, 0.0016);
    s.add(this.yari, this.gok.mesh);
    this.saat(isikDurumu(ILK_SAAT));
  }
  /** Gunun saatine gore isik, gok ve sis; her karede cagrilabilir. */
  saat(d: IsikDurumu) {
    // Kucuk adimlarla: her karede donen golge haritasi kenarlari titretir
    if (this.yon.dot(d.yon) < 0.9999997) this.yon.copy(d.yon);
    this.gunes.color.copy(d.isik);
    this.gunes.intensity = d.guc;
    this.yari.color.copy(d.yariUst);
    this.yari.groundColor.copy(d.yariAlt);
    this.yari.intensity = d.yari;
    const sis = this.s.fog as THREE.FogExp2;
    sis.color.copy(d.sis);
    sis.density = d.sisYogunlugu;
    this.s.environmentIntensity = d.cevre;
    this.poz = [d.poz, d.parlaklik];
    const don = Math.atan2(d.gunes.x, d.gunes.z) - Math.atan2(GUNES.x, GUNES.z);
    this.s.environmentRotation.set(0, don, 0);
    this.gok.kur(d, don, this.zaman);
    // Bulutlar ruzgarla kayar; kapali havada gunes zaten dagilmistir
    const acik = 1 - d.kapali,
      gunduz = THREE.MathUtils.smoothstep(d.gunes.y, 0.02, 0.2);
    GOLGE.bulutGolge.value.set((this.zaman * 5.5) % 20000, (this.zaman * 2.4) % 20000, 0.5 * acik * gunduz);
    sekenIsik(d.gunes, d.isik, acik * gunduz);
    GOLGE.pusYon.value.copy(d.gunes);
    GOLGE.pusRenk.value.copy(d.isik).multiplyScalar(0.55 * acik * THREE.MathUtils.smoothstep(d.gunes.y, -0.05, 0.08));
  }
  /** Gokyuzu ve cevre isigi; inmezse duz gokyuzu kalir. */
  async yukle(kok: string, doku: "yuksek" | "dusuk") {
    const [h, g] = await Promise.all([
      ikili(kok + "gok/isik.hdr", (a) => new HDRLoader().loadAsync(a)),
      ikili(`${kok}gok/gorunum-${doku}.webp`, (a) => new THREE.TextureLoader().loadAsync(a)),
    ]);
    // Resimdeki gunes kirpilir: golgesiz ikinci bir gunes olup butun golgeleri aciyordu. Gunesi yalniz `gunes` isigi verir.
    const v = h.image.data as Uint16Array,
      ust = THREE.DataUtils.toHalfFloat(12);
    for (let i = 0; i < v.length; i++) if (v[i] > ust) v[i] = ust;
    h.mapping = g.mapping = THREE.EquirectangularReflectionMapping;
    g.colorSpace = THREE.SRGBColorSpace;
    // Gok hep yakin olcuden gorunur: kucultulmus kopyalari yer tutmasin
    g.generateMipmaps = false;
    g.minFilter = THREE.LinearFilter;
    const p = new THREE.PMREMGenerator(this.r),
      c = p.fromEquirectangular(h);
    h.dispose();
    p.dispose();
    this.s.environment = c.texture;
    this.gok.resim(g);
    this.atik.push(c, g);
  }
  kur(a: KaliteAyari) {
    const g = this.gunes.shadow;
    this.alan = a.golgeAlani;
    this.boyut = a.golge;
    g.mapSize.set(a.golge, a.golge);
    g.map?.dispose();
    g.map = null;
    const y = a.golgeAlani / 2;
    Object.assign(g.camera, { left: -y, right: y, top: y, bottom: -y });
    g.camera.updateProjectionMatrix();
    this.uzak?.kapat();
    this.uzak = a.uzakGolge ? new UzakGolge(a.uzakGolge, a.uzakGolgeAlani) : undefined;
    GOLGE.golgeAyar.value.set(
      a.uzakGolge ? 1 : 0,
      a.uzakGolgeAlani / (a.uzakGolge || 1),
      a.yumusakGolge ? 1 : 0,
      1 / (a.uzakGolge || 1),
    );
    this.birlesim?.dispose();
    this.keskin = new Keskinlik();
    const b = (this.birlesim = new EffectComposer(this.r, { frameBufferType: THREE.HalfFloatType, multisampling: a.ornek }));
    const w = this.r.domElement.clientWidth || 1,
      h = this.r.domElement.clientHeight || 1;
    const sahne = new RenderPass(this.s, this.k),
      adlar = new Map<Pass, string>([[sahne, "dünya ve gölge"]]);
    b.addPass(sahne);
    if (a.ao) {
      const n = new N8AOPostPass(this.s, this.k, w, h);
      Object.assign(n.configuration, {
        aoRadius: 1.6,
        distanceFalloff: 0.8,
        intensity: 2.6,
        halfRes: true,
        depthAwareUpsampling: true,
        gammaCorrection: false,
      });
      n.setQualityMode("Medium");
      // Saydam nesne gorunce kendiliginden acilan kip butun sahneyi her karede iki kez daha cizer
      (n as unknown as { autoDetectTransparency: boolean }).autoDetectTransparency = false;
      n.configuration.transparencyAware = false;
      adlar.set(n, "köşe gölgesi");
      b.addPass(n);
    }
    this.kup?.kapat();
    this.kup = a.yansima ? new KupYansima(this.s) : undefined;
    this.yer = a.yansima ? new EffectPass(this.k, new YerYansimasi(this.k)) : undefined;
    if (this.yer) {
      adlar.set(this.yer, "yer yansıması");
      b.addPass(this.yer);
    }
    b.addPass(
      new EffectPass(
        this.k,
        ...(a.isima
          ? [new BloomEffect({ luminanceThreshold: 1.1, luminanceSmoothing: 0.3, intensity: 0.35, mipmapBlur: true })]
          : []),
        this.keskin,
        new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
        new BrightnessContrastEffect({ brightness: 0.035, contrast: 0.2 }),
        new HueSaturationEffect({ saturation: 0.1 }),
        new SMAAEffect({ preset: a.ao ? SMAAPreset.HIGH : SMAAPreset.MEDIUM }),
        new VignetteEffect({ darkness: 0.32, offset: 0.35 }),
      ),
    );
    for (const p of b.passes) {
      const ciz = p.render;
      p.render = (...q) => {
        this.gecis?.(adlar.get(p) ?? "son işlem");
        ciz.apply(p, q);
      };
    }
    b.setSize(w, h, false);
  }
  /** Sahnenin cizildigi tampon. */
  get tampon(): THREE.WebGLRenderTarget | null {
    return this.birlesim?.inputBuffer ?? null;
  }
  /** oran: pencere pikseline gore cizim. */
  boyutla(w: number, h: number, oran = 1) {
    this.keskin.ayarla(oran);
    this.birlesim?.setSize(w, h, false);
  }
  /** Golge kutusunu bakilan yone kaydirir; doku karesine oturtulur ki golge kenari titremesin. */
  ciz(dt: number) {
    const Y = this.yon,
      o = new THREE.Vector3();
    this.k.getWorldDirection(o);
    o.y = 0;
    o.normalize()
      .multiplyScalar(this.alan * 0.36)
      .add(this.k.position);
    // Kutu gozun kotunda durur: 130 m yukarida da ayni yeri ortsun
    o.y = this.k.position.y;
    const kare = this.alan / this.boyut,
      sag = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), Y).normalize(),
      ust = new THREE.Vector3().crossVectors(Y, sag),
      a = Math.round(o.dot(sag) / kare) * kare,
      b = Math.round(o.dot(ust) / kare) * kare,
      c = o.dot(Y);
    this.gunes.target.position.set(0, 0, 0).addScaledVector(sag, a).addScaledVector(ust, b).addScaledVector(Y, c);
    this.gunes.position.copy(this.gunes.target.position).addScaledVector(Y, 150);
    this.gunes.target.updateMatrixWorld();
    if (this.gunes.intensity > 0 && this.uzak?.guncelle(Y, this.k.position)) this.uzak.ciz(this.r, this.s);
    this.r.toneMappingExposure = this.poz[0] * this.alisma.adim(dt, this.olcer.deger, this.poz[1]);
    if (!this.birlesim) return;
    this.zaman += dt;
    ISLAK.suHali.value.z = this.zaman % 1000;
    this.kup?.guncelle(this.r, this.merkez);
    if (this.yer) this.yer.enabled = ISLAK.suHali.value.x > 0.05;
    this.r.shadowMap.needsUpdate = true;
    this.birlesim.render(dt);
    this.olcer.olc(this.r, this.birlesim.inputBuffer.texture, dt);
  }
  kapat() {
    this.uzak?.kapat();
    this.kup?.kapat();
    this.olcer.kapat();
    this.birlesim?.dispose();
    this.gok.kapat();
    this.gunes.dispose();
    this.atik.forEach((a) => a.dispose());
  }
}
