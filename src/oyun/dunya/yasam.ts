// Sokak yasaminin cizimi: hayvanlar, simit arabasi, pazar, bayrak, teller, guvercinler ve duran insanlar.
import * as THREE from "three";
import { tabanKot } from "./esya";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { PozParcasi } from "../yaya/poz";
import { YASAM_MODELLERI, type Poz, type YasamModeli, type YasamPlani } from "./yasam-plani";

type Sekil = YasamModeli | "guvercin_yer" | "guvercin_uc";
type Yer = { m: THREE.Matrix4; r: THREE.Color; x: number; z: number };
const beyaz = new THREE.Color(1, 1, 1),
  KEDI = [0x9a7c58, 0xc9833c, 0x34302d, 0xd8cfc0, 0x77736e, 0x5d4a38].map((r) => new THREE.Color(r)),
  KOPEK = [0xc09a68, 0xb5804a, 0x4a3d33, 0xd9c7a8, 0x8a6a48].map((r) => new THREE.Color(r)),
  GIYSI = [0xffffff, 0xc4cbd6, 0xdccdb8, 0xb4b9ae].map((r) => new THREE.Color(r));
const UZAK: Record<Sekil, number> = {
    kedi_dur: 0.7,
    kedi_otur: 0.7,
    kedi_yat: 0.7,
    kopek_dur: 1.1,
    kopek_otur: 1.1,
    kopek_yat: 1.1,
    simit_arabasi: 2,
    tezgah_meyve: 2.6,
    tezgah_sebze: 2.6,
    tezgah_giysi: 2.6,
    semaver: 0.9,
    elektrik: 2.2,
    gonder: 4,
    guvercin_yer: 1,
    guvercin_uc: 2,
  },
  EN_COK: Partial<Record<Sekil, number>> = { elektrik: 90, guvercin_yer: 90, guvercin_uc: 90 };

/** Ay yildizli bayrak: yukseklik G = 1, boy 1,5 G; olculer Turk Bayragi Kanunu'ndaki oranlardir. */
export function bayrakCiz(c: CanvasRenderingContext2D, G: number) {
  c.fillStyle = "#e30a17";
  c.fillRect(0, 0, G * 1.5, G);
  const daire = (x: number, r: number, f: string) => {
    c.fillStyle = f;
    c.beginPath();
    c.arc(x * G, G / 2, r * G, 0, Math.PI * 2);
    c.fill();
  };
  daire(0.5, 0.25, "#fff");
  daire(0.5625, 0.2, "#e30a17");
  c.fillStyle = "#fff";
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i * Math.PI) / 5,
      r = (i % 2 ? 0.125 * 0.381966 : 0.125) * G;
    c.lineTo((0.3625 + 1 / 3 + 0.125) * G + r * Math.cos(a), G / 2 + r * Math.sin(a));
  }
  c.fill();
}
/** Uzak kosenin hareketi golgelendiricide: uv.x hareket turu, uv.y miktar. */
function canlandir(m: THREE.Material, zaman: { value: number }, bayrak = false) {
  m.onBeforeCompile = (s) => {
    s.uniforms.zaman = zaman;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float zaman;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
  { float faz = 0.0;\n#ifdef USE_INSTANCING\nfaz = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;\n#endif
  ${
    bayrak
      ? `float u = uv.x; float serbest = instanceMatrix[0].y > 0.5 ? 1.0 : 0.0; float k = position.z; transformed.z += (sin(u * 7.0 - zaman * 5.2 + faz) * 0.075 + sin(u * 13.0 - zaman * 8.0 + uv.y * 2.0) * 0.02) * u; transformed.y -= u * u * 0.05;`
      : `float tur = floor(uv.x * 8.0), a = uv.y;
  if (tur == 1.0) { transformed.x += sin(zaman * 1.9 + faz) * a * 0.55; }
  else if (tur == 2.0) { float g = smoothstep(0.35, 0.8, sin(zaman * 2.3 + faz * 3.0)) * (0.7 + 0.3 * sin(zaman * 13.0)); transformed.y -= a * 3.4 * g; transformed.z += a * 1.1 * g; }
  else if (tur == 3.0) { float f = sin(zaman * 34.0 + faz); transformed.y += f * a * 0.95; transformed.x -= sign(position.x) * a * 0.22 * abs(f); }
  else if (tur == 4.0) { transformed.y += sin(zaman * 1.7 + position.x * 2.6 + faz) * a; transformed.z += sin(zaman * 2.1 + position.x * 3.1 + faz) * a * 0.8; }`
  } }`,
    );
  };
  m.customProgramCacheKey = () => (bayrak ? "yasam-bayrak" : "yasam");
}
/** Duran insan donuk kalmasin: gogus soluk alir, bas ara sira yana doner. tepe: basin ustu, m. */
function solukVer(m: THREE.Material, zaman: { value: number }, tepe: { value: number }) {
  const y = m.clone();
  y.onBeforeCompile = (s) => {
    s.uniforms.zaman = zaman;
    s.uniforms.tepe = tepe;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float zaman;\nuniform float tepe;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  #ifdef USE_INSTANCING
  {
    float faz = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
    float bas = smoothstep(tepe - 0.3, tepe - 0.2, position.y);
    float gogus = smoothstep(tepe - 0.75, tepe - 0.5, position.y) * (1.0 - bas);
    transformed += objectNormal * gogus * 0.005 * sin(zaman * 1.5 + faz);
    // Basin eksenine yakin koseler doner; yana uzanan el ve esya yerinde kalir
    bas *= 1.0 - smoothstep(0.16, 0.24, length(position.xz - vec2(0.0, 0.03)));
    float a = bas * (0.3 * sin(zaman * 0.31 + faz) * sin(zaman * 0.53 + faz * 1.3) + 0.03 * sin(zaman * 1.5 + faz));
    float c = cos(a), d = sin(a);
    transformed.xz = vec2(c * transformed.x + d * transformed.z, c * transformed.z - d * transformed.x);
    transformed.y += bas * 0.012 * sin(zaman * 0.7 + faz);
  }
  #endif`,
      );
  };
  y.customProgramCacheKey = () => "yasam-insan";
  return y;
}
function acik(m: THREE.Mesh): THREE.BufferGeometry {
  const g = m.geometry,
    n = g.attributes.position.count,
    r = new THREE.BufferGeometry();
  for (const [ad, b] of [
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
    ["color", 3],
  ] as const) {
    const a = g.attributes[ad],
      d = new Float32Array(n * b);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < b; j++) {
        const v = a.getComponent(i, j);
        d[i * b + j] = ad === "color" ? 2 * v * v : v;
      }
    r.setAttribute(ad, new THREE.BufferAttribute(d, b));
  }
  if (g.index)
    r.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array), 1));
  m.updateWorldMatrix(true, false);
  return r.applyMatrix4(m.matrixWorld);
}
interface Kus {
  x: number;
  z: number;
  f: number;
  hx: number;
  hz: number;
}
interface Suru {
  x: number;
  z: number;
  y: number;
  kus: Kus[];
  /** 0: yerde; 0..1 ucus. */ t: number;
  dx: number;
  dz: number;
}
/** Guvercin surusu: yaklasan olunca havalanir, bir tur atip doner. */
export function suruAdimi(s: Suru, dt: number, tehdit: { x: number; z: number; v: number }[], sure = 9): boolean {
  if (s.t > 0) {
    s.t += dt / sure;
    if (s.t >= 1) s.t = 0;
    return false;
  }
  for (const t of tehdit) {
    const u = Math.hypot(t.x - s.x, t.z - s.z);
    if (u > 3.2 + Math.min(9, t.v * 1.1)) continue;
    const l = u || 1;
    s.dx = (s.x - t.x) / l;
    s.dz = (s.z - t.z) / l;
    s.t = 1e-4;
    return true;
  }
  return false;
}
/** Ucusun yeri: basi ve sonu ayni noktadadir. */
export function kusYeri(s: Suru, k: Kus, t: number, o: THREE.Vector3): THREE.Vector3 {
  const p = Math.max(0, Math.min(1, t * 1.06 - k.f * 0.06)),
    a = p * 2 * Math.PI,
    y = Math.sin(Math.PI * p),
    R = 15 + k.f * 5,
    i = (1 - Math.cos(a)) * R,
    w = Math.sin(a) * R * 0.8;
  return o.set(
    s.x + k.x + s.dx * i - s.dz * w + Math.sin(a * 3 + k.f * 9) * y * 1.6,
    s.y + Math.pow(y, 0.7) * (8 + k.f * 4),
    s.z + k.z + s.dz * i + s.dx * w + Math.cos(a * 2 + k.f * 7) * y * 1.6,
  );
}

/** Yatay gorus konisinin yarisi (kosinus): genis ekranda da kenar tasmaz. */
const KONI = 0.42;

export class Yasam {
  readonly grup = new THREE.Group();
  private mt: THREE.MeshStandardMaterial;
  private zaman = { value: 0 };
  private sekil = new Map<string, THREE.InstancedMesh>();
  private parcalar = new Map<
    string,
    {
      n: Map<YasamModeli, Yer[]>;
      k: Map<Poz, Yer[]>;
      s: Suru[];
      b: { m: THREE.Matrix4; x: number; z: number }[];
      tel?: THREE.LineSegments;
    }
  >();
  private pozlar = new Map<Poz, THREE.InstancedMesh[]>();
  private son = new THREE.Vector3(1e9, 0, 0);
  private bak = new THREE.Vector3(0, 0, 1);
  private bayrak: THREE.InstancedMesh;
  private telMt = new THREE.LineBasicMaterial({ color: 0x22211f, transparent: true, opacity: 0.75 });
  private atik: { dispose(): void }[] = [];
  private yuksek: boolean;
  /** Bu karede havalanan suru sayisi. */ kalkan = 0;
  constructor(doku: "yuksek" | "dusuk") {
    this.yuksek = doku === "yuksek";
    this.grup.name = "yasam";
    this.mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
    canlandir(this.mt, this.zaman);
    const G = 256,
      c = document.createElement("canvas");
    c.width = G * 1.5;
    c.height = G;
    bayrakCiz(c.getContext("2d")!, G);
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 4;
    const bm = new THREE.MeshStandardMaterial({ map: d, roughness: 0.85, side: THREE.DoubleSide });
    canlandir(bm, this.zaman, true);
    const bg = new THREE.PlaneGeometry(1.5, 1, 18, 6).translate(0.75, 0, 0);
    this.bayrak = new THREE.InstancedMesh(bg, bm, 120);
    this.bayrak.count = 0;
    this.bayrak.frustumCulled = false;
    this.bayrak.castShadow = true;
    this.bayrak.name = "bayrak";
    this.grup.add(this.bayrak);
    this.atik.push(d, bm, bg, this.bayrak, this.mt, this.telMt);
    const direk = mergeGeometries([
      new THREE.CylinderGeometry(0.035, 0.055, 7.3, 10).translate(0, 3.65, 0),
      new THREE.SphereGeometry(0.075, 10, 8).translate(0, 7.35, 0),
      new THREE.CylinderGeometry(0.28, 0.32, 0.25, 14).translate(0, 0.12, 0),
    ])!;
    const n = direk.attributes.position.count;
    direk.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.72), 3));
    direk.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.sekilKur("gonder", direk);
  }
  private sekilKur(ad: string, g: THREE.BufferGeometry) {
    const k = ad.replace(/-(uzak|iz)$/, "") as Sekil,
      o = new THREE.InstancedMesh(g, this.mt, EN_COK[k] ?? 60);
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3).fill(1), 3);
    o.castShadow = !/-(uzak|iz)$/.test(ad);
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.count = 0;
    o.visible = false;
    o.name = ad;
    this.sekil.set(ad, o);
    this.grup.add(o);
    this.atik.push(g, o);
  }
  modelKur(yakin: GLTF, uzak?: GLTF) {
    for (const [g, ek] of [
      [yakin, ""],
      [uzak, "-uzak"],
    ] as const)
      g?.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) this.sekilKur(o.name.endsWith("-iz") ? o.name : o.name + ek, acik(o as THREE.Mesh));
      });
    this.son.x = 1e9;
  }
  pozKur(l: Partial<Record<Poz, PozParcasi[]>>) {
    for (const [ad, p] of Object.entries(l) as [Poz, PozParcasi[]][]) {
      const tepe = { value: Math.max(...p.map((q) => (q.geo.computeBoundingBox(), q.geo.boundingBox!.max.y))) };
      this.pozlar.set(
        ad,
        p.map((q) => {
          const mt = solukVer(q.mt, this.zaman, tepe),
            o = new THREE.InstancedMesh(q.geo, mt, this.yuksek ? 14 : 6);
          o.castShadow = q.govde && this.yuksek;
          o.receiveShadow = true;
          o.frustumCulled = false;
          o.count = 0;
          o.visible = false;
          o.name = `poz-${ad}`;
          this.grup.add(o);
          this.atik.push(q.geo, mt, o);
          return o;
        }),
      );
    }
    this.son.x = 1e9;
  }
  ekle(ad: string, p: YasamPlani, kot: (x: number, z: number) => number) {
    const yer = (l: number[], ton: THREE.Color[]): Yer[] => {
      const y: Yer[] = [];
      for (let i = 0; i < l.length; i += 4)
        y.push({
          x: l[i],
          z: l[i + 1],
          m: new THREE.Matrix4().makeRotationY(l[i + 2]).setPosition(l[i], tabanKot(kot, l[i], l[i + 1], 0.4), l[i + 1]),
          r: ton[Math.floor(l[i + 3] * ton.length * 0.999)],
        });
      return y;
    };
    const s: Suru[] = [];
    for (let i = 0; i < p.suru.length; i += 3) {
      const [x, z, n] = p.suru.slice(i, i + 3);
      s.push({
        x,
        z,
        y: kot(x, z),
        t: 0,
        dx: 1,
        dz: 0,
        kus: Array.from({ length: this.yuksek ? n : Math.ceil(n * 0.6) }, (_, j) => {
          const a = j * 2.4,
            r = 0.35 + Math.sqrt(j) * 0.42;
          return { x: Math.cos(a) * r, z: Math.sin(a) * r, f: (j * 0.618) % 1, hx: 0, hz: 1 };
        }),
      });
    }
    const b: { m: THREE.Matrix4; x: number; z: number }[] = [];
    for (let i = 0; i < p.bayrak.length; i += 5) {
      const [x, y, z, a, o] = p.bayrak.slice(i, i + 5);
      b.push({
        x,
        z,
        m:
          o > 0
            ? new THREE.Matrix4()
                .makeRotationY(a)
                .scale(new THREE.Vector3(o, o, o))
                .setPosition(x, y, z)
            : new THREE.Matrix4()
                .makeRotationY(a)
                .multiply(new THREE.Matrix4().makeTranslation(-0.72, 0, 0))
                .scale(new THREE.Vector3(0.96, 0.9, 0.25))
                .setPosition(x - 0.72 * Math.cos(a), y, z + 0.72 * Math.sin(a)),
      });
    }
    let tel: THREE.LineSegments | undefined;
    if (p.tel.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(p.tel), 3));
      g.computeBoundingSphere();
      tel = new THREE.LineSegments(g, this.telMt);
      tel.name = "tel";
      this.grup.add(tel);
    }
    this.parcalar.set(ad, {
      n: new Map(
        (Object.entries(p.nesne) as [YasamModeli, number[]][]).map(([k, l]) => [
          k,
          yer(l, k.startsWith("kedi") ? KEDI : k.startsWith("kopek") ? KOPEK : [beyaz]),
        ]),
      ),
      k: new Map((Object.entries(p.kisi) as [Poz, number[]][]).map(([k, l]) => [k, yer(l, GIYSI)])),
      s,
      b,
      tel,
    });
    this.son.x = 1e9;
  }
  cikar(ad: string) {
    const p = this.parcalar.get(ad);
    if (p?.tel) {
      p.tel.geometry.dispose();
      p.tel.removeFromParent();
    }
    this.parcalar.delete(ad);
    this.son.x = 1e9;
  }
  private yaz(o: THREE.InstancedMesh | undefined, l: { m: THREE.Matrix4; r?: THREE.Color }[]) {
    if (!o) return;
    const n = Math.min(l.length, o.instanceMatrix.count);
    for (let i = 0; i < n; i++) {
      o.setMatrixAt(i, l[i].m);
      if (l[i].r) o.setColorAt(i, l[i].r!);
    }
    o.count = n;
    o.visible = n > 0;
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }
  private yagis = false;
  yagmur(m: number) {
    const y = m > (this.yagis ? 0.1 : 0.25);
    if (y === this.yagis) return;
    this.yagis = y;
    this.son.x = 1e9;
  }
  /** Yakindakileri dagitir; 3 metrede bir ya da bakis donunce. Arkada kalan ve golgesi gorunmeyecek kadar uzak olan cizilmez. */
  dagit(k: THREE.Vector3, bx: number, bz: number, yakin: number) {
    if (k.distanceToSquared(this.son) < 9 && bx * this.bak.x + bz * this.bak.z > 0.985) return;
    this.son.copy(k);
    this.bak.set(bx, 0, bz);
    const u = (q: { x: number; z: number }) => Math.hypot(q.x - k.x, q.z - k.z),
      topla = <T extends { x: number; z: number }>(
        al: (p: NonNullable<ReturnType<typeof this.parcalar.get>>) => T[] | undefined,
        en: number,
      ): T[] => {
        const l: [number, T][] = [];
        for (const p of this.parcalar.values())
          for (const q of al(p) ?? []) {
            const d = u(q);
            if (d < en && (d < 12 || (q.x - k.x) * bx + (q.z - k.z) * bz > d * KONI - 4)) l.push([d, q]);
          }
        return l.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
      };
    for (const ad of YASAM_MODELLERI) {
      const l = topla((p) => p.n.get(ad), yakin * UZAK[ad]),
        e = this.yuksek ? [26, 60] : [0, 20];
      let b = 0;
      const z = [
        ["-uzak", e[0]],
        ["-iz", e[1]],
      ].filter(([ek]) => this.sekil.has(ad + ek)) as [string, number][];
      let ek = "";
      for (const [yeni, u0] of [...z, ["", Infinity] as [string, number]]) {
        let s = u0 ? l.findIndex((q) => u(q) > u0) : 0;
        if (s < b) s = s < 0 ? l.length : b;
        this.yaz(this.sekil.get(ad + ek), l.slice(b, s));
        b = s;
        ek = yeni;
      }
    }
    for (const [ad, o] of this.pozlar) {
      // Yagmurda disarida cay icilmez: tabureler bos kalir
      const l = this.yagis && /^(otur|cay)/.test(ad) ? [] : topla((p) => p.k.get(ad), yakin * 1.1);
      for (const q of o) this.yaz(q, l);
    }
    this.yaz(
      this.bayrak,
      topla((p) => p.b, yakin * 3),
    );
    for (const p of this.parcalar.values())
      if (p.tel) p.tel.visible = p.tel.geometry.boundingSphere!.center.distanceTo(k) < 125 + yakin * 2;
  }
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  private e = new THREE.Matrix4();
  guncelle(dt: number, kam: THREE.Camera, yakin: number, tehdit: { x: number; z: number; v: number }[]) {
    this.zaman.value = (this.zaman.value + dt) % 3600;
    const k = kam.position;
    kam.getWorldDirection(this.v);
    const bl = Math.hypot(this.v.x, this.v.z) || 1;
    this.dagit(k, this.v.x / bl, this.v.z / bl, yakin);
    this.kalkan = 0;
    const yer = this.sekil.get("guvercin_yer"),
      uc = this.sekil.get("guvercin_uc");
    if (!yer || !uc) return;
    let a = 0,
      b = 0;
    const T = this.zaman.value;
    for (const p of this.parcalar.values())
      for (const s of p.s) {
        const u = Math.hypot(s.x - k.x, s.z - k.z);
        if (u > yakin * 2 + 20) {
          s.t = 0;
          continue;
        }
        if (suruAdimi(s, dt, tehdit)) this.kalkan++;
        for (const q of s.kus)
          if (s.t > 0) {
            if (b >= uc.instanceMatrix.count) break;
            kusYeri(s, q, s.t, this.v);
            kusYeri(s, q, Math.min(1, s.t + 0.006), this.w).sub(this.v);
            if (s.t < 0.99) {
              q.hx = this.w.x;
              q.hz = this.w.z;
            }
            this.e.makeRotationY(Math.atan2(q.hx, q.hz)).setPosition(this.v.x, this.v.y + 0.12, this.v.z);
            uc.setMatrixAt(b++, this.e);
          } else if (u < yakin * UZAK.guvercin_yer && a < yer.instanceMatrix.count) {
            const g = T * 0.16 + q.f * 40,
              x = Math.sin(g) * 0.7 + Math.sin(g * 2.3) * 0.25,
              z = Math.cos(g * 0.8) * 0.7,
              hx = Math.cos(g) * 0.7 + Math.cos(g * 2.3) * 0.57,
              hz = -Math.sin(g * 0.8) * 0.56;
            this.e.makeRotationY(Math.atan2(hx, hz)).setPosition(s.x + q.x + x, s.y, s.z + q.z + z);
            yer.setMatrixAt(a++, this.e);
          }
      }
    for (const [o, n] of [
      [yer, a],
      [uc, b],
    ] as const) {
      o.count = n;
      o.visible = n > 0;
      o.instanceMatrix.needsUpdate = true;
    }
  }
  kapat() {
    for (const ad of [...this.parcalar.keys()]) this.cikar(ad);
    this.atik.forEach((a) => a.dispose());
    this.grup.removeFromParent();
  }
}
