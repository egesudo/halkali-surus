// Gece isiklari. Yuzlerce sokak lambasi tek bir ustten gorunus dokusuna yazilir; butun yuzeyler oradan aydinlanir.
import * as THREE from "three";
import { icinde, type Nokta } from "../../ortak/geo";
import { BUTON_FARI } from "../dunya/buton";
import { GOK_GOVDE, GOK_PAYI, GOK_TANIM } from "./gok-pay";
import { GOLGE } from "./golge";
import { islakEkle, YANSIMA_KATMANI } from "./yansima/islak";

const BOY = 8.2,
  MENZIL = 27,
  KARE = 160,
  ALAN = 320,
  SIFIR = (() => {
    const d = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
    d.needsUpdate = true;
    return d;
  })();
/** Butun yuzeylerin paylastigi degerler. geceYer: merkez x, z, 1/alan, guc; gecePay: ev penceresi, dukkan; geceIsik: pencere ve tabela gucu. */
export const GECE = {
  geceDoku: { value: SIFIR as THREE.Texture },
  geceYer: { value: new THREE.Vector4(0, 0, 1 / ALAN, 0) },
  gecePay: { value: new THREE.Vector2() },
  geceIsik: { value: 0 },
  /** En yakin acik dukkan: orta x, z, yonun cos ve sin'i. */ icYer: { value: new THREE.Vector4(0, 0, 1, 0) },
  /** Yari en, yari boy, taban kotu, lamba gucu; guc 0 ise kapali. */ icYon: { value: new THREE.Vector4() },
};
const TANIM =
    "\nuniform sampler2D geceDoku;uniform vec4 geceYer;uniform vec2 gecePay;uniform float geceIsik;uniform vec4 icYer;uniform vec4 icYon;",
  GOVDE = /* glsl */ `
if (geceYer.w > 0.0) { vec3 gw = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; vec4 gl = texture2D(geceDoku, (gw.xz - geceYer.xy) * geceYer.z + 0.5);
  if (gl.x > 0.0005) { vec2 D = gl.yz / gl.x * 20.0; float y = gw.y - gl.w / gl.x, h = max(${BOY.toFixed(1)} - y, 0.7), r2 = dot(D, D), d0 = r2 + ${(BOY * BOY).toFixed(2)}, d1 = r2 + h * h; vec3 gn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    float nl = max(dot(gn, vec3(D.x, h, D.y) / sqrt(d1)), 0.0) * 0.86 + 0.14, e = gl.x * min(5.0, d0 * sqrt(d0) / (${BOY.toFixed(1)} * d1)) * nl * smoothstep(9.4, 6.8, y);
    reflectedLight.directDiffuse += vec3(1.0, 0.74, 0.46) * geceYer.w * e * BRDF_Lambert(material.diffuseColor);
    // Lambanin kaportada, camda ve islak yolda parlamasi; tavan, piksel boyunda beyaz lekeyi onler
    if (material.roughness < 0.72) { vec3 L = normalize((viewMatrix * vec4(D.x, h, D.y, 0.0)).xyz); float c = max(dot(normal, L), 0.0);
      if (c > 0.0) reflectedLight.directSpecular += min(vec3(1.0, 0.78, 0.52) * geceYer.w * e * c * BRDF_GGX(L, normalize(vViewPosition), normal, material) * (1.0 - smoothstep(0.55, 0.72, material.roughness)), vec3(1.2)); } } }
if (icYon.w > 0.0) { vec3 gw = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; vec2 q = gw.xz - icYer.xy, l = abs(vec2(dot(q, icYer.zw), dot(q, vec2(-icYer.w, icYer.z))));
  if (l.x < icYon.x && l.y < icYon.y && gw.y > icYon.z - 0.3 && gw.y < icYon.z + 3.8) { vec3 gn = (vec4(normal, 0.0) * viewMatrix).xyz;
    reflectedLight.directDiffuse *= 0.3; reflectedLight.indirectDiffuse *= 0.3; reflectedLight.directSpecular *= 0.2; reflectedLight.indirectSpecular *= 0.3;
    reflectedLight.directDiffuse += material.diffuseColor * vec3(1.0, 0.9, 0.76) * icYon.w * (0.72 + 0.36 * gn.y); } }`;
// Puruzlu yuzeyde parlak yansima dagilmis isikla ayni gorunur: cevre resmi ikinci kez okunmaz
{
  const C = THREE.ShaderChunk as Record<string, string>,
    eski = "radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );";
  if (!C.lights_fragment_maps.includes("puruz")) {
    if (!C.lights_fragment_maps.includes(eski)) throw new Error("yansima parcasi bulunamadi");
    C.lights_fragment_maps = C.lights_fragment_maps.replace(
      eski,
      `float puruz = smoothstep( 0.6, 0.78, material.roughness );
		if ( puruz < 1.0 ) radiance += mix( getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ), iblIrradiance * RECIPROCAL_PI, puruz );
		else radiance += iblIrradiance * RECIPROCAL_PI;`,
    );
  }
}
// Malzemeler cok yerde kurulur; hepsi ayni ek kodu alsin diye kanca burada, tek yerdedir.
{
  const P = THREE.Material.prototype as unknown as { geceli?: boolean },
    OZEL = Symbol("kanca");
  type M = THREE.Material & { [OZEL]?: THREE.Material["onBeforeCompile"] };
  if (!P.geceli) {
    P.geceli = true;
    Object.defineProperty(THREE.Material.prototype, "onBeforeCompile", {
      configurable: true,
      set(this: M, f: THREE.Material["onBeforeCompile"]) {
        this[OZEL] = f;
      },
      get(this: M) {
        const f = this[OZEL];
        return (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => {
          f?.call(this, s, r);
          if (
            s.fragmentShader.includes("#include <shadowmap_pars_fragment>") ||
            s.fragmentShader.includes("#include <fog_pars_fragment>")
          )
            Object.assign(s.uniforms, GOLGE);
          if (
            !(this as unknown as THREE.MeshStandardMaterial).isMeshStandardMaterial ||
            s.fragmentShader.includes("uniform vec4 geceYer")
          )
            return;
          if (!s.fragmentShader.includes("#include <lights_fragment_end>")) throw new Error("isik parcasi bulunamadi");
          Object.assign(s.uniforms, GECE, GOK_PAYI);
          islakEkle(s, !!this.userData.suTutar, this.userData.kar, !!this.userData.karIzi);
          s.fragmentShader = s.fragmentShader
            .replace("#include <common>", `#include <common>${TANIM}${GOK_TANIM}`)
            .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>${GOK_GOVDE}${GOVDE}`);
        };
      },
    });
    THREE.Material.prototype.customProgramCacheKey = function (this: M) {
      return (
        (this.userData.suTutar ? "su|" : "") +
        (this.userData.kar ? `kar${this.userData.kar}|` : "") +
        (this.userData.karIzi ? "iz|" : "") +
        (this[OZEL] ?? "").toString()
      );
    };
  }
}

export interface Lamba {
  x: number;
  y: number;
  z: number;
  /** Yalniz aydinlatir, direkte ampulu yoktur. */ gizli?: boolean;
}
/** Doku karelerinden bina ici olanlar 1. */
export function binaKareleri(b: Nokta[][], mx: number, mz: number): Uint8Array {
  const v = new Uint8Array(KARE * KARE),
    k = ALAN / KARE,
    no = (x: number, m: number) => Math.floor((x - m) / k + KARE / 2);
  for (const p of b) {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const q of p) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      z0 = Math.min(z0, q[1]);
      z1 = Math.max(z1, q[1]);
    }
    for (let j = Math.max(0, no(z0, mz)); j <= Math.min(KARE - 1, no(z1, mz)); j++)
      for (let i = Math.max(0, no(x0, mx)); i <= Math.min(KARE - 1, no(x1, mx)); i++)
        if (icinde([mx + (i + 0.5 - KARE / 2) * k, mz + (j + 0.5 - KARE / 2) * k], p)) v[j * KARE + i] = 1;
  }
  return v;
}
/** Lambalari merkezin cevresindeki kareye toplar: siddet, lambaya yon (x, z) ve lambanin durdugu kot. */
export function lambaDokusu(
  l: Lamba[],
  mx: number,
  mz: number,
  v = new Float32Array(KARE * KARE * 4),
  bas = 0,
  son = l.length,
  dolu?: Uint8Array,
): Float32Array {
  if (!bas) v.fill(0);
  const b = ALAN / KARE,
    n = Math.ceil(MENZIL / b);
  for (let no = bas; no < son; no++) {
    const { x, y, z } = l[no];
    const u = (x - mx) / b + KARE / 2,
      w = (z - mz) / b + KARE / 2;
    if (u < -n || w < -n || u > KARE + n || w > KARE + n) continue;
    const u0 = Math.max(1, Math.floor(u - n)),
      u1 = Math.min(KARE - 2, Math.ceil(u + n)),
      w0 = Math.max(1, Math.floor(w - n)),
      w1 = Math.min(KARE - 2, Math.ceil(w + n));
    for (let j = w0; j <= w1; j++)
      for (let i = u0; i <= u1; i++) {
        const dx = (u - i - 0.5) * b,
          dz = (w - j - 0.5) * b,
          r2 = dx * dx + dz * dz,
          k = 1 - r2 / (MENZIL * MENZIL);
        if (k <= 0) continue;
        // Arada bina varsa isik gecmez; son 3 metre sayilmaz ki lambaya bakan cephe aydinlansin
        if (dolu) {
          const L = Math.sqrt(r2) / b,
            n2 = Math.floor(L - 1.5);
          let kapali = false;
          for (let t = 1; t <= n2 && !kapali; t++) {
            const a = t / L;
            kapali = !!dolu[Math.floor(w + (j + 0.5 - w) * a) * KARE + Math.floor(u + (i + 0.5 - u) * a)];
          }
          if (kapali) continue;
        }
        const d = r2 + BOY * BOY,
          e = (BOY ** 3 / (d * Math.sqrt(d))) * k,
          q = (j * KARE + i) * 4;
        v[q] += e;
        v[q + 1] += (e * dx) / 20;
        v[q + 2] += (e * dz) / 20;
        v[q + 3] += e * y;
      }
  }
  return v;
}
const huzme = (en: number, boy: number, ciz: (c: CanvasRenderingContext2D) => void) => {
  const t = document.createElement("canvas");
  t.width = en;
  t.height = boy;
  ciz(t.getContext("2d")!);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
};
export interface FarYeri {
  konum: THREE.Vector3;
  donus: THREE.Quaternion;
  on: number;
}

export class GeceIsiklari {
  readonly grup = new THREE.Group();
  /** Oyuncunun fari; hep sahnededir, gunduz gucu sifirdir. */ readonly far = new THREE.SpotLight(
    0xfff0d8,
    0,
    60,
    0.52,
    0.75,
    1.7,
  );
  private v = new Float32Array(KARE * KARE * 4);
  private yarim = new Uint16Array(KARE * KARE * 4);
  private doku: THREE.DataTexture;
  private parilti: THREE.Points;
  private iz: THREE.InstancedMesh;
  private parcalar = new Map<string, Lamba[]>();
  private binalar = new Map<string, Nokta[][]>();
  private son = new THREE.Vector3(1e9, 0, 0);
  private is?: { l: Lamba[]; mx: number; mz: number; no: number; sat: number; dolu: Uint8Array };
  private atik: { dispose(): void }[] = [];
  private e = new THREE.Matrix4();
  private o = new THREE.Vector3();
  private u = new THREE.Vector3();
  constructor() {
    this.grup.name = "gece";
    this.doku = new THREE.DataTexture(this.yarim, KARE, KARE, THREE.RGBAFormat, THREE.HalfFloatType);
    this.doku.minFilter = this.doku.magFilter = THREE.LinearFilter;
    const top = huzme(64, 64, (c) => {
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        for (let i = 0; i <= 12; i++) {
          const u = i / 12,
            a = Math.exp(-u * u * 90) + 0.3 * Math.exp(-u * 5.5) * (1 - u);
          g.addColorStop(
            u,
            `rgba(255,${Math.round(236 - 66 * Math.min(1, u * 3))},${Math.round(200 - 110 * Math.min(1, u * 3))},${Math.min(1, a).toFixed(3)})`,
          );
        }
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      }),
      pm = new THREE.PointsMaterial({
        map: top,
        size: 3.4,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        color: 0xffffff,
      }),
      pg = new THREE.BufferGeometry();
    this.parilti = new THREE.Points(pg, pm);
    this.parilti.frustumCulled = false;
    this.parilti.visible = false;
    this.parilti.renderOrder = 4;
    // Yola vuran far izi: iki huzme, uca dogru genisler ve soner
    const h = huzme(128, 256, (c) => {
        const r = c.createImageData(128, 256);
        for (let j = 0; j < 256; j++)
          for (let i = 0; i < 128; i++) {
            const s = 1 - j / 255,
              w = 0.1 + s * 0.24;
            let a = 0;
            for (const q of [-0.13, 0.13]) a += Math.exp(-(((i / 127 - 0.5 - q * (1 - s * 0.35)) / w) ** 2));
            a *= Math.min(1, s * 4) * Math.exp(-s * 2.1) * (1 - s) * 1.15;
            const q = (j * 128 + i) * 4,
              k = Math.min(255, a * 255);
            r.data[q] = k;
            r.data[q + 1] = k * 0.95;
            r.data[q + 2] = k * 0.84;
            r.data[q + 3] = 255;
          }
        c.putImageData(r, 0, 0);
      }),
      hm = new THREE.MeshBasicMaterial({
        map: h,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
      }),
      hg = new THREE.PlaneGeometry(7.5, 17)
        .rotateX(-Math.PI / 2)
        .rotateY(Math.PI)
        .translate(0, 0.05, 8.5);
    this.iz = new THREE.InstancedMesh(hg, hm, 60);
    this.iz.frustumCulled = false;
    this.iz.count = 0;
    this.iz.visible = false;
    // Isik izi yol cizgilerinden (5) sonra: yoksa cizgi, aydinlik yolda koyu kalir
    this.iz.renderOrder = 6;
    this.far.layers.enable(YANSIMA_KATMANI);
    this.grup.add(this.parilti, this.iz, this.far, this.far.target);
    this.atik.push(this.doku, top, pm, pg, h, hm, hg, this.iz, this.far);
  }
  ekle(
    ad: string,
    direk: [number, number, number, number?][],
    pazar: number[],
    kot: (x: number, z: number) => number,
    binalar: Nokta[][] = [],
  ) {
    this.binalar.set(ad, binalar);
    const l: Lamba[] = direk.map(([x, z, a, y]) => ({ x: x + 1.85 * Math.cos(a), z: z - 1.85 * Math.sin(a), y: y ?? kot(x, z) }));
    for (let i = 0; i < pazar.length; i += 2)
      l.push({ x: pazar[i], z: pazar[i + 1], y: kot(pazar[i], pazar[i + 1]), gizli: true });
    this.parcalar.set(ad, l);
    this.son.x = 1e9;
  }
  cikar(ad: string) {
    this.parcalar.delete(ad);
    this.binalar.delete(ad);
    this.son.x = 1e9;
  }
  /** guc 0..1; farlar yakin araclarin yeri. */
  guncelle(k: THREE.Vector3, guc: number, ev: number, dukkan: number, farlar: FarYeri[], oyuncu?: FarYeri) {
    GECE.geceYer.value.w = guc * 3.1;
    GECE.gecePay.value.set(ev, dukkan);
    GECE.geceIsik.value = guc;
    this.parilti.visible = guc > 0.02;
    (this.parilti.material as THREE.PointsMaterial).color.setScalar(guc * 1.5);
    this.far.intensity = oyuncu ? guc * 230 : 0;
    this.far.shadow.needsUpdate = this.far.castShadow && this.far.intensity > 0;
    if (oyuncu) {
      this.far.position
        .set(0, 0.85, oyuncu.on + 0.06)
        .applyQuaternion(oyuncu.donus)
        .add(oyuncu.konum);
      this.far.target.position
        .set(0, -0.25, oyuncu.on + 16)
        .applyQuaternion(oyuncu.donus)
        .add(oyuncu.konum);
      this.far.target.updateMatrixWorld();
      const k = this.far.position;
      BUTON_FARI.farYon.value.copy(this.far.target.position).sub(k).normalize();
      BUTON_FARI.farYer.value.set(k.x, k.y, k.z, guc);
    } else BUTON_FARI.farYer.value.w = 0;
    let n = 0;
    if (guc > 0.02)
      for (const q of farlar) {
        if (n >= 60) break;
        this.o
          .set(0, 0, q.on - 0.4)
          .applyQuaternion(q.donus)
          .add(q.konum);
        if (this.o.distanceToSquared(k) > 150 * 150) continue;
        this.e.compose(this.o, q.donus, this.u.set(1, 1, 1));
        this.iz.setMatrixAt(n++, this.e);
      }
    this.iz.count = n;
    this.iz.visible = n > 0;
    this.iz.instanceMatrix.needsUpdate = true;
    (this.iz.material as THREE.MeshBasicMaterial).color.setScalar(guc * 0.8);
    if (guc <= 0) return;
    const ilk = GECE.geceDoku.value === SIFIR,
      Y = GECE.geceYer.value,
      // Isinlaninca eldeki doku baska yerindir: yarim is birakilir, yenisi hizli hazirlanir
      uzakta = Math.max(Math.abs(k.x - Y.x), Math.abs(k.z - Y.y)) > ALAN * 0.4;
    if (this.is && Math.hypot(k.x - this.is.mx, k.z - this.is.mz) > ALAN * 0.4) {
      this.is = undefined;
      this.son.x = 1e9;
    }
    if (!this.is) {
      if (Math.hypot(k.x - this.son.x, k.z - this.son.z) < 24) return;
      this.son.set(k.x, 0, k.z);
      const U = ALAN / 2 + MENZIL;
      const mx = Math.round(k.x / 2) * 2,
        mz = Math.round(k.z / 2) * 2;
      this.is = {
        l: [...this.parcalar.values()].flat().filter((q) => Math.abs(q.x - k.x) < U && Math.abs(q.z - k.z) < U),
        mx,
        mz,
        dolu: binaKareleri(
          [...this.binalar.values()].flat().filter((p) => Math.abs(p[0][0] - mx) < ALAN && Math.abs(p[0][1] - mz) < ALAN),
          mx,
          mz,
        ),
        no: 0,
        sat: 0,
      };
    }
    // Doku kare kare hazirlanir ki goruntu takilmasin; eskisi o arada kalir
    const is = this.is,
      bitis = performance.now() + (ilk ? 1e9 : uzakta ? 14 : 2.5);
    while (is.no < is.l.length || !is.no) {
      lambaDokusu(is.l, is.mx, is.mz, this.v, is.no, Math.min(is.l.length, is.no + 12), is.dolu);
      is.no += 12;
      if (performance.now() > bitis && is.no < is.l.length) return;
    }
    while (is.sat < this.v.length) {
      const son = Math.min(this.v.length, is.sat + 8000);
      for (let i = is.sat; i < son; i++) this.yarim[i] = this.v[i] ? THREE.DataUtils.toHalfFloat(this.v[i]) : 0;
      is.sat = son;
      if (performance.now() > bitis && son < this.v.length) return;
    }
    this.is = undefined;
    this.doku.needsUpdate = true;
    GECE.geceDoku.value = this.doku;
    GECE.geceYer.value.set(is.mx, is.mz, 1 / ALAN, guc * 3.1);
    const l = [...this.parcalar.values()].flat().filter((q) => !q.gizli);
    const g = this.parilti.geometry;
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(l.flatMap((q) => [q.x, q.y + BOY - 0.06, q.z])), 3));
  }
  /** Far golgesi: gunduz harita yenilenmez. Acilip kapanmasi malzemeleri yeniden derletir; yalniz kalite degisince cagrilir. */
  kur(golge: boolean) {
    this.far.castShadow = golge;
    this.far.shadow.autoUpdate = false;
    this.far.shadow.mapSize.set(1024, 1024);
    this.far.shadow.camera.near = 0.4;
    this.far.shadow.bias = -0.0006;
    this.far.shadow.normalBias = 0.03;
    this.far.shadow.needsUpdate = golge;
  }
  kapat() {
    GECE.geceDoku.value = SIFIR;
    GECE.geceYer.value.w = GECE.geceIsik.value = 0;
    this.atik.forEach((a) => a.dispose());
    this.grup.removeFromParent();
  }
}
