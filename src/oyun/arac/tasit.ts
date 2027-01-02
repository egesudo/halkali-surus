// Butun tasitlarin cizimi: her model ve ayrinti icin tek agda cok ornek. Renk, plaka, lamba ve surucu ornekten ornege degisir.
import * as THREE from "three";
import { GOLGE_KATMANI } from "../dunya/orten";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Arac } from "../fizik/arac";
import { aynada } from "../goruntu/yansima/ayna";
import { HASAR_KOSE, HASAR_PARCA, HasarDokusu, MODEL_PARCALARI, type Hasar, type ModelParcasi } from "./hasar";
import { TASITLAR, type TasitAdi } from "./tasitlar";
import { json, model } from "../yukle";

export type Seviye = "yuksek" | "dusuk" | "uzak" | "kutu";
interface Levha {
  ad: "plaka" | "hat" | "numara" | "taksi";
  x: number;
  y: number;
  w: number;
  h: number;
  yon: number;
}
interface Bilgi {
  palet: { ad: string; renk: [number, number, number]; puruz: number; metal: number }[];
  modeller: Record<string, { teker: Record<string, [number, number, number]>; levhalar: Levha[] }>;
}
/** Bir tasitin tek karelik gorunumu. sinyal: 1 sol, 2 sag, 3 dortlu. */
export interface TasitCizimi {
  ad: TasitAdi;
  konum: THREE.Vector3;
  donus: THREE.Quaternion;
  renk: THREE.Color;
  no: number;
  fren: boolean;
  far: number;
  sinyal: number;
  surucu: boolean;
  /** Koltukta kemikli kisi oturuyor: kaynasmis surucu ve direksiyon gizlenir. */ kokpit?: boolean;
  /** Park etmis: ayrinti daha yakinda azalir. */ duruyor?: boolean;
  /** Yeni birakilmis: ustunde kar birikmemis. */ karsiz?: boolean;
  direksiyon: number;
  tekerDonus: number;
  yatis?: number;
  hasar?: Hasar;
  /** Oyuncuda her tekerin kendi yuksekligi ve donusu. */ tekerler?: { y: number; aci: number; donus: number }[];
}
export interface Kimlik {
  ad: TasitAdi;
  renk: THREE.Color;
  no: number;
  hasar?: Hasar;
}

/** Sikistirilmis tam sayi koseleri ondaliga cevirir. */
function ac(m: THREE.Mesh): THREE.BufferGeometry {
  const g = m.geometry,
    r = new THREE.BufferGeometry(),
    n = g.attributes.position.count;
  if (g.index)
    r.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array), 1));
  for (const [ad, b] of [
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
  ] as const) {
    const a = g.attributes[ad],
      d = new Float32Array(n * b);
    for (let i = 0; i < n; i++) for (let j = 0; j < b; j++) d[i * b + j] = a.getComponent(i, j);
    r.setAttribute(ad, new THREE.BufferAttribute(d, b));
  }
  m.updateWorldMatrix(true, false);
  r.applyMatrix4(m.matrixWorld);
  g.dispose();
  return r;
}
// Yazi atlasi: ustte 120 plaka, altta hat tabelalari. Q, W, X harfleri Turk plakalarinda kullanilmaz: hicbiri gercek olamaz.
const EN = 1024,
  PW = 168,
  PH = 36,
  SUTUN = 6,
  SATIR = 20,
  HATLAR = ["HALKALI – SEFAKÖY", "HALKALI – YENİBOSNA", "HALKALI – KÜÇÜKÇEKMECE"],
  NUMARA = ["H 10", "H 24", "H 37"];
export const PLAKA_SAYISI = SUTUN * SATIR;
const dik = (x: number, y: number, w: number, h: number): [number, number, number, number] => [
  x / EN,
  1 - (y + h) / EN,
  w / EN,
  h / EN,
];
function atlas(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = EN;
  const x = c.getContext("2d")!,
    H = "QWX",
    A = "ABCDEFGHJKLMNPRSTUVYZ";
  x.textBaseline = "middle";
  x.textAlign = "center";
  for (let i = 0; i < PLAKA_SAYISI; i++) {
    const u = (i % SUTUN) * PW,
      v = Math.floor(i / SUTUN) * PH;
    x.fillStyle = "#f2f2ee";
    x.fillRect(u, v, PW, PH);
    x.fillStyle = "#12389c";
    x.fillRect(u, v, 16, PH);
    x.fillStyle = "#fff";
    x.font = "700 10px Arial";
    x.fillText("TR", u + 8, v + 28);
    x.fillStyle = "#111";
    x.font = "700 29px 'Arial Narrow', Arial";
    x.fillText(
      i === 7 ? "34 HLK 000" : `34 ${A[(i * 7) % 21]}${H[i % 3]}${A[(i * 13 + 5) % 21]} ${100 + ((i * 97) % 899)}`,
      u + 92,
      v + 19.5,
      144,
    );
    x.strokeStyle = "#111";
    x.lineWidth = 1.6;
    x.strokeRect(u + 1, v + 1, PW - 2, PH - 2);
  }
  HATLAR.forEach((s, i) => {
    x.fillStyle = "#0b0b0c";
    x.fillRect(0, 724 + i * 68, 470, 66);
    x.fillStyle = "#ff9d1e";
    x.font = "700 34px Arial";
    x.fillText(s, 235, 759 + i * 68, 450);
    x.fillStyle = "#f4f4f0";
    x.fillRect(480, 724 + i * 68, 340, 66);
    x.fillStyle = "#b3161c";
    x.font = "700 30px Arial";
    x.fillText(s, 650, 759 + i * 68, 324);
    x.fillStyle = "#0b0b0c";
    x.fillRect(830, 724 + i * 68, 136, 66);
    x.fillStyle = "#ff9d1e";
    x.font = "700 44px Arial";
    x.fillText(NUMARA[i], 898, 759 + i * 68, 128);
  });
  x.fillStyle = "#f7c21a";
  x.fillRect(0, 936, 340, 80);
  x.fillStyle = "#111";
  x.font = "900 66px Arial";
  x.fillText("TAKSİ", 170, 980, 320);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Metalik boya, yol tozu ve lamba camlarinin ic yapisi; ince desen uzakta kendiliginden silinir. */
const YUZEY = (no: (ad: string) => number) => /* glsl */ `
float metalik = uYuz[vMal].y, mercek = 1.0, toz = 0.0, kar = 0.0, kimlik = fract(vNo0 * 0.37 + 0.43);
float bakis = saturate(dot(normalize(vNormal), normalize(vViewPosition)));
if (vMal == 0) {
  float ac = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
  diffuseColor.rgb *= min(1.0, 0.66 / max(ac, 0.01));
  metalik = 0.45 * (1.0 - smoothstep(0.45, 0.7, ac)) * (1.0 - cizik);
  roughnessFactor = mix(roughnessFactor, 0.4, metalik);
  diffuseColor.rgb *= mix(1.0, mix(0.55, 1.3, bakis), min(1.0, metalik * 2.0));
}
if (vMal == 0 || vMal == ${no("plastik")} || vMal == ${no("lastik")} || vMal == ${no("jant")}) {
  float g = ezG(vYerel * vec3(3.1, 5.0, 2.3)) * 0.6 + ezG(vYerel * vec3(17.0, 9.0, 13.0)) * 0.4;
  toz = (0.18 + 0.82 * kimlik * kimlik) * (vMal == ${no("lastik")} || vMal == ${no("jant")} ? 0.15 + 0.5 * g : smoothstep(0.72, 0.2, vYerel.y + (g - 0.5) * 0.42));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.15, 0.125), toz * 0.62);
  roughnessFactor = mix(roughnessFactor, 0.85, toz);
  metalik *= 1.0 - toz;
}
if (karHali.x > 0.01) {
  // Duranin ustu tam, gidenin tavani yer yer karlidir
  float yu = (vec4(normalize(vNormal), 0.0) * viewMatrix).y, k = karHali.x * (vDurum.w < 0.2 ? 1.0 : 0.38);
  kar = smoothstep(0.35, 0.72, yu) * smoothstep(0.0, 0.2, k * 1.2 - ezG(vYerel * 2.3 + kimlik * 9.0) * 0.7 - ezG(vYerel * 11.0) * 0.3);
  if (vMal == ${no("lastik")} || vMal == ${no("jant")}) kar = 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.84, 0.90), kar);
  roughnessFactor = mix(roughnessFactor, 0.85, kar);
  metalik *= 1.0 - kar;
}
if (vMal == ${no("stop")} || vMal == ${no("far")} || vMal == ${no("sinyal")} || (vMal == ${no("mercek")} && vYerel.z > 2.0)) {
  vec2 h = vYerel.xy * vec2(34.0, 30.0) * (vMal == ${no("mercek")} ? 2.2 : 1.0), f = abs(fract(h) - 0.5);
  float s = 1.0 - smoothstep(0.2, 0.6, max(fwidth(h.x), fwidth(h.y)));
  float hucre = smoothstep(0.5, 0.36, max(f.x, f.y)), serit = smoothstep(0.34, 0.12, abs(fract(vYerel.y * 15.0) - 0.5));
  if (vMal == ${no("far")} || vMal == ${no("mercek")}) { diffuseColor.rgb *= mix(1.0, 0.6 + 1.5 * hucre * hucre, s); metalik = 0.75; roughnessFactor = 0.12 + 0.2 * (1.0 - hucre) * s; }
  else { diffuseColor.rgb *= mix(0.9, 0.45 + 0.95 * hucre, s); mercek = mix(1.0, 0.45 + 0.85 * hucre * (0.45 + 0.9 * serit), s); }
}`;
/** Modeller, ortak malzemeler ve yazi atlasi. */
export class TasitModelleri {
  readonly geo = new Map<string, THREE.BufferGeometry>();
  readonly bilgi: Bilgi;
  /** Koyu kapali arac cami ve ustu acik aracin duru on cami. */ readonly cam: THREE.Material;
  readonly duruCam: THREE.Material;
  private malz = new Map<string, THREE.Material>();
  private yazi = atlas();
  readonly hasar = new HasarDokusu();
  readonly golge: THREE.MeshDepthMaterial;
  private constructor(
    bilgi: Bilgi,
    glb: [Seviye, GLTF][],
    readonly doku: "yuksek" | "dusuk",
  ) {
    this.bilgi = bilgi;
    for (const [s, g] of glb) {
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) this.geo.set(`${o.name}-${s}`, ac(o as THREE.Mesh));
      });
    }
    for (const ad of ["sedan", "hatchback", "minibus", "otobus", "kamyonet", "deville"] as const)
      this.geo.set(
        `${ad}-opak-kutu`,
        kabuk(ad, (q) => this.no(q)),
      );
    for (const ad of ["sedan", "hatchback", "minibus", "otobus", "kamyonet", "motosiklet", "deville"] as const) {
      const a = this.geo.get(`${ad}-opak-uzak`)!,
        g = a.index ? a.toNonIndexed() : a,
        b = sadeTekerler(ad, (q) => this.no(q));
      for (const k of Object.keys(g.attributes)) if (!b.attributes[k]) g.deleteAttribute(k);
      this.geo.set(`${ad}-opak-uzak`, mergeVertices(mergeGeometries([g, b])!));
      this.geo.delete(`${ad}-teker-uzak`);
    }
    this.cam = new THREE.MeshStandardMaterial({
      name: "tasit-cam",
      color: 0x0b1211,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.58,
      envMapIntensity: 1.4,
      depthWrite: false,
    });
    this.duruCam = this.cam.clone();
    this.duruCam.opacity = 0.2;
    // Cam dik bakista icini gosterir, yatik bakista gogu yansitir
    this.cam.onBeforeCompile = this.duruCam.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a = mix(diffuseColor.a * 0.86, 0.96, pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 3.0));\n#include <opaque_fragment>",
      );
    };
    this.golge = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    this.golge.onBeforeCompile = (s) => {
      s.uniforms.uHasar = { value: this.hasar.doku };
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\nattribute vec4 aRenk; attribute vec4 aDurum; attribute float aNo; ${HASAR_KOSE}`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${this.gizle()}\nvec3 hn = vec3(0.0, 1.0, 0.0); transformed += ezik(position, aNo, hn);`,
        );
    };
  }
  static async yukle(kok: string, doku: "yuksek" | "dusuk", sinyal: AbortSignal): Promise<TasitModelleri> {
    const l: Seviye[] = doku === "yuksek" ? ["yuksek", "dusuk", "uzak"] : ["dusuk", "uzak"],
      [b, ...g] = await Promise.all([
        json<Bilgi>(`${kok}varlik/model/tasit.json`, sinyal),
        ...l.map((s) => model(`${kok}varlik/model/tasit-${s}.glb`, sinyal)),
      ]);
    return new TasitModelleri(
      b,
      l.map((s, i) => [s, g[i]]),
      doku,
    );
  }
  no(ad: string) {
    return this.bilgi.palet.findIndex((p) => p.ad === ad);
  }
  /** Surucusu olmayan aracta surucuyu, taksi olmayanda tepe lambasini, kopmus parcayi tek noktaya toplar. */
  private gizle() {
    return `int mi = int(uv.x * 64.0); if ((mi >= ${this.no("ten")} && aDurum.w < 0.5) || ((mi == ${this.no("taksi_kutu")} || mi == ${this.no("taksi_yazi")}) && aRenk.w < 0.5) || koptu(int(uv.y * 16.0), aNo) || (aDurum.w > 0.25 && aDurum.w < 0.35 && int(uv.y * 16.0) == ${MODEL_PARCALARI.length})) transformed = vec3(0.0, 0.8, 0.0);`;
  }
  private kopan = new Map<string, { geo: THREE.BufferGeometry; kutu: THREE.Box3 } | undefined>();
  /** Kopan parcanin iki yuzlu agi, aracin kendi koordinatlarinda; model bu parcayi ayirmiyorsa yok. */
  parca(model: string, ad: ModelParcasi) {
    const anahtar = `${model}-${ad}`;
    if (!this.kopan.has(anahtar)) {
      const g = this.geo.get(`${model}-opak-${this.doku}`);
      this.kopan.set(anahtar, g && parcaAgi(g, MODEL_PARCALARI.indexOf(ad) + 1));
    }
    return this.kopan.get(anahtar);
  }
  opak(model: string): THREE.Material {
    const v = this.malz.get(model);
    if (v) return v;
    const p = this.bilgi.palet,
      m =
        this.doku === "yuksek"
          ? new THREE.MeshPhysicalMaterial({ name: "tasit", clearcoat: 1, clearcoatRoughness: 0.05 })
          : new THREE.MeshStandardMaterial({ name: "tasit" }),
      lev = this.bilgi.modeller[model].levhalar.slice(0, 4),
      bus = model === "otobus",
      N = p.length;
    const u = {
      uRenk: { value: p.map((q) => new THREE.Vector3(...q.renk)) },
      uYuz: { value: p.map((q) => new THREE.Vector2(q.puruz, q.metal)) },
      uYazi: { value: this.yazi },
      uHasar: { value: this.hasar.doku },
      uL: {
        value: Array.from({ length: 4 }, (_, i) =>
          lev[i] ? new THREE.Vector4(lev[i].x, lev[i].y, lev[i].w, lev[i].h) : new THREE.Vector4(0, -99, 1, 1),
        ),
      },
      uT: {
        value: Array.from({ length: 4 }, (_, i) =>
          lev[i]
            ? new THREE.Vector2(lev[i].yon, { plaka: 0, hat: bus ? 1 : 2, numara: 3, taksi: 4 }[lev[i].ad])
            : new THREE.Vector2(),
        ),
      },
    };
    const R = (a: [number, number, number, number]) => `vec4(${a.map((q) => q.toFixed(6)).join(",")})`,
      taksi = R(dik(0, 936, 340, 80)),
      no = (a: string) => this.no(a);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\nattribute vec4 aRenk; attribute vec4 aDurum; attribute float aNo; flat varying int vMal; flat varying vec4 vDurum; flat varying vec3 vBoya; flat varying float vNo; varying vec3 vYerel; varying float vNz; ${HASAR_KOSE}`,
        )
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 kay = ezik(position, aNo, objectNormal);")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${this.gizle()}\nvMal = mi; vDurum = aDurum; vBoya = aRenk.rgb; vNo = aNo; vYerel = position; transformed += kay; vNz = normal.z;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nflat varying int vMal; flat varying vec4 vDurum; flat varying vec3 vBoya; flat varying float vNo; varying vec3 vYerel; varying float vNz;\nuniform vec3 uRenk[${N}]; uniform vec2 uYuz[${N}]; uniform vec4 uL[4]; uniform vec2 uT[4]; uniform sampler2D uYazi; vec3 levhaIsik; ${HASAR_PARCA}`,
        )
        .replace(
          "#include <color_fragment>",
          `levhaIsik = vec3(0.0); float vNo0 = mod(vNo, 128.0), ezilme = ezikH(vYerel, vNo), cizik = 0.0; diffuseColor.rgb = vMal == 0 ? vBoya : uRenk[vMal];
          if (ezilme > 0.01) { cizik = smoothstep(0.62, 0.7, ezG(vYerel * vec3(7.0, 95.0, 7.0)) * 0.55 + ezG(vYerel * 34.0) * 0.45 + ezilme * 0.34) * smoothstep(0.06, 0.3, ezilme); if (vMal == 0) diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.25 * ezilme), vec3(0.15, 0.145, 0.14), cizik * 0.8); else diffuseColor.rgb *= 1.0 - 0.4 * ezilme; }
          if (vMal == ${no("levha")} || vMal == ${no("taksi_yazi")}) for (int i = 0; i < 4; i++) {
            vec2 q = (vYerel.xy - uL[i].xy) / uL[i].zw; if (abs(q.x) > 0.52 || abs(q.y) > 0.55 || vNz * uT[i].x <= 0.0) continue;
            float h = mod(vNo0, 3.0), sutun = mod(vNo0, ${SUTUN}.0), satir = floor(vNo0 / ${SUTUN}.0); vec4 d = uT[i].y < 0.5 ? vec4(sutun * ${(PW / EN).toFixed(6)}, 1.0 - (satir + 1.0) * ${(PH / EN).toFixed(6)}, ${(PW / EN).toFixed(6)}, ${(PH / EN).toFixed(6)}) : uT[i].y < 1.5 ? ${R(dik(0, 724, 470, 66))} : uT[i].y < 2.5 ? ${R(dik(480, 724, 340, 66))} : uT[i].y < 3.5 ? ${R(dik(830, 724, 136, 66))} : ${taksi};
            if (uT[i].y > 0.5 && uT[i].y < 3.5) d.y -= h * ${(68 / EN).toFixed(6)};
            diffuseColor.rgb = texture2D(uYazi, d.xy + d.zw * clamp(vec2(q.x * uT[i].x + 0.5, q.y + 0.5), 0.01, 0.99)).rgb; levhaIsik = diffuseColor.rgb * (uT[i].y == 1.0 || uT[i].y == 3.0 ? 1.6 : uT[i].y > 3.5 ? vDurum.y * 0.9 : 0.0);
          }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `float roughnessFactor = mix(uYuz[vMal].x, 0.75, max(cizik, ezilme * 0.35));\n${YUZEY(no)}`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\nif (ezilme > 0.01) { vec3 q = vYerel * 11.0; normal = normalize(normal + (vec3(ezG(q), ezG(q + 9.1), ezG(q + 17.7)) - 0.5) * 0.75 * smoothstep(0.02, 0.5, ezilme)); }",
        )
        .replace(
          "#include <clearcoat_normal_fragment_begin>",
          "#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nif (ezilme > 0.01) clearcoatNormal = normal;\n#endif",
        )
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalik;")
        .replace(
          "#include <emissivemap_fragment>",
          `totalEmissiveRadiance += levhaIsik; if (vMal == ${no("stop")}) totalEmissiveRadiance += vec3(1.0, 0.0, 0.035) * (vDurum.x > 0.5 ? 3.0 : 0.02 + vDurum.y * 0.26); else if (vMal == ${no("led")}) totalEmissiveRadiance += vec3(1.0, 0.96, 0.9) * (0.12 + vDurum.y * 4.5); else if (vMal == ${no("far")}) totalEmissiveRadiance += vec3(1.0, 0.94, 0.84) * vDurum.y * 1.5; else if (vMal == ${no("mercek")} && vYerel.z > 2.0) totalEmissiveRadiance += vec3(1.0, 0.9, 0.72) * vDurum.y * (vYerel.y > 0.7 ? 3.2 : 0.25);
          if (vMal == ${no("sinyal")} || ((vMal == ${no("far")} || vMal == ${no("stop")}) && abs(vYerel.x) > ${(TASITLAR[model as TasitAdi].olcu.en * 0.42).toFixed(3)})) { int b = int(vDurum.z + 0.5); if ((vYerel.x > 0.0 && (b & 1) == 1) || (vYerel.x < 0.0 && (b & 2) == 2)) totalEmissiveRadiance += vec3(1.0, 0.27, 0.0) * 1.7; }
          totalEmissiveRadiance *= (1.0 - smoothstep(0.35, 0.55, ezilme)) * mercek;`,
        )
        .replace(
          "#include <lights_physical_fragment>",
          "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vMal == 0 ? 0.78 * (1.0 - cizik) * (1.0 - 0.75 * toz) : vMal == " +
            no("kask") +
            " ? 0.6 : 0.0;\nmaterial.clearcoat *= 1.0 - kar;\n#endif",
        );
    };
    m.customProgramCacheKey = () => `tasit-${model}`;
    this.malz.set(model, m);
    return m;
  }
  kapat() {
    this.geo.forEach((g) => g.dispose());
    this.malz.forEach((m) => m.dispose());
    this.cam.dispose();
    this.duruCam.dispose();
    this.golge.dispose();
    this.yazi.dispose();
    this.hasar.kapat();
  }
}
interface Kume {
  opak: THREE.InstancedMesh;
  cam?: THREE.InstancedMesh;
  teker?: THREE.InstancedMesh;
  n: number;
  t: number;
  boy: number;
}
const birim = new THREE.Vector3(1, 1, 1);
function parcaAgi(g: THREE.BufferGeometry, no: number) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv,
    P: number[] = [],
    N: number[] = [],
    U: number[] = [],
    boy = g.index?.count ?? p.count;
  for (let i = 0; i < boy; i += 3) {
    const k = [0, 1, 2].map((j) => (g.index ? g.index.getX(i + j) : i + j));
    if (Math.floor(uv.getY(k[0]) * 16) !== no) continue;
    for (const [s, l] of [
      [1, k],
      [-1, [k[0], k[2], k[1]]],
    ] as const)
      for (const q of l) {
        // Arka yuz birkac milim iceride: iki yuz ust uste titresmez
        const x = s < 0 ? 0.004 : 0;
        P.push(p.getX(q) - n.getX(q) * x, p.getY(q) - n.getY(q) * x, p.getZ(q) - n.getZ(q) * x);
        N.push(s * n.getX(q), s * n.getY(q), s * n.getZ(q));
        U.push(uv.getX(q), 1 / 32);
      }
  }
  if (!P.length) return undefined;
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
  o.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N), 3));
  o.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(U), 2));
  return { geo: o, kutu: new THREE.Box3().setFromBufferAttribute(o.attributes.position as THREE.BufferAttribute) };
}
/** Donmeyen sade tekerler: taban seridi, yanak ve jant yuzu. */
function sadeTekerler(ad: TasitAdi, no: (ad: string) => number): THREE.BufferGeometry {
  const P: number[] = [],
    U: number[] = [],
    K = 14,
    ekle = (m: string, ...k: number[][]) => {
      const u = (no(m) + 0.5) / 64;
      for (const q of k) {
        P.push(...q);
        U.push(u, 1 / 32);
      }
    },
    tek = ad === "motosiklet";
  for (const t of TASITLAR[ad].ayar.tekerler)
    for (const s of tek ? [1, -1] : [Math.sign(t.x)]) {
      const dis = t.x + s * (tek ? 0.055 : 0.1),
        ic = t.x - s * (tek ? 0 : 0.1),
        q = (i: number, x: number, r: number) => [
          x,
          t.r + Math.cos((i / K) * 2 * Math.PI) * r,
          t.z - s * Math.sin((i / K) * 2 * Math.PI) * r,
        ];
      for (let i = 0; i < K; i++) {
        const a = q(i, dis, t.r),
          b = q(i + 1, dis, t.r),
          c = q(i, ic, t.r),
          d = q(i + 1, ic, t.r),
          e = q(i, dis, t.r * 0.62),
          f = q(i + 1, dis, t.r * 0.62);
        ekle("lastik", a, c, b, b, c, d, a, b, e, e, b, f);
        ekle("jant", e, f, [dis - s * 0.03, t.r, t.z]);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(U), 2));
  g.computeVertexNormals();
  return g;
}
/** Cok uzaktaki tasit: ayni palet malzemesiyle birkac yuzlu kabuk. */
function kabuk(ad: TasitAdi, no: (ad: string) => number): THREE.BufferGeometry {
  const {
      olcu: { en, boy, yuk },
      ayar: { tekerler },
    } = TASITLAR[ad],
    P: number[] = [],
    U: number[] = [],
    w = en / 2,
    L = boy / 2,
    h = ad === "taksi" ? 1.46 : yuk;
  const yuz = (m: string, ...k: [number, number, number][]) => {
    const u = (no(m) + 0.5) / 64;
    for (let i = 2; i < k.length; i++)
      for (const q of [k[0], k[i - 1], k[i]]) {
        P.push(...q);
        U.push(u, 1 / 32);
      }
  };
  // Yan kesit [z, y]: govde ve cam ayri kusaklar
  const govde = (z0: number, z1: number, y0: number, a0: number, a1: number, m = "boya") => {
    yuz(m, [w, y0, z1], [w, y0, z0], [w, a0, z0], [w, a1, z1]);
    yuz(m, [-w, y0, z0], [-w, y0, z1], [-w, a1, z1], [-w, a0, z0]);
    yuz(m, [w, a1, z1], [w, a0, z0], [-w, a0, z0], [-w, a1, z1]);
    yuz(m, [w, y0, z1], [w, a1, z1], [-w, a1, z1], [-w, y0, z1]);
    yuz(m, [-w, y0, z0], [-w, a0, z0], [w, a0, z0], [w, y0, z0]);
  };
  const kabin = (z0: number, z1: number, u0: number, u1: number, y0: number, y1: number) => {
    const t = w * (yuk > 2.2 ? 0.97 : 0.8),
      b = w * 0.97;
    yuz("cam", [b, y0, z1], [b, y0, z0], [t, y1, u0], [t, y1, u1]);
    yuz("cam", [-b, y0, z0], [-b, y0, z1], [-t, y1, u1], [-t, y1, u0]);
    yuz("cam", [b, y0, z1], [t, y1, u1], [-t, y1, u1], [-b, y0, z1]);
    yuz("cam", [-b, y0, z0], [-t, y1, u0], [t, y1, u0], [b, y0, z0]);
    yuz("boya", [t, y1, u1], [t, y1, u0], [-t, y1, u0], [-t, y1, u1]);
  };
  if (ad === "otobus" || ad === "minibus") {
    const y = yuk * 0.42,
      c = yuk * 0.8;
    govde(-L, L, 0.32, y, y);
    kabin(-L, L, -L + 0.05, L - 0.12, y, c);
    govde(-L + 0.06, L - 0.14, c, yuk, yuk);
  } else if (ad === "kamyonet") {
    govde(-L, L, 0.35, 0.98, 1.02);
    kabin(0.45, L - 0.25, 0.55, L - 0.8, 1, h * 0.96);
    govde(-L + 0.05, 0.3, 0.98, 1.28, 1.28);
  } else if (ad === "deville") {
    // Ustu acik: uzun govde, koltuk sirtlari ve on cam
    govde(-L, L, 0.24, 0.98, 0.92);
    govde(-1.5, -0.9, 0.98, 1.03, 1.03, "tente");
    yuz("cam", [-w * 0.8, 0.98, 0.9], [w * 0.8, 0.98, 0.9], [w * 0.7, 1.39, 0.5], [-w * 0.7, 1.39, 0.5]);
    yuz("cam", [w * 0.8, 0.98, 0.9], [-w * 0.8, 0.98, 0.9], [-w * 0.7, 1.39, 0.5], [w * 0.7, 1.39, 0.5]);
  } else {
    const y = h * 0.62,
      hb = ad === "hatchback";
    govde(-L, L, 0.24, hb ? y : y - 0.02, y - 0.14);
    kabin(hb ? -L + 0.12 : -L * 0.62, L * 0.42, hb ? -L * 0.72 : -L * 0.36, L * 0.1, y - 0.03, h);
  }
  const y = yuk > 2.2 ? 0.85 : 0.68;
  for (const s of [1, -1]) {
    const x0 = s * w * 0.62,
      x1 = s * w * 0.98,
      a = Math.min(x0, x1),
      b = Math.max(x0, x1);
    yuz("stop", [a, y, -L - 0.015], [a, y + 0.14, -L - 0.015], [b, y + 0.14, -L - 0.015], [b, y, -L - 0.015]);
    yuz("far", [b, y - 0.06, L + 0.015], [b, y + 0.08, L + 0.015], [a, y + 0.08, L + 0.015], [a, y - 0.06, L + 0.015]);
  }
  for (const t of tekerler) {
    const s = Math.sign(t.x),
      x = s * (w + 0.012),
      k = Array.from(
        { length: 8 },
        (_, i) =>
          [x, t.r + Math.cos((i / 4) * Math.PI) * t.r, t.z + s * -Math.sin((i / 4) * Math.PI) * t.r] as [number, number, number],
      );
    yuz("lastik", ...k);
    yuz(
      "jant",
      ...k.map(([a, b, c]) => [a + s * 0.008, t.r + (b - t.r) * 0.6, t.z + (c - t.z) * 0.6] as [number, number, number]),
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(U), 2));
  g.computeVertexNormals();
  return g;
}
/** Kadraj disindaki aracin golgesinin erisebilecegi uzaklik, metre. */
const GOLGE_BOYU = 7;
/** Aracin butununu saran kure: kopan parca aracin koordinatlarinda durur. */
const KURE = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 3.2);
export class TasitCizer {
  readonly grup = new THREE.Group();
  private kume = new Map<string, Kume>();
  private kesit = new THREE.Frustum();
  private goz = new THREE.Vector3();
  private zaman = 0;
  private a = new THREE.Matrix4();
  private b = new THREE.Matrix4();
  private c = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private e = new THREE.Euler(0, 0, 0, "YXZ");
  private kure = new THREE.Sphere();
  cizilen = 0;
  /** Binalarin ardinda kalan arac cizilmez; verilmezse hepsi cizilir. */ gorunur?: (
    x: number,
    z: number,
    tepe: number,
  ) => boolean;
  constructor(readonly m: TasitModelleri) {
    this.grup.name = "tasitlar";
  }
  private olustur(model: string, s: Seviye | "golge", boy: number, kopan?: THREE.BufferGeometry): Kume {
    const cam = model === "deville" ? this.m.duruCam : this.m.cam;
    const mk = (parca: string, mal: THREE.Material, n: number, golge: boolean) => {
      const g0 = kopan ?? this.m.geo.get(`${model}-${parca}-${s === "golge" ? "dusuk" : s}`);
      if (!g0) return undefined;
      const g = new THREE.BufferGeometry();
      if (g0.index) g.setIndex(g0.index);
      for (const [k, v] of Object.entries(g0.attributes)) g.setAttribute(k, v);
      const camli = mal === cam;
      if (!camli)
        for (const [k, b] of [
          ["aRenk", 4],
          ["aDurum", 4],
          ["aNo", 1],
        ] as const)
          g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * b), b).setUsage(THREE.DynamicDrawUsage));
      const o = new THREE.InstancedMesh(g, mal, n);
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.frustumCulled = false;
      o.castShadow = golge;
      o.receiveShadow = !camli;
      if (golge) o.customDepthMaterial = this.m.golge;
      if (camli) o.renderOrder = 2;
      // En yakindaki aracin golgesi orta ayrintidan duser: 42 bin yerine 7 bin ucgen
      if (s === "golge") o.layers.set(GOLGE_KATMANI);
      o.count = 0;
      o.visible = false;
      this.grup.add(o);
      return o;
    };
    const T = TASITLAR[model as TasitAdi].ayar.tekerler.length,
      op = this.m.opak(model);
    if (kopan) return { opak: mk("opak", op, boy, true)!, n: 0, t: 0, boy };
    return {
      opak: mk("opak", op, boy, s !== "kutu" && s !== "yuksek")!,
      cam: s === "golge" ? undefined : mk("cam", cam, boy, false),
      teker: mk("teker", op, boy * T, s === "golge"),
      n: 0,
      t: 0,
      boy,
    };
  }
  private sil(k: Kume) {
    for (const o of [k.opak, k.cam, k.teker])
      if (o) {
        this.grup.remove(o);
        o.geometry.deleteAttribute("position");
        o.dispose();
      }
  }
  /** Butun modelleri bastan kurar: surus sirasinda ilk kez gorunen tasit kareyi durdurmaz. */
  hazirla() {
    for (const { model } of Object.values(TASITLAR))
      for (const s of ["yuksek", "golge", "dusuk", "uzak", "kutu"] as const)
        if (this.m.geo.has(`${model}-opak-${s === "golge" ? "dusuk" : s}`) && !this.kume.has(`${model}-${s}`))
          this.kume.set(`${model}-${s}`, this.olustur(model, s, 8));
  }
  private yakinda = 0;
  private sikma = 1;
  basla(k: THREE.Camera) {
    k.updateMatrixWorld();
    this.kesit.setFromProjectionMatrix(this.a.multiplyMatrices(k.projectionMatrix, this.b.copy(k.matrixWorld).invert()));
    this.goz.setFromMatrixPosition(k.matrixWorld);
    this.zaman = performance.now() / 1000;
    // Kalabalik otoparkta ayrinti cemberi daralir: ayrintili arac sayisi asagi yukari sabit kalir
    const hedef = Math.max(1, Math.sqrt(this.yakinda / (this.m.doku === "yuksek" ? 45 : 13)));
    this.sikma += (hedef - this.sikma) * (hedef > this.sikma ? 1 : 0.05);
    this.yakinda = 0;
    this.cizilen = 0;
    this.m.hasar.basla();
    for (const q of this.kume.values()) q.n = q.t = 0;
  }
  ekle(d: TasitCizimi) {
    const T = TASITLAR[d.ad],
      u0 = this.goz.distanceTo(d.konum),
      u = (d.duruyor ? u0 * (this.m.doku === "yuksek" ? 1.75 : 1.3) : u0) * this.sikma;
    this.kure.center.copy(d.konum);
    this.kure.radius = T.olcu.boy * 0.75;
    const icinde = this.kesit.intersectsSphere(this.kure) || aynada(this.kure);
    if (u0 < (icinde ? 70 : 45)) this.yakinda++;
    // Kadraj disindaki yakin aracin yalniz golgesi cizilir
    this.kure.radius += GOLGE_BOYU;
    if (!icinde && (u0 > 45 || !this.kesit.intersectsSphere(this.kure))) return;
    if (u0 > 8 && this.gorunur?.(d.konum.x, d.konum.z, d.konum.y + T.olcu.yuk + 0.5) === false) return;
    const ek = T.olcu.boy * 0.6,
      yk = this.m.doku === "yuksek",
      s: Seviye =
        yk && u < 20 + ek
          ? "yuksek"
          : u < (yk ? 70 : 22) + ek
            ? "dusuk"
            : u < (yk ? 125 : 48) + ek || d.ad === "motosiklet"
              ? "uzak"
              : "kutu",
      M = this.a.compose(d.konum, d.donus, birim),
      satir = this.m.hasar.al(d.hasar) * 128;
    if (d.yatis) M.multiply(this.b.makeRotationZ(-d.yatis));
    if (icinde) this.cizilen++;
    if (icinde) this.koy(d, s, M, satir);
    if (icinde ? s === "yuksek" : s !== "kutu") this.koy(d, "golge", M, satir);
  }
  /** Yerde yatan kopmus parca ya da donen direksiyon; M: aracin koordinatlarindan dunyaya. */
  parca(d: { ad: TasitAdi; parca: ModelParcasi; renk: THREE.Color; no: number; hasar?: Hasar }, M: THREE.Matrix4) {
    const { model } = TASITLAR[d.ad],
      ag = this.m.parca(model, d.parca),
      ad = `${model}-${d.parca}`;
    if (!ag) return;
    this.kure.copy(KURE).applyMatrix4(M);
    if (!this.kesit.intersectsSphere(this.kure)) return;
    let k = this.kume.get(ad);
    if (!k) this.kume.set(ad, (k = this.olustur(model, "yuksek", 8, ag.geo)));
    if (k.n >= k.boy) return;
    const i = k.n++,
      g = k.opak.geometry.attributes;
    k.opak.setMatrixAt(i, M);
    g.aRenk.setXYZW(i, d.renk.r, d.renk.g, d.renk.b, 0);
    g.aDurum.setXYZW(i, 0, 0, 0, 0);
    g.aNo.setX(i, this.m.hasar.al(d.hasar) * 128 + (d.no % PLAKA_SAYISI));
  }
  private koy(d: TasitCizimi, s: Seviye | "golge", M: THREE.Matrix4, satir: number) {
    const T = TASITLAR[d.ad],
      ad = `${T.model}-${s}`;
    let k = this.kume.get(ad);
    if (!k) this.kume.set(ad, (k = this.olustur(T.model, s, 8)));
    else if (k.n >= k.boy) {
      const y = this.olustur(T.model, s, k.boy * 2);
      for (const p of ["opak", "cam", "teker"] as const) {
        const a = k[p],
          b = y[p];
        if (!a || !b) continue;
        (b.instanceMatrix.array as Float32Array).set(a.instanceMatrix.array);
        for (const n of ["aRenk", "aDurum", "aNo"])
          if (a.geometry.attributes[n]) (b.geometry.attributes[n].array as Float32Array).set(a.geometry.attributes[n].array);
      }
      y.n = k.n;
      y.t = k.t;
      this.sil(k);
      this.kume.set(ad, (k = y));
    }
    const i = k.n++,
      yanar = this.zaman % 0.8 < 0.42 ? d.sinyal : 0;
    const yaz = (o: THREE.InstancedMesh, j: number, no = d.no % PLAKA_SAYISI) => {
      const g = o.geometry.attributes,
        r = g.aRenk.array,
        w = g.aDurum.array;
      r[j * 4] = d.renk.r;
      r[j * 4 + 1] = d.renk.g;
      r[j * 4 + 2] = d.renk.b;
      r[j * 4 + 3] = d.ad === "taksi" ? 1 : 0;
      w[j * 4] = d.fren ? 1 : 0;
      w[j * 4 + 1] = d.far;
      w[j * 4 + 2] = yanar;
      // Surucu yarimdan buyukken gorunur; 0: ustunde kar birikebilir; 0,3: direksiyon ayrica cizilir
      w[j * 4 + 3] = d.kokpit ? 0.3 : d.surucu ? 1 : d.karsiz ? 0.4 : 0;
      g.aNo.array[j] = no;
    };
    k.opak.setMatrixAt(i, M);
    yaz(k.opak, i, satir + (d.no % PLAKA_SAYISI));
    k.cam?.setMatrixAt(i, M);
    if (!k.teker) return;
    const yer = this.m.bilgi.modeller[T.model].teker;
    T.ayar.tekerler.forEach((t, j) => {
      const w = d.tekerler?.[j],
        on = t.doner,
        sag = t.x < 0;
      this.e.set(w?.donus ?? d.tekerDonus, w?.aci ?? (on ? d.direksiyon : 0), 0);
      this.q.setFromEuler(this.e);
      this.p.set(t.x, w?.y ?? yer.WheelFrontL[1], t.z);
      this.b.compose(this.p, this.q, birim);
      if (sag) this.b.multiply(this.c.makeRotationY(Math.PI));
      const n = k.t++;
      k.teker!.setMatrixAt(n, this.b.premultiply(M));
      yaz(k.teker!, n);
    });
  }
  bitir() {
    for (const k of this.kume.values())
      for (const [o, n] of [
        [k.opak, k.n],
        [k.cam, k.n],
        [k.teker, k.t],
      ] as const) {
        if (!o) continue;
        o.count = n;
        o.visible = n > 0;
        if (!n) continue;
        o.instanceMatrix.needsUpdate = true;
        for (const a of ["aRenk", "aDurum", "aNo"]) if (o.geometry.attributes[a]) o.geometry.attributes[a].needsUpdate = true;
      }
  }
  kapat() {
    this.kume.forEach((k) => this.sil(k));
    this.kume.clear();
    this.grup.removeFromParent();
    this.m.kapat();
  }
}
/** Fizikteki aracin iki adim arasindaki gorunumu. */
export function aracCizimi(a: Arac, k: Kimlik, o: number, ek: Partial<TasitCizimi> = {}): TasitCizimi {
  return {
    ...k,
    konum: a.araKonum(o),
    donus: a.araDonus(o),
    fren: a.frende,
    far: 0,
    sinyal: 0,
    surucu: true,
    direksiyon: a.direksiyon,
    tekerDonus: 0,
    yatis: a.yatis,
    tekerler: a.tekerler.map((t, i) => ({ y: a.tekerY(i), aci: t.aci, donus: t.donus % (Math.PI * 2) })),
    ...ek,
  };
}
