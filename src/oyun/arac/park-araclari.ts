// Park etmis ve oyuncunun biraktigi tasitlar: cizim, yakinken fizik, binilecek araci bulma.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { Cevre } from "../dunya/cevre";
import { GRUP, type FizikDunya } from "../fizik/dunya";
import type { Hasar } from "./hasar";
import { PARK_ALAN, PARK_TURLERI, type ParkPlani } from "./park";
import type { TasitCizer, TasitCizimi } from "./tasit";
import { sec, TASITLAR, type TasitAdi } from "./tasitlar";
import type { Engel } from "../trafik/trafik";

export interface ParkEtmis {
  ad: TasitAdi;
  renk: THREE.Color;
  no: number;
  p: THREE.Vector3;
  q: THREE.Quaternion;
  parca: string | null;
  b?: RAPIER.RigidBody;
  /** Yerinden oynadi: artik yolu kapatabilir. */ oynadi: boolean;
  cizim: TasitCizimi;
  ilk?: { x: number; z: number };
}
const CIZGI_EN_COK = 1400,
  BIRAKILAN_EN_COK = 14,
  renkler = new Map<number, THREE.Color>(),
  renk = (r: number) => {
    let c = renkler.get(r);
    if (!c) renkler.set(r, (c = new THREE.Color(r)));
    return c;
  };
/** Bos park yeri: aracin merkezi ve durusu. */
export interface ParkYeri {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  yon: number;
  parca: string;
}
/** Parca yuklenirken bos birakilan yerlerin payi: trafikten gelen arac oraya park eder. */
const BOS_PAY = 0.12;
export class ParkAraclari {
  /** Trafigin park edebilecegi bos yerler. */ readonly yerler: ParkYeri[] = [];
  readonly grup = new THREE.Group();
  private parcalar = new Map<string, ParkEtmis[]>();
  private cizgiler = new Map<string, THREE.Matrix4[]>();
  private birakilan: ParkEtmis[] = [];
  private cizgi: THREE.InstancedMesh;
  private alinan = new Set<string>();
  private say = 0;
  private yakinlar: ParkEtmis[] = [];
  private kirli = true;
  constructor(
    private f: FizikDunya,
    private cevre: Pick<Cevre, "yukseklik" | "hazir">,
  ) {
    const g = new THREE.PlaneGeometry(0.1, 4.9).rotateX(-Math.PI / 2),
      m = new THREE.MeshStandardMaterial({
        color: 0xd9d8d0,
        roughness: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        polygonOffsetUnits: -6,
      });
    this.cizgi = new THREE.InstancedMesh(g, m, CIZGI_EN_COK);
    this.cizgi.count = 0;
    this.cizgi.frustumCulled = false;
    this.cizgi.receiveShadow = true;
    this.cizgi.name = "otopark-cizgi";
    this.grup.add(this.cizgi);
  }
  ekle(parca: string, plan: ParkPlani) {
    const l: ParkEtmis[] = [],
      K = this.cevre;
    for (let i = 0; i < plan.arac.length; i += PARK_ALAN) {
      const [x, z, a, t, r, no] = plan.arac.slice(i, i + PARK_ALAN);
      if (this.alinan.has(`${x},${z}`)) continue;
      const ad = PARK_TURLERI[t],
        T = TASITLAR[ad];
      // Tekerlerin bastigi dort noktadan egim: yarisi kaldirimda duran arac yan yatar
      const s = Math.sin(a),
        c = Math.cos(a),
        w = ad === "motosiklet" ? 0.05 : T.olcu.en * 0.42,
        b = T.olcu.boy * 0.3,
        h = (u: number, v: number) => K.yukseklik(x + s * u + c * v, z + c * u - s * v),
        sol = (h(b, w) + h(-b, w)) / 2,
        sag = (h(b, -w) + h(-b, -w)) / 2,
        on = (h(b, w) + h(b, -w)) / 2,
        ark = (h(-b, w) + h(-b, -w)) / 2,
        yat = Math.max(-0.14, Math.min(0.14, Math.atan2(sol - sag, 2 * w)));
      const p = new THREE.Vector3(x, (sol + sag) / 2, z),
        q = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-Math.atan2(on - ark, 2 * b), a, yat + (ad === "motosiklet" ? -0.13 : 0), "YXZ"),
        );
      if (ad !== "motosiklet" && T.olcu.boy < 5 && (r * 977 + no * 0.137) % 1 < this.bosPay) {
        this.yerler.push({ p, q, yon: a, parca });
        continue;
      }
      l.push(this.yap(ad, renk(sec(T.renkler, r)), no, p, q, parca));
    }
    this.parcalar.set(parca, l);
    const M: THREE.Matrix4[] = [];
    for (let i = 0; i < plan.cizgi.length; i += 3) {
      const [x, z, a] = plan.cizgi.slice(i, i + 3);
      M.push(new THREE.Matrix4().makeRotationY(a).setPosition(x, K.yukseklik(x, z) + 0.02, z));
    }
    if (M.length) {
      this.cizgiler.set(parca, M);
      this.kirli = true;
    }
  }
  private yap(ad: TasitAdi, r: THREE.Color, no: number, p: THREE.Vector3, q: THREE.Quaternion, parca: string | null): ParkEtmis {
    return {
      ad,
      renk: r,
      no,
      p,
      q,
      parca,
      oynadi: false,
      cizim: {
        ad,
        konum: p,
        donus: q,
        renk: r,
        no,
        fren: false,
        far: 0,
        sinyal: 0,
        duruyor: true,
        surucu: false,
        direksiyon: 0,
        tekerDonus: 0,
      },
    };
  }
  bosPay = 0;
  /** Trafik calisiyorsa bazi yerler bos birakilir. */
  bosBirak() {
    this.bosPay = BOS_PAY;
  }
  /** Yakindaki park etmis araclar. */
  cevredekiler(x: number, z: number, r: number): ParkEtmis[] {
    const l: ParkEtmis[] = [];
    for (const a of this.hepsi()) if ((a.p.x - x) ** 2 + (a.p.z - z) ** 2 < r * r) l.push(a);
    return l;
  }
  /** Trafikten gelen arac yere oturur; gorunusu ayni kalir. */
  parkEt(y: ParkYeri, ad: TasitAdi, r: number, no: number) {
    const i = this.yerler.indexOf(y),
      l = this.parcalar.get(y.parca);
    if (i >= 0) this.yerler.splice(i, 1);
    if (!l) return;
    l.push(this.yap(ad, renk(r), no, y.p.clone(), y.q.clone(), y.parca));
  }
  /** Park etmis arac trafige cikar; yeri bosalir. */
  cikart(a: ParkEtmis) {
    const i = new THREE.Vector3(0, 0, 1).applyQuaternion(a.q);
    if (a.parca && !a.oynadi) this.yerler.push({ p: a.p.clone(), q: a.q.clone(), yon: Math.atan2(i.x, i.z), parca: a.parca });
    this.al(a);
  }
  cikar(parca: string) {
    for (const a of this.parcalar.get(parca) ?? []) this.govdeSil(a);
    this.parcalar.delete(parca);
    for (let i = this.yerler.length - 1; i >= 0; i--) if (this.yerler[i].parca === parca) this.yerler.splice(i, 1);
    if (this.cizgiler.delete(parca)) this.kirli = true;
  }
  private govdeSil(a: ParkEtmis) {
    if (a.b) this.f.dunya.removeRigidBody(a.b);
    a.b = undefined;
  }
  private *hepsi() {
    for (const l of this.parcalar.values()) yield* l;
    yield* this.birakilan;
  }
  /** Oyuncu inince arac oldugu yerde kalir. */
  birak(
    ad: TasitAdi,
    r: THREE.Color,
    no: number,
    p: THREE.Vector3,
    q: THREE.Quaternion,
    direksiyon = 0,
    hasar?: Hasar,
  ): ParkEtmis {
    const a = this.yap(ad, r, no, p.clone(), q.clone(), null);
    a.oynadi = true;
    a.cizim.direksiyon = direksiyon;
    a.cizim.hasar = hasar;
    a.cizim.karsiz = true;
    if (ad === "motosiklet") a.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.13));
    this.birakilan.push(a);
    if (this.birakilan.length > BIRAKILAN_EN_COK) this.govdeSil(this.birakilan.shift()!);
    return a;
  }
  /** Binilebilecek en yakin arac: govdesine en cok `en` metre. */
  yakin(x: number, z: number, y: number, en = 1.7): ParkEtmis | undefined {
    let u = en,
      s: ParkEtmis | undefined;
    const i = new THREE.Vector3();
    for (const a of this.hepsi()) {
      const dx = x - a.p.x,
        dz = z - a.p.z;
      if (dx * dx + dz * dz > 90 || Math.abs(y - a.p.y) > 1.5) continue;
      i.set(0, 0, 1).applyQuaternion(a.q);
      const T = TASITLAR[a.ad].olcu,
        b = Math.abs(dx * i.x + dz * i.z),
        w = Math.abs(dx * i.z - dz * i.x),
        d = Math.hypot(Math.max(0, b - T.boy / 2), Math.max(0, w - T.en / 2));
      if (d < u) {
        u = d;
        s = a;
      }
    }
    return s;
  }
  /** Carpisma govdesinin araci. */
  govdeden(no: number) {
    return this.yakinlar.find((a) => a.b?.handle === no);
  }
  al(a: ParkEtmis) {
    this.govdeSil(a);
    const l = a.parca ? this.parcalar.get(a.parca) : this.birakilan,
      i = l?.indexOf(a) ?? -1;
    if (i >= 0) l!.splice(i, 1);
    if (a.parca) this.alinan.add(`${a.ilk?.x ?? +a.p.x.toFixed(2)},${a.ilk?.z ?? +a.p.z.toFixed(2)}`);
  }
  /** Fizik adimindan once: yakindakilere govde verir; uyuyan govde islem harcamaz. */
  fizik(x: number, z: number) {
    if (this.say++ % 12 === 0) {
      this.yakinlar = [];
      for (const a of this.hepsi()) {
        const u = (a.p.x - x) ** 2 + (a.p.z - z) ** 2;
        if (a.b && (u > 52 * 52 || !this.cevre.hazir(a.p.x, a.p.z))) this.govdeSil(a);
        else if (!a.b && u < 40 * 40 && this.cevre.hazir(a.p.x, a.p.z)) this.govdeKur(a);
        if (a.b) this.yakinlar.push(a);
      }
    }
    for (const a of this.yakinlar)
      if (a.b && !a.b.isSleeping()) {
        const t = a.b.translation(),
          r = a.b.rotation(),
          T = TASITLAR[a.ad].ayar;
        a.q.set(r.x, r.y, r.z, r.w);
        const y = yari(a.ad),
          n = new THREE.Vector3(0, -y - 0.03, -T.govde[4]).applyQuaternion(a.q).add(t as THREE.Vector3);
        if (!a.oynadi && Math.hypot(n.x - a.ilk!.x, n.z - a.ilk!.z) > 0.25) a.oynadi = true;
        a.p.copy(n);
      }
  }
  private govdeKur(a: ParkEtmis) {
    const T = TASITLAR[a.ad].ayar,
      y = yari(a.ad),
      c = new THREE.Vector3(0, y + 0.03, T.govde[4]).applyQuaternion(a.q).add(a.p),
      en = a.ad === "motosiklet" ? 0.7 : TASITLAR[a.ad].olcu.en;
    a.ilk ??= { x: +a.p.x.toFixed(2), z: +a.p.z.toFixed(2) };
    a.b = this.f.dunya.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(c.x, c.y, c.z)
        .setRotation(a.q)
        .setLinearDamping(0.6)
        .setAngularDamping(2.2)
        .setSleeping(true),
    );
    this.f.dunya.createCollider(
      RAPIER.ColliderDesc.cuboid(en / 2, y, TASITLAR[a.ad].olcu.boy / 2)
        .setMass(T.kutle)
        .setFriction(0.55)
        .setRestitution(0.06)
        .setCollisionGroups(GRUP.tasit),
      a.b,
    );
  }
  ciz(c: TasitCizer, x: number, z: number, uzak: number) {
    const u = uzak * uzak;
    for (const a of this.hepsi()) if ((a.p.x - x) ** 2 + (a.p.z - z) ** 2 < u) c.ekle(a.cizim);
    if (this.kirli) {
      this.kirli = false;
      let n = 0;
      for (const l of this.cizgiler.values()) for (const m of l) if (n < CIZGI_EN_COK) this.cizgi.setMatrixAt(n++, m);
      this.cizgi.count = n;
      this.cizgi.visible = n > 0;
      this.cizgi.instanceMatrix.needsUpdate = true;
    }
  }
  /** Trafigin gormesi gereken, yerinden oynamis ya da birakilmis tasitlar. */
  engeller(x: number, z: number): Engel[] {
    const l: Engel[] = [],
      i = new THREE.Vector3();
    for (const a of this.hepsi())
      if (a.oynadi && (a.p.x - x) ** 2 + (a.p.z - z) ** 2 < 220 ** 2) {
        i.set(0, 0, 1).applyQuaternion(a.q);
        l.push({
          x: a.p.x,
          z: a.p.z,
          y: a.p.y,
          yon: Math.atan2(i.x, i.z),
          boy: TASITLAR[a.ad].olcu.boy,
          en: TASITLAR[a.ad].olcu.en,
          vx: 0,
          vz: 0,
        });
      }
    return l;
  }
  get sayi() {
    let n = 0;
    for (const q of this.hepsi()) n += q ? 1 : 0;
    return n;
  }
  get govdeSayisi() {
    return this.yakinlar.length;
  }
  kapat() {
    for (const a of this.hepsi()) a.b = undefined;
    this.cizgi.geometry.dispose();
    (this.cizgi.material as THREE.Material).dispose();
    this.cizgi.dispose();
    this.grup.removeFromParent();
  }
}
/** Carpisma kutusunun yari yuksekligi. */
const yari = (ad: TasitAdi) => (TASITLAR[ad].ayar.govde[3] + TASITLAR[ad].ayar.govde[1] / 2 - 0.03) / 2;
