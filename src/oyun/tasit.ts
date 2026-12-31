// Butun tasitlarin cizimi: her model ve ayrinti icin tek agda cok ornek. Renk, plaka, lamba ve surucu ornekten ornege degisir.
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { Arac } from "./fizik/arac";
import { TASITLAR, type TasitAdi } from "./tasitlar";
import { json, model } from "./yukle";

export type Seviye = "yuksek" | "dusuk" | "uzak";
interface Levha { ad: "plaka" | "hat" | "numara" | "taksi"; x: number; y: number; w: number; h: number; yon: number }
interface Bilgi { palet: { ad: string; renk: [number, number, number]; puruz: number; metal: number }[]; modeller: Record<string, { teker: Record<string, [number, number, number]>; levhalar: Levha[] }> }
/** Bir tasitin tek karelik gorunumu. sinyal: 1 sol, 2 sag, 3 dortlu. */
export interface TasitCizimi { ad: TasitAdi; konum: THREE.Vector3; donus: THREE.Quaternion; renk: THREE.Color; no: number; fren: boolean; far: number; sinyal: number; surucu: boolean; direksiyon: number; tekerDonus: number; yatis?: number; /** Oyuncuda her tekerin kendi yuksekligi ve donusu. */ tekerler?: { y: number; aci: number; donus: number }[] }
export interface Kimlik { ad: TasitAdi; renk: THREE.Color; no: number }

/** Sikistirilmis tam sayi koseleri ondaliga cevirir. */
function ac(m: THREE.Mesh): THREE.BufferGeometry {
  const g = m.geometry, r = new THREE.BufferGeometry(), n = g.attributes.position.count; if (g.index) r.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array), 1));
  for (const [ad, b] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const a = g.attributes[ad], d = new Float32Array(n * b); for (let i = 0; i < n; i++) for (let j = 0; j < b; j++) d[i * b + j] = a.getComponent(i, j); r.setAttribute(ad, new THREE.BufferAttribute(d, b)); }
  m.updateWorldMatrix(true, false); r.applyMatrix4(m.matrixWorld); g.dispose(); return r;
}
// Yazi atlasi: ustte 120 plaka, altta hat tabelalari. Q, W, X harfleri Turk plakalarinda kullanilmaz: hicbiri gercek olamaz.
const EN = 1024, PW = 168, PH = 36, SUTUN = 6, SATIR = 20, HATLAR = ["HALKALI – SEFAKÖY", "HALKALI – YENİBOSNA", "HALKALI – KÜÇÜKÇEKMECE"], NUMARA = ["H 10", "H 24", "H 37"];
export const PLAKA_SAYISI = SUTUN * SATIR;
const dik = (x: number, y: number, w: number, h: number): [number, number, number, number] => [x / EN, 1 - (y + h) / EN, w / EN, h / EN];
function atlas(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = EN; const x = c.getContext("2d")!, H = "QWX", A = "ABCDEFGHJKLMNPRSTUVYZ"; x.textBaseline = "middle"; x.textAlign = "center";
  for (let i = 0; i < PLAKA_SAYISI; i++) { const u = (i % SUTUN) * PW, v = Math.floor(i / SUTUN) * PH; x.fillStyle = "#f2f2ee"; x.fillRect(u, v, PW, PH); x.fillStyle = "#12389c"; x.fillRect(u, v, 16, PH); x.fillStyle = "#fff"; x.font = "700 10px Arial"; x.fillText("TR", u + 8, v + 28); x.fillStyle = "#111"; x.font = "700 29px 'Arial Narrow', Arial"; x.fillText(i === 7 ? "34 HLK 000" : `34 ${A[(i * 7) % 21]}${H[i % 3]}${A[(i * 13 + 5) % 21]} ${100 + ((i * 97) % 899)}`, u + 92, v + 19.5, 144); x.strokeStyle = "#111"; x.lineWidth = 1.6; x.strokeRect(u + 1, v + 1, PW - 2, PH - 2); }
  HATLAR.forEach((s, i) => { x.fillStyle = "#0b0b0c"; x.fillRect(0, 724 + i * 68, 470, 66); x.fillStyle = "#ff9d1e"; x.font = "700 34px Arial"; x.fillText(s, 235, 759 + i * 68, 450); x.fillStyle = "#f4f4f0"; x.fillRect(480, 724 + i * 68, 340, 66); x.fillStyle = "#b3161c"; x.font = "700 30px Arial"; x.fillText(s, 650, 759 + i * 68, 324); x.fillStyle = "#0b0b0c"; x.fillRect(830, 724 + i * 68, 136, 66); x.fillStyle = "#ff9d1e"; x.font = "700 44px Arial"; x.fillText(NUMARA[i], 898, 759 + i * 68, 128); });
  x.fillStyle = "#f7c21a"; x.fillRect(0, 936, 340, 80); x.fillStyle = "#111"; x.font = "900 66px Arial"; x.fillText("TAKSİ", 170, 980, 320);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Modeller, ortak malzemeler ve yazi atlasi. */
export class TasitModelleri {
  readonly geo = new Map<string, THREE.BufferGeometry>(); readonly bilgi: Bilgi; readonly cam: THREE.Material; private malz = new Map<string, THREE.Material>(); private yazi = atlas(); readonly golge: THREE.MeshDepthMaterial;
  private constructor(bilgi: Bilgi, glb: [Seviye, GLTF][], readonly doku: "yuksek" | "dusuk") {
    this.bilgi = bilgi; for (const [s, g] of glb) { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) this.geo.set(`${o.name}-${s}`, ac(o as THREE.Mesh)); }); }
    this.cam = new THREE.MeshStandardMaterial({ name: "tasit-cam", color: 0x0b1211, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.58, envMapIntensity: 1.4, depthWrite: false });
    this.golge = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.golge.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aRenk; attribute vec4 aDurum;`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${this.gizle()}`); };
  }
  static async yukle(kok: string, doku: "yuksek" | "dusuk", sinyal: AbortSignal): Promise<TasitModelleri> {
    const l: Seviye[] = doku === "yuksek" ? ["yuksek", "dusuk", "uzak"] : ["dusuk", "uzak"], [b, ...g] = await Promise.all([json<Bilgi>(`${kok}varlik/model/tasit.json`, sinyal), ...l.map((s) => model(`${kok}varlik/model/tasit-${s}.glb`, sinyal))]);
    return new TasitModelleri(b, l.map((s, i) => [s, g[i]]), doku);
  }
  private no(ad: string) { return this.bilgi.palet.findIndex((p) => p.ad === ad); }
  /** Surucusu olmayan aracta surucuyu, taksi olmayanda tepe lambasini tek noktaya toplar. */
  private gizle() { return `int mi = int(uv.x * 64.0); if ((mi >= ${this.no("ten")} && aDurum.w < 0.5) || ((mi == ${this.no("taksi_kutu")} || mi == ${this.no("taksi_yazi")}) && aRenk.w < 0.5)) transformed = vec3(0.0, 0.8, 0.0);`; }
  opak(model: string): THREE.Material {
    const v = this.malz.get(model); if (v) return v; const p = this.bilgi.palet, m = this.doku === "yuksek" ? new THREE.MeshPhysicalMaterial({ name: "tasit", clearcoat: 1, clearcoatRoughness: 0.05 }) : new THREE.MeshStandardMaterial({ name: "tasit" }), lev = this.bilgi.modeller[model].levhalar.slice(0, 4), bus = model === "otobus", N = p.length;
    const u = { uRenk: { value: p.map((q) => new THREE.Vector3(...q.renk)) }, uYuz: { value: p.map((q) => new THREE.Vector2(q.puruz, q.metal)) }, uYazi: { value: this.yazi }, uL: { value: Array.from({ length: 4 }, (_, i) => (lev[i] ? new THREE.Vector4(lev[i].x, lev[i].y, lev[i].w, lev[i].h) : new THREE.Vector4(0, -99, 1, 1))) }, uT: { value: Array.from({ length: 4 }, (_, i) => (lev[i] ? new THREE.Vector2(lev[i].yon, { plaka: 0, hat: bus ? 1 : 2, numara: 3, taksi: 4 }[lev[i].ad]) : new THREE.Vector2())) } };
    const R = (a: [number, number, number, number]) => `vec4(${a.map((q) => q.toFixed(6)).join(",")})`, taksi = R(dik(0, 936, 340, 80)), no = (a: string) => this.no(a);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aRenk; attribute vec4 aDurum; attribute float aNo; flat varying int vMal; flat varying vec4 vDurum; flat varying vec3 vBoya; flat varying float vNo; varying vec3 vYerel; varying float vNz;`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${this.gizle()}\nvMal = mi; vDurum = aDurum; vBoya = aRenk.rgb; vNo = aNo; vYerel = position; vNz = normal.z;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nflat varying int vMal; flat varying vec4 vDurum; flat varying vec3 vBoya; flat varying float vNo; varying vec3 vYerel; varying float vNz;\nuniform vec3 uRenk[${N}]; uniform vec2 uYuz[${N}]; uniform vec4 uL[4]; uniform vec2 uT[4]; uniform sampler2D uYazi; vec3 levhaIsik;`)
        .replace("#include <color_fragment>", `levhaIsik = vec3(0.0); diffuseColor.rgb = vMal == 0 ? vBoya : uRenk[vMal];
          if (vMal == ${no("levha")} || vMal == ${no("taksi_yazi")}) for (int i = 0; i < 4; i++) {
            vec2 q = (vYerel.xy - uL[i].xy) / uL[i].zw; if (abs(q.x) > 0.52 || abs(q.y) > 0.55 || vNz * uT[i].x <= 0.0) continue;
            float h = mod(vNo, 3.0), sutun = mod(vNo, ${SUTUN}.0), satir = floor(vNo / ${SUTUN}.0); vec4 d = uT[i].y < 0.5 ? vec4(sutun * ${(PW / EN).toFixed(6)}, 1.0 - (satir + 1.0) * ${(PH / EN).toFixed(6)}, ${(PW / EN).toFixed(6)}, ${(PH / EN).toFixed(6)}) : uT[i].y < 1.5 ? ${R(dik(0, 724, 470, 66))} : uT[i].y < 2.5 ? ${R(dik(480, 724, 340, 66))} : uT[i].y < 3.5 ? ${R(dik(830, 724, 136, 66))} : ${taksi};
            if (uT[i].y > 0.5 && uT[i].y < 3.5) d.y -= h * ${(68 / EN).toFixed(6)};
            diffuseColor.rgb = texture2D(uYazi, d.xy + d.zw * clamp(vec2(q.x * uT[i].x + 0.5, q.y + 0.5), 0.01, 0.99)).rgb; levhaIsik = diffuseColor.rgb * (uT[i].y == 1.0 || uT[i].y == 3.0 ? 1.6 : uT[i].y > 3.5 ? vDurum.y * 0.9 : 0.0);
          }`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = uYuz[vMal].x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = uYuz[vMal].y;")
        .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance += levhaIsik; if (vMal == ${no("stop")}) totalEmissiveRadiance += vec3(1.0, 0.015, 0.008) * (vDurum.x > 0.5 ? 3.4 : 0.02 + vDurum.y * 0.55); else if (vMal == ${no("led")}) totalEmissiveRadiance += vec3(1.0, 0.96, 0.9) * (0.12 + vDurum.y * 4.5); else if (vMal == ${no("far")}) totalEmissiveRadiance += vec3(1.0, 0.94, 0.84) * vDurum.y * 1.5;
          if (vMal == ${no("sinyal")} || ((vMal == ${no("far")} || vMal == ${no("stop")}) && abs(vYerel.x) > ${(TASITLAR[model as TasitAdi].olcu.en * 0.42).toFixed(3)})) { int b = int(vDurum.z + 0.5); if ((vYerel.x > 0.0 && (b & 1) == 1) || (vYerel.x < 0.0 && (b & 2) == 2)) totalEmissiveRadiance += vec3(1.0, 0.27, 0.0) * 1.7; }`)
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vMal == 0 ? 1.0 : vMal == " + no("kask") + " ? 0.6 : 0.0;\n#endif");
    }; m.customProgramCacheKey = () => `tasit-${model}`; this.malz.set(model, m); return m;
  }
  kapat() { this.geo.forEach((g) => g.dispose()); this.malz.forEach((m) => m.dispose()); this.cam.dispose(); this.golge.dispose(); this.yazi.dispose(); }
}
interface Kume { opak: THREE.InstancedMesh; cam?: THREE.InstancedMesh; teker?: THREE.InstancedMesh; n: number; t: number; boy: number }
const birim = new THREE.Vector3(1, 1, 1);
export class TasitCizer {
  readonly grup = new THREE.Group(); private kume = new Map<string, Kume>(); private kesit = new THREE.Frustum(); private goz = new THREE.Vector3(); private zaman = 0;
  private a = new THREE.Matrix4(); private b = new THREE.Matrix4(); private c = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private e = new THREE.Euler(0, 0, 0, "YXZ"); private kure = new THREE.Sphere(); cizilen = 0;
  constructor(readonly m: TasitModelleri) { this.grup.name = "tasitlar"; }
  private olustur(model: string, s: Seviye, boy: number): Kume {
    const mk = (parca: string, mal: THREE.Material, n: number, golge: boolean) => {
      const g0 = this.m.geo.get(`${model}-${parca}-${s}`); if (!g0) return undefined; const g = new THREE.BufferGeometry(); g.setIndex(g0.index); for (const [k, v] of Object.entries(g0.attributes)) g.setAttribute(k, v);
      if (mal !== this.m.cam) for (const [k, b] of [["aRenk", 4], ["aDurum", 4], ["aNo", 1]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * b), b).setUsage(THREE.DynamicDrawUsage));
      const o = new THREE.InstancedMesh(g, mal, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.castShadow = golge; o.receiveShadow = mal !== this.m.cam; if (golge) o.customDepthMaterial = this.m.golge; if (mal === this.m.cam) o.renderOrder = 2; o.count = 0; o.visible = false; this.grup.add(o); return o;
    };
    const T = TASITLAR[model as TasitAdi].ayar.tekerler.length, op = this.m.opak(model); return { opak: mk("opak", op, boy, true)!, cam: mk("cam", this.m.cam, boy, false), teker: mk("teker", op, boy * T, s === (this.m.doku === "yuksek" ? "yuksek" : "dusuk")), n: 0, t: 0, boy };
  }
  private sil(k: Kume) { for (const o of [k.opak, k.cam, k.teker]) if (o) { this.grup.remove(o); o.geometry.deleteAttribute("position"); o.dispose(); } }
  basla(k: THREE.Camera) { k.updateMatrixWorld(); this.kesit.setFromProjectionMatrix(this.a.multiplyMatrices(k.projectionMatrix, this.b.copy(k.matrixWorld).invert())); this.goz.setFromMatrixPosition(k.matrixWorld); this.zaman = performance.now() / 1000; this.cizilen = 0; for (const q of this.kume.values()) q.n = q.t = 0; }
  ekle(d: TasitCizimi) {
    const T = TASITLAR[d.ad], u = this.goz.distanceTo(d.konum); this.kure.center.copy(d.konum); this.kure.radius = T.olcu.boy * 0.75; if (u > 45 && !this.kesit.intersectsSphere(this.kure)) return;
    const ek = T.olcu.boy * 0.6, yk = this.m.doku === "yuksek", s: Seviye = yk && u < 20 + ek ? "yuksek" : u < (yk ? 70 : 22) + ek ? "dusuk" : "uzak", ad = `${T.model}-${s}`;
    let k = this.kume.get(ad); if (!k) this.kume.set(ad, (k = this.olustur(T.model, s, 8))); else if (k.n >= k.boy) { const y = this.olustur(T.model, s, k.boy * 2); for (const p of ["opak", "cam", "teker"] as const) { const a = k[p], b = y[p]; if (!a || !b) continue; (b.instanceMatrix.array as Float32Array).set(a.instanceMatrix.array); for (const n of ["aRenk", "aDurum", "aNo"]) if (a.geometry.attributes[n]) (b.geometry.attributes[n].array as Float32Array).set(a.geometry.attributes[n].array); } y.n = k.n; y.t = k.t; this.sil(k); this.kume.set(ad, (k = y)); }
    this.cizilen++; const M = this.a.compose(d.konum, d.donus, birim); if (d.yatis) M.multiply(this.b.makeRotationZ(-d.yatis)); const i = k.n++, yanar = this.zaman % 0.8 < 0.42 ? d.sinyal : 0;
    const yaz = (o: THREE.InstancedMesh, j: number) => { const g = o.geometry.attributes, r = g.aRenk.array, w = g.aDurum.array; r[j * 4] = d.renk.r; r[j * 4 + 1] = d.renk.g; r[j * 4 + 2] = d.renk.b; r[j * 4 + 3] = d.ad === "taksi" ? 1 : 0; w[j * 4] = d.fren ? 1 : 0; w[j * 4 + 1] = d.far; w[j * 4 + 2] = yanar; w[j * 4 + 3] = d.surucu ? 1 : 0; g.aNo.array[j] = d.no % PLAKA_SAYISI; };
    k.opak.setMatrixAt(i, M); yaz(k.opak, i); k.cam?.setMatrixAt(i, M); if (!k.teker) return;
    const yer = this.m.bilgi.modeller[T.model].teker; T.ayar.tekerler.forEach((t, j) => { const w = d.tekerler?.[j], on = t.doner, sag = t.x < 0; this.e.set(w?.donus ?? d.tekerDonus, w?.aci ?? (on ? d.direksiyon : 0), 0); this.q.setFromEuler(this.e); this.p.set(t.x, w?.y ?? yer.WheelFrontL[1], t.z); this.b.compose(this.p, this.q, birim); if (sag) this.b.multiply(this.c.makeRotationY(Math.PI)); const n = k.t++; k.teker!.setMatrixAt(n, this.b.premultiply(M)); yaz(k.teker!, n); });
  }
  bitir() { for (const k of this.kume.values()) for (const [o, n] of [[k.opak, k.n], [k.cam, k.n], [k.teker, k.t]] as const) { if (!o) continue; o.count = n; o.visible = n > 0; if (!n) continue; o.instanceMatrix.needsUpdate = true; for (const a of ["aRenk", "aDurum", "aNo"]) if (o.geometry.attributes[a]) o.geometry.attributes[a].needsUpdate = true; } }
  kapat() { this.kume.forEach((k) => this.sil(k)); this.kume.clear(); this.grup.removeFromParent(); this.m.kapat(); }
}
/** Fizikteki aracin iki adim arasindaki gorunumu. */
export function aracCizimi(a: Arac, k: Kimlik, o: number, ek: Partial<TasitCizimi> = {}): TasitCizimi {
  return { ...k, konum: a.araKonum(o), donus: a.araDonus(o), fren: a.frende, far: 0, sinyal: 0, surucu: true, direksiyon: a.direksiyon, tekerDonus: 0, yatis: a.yatis, tekerler: a.tekerler.map((t, i) => ({ y: a.tekerY(i), aci: t.aci, donus: t.donus % (Math.PI * 2) })), ...ek };
}
