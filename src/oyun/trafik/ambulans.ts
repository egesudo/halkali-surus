// Ambulans: arada bir caddeden sirenle hastaneye gider. Govdesi minibustur; seritleri, yazisi ve tepe lambasi buradan eklenir.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Hat } from "./serit";
import type { Trafik } from "./trafik";
import type { TrafikAraci } from "./tur";

/** Yan camlarin iceri yatikligi. */
const EGIM = 0.04;
const KIRMIZI = new THREE.Color(0xc8141c),
  LACIVERT = new THREE.Color(0x1d3f8f),
  /** Iki gelis arasi, sn. */ ARA: [number, number] = [170, 330];

/** Tek ambulansin zamanlamasi: nerede belirir, ne zaman siren susar. */
export class AmbulansSeferi {
  a?: TrafikAraci;
  private sure: number;
  private gecen = 0;
  private varis = 0;
  constructor(
    private t: Trafik,
    /** Hastane onundeki seritler. */ readonly varislar: number[],
    private r: () => number = Math.random,
  ) {
    this.sure = 60 + r() * 80;
  }
  /** Hemen yola cikar; sinama ve ilk gelis icin. */
  cagir(m: { x: number; z: number }, az = 130, cok = 260): TrafikAraci | undefined {
    const { t } = this,
      p = { x: 0, y: 0, z: 0 };
    let en = Infinity,
      s: [number, number] | undefined;
    this.varis = this.varislar[Math.floor(this.r() * this.varislar.length)];
    const u = t.uzaklar(this.varis);
    // Yakindan gecen seritlerden, rastgele sirayla
    const aday = t.serit
      .map((h, i): [number, Hat, number] => [i, h, this.r()])
      .filter(([i, h]) => t.ag.s[i].s <= 3 && h.boy >= 30 && u[i] >= 200 && u[i] < Infinity)
      .sort((a, b) => a[2] - b[2]);
    for (const [i, h, k] of aday) {
      if (en < 25) break;
      const o = 10 + k * (h.boy - 24);
      h.yer(o, p);
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      if (d < az || d > cok || !t.gizli(p.x, p.z, d)) continue;
      if (t.liste.some((a) => Math.hypot(t.kutu(a).x - p.x, t.kutu(a).z - p.z) < 16)) continue;
      // Oyuncunun onunden gecen yol secilir
      const gecer = this.yolaUzaklik(i, m);
      if (gecer < en) [en, s] = [gecer, [i, o]];
    }
    if (!s || en > 90) return;
    const a = t.koy("ambulans", s[0], s[1], 8);
    if (!a) return;
    a.siren = a.tut = true;
    a.istek = 1.35;
    t.yenidenSec(a, this.varis);
    this.gecen = 0;
    return (this.a = a);
  }
  private yolaUzaklik(i: number, m: { x: number; z: number }) {
    const { t } = this,
      u = t.uzaklar(this.varis),
      p = { x: 0, y: 0, z: 0 };
    let en = Infinity;
    for (let n = 0; n < 40 && i !== this.varis; n++) {
      const h = t.serit[i];
      for (let s = 0; s < h.boy; s += 15) {
        h.yer(s, p);
        en = Math.min(en, Math.hypot(p.x - m.x, p.z - m.z));
      }
      const c = t.ag.k[t.ag.s[i].u].b.filter((b) => b[0] === i).sort((a, b) => u[a[1]] - u[b[1]])[0];
      if (!c) break;
      i = c[1];
    }
    return en;
  }
  adim(dt: number, m: { x: number; z: number }) {
    const { a, t } = this;
    if (!a) {
      if ((this.sure -= dt) <= 0) this.sure = this.cagir(m) ? ARA[0] + this.r() * (ARA[1] - ARA[0]) : 12;
      return;
    }
    this.gecen += dt;
    if (!t.liste.includes(a)) {
      this.a = undefined;
      return;
    }
    const k = t.kutu(a),
      u = Math.hypot(k.x - m.x, k.z - m.z);
    // Hastaneye varinca, tikaninca ya da uzaklasinca siren susar, siradan arac olur
    if (
      a.siren &&
      ((a.hat.tur === "serit" && a.hat.no === this.varis && a.s > a.hat.boy * 0.4) || a.itik || a.bekle > 35 || this.gecen > 240)
    ) {
      a.siren = undefined;
      a.istek = 0.95;
      t.yenidenSec(a);
    }
    if (u > 270 || !a.siren) a.tut = undefined;
  }
}

/** Seritleri govdenin kendi yuzeyine isinla oturtur: pencerenin altinda bosluk kalmaz. */
function seritler(govde: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = new THREE.Mesh(govde, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
    isin = new THREE.Raycaster(),
    l: THREE.BufferGeometry[] = [];
  m.updateMatrixWorld();
  const yama = (us: number[], vs: number[], isinla: (u: number, v: number) => [THREE.Vector3, THREE.Vector3], r: THREE.Color) => {
    const P: number[] = [],
      N: number[] = [],
      I: number[] = [],
      var_: boolean[] = [];
    for (const v of vs)
      for (const u of us) {
        const [o, y] = isinla(u, v);
        isin.set(o, y);
        const h = isin.intersectObject(m)[0];
        var_.push(!!h);
        const q = h ? h.point.addScaledVector(y, -0.014) : o;
        P.push(q.x, q.y, q.z);
        N.push(-y.x, -y.y, -y.z);
      }
    for (let j = 0; j + 1 < vs.length; j++)
      for (let i = 0; i + 1 < us.length; i++) {
        const a = j * us.length + i,
          k = [a, a + 1, a + us.length, a + us.length + 1];
        if (!k.every((n) => var_[n])) continue;
        // Ucgenin onu isinin geldigi yana bakar
        const v = (n: number) => new THREE.Vector3().fromArray(P, n * 3),
          n = v(k[1])
            .sub(v(k[0]))
            .cross(v(k[2]).sub(v(k[0]))),
          on = n.x * N[k[0] * 3] + n.y * N[k[0] * 3 + 1] + n.z * N[k[0] * 3 + 2] > 0;
        I.push(...(on ? [k[0], k[1], k[2], k[1], k[3], k[2]] : [k[0], k[2], k[1], k[1], k[2], k[3]]));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(
        us.flatMap(() => vs.flatMap(() => r.toArray())),
        3,
      ),
    );
    g.setIndex(I);
    l.push(g);
  };
  const aralik = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  for (const yn of [1, -1]) {
    const yandan = (z: number, y: number): [THREE.Vector3, THREE.Vector3] => [
      new THREE.Vector3(yn * 2, y, z),
      new THREE.Vector3(-yn, 0, 0),
    ];
    yama(aralik(-2.95, 2.3, 26), [0.86, 0.96, 1.06], yandan, KIRMIZI);
    yama(aralik(-2.95, 2.1, 26), [1.11, 1.16], yandan, LACIVERT);
  }
  yama(aralik(-0.88, 0.88, 8), [0.98, 1.1], (x, y) => [new THREE.Vector3(x, y, -4), new THREE.Vector3(0, 0, 1)], KIRMIZI);
  const g = mergeGeometries(l)!;
  (m.material as THREE.Material).dispose();
  return g;
}
function yaziDokusu(): THREE.CanvasTexture {
  const c = document.createElement("canvas"),
    x = c.getContext("2d")!;
  [c.width, c.height] = [1024, 256];
  x.fillStyle = "#f6f6f4";
  x.fillRect(0, 0, 1024, 256);
  x.fillStyle = "#c8141c";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "800 150px system-ui, sans-serif";
  x.fillText("AMBULANS", 512, 70, 960);
  x.font = "800 128px system-ui, sans-serif";
  x.fillText("112", 190, 198);
  // Yasam yildizi
  x.translate(700, 196);
  x.fillStyle = "#1d3f8f";
  for (let i = 0; i < 3; i++) {
    x.rotate(Math.PI / 3);
    x.fillRect(-16, -54, 32, 108);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export class AmbulansGorseli {
  readonly grup = new THREE.Group();
  private lamba: THREE.MeshStandardMaterial[] = [];
  private atik: { dispose(): void }[] = [];
  constructor(govde: THREE.BufferGeometry) {
    const t = yaziDokusu(),
      boya = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }),
      yazi = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, side: THREE.DoubleSide }),
      levha = (w: number, h: number, v0: number, v1: number, u0: number, u1: number) => {
        const g = new THREE.PlaneGeometry(w, h),
          uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
        return g;
      },
      // Camlarin ustundeki kusak, on cam ustu ve arka kapi
      yz = mergeGeometries([
        levha(1.5, 0.28, 0.46, 1, 0, 1)
          .rotateY(Math.PI / 2)
          .translate(1.0, 2.24, -1),
        levha(1.5, 0.28, 0.46, 1, 0, 1)
          .rotateY(-Math.PI / 2)
          .translate(-1.0, 2.24, -1),
        levha(0.9, 0.2, 0.46, 1, 0, 1).rotateX(-0.75).translate(0, 2.36, 1.47),
        levha(0.9, 0.2, 0.46, 1, 0, 1).rotateY(Math.PI).translate(0, 2.3, -3.085),
        levha(0.86, 0.4, 0, 0.46, 0, 1)
          .rotateY(Math.PI / 2)
          .rotateZ(EGIM)
          .translate(1.03, 1.68, -1.9),
        levha(0.86, 0.4, 0, 0.46, 0, 1)
          .rotateY(-Math.PI / 2)
          .rotateZ(-EGIM)
          .translate(-1.03, 1.68, -1.9),
      ])!,
      // Hasta bolumunun buzlu camlari
      cam = mergeGeometries([
        new THREE.PlaneGeometry(3.3, 0.86)
          .rotateY(Math.PI / 2)
          .rotateZ(EGIM)
          .translate(1.015, 1.63, -1.16),
        new THREE.PlaneGeometry(3.3, 0.86)
          .rotateY(-Math.PI / 2)
          .rotateZ(-EGIM)
          .translate(-1.015, 1.63, -1.16),
        new THREE.PlaneGeometry(1.42, 0.66).rotateY(Math.PI).translate(0, 1.7, -3.1),
      ])!,
      buz = new THREE.MeshStandardMaterial({ color: 0xe6ebec, roughness: 0.35 }),
      kutu = new THREE.BoxGeometry(1.25, 0.1, 0.28).translate(0, 2.62, 0.72),
      govdeRengi = new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: 0.5 });
    const s = new THREE.Mesh(seritler(govde), boya),
      y = new THREE.Mesh(yz, yazi),
      k = new THREE.Mesh(kutu, govdeRengi);
    this.grup.add(s, y, k, new THREE.Mesh(cam, buz));
    this.atik.push(cam, buz, t, boya, yazi, yz, kutu, govdeRengi, s.geometry);
    for (const x of [-0.42, 0.42]) {
      const g = new THREE.CylinderGeometry(0.11, 0.13, 0.15, 16).translate(x, 2.74, 0.72),
        m = new THREE.MeshStandardMaterial({ color: 0x1a46d8, emissive: 0x2a62ff, emissiveIntensity: 0, roughness: 0.25 });
      this.lamba.push(m);
      this.grup.add(new THREE.Mesh(g, m));
      this.atik.push(g, m);
    }
    this.grup.name = "ambulans";
    this.grup.visible = false;
  }
  guncelle(d: { p: THREE.Vector3; q: THREE.Quaternion } | undefined, siren: boolean, an: number) {
    this.grup.visible = !!d;
    if (!d) return;
    this.grup.position.copy(d.p);
    this.grup.quaternion.copy(d.q);
    this.lamba.forEach((m, i) => {
      const f = (an * 1.9 + i * 0.5) % 1;
      m.emissiveIntensity = siren && (f < 0.12 || (f > 0.2 && f < 0.32)) ? 14 : siren ? 0.5 : 0;
    });
  }
  kapat() {
    this.grup.removeFromParent();
    this.atik.forEach((a) => a.dispose());
  }
}
