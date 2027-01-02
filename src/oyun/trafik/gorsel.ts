// Trafigin gorunusu: isik direkleri, geri sayim, yaya isiklari ve araclarin cizimi ile carpisma govdeleri.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Hasar } from "../arac/hasar";
import type { Cevre } from "../dunya/cevre";
import { GRUP, type FizikDunya } from "../fizik/dunya";
import type { Arac } from "../fizik/arac";
import type { TasitCizer, TasitCizimi } from "../arac/tasit";
import type { FarYeri } from "../goruntu/gece";
import { TASITLAR } from "../arac/tasitlar";
import { BOS_ARA, HAZIR, SARI, tur } from "./serit";
import { Trafik, carpar, type Engel, type Kutu, type TrafikAraci, type YolYayasi } from "./trafik";

const renkli = (g: THREE.BufferGeometry, r: number) => {
  const h = g.index ? g.toNonIndexed() : g,
    c = new THREE.Color(r),
    a = new Float32Array(h.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  h.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return h;
};
const kutu = (x: number, y: number, z: number, w: number, h: number, d: number, r: number) =>
    renkli(new THREE.BoxGeometry(w, h, d).translate(x, y, z), r),
  sil = (x: number, y: number, z: number, r1: number, r2: number, h: number, r: number, n = 12) =>
    renkli(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z), r);
const GOVDE = 0x16191a,
  DIREK = 0x8f9495,
  SARI_BANT = 0xc9a227,
  ON = -0.13;
/** Uc gozlu fener; on yuzu -z yonunde (gelen surucuye). */
function fener(x: number, y: number, r = 0.105, goz = 3): THREE.BufferGeometry[] {
  const a = r * 2.7,
    h = a * goz;
  return [
    kutu(x, y, 0, r * 2.9, h + 0.05, 0.2, GOVDE),
    ...Array.from({ length: goz }, (_, i) => {
      const g = new THREE.CylinderGeometry(r * 1.16, r * 1.24, 0.2, 14, 1, true, Math.PI * 0.62, Math.PI * 1.76)
          .rotateX(Math.PI / 2)
          .rotateZ(Math.PI / 2)
          .translate(x, y + ((goz - 1) / 2 - i) * a, ON - 0.07),
        t = g.toNonIndexed(),
        u = t.clone(),
        p = u.attributes.position,
        n = u.attributes.normal;
      for (let k = 0; k < p.count; k += 3)
        for (const b of [p, n]) {
          const v = [b.getX(k + 1), b.getY(k + 1), b.getZ(k + 1)];
          b.setXYZ(k + 1, b.getX(k + 2), b.getY(k + 2), b.getZ(k + 2));
          b.setXYZ(k + 2, v[0], v[1], v[2]);
        }
      for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
      return renkli(mergeGeometries([t, u])!, GOVDE);
    }),
  ];
}
/** Lamba yerleri: [x, y, yaricap]. */
const goz = (x: number, y: number, r = 0.105): [number, number, number][] => [0, 1, 2].map((i) => [x, y + (1 - i) * r * 2.7, r]);
const KOL = 4.6,
  DIREK_GEO = {
    kollu: () =>
      mergeGeometries([
        sil(0, 0.12, 0, 0.17, 0.2, 0.24, 0x6c7071),
        sil(0, 2.95, 0, 0.075, 0.115, 5.7, DIREK),
        renkli(new THREE.CylinderGeometry(0.045, 0.07, KOL, 10).rotateZ(Math.PI / 2 - 0.05).translate(KOL / 2, 5.78, 0), DIREK),
        ...[1.35, 1.55].map((y) => sil(0, y, 0, 0.108, 0.11, 0.1, SARI_BANT)),
        ...fener(KOL - 0.25, 5.4, 0.14),
        kutu(KOL - 0.25, 5.4, 0.12, 0.62, 1.45, 0.02, 0x101212),
        kutu(KOL - 0.98, 5.5, 0, 0.62, 0.56, 0.16, GOVDE),
        ...fener(0.27, 2.95),
        kutu(0.12, 3.1, 0.02, 0.2, 0.04, 0.04, DIREK),
        kutu(0.12, 2.8, 0.02, 0.2, 0.04, 0.04, DIREK),
      ])!,
    kisa: () =>
      mergeGeometries([
        sil(0, 0.1, 0, 0.13, 0.15, 0.2, 0x6c7071),
        sil(0, 1.75, 0, 0.05, 0.06, 3.4, DIREK),
        ...[1.35, 1.55].map((y) => sil(0, y, 0, 0.064, 0.064, 0.1, SARI_BANT)),
        ...fener(0.22, 2.85),
        kutu(0.1, 3, 0.02, 0.18, 0.04, 0.04, DIREK),
        kutu(0.1, 2.7, 0.02, 0.18, 0.04, 0.04, DIREK),
        kutu(0.22, 3.52, 0, 0.44, 0.4, 0.14, GOVDE),
      ])!,
    yaya: () =>
      mergeGeometries([
        sil(0, 0.08, 0, 0.11, 0.13, 0.16, 0x6c7071),
        sil(0, 1.35, 0, 0.045, 0.05, 2.7, DIREK),
        sil(0, 1.55, 0, 0.054, 0.054, 0.1, SARI_BANT),
        ...fener(0.02, 2.5, 0.105, 2),
        kutu(0, 1.05, -0.07, 0.11, 0.17, 0.07, SARI_BANT),
      ])!,
  };
type Tur = keyof typeof DIREK_GEO;
interface Direk {
  tur: Tur;
  kv: number;
  serit: number;
  gecit: number;
  x: number;
  z: number;
  aci: number;
  y: number;
  m?: THREE.Matrix4;
  c?: RAPIER.Collider;
}
const HUCRE = 8;
/** Lamba resimleri: 0 dolu goz, 1 duran insan, 2 yuruyen insan, 3 sonuk goz, 4.. rakamlar (4 = sifir). */
function lambaResmi(): THREE.CanvasTexture {
  const t = document.createElement("canvas");
  t.width = t.height = 512;
  const c = t.getContext("2d")!,
    b = 512 / HUCRE;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 512);
  const hucre = (i: number, f: () => void) => {
      c.save();
      c.translate((i % HUCRE) * b, Math.floor(i / HUCRE) * b);
      f();
      c.restore();
    },
    daire = () => {
      const g = c.createRadialGradient(b / 2, b / 2, 2, b / 2, b / 2, b / 2 - 2);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.75, "#e8e8e8");
      g.addColorStop(1, "#8a8a8a");
      c.fillStyle = g;
      c.beginPath();
      c.arc(b / 2, b / 2, b / 2 - 3, 0, 7);
      c.fill();
    };
  hucre(0, daire);
  hucre(3, () => {
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(b / 2, b / 2, b / 2 - 3, 0, 7);
    c.fill();
  });
  c.lineCap = "round";
  c.strokeStyle = c.fillStyle = "#fff";
  const cizgi = (w: number, ...p: number[]) => {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke();
    },
    bas = (x: number, y: number) => {
      c.beginPath();
      c.arc(x, y, 5.5, 0, 7);
      c.fill();
    };
  hucre(1, () => {
    bas(32, 11);
    cizgi(11, 32, 24, 32, 36);
    cizgi(5, 25, 22, 24, 38);
    cizgi(5, 39, 22, 40, 38);
    cizgi(6, 29, 38, 29, 57);
    cizgi(6, 35, 38, 35, 57);
  });
  hucre(2, () => {
    bas(34, 11);
    cizgi(9, 33, 23, 31, 37);
    cizgi(5, 34, 22, 43, 30, 47, 28);
    cizgi(5, 32, 23, 24, 30, 23, 38);
    cizgi(6, 31, 38, 39, 46, 41, 57);
    cizgi(6, 30, 38, 28, 48, 20, 56);
  });
  c.font = "bold 58px 'DejaVu Sans Mono', 'Courier New', monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 0; i < 10; i++)
    hucre(4 + i, () => {
      c.fillText(`${i}`, b / 2, b / 2 + 3, b - 6);
    });
  const d = new THREE.CanvasTexture(t);
  d.generateMipmaps = true;
  d.minFilter = THREE.LinearMipmapLinearFilter;
  d.anisotropy = 4;
  return d;
}
const RENK = {
  kirmizi: new THREE.Color(2.6, 0.045, 0.02),
  sari: new THREE.Color(2.7, 1.05, 0.02),
  yesil: new THREE.Color(0.03, 2.1, 0.62),
  sonuk: [new THREE.Color(0.055, 0.012, 0.01), new THREE.Color(0.05, 0.034, 0.008), new THREE.Color(0.008, 0.045, 0.026)],
};
const MENZIL = 330,
  LAMBA_EN_COK = 2600;

/** Isik direkleri: yakin kavsaklarinkiler cizilir, lambalar evreye gore yanar. */
export class IsikDirekleri {
  readonly grup = new THREE.Group();
  private direk: Direk[] = [];
  private ornek = {} as Record<Tur, THREE.InstancedMesh>;
  private lamba: THREE.InstancedMesh;
  private hucre: THREE.InstancedBufferAttribute;
  private yakin: Direk[] = [];
  private son = new THREE.Vector3(1e9, 0, 0);
  private atik: { dispose(): void }[] = [];
  private anlik = -1;
  private tam: number[];
  constructor(
    private t: Trafik,
    private cevre: Cevre,
    private f: FizikDunya,
  ) {
    const ag = t.ag;
    this.tam = ag.k.map((k) => (k.e ? tur(k) : 0));
    ag.k.forEach((k, kv) => {
      if (!k.e) return;
      const kol = new Map<string, number[]>();
      for (const i of new Set(k.b.map((b) => b[0]))) {
        const h = t.serit[i],
          a = `${ag.s[i].b}|${Math.round(h.yon(h.boy) * 3)}|${ag.s[i].g}`;
        kol.set(a, [...(kol.get(a) ?? []), i]);
      }
      for (const l of kol.values()) {
        // Sagdaki serit: digerleri solunda kalir
        const s = l.reduce((a, b) => {
            const h = t.serit[a],
              q = t.serit[b],
              y = h.yon(h.boy),
              p = h.yer(h.boy, { x: 0, y: 0, z: 0 }),
              r = q.yer(q.boy, { x: 0, y: 0, z: 0 });
            return (r.x - p.x) * -Math.cos(y) + (r.z - p.z) * Math.sin(y) > 0 ? b : a;
          }),
          h = t.serit[s],
          u = Math.min(h.boy, ag.s[s].dur / 10 + 0.9),
          p = h.yer(u, { x: 0, y: 0, z: 0 }),
          y = h.yon(u);
        this.direk.push({
          tur: ag.s[s].s <= 2 || l.length > 1 ? "kollu" : "kisa",
          kv,
          serit: s,
          gecit: -1,
          x: p.x,
          z: p.z,
          aci: y,
          y: 0,
        });
      }
    });
    for (const ad of Object.keys(DIREK_GEO) as Tur[]) {
      const g = DIREK_GEO[ad](),
        m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }),
        o = new THREE.InstancedMesh(g, m, 160);
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      o.count = 0;
      o.name = `isik-${ad}`;
      this.ornek[ad] = o;
      this.grup.add(o);
      this.atik.push(g, m, o);
    }
    const doku = lambaResmi(),
      g = new THREE.PlaneGeometry(2, 2).rotateY(Math.PI);
    this.hucre = new THREE.InstancedBufferAttribute(new Float32Array(LAMBA_EN_COK), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("hucre", this.hucre);
    const m = new THREE.MeshBasicMaterial({ map: doku, alphaTest: 0.3, toneMapped: true });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float hucre;")
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>\nvMapUv = (vec2(mod(hucre, ${HUCRE}.0), ${HUCRE - 1}.0 - floor(hucre / ${HUCRE}.0)) + uv) / ${HUCRE}.0;`,
        );
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        "float parlak = texture2D(map, vMapUv).r; diffuseColor.rgb *= parlak; diffuseColor.a = parlak;",
      );
    };
    this.lamba = new THREE.InstancedMesh(g, m, LAMBA_EN_COK);
    this.lamba.setColorAt(0, RENK.sari);
    this.lamba.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.lamba.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.lamba.frustumCulled = false;
    this.lamba.count = 0;
    this.lamba.name = "lambalar";
    this.grup.add(this.lamba);
    this.atik.push(doku, g, m, this.lamba);
  }
  /** Yaya isiklari: gecidin iki ucuna, yolun disina. */
  private yayaDirekleri() {
    const ag = this.t.ag;
    ag.c.forEach((c, i) => {
      if (c.k === undefined || !c.l.length || this.direk.some((d) => d.gecit === i)) return;
      const x = c.p[0] / 100,
        z = c.p[1] / 100;
      if (!this.cevre.hazir(x, z)) return;
      const h = this.t.serit[c.l[0][0]],
        y = h.yon(c.l[0][1] / 10),
        kx = Math.cos(y),
        kz = -Math.sin(y);
      for (const w of [1, -1]) {
        let u = 1;
        while (u < 16 && this.cevre.asfaltta(x + kx * w * u, z + kz * w * u)) u += 0.4;
        if (u >= 16) continue;
        u += 0.55;
        const px = x + kx * w * u - Math.sin(y) * 1.9,
          pz = z + kz * w * u - Math.cos(y) * 1.9;
        if (this.cevre.asfaltta(px, pz) || this.cevre.dolu(px, pz, 0.25)) continue;
        this.direk.push({
          tur: "yaya",
          kv: c.k!,
          serit: -1,
          gecit: i,
          x: px,
          z: pz,
          aci: Math.atan2(kx * w, kz * w),
          y: 0,
          m: new THREE.Matrix4(),
        });
        const d = this.direk[this.direk.length - 1];
        d.y = this.cevre.yukseklik(px, pz);
        d.m!.makeRotationY(d.aci).setPosition(px, d.y, pz);
      }
    });
  }
  /** Direk seridin saginda, asfaltin ve binalarin disinda ilk bos yere konur. */
  private yerlestir(d: Direk): boolean {
    if (d.m) return true;
    if (!this.cevre.hazir(d.x, d.z)) return false;
    const sx = -Math.cos(d.aci),
      sz = Math.sin(d.aci),
      ix = Math.sin(d.aci),
      iz = Math.cos(d.aci);
    for (const geri of [0, 1.2, -1.2, 2.6])
      for (let u = 1.2; u < 9; u += 0.3) {
        const x = d.x + sx * u + ix * geri,
          z = d.z + sz * u + iz * geri;
        if (this.cevre.asfaltta(x, z) || this.cevre.asfaltta(x - sx * 0.3, z - sz * 0.3) || this.cevre.dolu(x, z, 0.3)) continue;
        d.x = x;
        d.z = z;
        d.y = this.cevre.yukseklik(x, z);
        d.m = new THREE.Matrix4().makeRotationY(d.aci).setPosition(x, d.y, z);
        return true;
      }
    d.x = NaN;
    return false;
  }
  guncelle(k: THREE.Vector3) {
    if (k.distanceToSquared(this.son) > 400 || this.yakin.some((d) => !d.m)) {
      this.son.copy(k);
      this.yayaDirekleri();
      const n = { kollu: 0, kisa: 0, yaya: 0 };
      this.yakin = this.direk.filter(
        (d) =>
          Math.hypot(d.x - k.x, d.z - k.z) < MENZIL &&
          this.yerlestir(d) &&
          n[d.tur] < 160 &&
          (this.ornek[d.tur].setMatrixAt(n[d.tur]++, d.m!), true),
      );
      for (const ad of Object.keys(n) as Tur[]) {
        const o = this.ornek[ad];
        o.count = n[ad];
        o.visible = n[ad] > 0;
        o.instanceMatrix.needsUpdate = true;
      }
      this.anlik = -1;
      for (const d of this.direk) {
        const u = Math.hypot(d.x - k.x, d.z - k.z),
          v = !!d.m && u < 130 && this.cevre.hazir(d.x, d.z);
        if (v && !d.c) d.c = this.f.silindir(d.x, d.y - 0.1, d.z, 0.12, 3.4);
        else if (!v && d.c && (u > 160 || !this.cevre.hazir(d.x, d.z))) {
          this.f.sil(d.c);
          d.c = undefined;
        }
      }
    }
    const an = Math.floor(this.t.zaman * 5);
    if (an === this.anlik) return;
    this.anlik = an;
    let n = 0;
    const M = new THREE.Matrix4(),
      o = this.lamba,
      ekle = (d: Direk, x: number, y: number, r: number, h: number, c: THREE.Color, z = ON - 0.012) => {
        if (n >= LAMBA_EN_COK) return;
        M.makeScale(r, r, 1).setPosition(x, y, z).premultiply(d.m!);
        o.setMatrixAt(n, M);
        o.setColorAt(n, c);
        this.hucre.array[n++] = h;
      };
    const sayi = (d: Direk, v: number, x: number, y: number, r: number, c: THREE.Color, z: number) => {
      if (v < 1 || v > 99) return;
      const t = `${v}`;
      [...t].forEach((q, i) => ekle(d, x - (i - (t.length - 1) / 2) * r * 1.35, y, r, 4 + +q, c, z));
    };
    for (const d of this.yakin) {
      const uzak = Math.hypot(d.x - k.x, d.z - k.z) > 90;
      if (d.gecit >= 0) {
        const v = this.t.yayaIsigi(d.gecit),
          r = 0.105,
          a = r * 2.7;
        if (v) ekle(d, 0.02, 2.5 - a / 2, r, 2, RENK.yesil);
        else ekle(d, 0.02, 2.5 + a / 2, r, 1, RENK.kirmizi);
        continue;
      }
      const i = this.t.isik(d.serit)!,
        yan = [i === "kirmizi" || i === "hazir", i === "sari" || i === "hazir", i === "yesil"],
        c = [RENK.kirmizi, RENK.sari, RENK.yesil],
        [kalan, renk] = uzak ? [0, RENK.sari] : this.kalan(d);
      for (const [x, y, r] of d.tur === "kollu" ? [...goz(0.27, 2.95), ...goz(KOL - 0.25, 5.4, 0.14)] : goz(0.22, 2.85)) {
        const j = Math.round(((d.tur === "kollu" ? (x > 1 ? 5.4 : 2.95) : 2.85) - y) / (r * 2.7)) + 1;
        if (yan[j]) ekle(d, x, y, r, 0, c[j]);
        else if (!uzak) ekle(d, x, y, r, 3, RENK.sonuk[j]);
      }
      if (!uzak && kalan > 0) {
        if (d.tur === "kollu") sayi(d, kalan, KOL - 0.98, 5.5, 0.2, renk, -0.094);
        else sayi(d, kalan, 0.22, 3.52, 0.145, renk, -0.084);
      }
    }
    o.count = n;
    o.visible = n > 0;
    o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = this.hucre.needsUpdate = true;
  }
  /** Geri sayim: isigin degismesine kalan saniye ve rengi. */
  private kalan(d: Direk): [number, THREE.Color] {
    const k = this.t.ag.k[d.kv],
      [no, t, y] = this.t.evre(d.kv);
    if (k.e![no].includes(d.serit)) return t < HAZIR + y ? [Math.ceil(HAZIR + y - t), RENK.yesil] : [0, RENK.sari];
    let v = HAZIR + y + SARI + BOS_ARA - t;
    for (let i = 1; i < k.f!.length; i++) {
      const j = (no + i) % k.f!.length;
      if (k.e![j].includes(d.serit)) return [Math.ceil(v + HAZIR), RENK.kirmizi];
      v += k.f![j] + HAZIR + SARI + BOS_ARA;
    }
    return [Math.min(99, this.tam[d.kv]), RENK.kirmizi];
  }
  kapat() {
    this.atik.forEach((a) => a.dispose());
    this.grup.removeFromParent();
  }
}

interface Govde {
  b: RAPIER.RigidBody;
  y: number;
  hal: "yol" | "itik" | "don";
  t: number;
  ox: number;
  oz: number;
  oa: number;
}
/** Yapay araclar: kareler arasi ara degerle cizilir; oyuncuya yakin olanlar fizikte de vardir ve carpinca itilir. */
export class TrafikAraclari {
  private onceki = new Map<number, { p: THREE.Vector3; q: THREE.Quaternion }>();
  private simdi = new Map<number, { p: THREE.Vector3; q: THREE.Quaternion }>();
  private govde = new Map<number, Govde>();
  private birikim = 0;
  private guc = 0;
  private renk = new Map<number, THREE.Color>();
  /** Kaza yapan araclarin ezikleri. */ private hasar = new Map<number, Hasar>();
  /** Korna calan araclar; ses okur. */ readonly korna: TrafikAraci[] = [];
  constructor(
    readonly t: Trafik,
    private f: FizikDunya,
    private cevre: Cevre,
  ) {}
  private durus(a: TrafikAraci) {
    const g = this.govde.get(a.id),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion();
    if (g?.hal === "itik") {
      const v = g.b.translation(),
        r = g.b.rotation();
      q.set(r.x, r.y, r.z, r.w);
      p.set(0, -g.y, -TASITLAR[a.ad].ayar.govde[4])
        .applyQuaternion(q)
        .add(v as THREE.Vector3);
      return { p, q };
    }
    const d = this.t.durus(a),
      e = g?.hal === "don" ? Math.max(0, 1 - g.t / 2.5) : 0,
      k = e * e * (3 - 2 * e),
      y0 = this.cevre.katta(d.ax, d.az, d.ay),
      y1 = this.cevre.katta(d.ox, d.oz, d.oy),
      egim = Math.atan2(y1 - y0, a.dingil),
      dalma = a.ad === "motosiklet" ? 0 : Math.max(-0.02, Math.min(0.014, a.a * 0.0055));
    p.set(d.x + (g?.ox ?? 0) * k, y0 + ((y1 - y0) * a.arka) / a.dingil, d.z + (g?.oz ?? 0) * k);
    const i = a.man?.ilk,
      pay = i ? a.man!.pay : 0;
    // Park yerinde kaldirima yaslanan arac yola cikarken duzelir
    if (i) p.y += (i.y - p.y) * pay;
    q.setFromEuler(
      new THREE.Euler((-egim - dalma) * (1 - pay) + (i?.egim ?? 0) * pay, d.yon + (g?.oa ?? 0) * k, (i?.yat ?? 0) * pay, "YXZ"),
    );
    return { p, q };
  }
  /** Trafik saniyede 30 kez hesaplanir. */
  adim(dt: number, m: { x: number; z: number }, engeller: Engel[], yayalar: YolYayasi[]) {
    this.birikim += dt;
    const S = 1 / 30;
    let n = 0;
    while (this.birikim >= S && n++ < 4) {
      this.birikim -= S;
      const e = this.onceki;
      this.onceki = this.simdi;
      e.clear();
      this.simdi = e;
      this.t.adim(S, m, engeller, yayalar);
      for (const a of this.t.liste) {
        this.simdi.set(a.id, this.durus(a));
        if (a.korna > 4.95) this.korna.push(a);
      }
    }
    if (n >= 4) this.birikim = 0;
  }
  /** Oyuncu fizigi adimindan once: yakin araclarin govdeleri yola uyar. */
  fizik(
    arac: {
      konum: THREE.Vector3;
      yon: number;
      hiz: { x: number; z: number };
      govde: Arac["a"]["govde"];
      /** Yaya araca degince kaza olmaz. */ yaya?: boolean;
    },
    dt: number,
  ) {
    const { x, z } = arac.konum,
      hv = { x: arac.hiz.x, z: arac.hiz.z },
      O = arac.govde,
      on: Kutu = { x: x + Math.sin(arac.yon) * O[4], z: z + Math.cos(arac.yon) * O[4], yon: arac.yon, boy: O[2], en: O[0] };
    for (const a of this.t.liste) {
      const d = this.simdi.get(a.id);
      if (!d) continue;
      const u = Math.hypot(d.p.x - x, d.p.z - z);
      let g = this.govde.get(a.id);
      const A = TASITLAR[a.ad].ayar;
      if (u < 45 && !g) {
        const h = A.govde[3] + A.govde[1] / 2 - 0.03,
          y = 0.03 + h / 2,
          D = RAPIER;
        g = {
          b: this.f.dunya.createRigidBody(
            D.RigidBodyDesc.kinematicPositionBased()
              .setTranslation(d.p.x, d.p.y + y, d.p.z)
              .setRotation(d.q)
              .setLinearDamping(0.6)
              .setAngularDamping(2.2),
          ),
          y,
          hal: "yol",
          t: 0,
          ox: 0,
          oz: 0,
          oa: 0,
        };
        this.f.dunya.createCollider(
          D.ColliderDesc.cuboid(a.en / 2, h / 2, a.boy / 2)
            .setMass(A.kutle)
            .setFriction(0.55)
            .setFrictionCombineRule(D.CoefficientCombineRule.Max)
            .setRestitution(0.08)
            .setCollisionGroups(GRUP.tasit),
          g.b,
        );
        this.govde.set(a.id, g);
      }
      if (!g) continue;
      if (u > 60 && g.hal === "yol") {
        this.birak(a.id);
        continue;
      }
      if (!this.cevre.hazir(d.p.x, d.p.z)) {
        this.birak(a.id);
        continue;
      }
      if (g.hal === "itik") {
        const v = g.b.translation(),
          r = g.b.rotation(),
          w = g.b.linvel(),
          q = new THREE.Quaternion(r.x, r.y, r.z, r.w),
          i = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        a.itik = { x: v.x, y: v.y - g.y - this.cevre.arazi.oku(v.x, v.z), z: v.z, yon: Math.atan2(i.x, i.z) };
        a.v = 0;
        a.kaza = 3;
        g.t = Math.hypot(w.x, w.y, w.z) < 0.15 ? g.t + dt : 0;
        if (v.y < this.cevre.arazi.oku(v.x, v.z) - 16) {
          this.t.sil(this.t.liste.indexOf(a));
          this.birak(a.id);
          return;
        }
        if (g.t > 5 && u > a.boy / 2 + 5) {
          a.itik = undefined;
          const k = this.t.durus(a),
            oa = Math.atan2(Math.sin(Math.atan2(i.x, i.z) - k.yon), Math.cos(Math.atan2(i.x, i.z) - k.yon)),
            d0 = this.simdi.get(a.id)!.p,
            ox = d0.x - k.x,
            oz = d0.z - k.z;
          if (Math.hypot(ox, oz) < 1.6 && Math.abs(oa) < 0.45) {
            g.hal = "don";
            g.t = 0;
            g.ox = ox;
            g.oz = oz;
            g.oa = oa;
            a.kaza = 1;
            g.b.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
          } else {
            a.itik = { x: v.x, y: v.y - g.y - this.cevre.arazi.oku(v.x, v.z), z: v.z, yon: Math.atan2(i.x, i.z) };
            if (u > 70 || (g.t > 25 && this.t.gizli(v.x, v.z, u))) {
              this.t.sil(this.t.liste.indexOf(a));
              this.birak(a.id);
              return;
            }
          }
        }
        continue;
      }
      // Degmeden hemen once serbest kalir: carpmada momentum iki araca paylasilir
      if (!arac.yaya && u < 14 && Math.abs(d.p.y - arac.konum.y) < 2) {
        const k = this.t.kutu(a),
          y = k.yon,
          vx = Math.sin(y) * a.v,
          vz = Math.cos(y) * a.v,
          w = Math.hypot(hv.x - vx, hv.z - vz);
        if (w > 0.7 && carpar(on, { ...k, x: k.x + (hv.x - vx) * -dt * 2, z: k.z + (hv.z - vz) * -dt * 2 }, 0.05)) {
          this.guc = Math.max(this.guc, w);
          g.hal = "itik";
          g.t = 0;
          a.kaza = 3;
          const v = g.b.translation();
          a.itik = { x: v.x, y: v.y - g.y - this.cevre.arazi.oku(v.x, v.z), z: v.z, yon: y };
          g.b.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
          g.b.setLinvel({ x: vx, y: 0, z: vz }, true);
          continue;
        }
      }
      if (g.hal === "don" && a.v > 0.5) {
        g.t += dt;
        if (g.t > 2.5) {
          g.hal = "yol";
          g.ox = g.oz = g.oa = 0;
        }
      }
      const o = this.ara(a.id, 1),
        c = new THREE.Vector3(0, g.y, A.govde[4]).applyQuaternion(o.q).add(o.p);
      g.b.setNextKinematicTranslation(c);
      g.b.setNextKinematicRotation(o.q);
    }
    for (const id of [...this.govde.keys()]) if (!this.simdi.has(id)) this.birak(id);
    for (const id of this.hasar.keys()) if (!this.simdi.has(id)) this.hasar.delete(id);
  }
  /** Son carpmanin siddeti (m/s); okununca sifirlanir. */
  carpma(): number {
    const g = this.guc;
    this.guc = 0;
    return g;
  }
  /** Carpisma govdesinin araci; ezik eklenebilsin diye. */
  govdeden(no: number) {
    for (const a of this.t.liste)
      if (this.govde.get(a.id)?.b.handle === no) {
        const { hasar } = this,
          { p, q } = this.durus(a);
        return {
          ad: a.ad,
          p,
          q,
          cizim: {
            renk: new THREE.Color(a.renk),
            no: a.no,
            get hasar() {
              return hasar.get(a.id);
            },
            set hasar(h: Hasar | undefined) {
              if (h) hasar.set(a.id, h);
            },
          },
        };
      }
  }
  private birak(id: number) {
    const g = this.govde.get(id);
    if (g) {
      this.f.dunya.removeRigidBody(g.b);
      this.govde.delete(id);
      const a = this.t.liste.find((q) => q.id === id);
      if (a) a.itik = undefined;
    }
  }
  private ara(id: number, ileri = 0) {
    const b = this.simdi.get(id)!,
      a = this.onceki.get(id) ?? b,
      o = ileri ? 1 : Math.min(1, this.birikim * 30);
    return { p: new THREE.Vector3().lerpVectors(a.p, b.p, o), q: a.q.clone().slerp(b.q, o) };
  }
  /** Kareler arasi yer ve durus; cizilmeyen arac icin undefined. */
  poz(a: TrafikAraci) {
    return !this.simdi.has(a.id) ? undefined : this.govde.get(a.id)?.hal === "itik" ? this.durus(a) : this.ara(a.id);
  }
  ciz(c: TasitCizer, far: number) {
    for (const a of this.t.liste) {
      if (!this.simdi.has(a.id)) continue;
      const g = this.govde.get(a.id),
        o = g?.hal === "itik" ? this.durus(a) : this.ara(a.id);
      let r = this.renk.get(a.renk);
      if (!r) this.renk.set(a.renk, (r = new THREE.Color(a.renk)));
      const d: TasitCizimi = {
        ad: a.ad,
        konum: o.p,
        donus: o.q,
        renk: r,
        no: a.no,
        hasar: this.hasar.get(a.id),
        fren: a.a < -0.7 || a.v < 0.15,
        far,
        sinyal: a.kaza > 0 ? 3 : a.sinyal,
        surucu: true,
        direksiyon: a.direksiyon,
        tekerDonus: a.teker,
        yatis: a.ad === "motosiklet" ? Math.max(-0.5, Math.min(0.5, Math.atan((a.v * a.v * a.direksiyon) / a.dingil / 9.81))) : 0,
      };
      c.ekle(d);
    }
  }
  /** Yola vuran far izleri icin yakin araclar. */
  farlar(m: { x: number; z: number }): FarYeri[] {
    const l: (FarYeri & { u: number })[] = [];
    for (const a of this.t.liste) {
      if (!this.simdi.has(a.id)) continue;
      const K = this.t.kutu(a),
        u = Math.hypot(K.x - m.x, K.z - m.z);
      if (u < 130) {
        const o = this.ara(a.id);
        l.push({ konum: o.p, donus: o.q, on: a.boy / 2, u });
      }
    }
    return l.sort((a, b) => a.u - b.u);
  }
  /** Yayalar icin yakin araclar. */
  durumlar(m: { x: number; z: number }) {
    const l = [];
    for (const a of this.t.liste) {
      const k = this.t.kutu(a);
      if (Math.hypot(k.x - m.x, k.z - m.z) < 130)
        l.push({
          y: k.y ?? 0,
          x: k.x,
          z: k.z,
          yon: k.yon,
          hiz: [Math.sin(k.yon) * a.v, Math.cos(k.yon) * a.v] as [number, number],
          boy: a.boy,
          en: a.en,
        });
    }
    return l;
  }
  get itilen() {
    return [...this.govde.values()].filter((g) => g.hal === "itik").length;
  }
  get govdeSayisi() {
    return this.govde.size;
  }
}
