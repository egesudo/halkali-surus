// Kemikli insan modeli: hareketleri hizla esler, ayak yerde kaymaz.
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Eylem, YayaTuru } from "./ag";
import { Beden } from "./beden";
import { cevir, ikiKemik } from "./ik";
import { baglama, ustEsya, type Baglama, type UstEsya } from "./yuk";

type Bilgi = Record<string, { hiz: number; sure: number }>;
const BACAK = ["Bip01_L_Thigh", "Bip01_L_Calf", "Bip01_L_Foot"],
  CEVRIM = ["m_yuru", "f_yuru", "m_yavas", "m_kos", "f_kos"];
const v1 = new THREE.Vector3(),
  v2 = new THREE.Vector3(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  KALCA = 0.56,
  /** Duran ayak yerinden bu kadar sapinca adim atilir, m; adimin suresi, sn. */ ADIM_ESIGI = 0.09,
  ADIM_SURESI = 0.3;
/** Oturanin kalca yuksekligi; oturak 0,46 m iken. */
export const OTURAN_KALCA = KALCA;
const sinirla = (v: number, e: number) => Math.max(-e, Math.min(e, v));
const bacakBoyu = (k: THREE.Object3D) => {
  k.updateMatrixWorld(true);
  let t = 0;
  for (let i = 1; i < 3; i++)
    t += k
      .getObjectByName(BACAK[i - 1])!
      .getWorldPosition(v1)
      .distanceTo(k.getObjectByName(BACAK[i])!.getWorldPosition(v2));
  return t;
};

/** Hareketler ve her birinin sol ayak vurusuna gore baslangic ani. */
export class Klipler {
  readonly klip = new Map<string, THREE.AnimationClip>();
  readonly ofset: Record<string, number> = {};
  readonly bacak: number;
  constructor(
    g: GLTF,
    readonly bilgi: Bilgi,
  ) {
    this.bacak = bacakBoyu(g.scene) / 100; // hareket dosyasi santimetre
    for (const k of g.animations) this.klip.set(k.name, k);
    const m = new THREE.AnimationMixer(g.scene),
      sol = g.scene.getObjectByName("Bip01_L_Foot")!,
      sag = g.scene.getObjectByName("Bip01_R_Foot")!;
    for (const ad of CEVRIM) {
      const a = m.clipAction(this.klip.get(ad)!);
      a.play();
      let en = -Infinity;
      const s = bilgi[ad].sure;
      for (let i = 0; i < 48; i++) {
        a.time = (s * i) / 48;
        m.update(0);
        g.scene.updateMatrixWorld(true);
        const u = sol.getWorldPosition(v1).z - sag.getWorldPosition(v2).z;
        if (u > en) {
          en = u;
          this.ofset[ad] = i / 48;
        }
      }
      a.stop();
    }
    m.uncacheRoot(g.scene);
  }
}

/** Siperli kasket: duz tepe, onde kisa siper. */
function kasket(): THREE.Mesh {
  const t = new THREE.SphereGeometry(0.112, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  t.scale(1, 0.56, 1.2);
  const p = t.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    p.setY(i, p.getY(i) + 0.012 - Math.max(0, z) * 0.18);
  }
  t.computeVertexNormals();
  const s = new THREE.CylinderGeometry(0.1, 0.1, 0.007, 16, 1, false, -Math.PI / 2, Math.PI);
  s.scale(0.92, 1, 0.75);
  s.rotateX(0.2);
  s.translate(0, -0.004, 0.088);
  const m = new THREE.MeshStandardMaterial({ color: 0x3b3a36, roughness: 0.95 }),
    o = new THREE.Mesh(t, m);
  o.add(new THREE.Mesh(s, m));
  return o;
}

export class InsanModeli {
  readonly boy: number;
  readonly oran: number;
  readonly tabanY: number;
  /** Kok yuksekligi bu bedene gore olceklenmis hareketler. */ readonly hareket = new Map<string, THREE.AnimationClip>();
  readonly malzemeler: THREE.Material[] = [];
  readonly pay: number;
  /** Basan ayagin bu bedendeki geri gidis hizi, m/s. */ readonly basma: Record<string, number> = {};
  readonly don: number;
  /** Oturma hareketinde kalcayi oturaga getiren kayma: y ve z, m. */ private oturma?: [number, number];
  private bag = new Map<UstEsya, Baglama>();
  readonly sahne: THREE.Object3D;
  constructor(
    g: GLTF,
    readonly klip: Klipler,
    readonly cins: "m" | "f",
    readonly tur: YayaTuru,
    sapka = false,
    sade = false,
  ) {
    const s = (this.sahne = g.scene);
    s.updateMatrixWorld(true);
    this.oran = bacakBoyu(s) / klip.bacak;
    const k = new THREE.Box3();
    for (const [ad, c] of klip.klip) {
      const y = c.clone();
      for (const t of y.tracks) if (t.name === "Bip01.position") t.values = t.values.map((q) => q * this.oran);
      this.hareket.set(ad, y);
    }
    s.traverse((o) => {
      const q = o as THREE.SkinnedMesh;
      if (!q.isMesh) return;
      const m = q.material as THREE.MeshStandardMaterial;
      this.malzemeler.push(m);
      const op = /opacity/i.test(m.name);
      if (op) {
        m.alphaTest = 0.4;
        m.alphaToCoverage = true;
        m.transparent = false;
        m.side = THREE.DoubleSide;
      }
      m.metalness = 0;
      m.roughness = /head/i.test(m.name) ? 0.62 : 0.86;
      q.castShadow = !op && (!sade || /body/i.test(m.name));
      q.receiveShadow = true;
      if (q.isSkinnedMesh) q.skeleton.update();
      k.expandByObject(q, true);
    });
    const a = s.getObjectByName("Bip01_L_Foot")!.getWorldPosition(new THREE.Vector3()),
      t = s.getObjectByName("Bip01_L_Toe0")!.getWorldPosition(new THREE.Vector3());
    this.boy = k.max.y - Math.min(0, k.min.y);
    this.tabanY = t.y - k.min.y;
    this.don = -Math.atan2(t.x - a.x, t.z - a.z);
    if (Math.abs(this.don) < 0.5) this.don = 0;
    if (sapka) {
      const b = s.getObjectByName("Bip01_Head")!,
        o = kasket(),
        kf = b.getWorldPosition(new THREE.Vector3());
      o.castShadow = false;
      o.position.set(kf.x, k.max.y - 0.062, kf.z + 0.012);
      o.updateMatrix();
      o.matrix.premultiply(b.matrixWorld.clone().invert());
      o.matrix.decompose(o.position, o.quaternion, o.scale);
      b.add(o);
    }
    this.basmaOlc(s);
    // Yuruyusun en alt aninda parmak ucu, duran govdedeki yuksekligine otursun
    const d = new Insan(this, 0, 0);
    let en = Infinity;
    for (let i = 0; i < 40; i++) {
      d.guncelle(1 / 30, tur === "yasli" ? 0.9 : 1.25, 0);
      d.grup.updateMatrixWorld(true);
      if (i > 8) for (const y of ["L", "R"]) en = Math.min(en, d.kemik(`Bip01_${y}_Toe0`).getWorldPosition(v1).y);
    }
    this.pay = this.tabanY - en;
    d.kapat();
  }
  /** Oturma hareketinin kalcasi oturagin KALCA yuksekligine ve noktanin ustune gelir. */
  oturmaPayi(): [number, number] {
    if (this.oturma) return this.oturma;
    const s = clone(this.sahne),
      k = new THREE.Group(),
      m = new THREE.AnimationMixer(s);
    s.rotation.y = this.don;
    k.add(s);
    m.clipAction(this.hareket.get(`${this.cins}_otur`)!).play();
    m.setTime(0.5);
    k.updateMatrixWorld(true);
    const a = s.getObjectByName("Bip01_L_Thigh")!.getWorldPosition(new THREE.Vector3()),
      b = s.getObjectByName("Bip01_R_Thigh")!.getWorldPosition(new THREE.Vector3());
    m.uncacheRoot(s);
    return (this.oturma = [KALCA - (a.y + b.y) / 2, -(a.z + b.z) / 2]);
  }
  esyaYeri(ad: UstEsya): Baglama {
    let b = this.bag.get(ad);
    if (!b) this.bag.set(ad, (b = baglama(this, ad)));
    return b;
  }
  private basmaOlc(s: THREE.Object3D) {
    const m = new THREE.AnimationMixer(s),
      N = 60;
    for (const ad of [`${this.cins}_yuru`, "m_yavas", `${this.cins}_kos`]) {
      const a = m.clipAction(this.hareket.get(ad)!),
        sure = this.klip.bilgi[ad].sure,
        hiz: number[] = [];
      a.play();
      const iz: THREE.Vector3[][] = [[], []];
      for (let i = 0; i <= N; i++) {
        a.time = (sure * (i % N)) / N;
        m.update(0);
        s.updateMatrixWorld(true);
        ["L", "R"].forEach((y, j) => iz[j].push(s.getObjectByName(`Bip01_${y}_Toe0`)!.getWorldPosition(new THREE.Vector3())));
      }
      for (const l of iz) {
        const alt = Math.min(...l.map((q) => q.y));
        for (let i = 1; i <= N; i++)
          if (l[i].y < alt + 0.012 && l[i - 1].y < alt + 0.012)
            hiz.push((Math.hypot(l[i - 1].x - l[i].x, l[i - 1].z - l[i].z) * N) / sure);
      }
      hiz.sort((x, y) => x - y);
      const o = hiz[hiz.length >> 1],
        b = this.klip.bilgi[ad].hiz * this.oran;
      this.basma[ad] = o > b * 0.8 && o < b * 1.2 ? o : b;
      a.stop();
    }
    m.uncacheRoot(s);
  }
}

export class Insan {
  readonly grup = new THREE.Group();
  private ic: THREE.Object3D;
  private m: THREE.AnimationMixer;
  private e: Record<string, THREE.AnimationAction> = {};
  private w: Record<string, number> = {};
  private faz: number;
  private bos: number;
  private ayaklar = (["L", "R"] as const).map((y) => ({
    y,
    /** Duz zemine gore yer farki ve egim, yumusatilmis. */ kay: 0,
    egim: 0,
    yer: new THREE.Vector3(),
    ileri: new THREE.Vector3(),
    /** Duran kiside ayagin yere bastigi nokta ve baktigi yon; gecis 0-1. */ kilit: 0,
    nokta: new THREE.Vector3(),
    taban: new THREE.Vector3(),
    /** Yerini duzelten adim: 1'de ayak basilidir. */ t: 1,
    ilk: new THREE.Vector3(),
    ilkTaban: new THREE.Vector3(),
    uzun: 0,
  }));
  private beden?: Beden;
  /** Ayaklarin son basis yeri biliniyor. */ private basti = false;
  /** Ayakta ve yerinde duruyor. */ private duran = false;
  private birikim = 0;
  private pay: number;
  private ozel: THREE.Material[] = [];
  private esya = new Map<UstEsya, THREE.Mesh>();
  /** Otururken 1'e giden gecis. */ private oturus = 0;
  /** Elinde bir sey varsa kolun sabit durusu. */ tut?: Map<string, THREE.Quaternion>;
  constructor(
    readonly model: InsanModeli,
    faz: number,
    pay = model.pay,
    renk?: number,
  ) {
    this.ic = clone(model.sahne);
    this.ic.rotation.y = model.don;
    this.pay = this.ic.position.y = pay ?? 0;
    this.grup.add(this.ic);
    this.faz = faz;
    this.bos = faz * 8;
    this.m = new THREE.AnimationMixer(this.ic);
    this.ic.traverse((o) => {
      const q = o as THREE.SkinnedMesh;
      if (q.isSkinnedMesh) {
        q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 90, 0), 135);
        q.frustumCulled = false;
        if (renk !== undefined && /body/i.test((q.material as THREE.Material).name)) {
          const y = (q.material as THREE.MeshStandardMaterial).clone();
          y.color.setHex(renk);
          q.material = y;
          this.ozel.push(y);
        }
      }
    });
    const c = model.cins;
    for (const ad of [`${c}_dur`, `${c}_yuru`, "m_yavas", `${c}_kos`]) {
      const a = this.m.clipAction(model.hareket.get(ad)!);
      a.play();
      a.setEffectiveWeight(0);
      this.e[ad] = a;
      this.w[ad] = 0;
    }
    this.w[`${c}_yuru`] = 1;
  }
  kemik(ad: string) {
    return this.ic.getObjectByName(ad)!;
  }
  /** Verilenler uzerindedir, kalani kaldirilir. */
  tasi(l: UstEsya[], no = 0) {
    for (const [ad, o] of this.esya)
      if (!l.includes(ad)) {
        o.removeFromParent();
        this.esya.delete(ad);
      }
    for (const ad of l) {
      if (this.esya.has(ad)) continue;
      const b = this.model.esyaYeri(ad),
        o = ustEsya(ad, no);
      b.m.decompose(o.position, o.quaternion, o.scale);
      this.kemik(b.kemik).add(o);
      this.esya.set(ad, o);
    }
  }
  /** Torba ve koli eldeki kemikle donmez, yere dik kalir. */
  private dik() {
    for (const ad of ["torba", "koli"] as const) {
      const o = this.esya.get(ad);
      if (!o?.parent) continue;
      this.grup.updateWorldMatrix(false, false);
      o.parent.updateWorldMatrix(true, false);
      if (ad === "koli") {
        // Iki elin ortasinda
        const a = this.kemik("Bip01_L_Hand").getWorldPosition(v1),
          b = this.kemik("Bip01_R_Hand").getWorldPosition(v2);
        o.position.copy(o.parent.worldToLocal(a.add(b).multiplyScalar(0.5)));
      }
      o.quaternion.copy(o.parent.getWorldQuaternion(q1).invert()).multiply(this.grup.getWorldQuaternion(q2));
    }
  }
  /** Yaptigi isin hareketi; ilk istendiginde baglanir. */
  private eylemKlibi(e: Eylem): string {
    const ad = `${this.model.cins}_${e}`;
    if (!this.e[ad]) {
      const a = this.m.clipAction(this.model.hareket.get(ad)!);
      a.play();
      a.setEffectiveWeight(0);
      this.e[ad] = a;
      this.w[ad] = 0;
    }
    return ad;
  }
  /** v: gercek yer degistirme hizi. atla: uzaktakiler icin kac karede bir kemik hesabi. */
  guncelle(dt: number, v: number, atla: number, sira = 0, eylem?: Eylem) {
    this.birikim += dt;
    if (atla && sira % (atla + 1)) return;
    dt = this.birikim;
    this.birikim = 0;
    this.beden?.geriAl();
    if (atla) this.basti = false;
    this.duran = v < 0.06 && eylem !== "otur";
    const { klip, oran, cins } = this.model,
      b = klip.bilgi,
      y = `${cins}_yuru`,
      r = `${cins}_kos`,
      dur = `${cins}_dur`,
      u = v / oran,
      hedef: Record<string, number> = { [dur]: 0, [y]: 0, m_yavas: 0, [r]: 0 },
      ara = (a: number, c: number) => Math.max(0, Math.min(1, (u - a) / (c - a)));
    // Hiza gore yavas yuruyus, yuruyus ve kosu karisir; adim boyu da birlikte uzar
    const k = ara(b[y].hiz * 1.15, b[r].hiz * 0.8),
      h = ara(b.m_yavas.hiz, b[y].hiz),
      g = eylem === "otur" ? 0 : ara(0.02, 0.25);
    for (const ad in this.w) hedef[ad] ??= 0;
    hedef[r] = k * g;
    hedef[y] = (1 - k) * h * g;
    hedef.m_yavas = (1 - k) * (1 - h) * g;
    hedef[eylem ? this.eylemKlibi(eylem) : dur] = 1 - g;
    const f = 1 - Math.exp(-dt * 9);
    let t = 0;
    for (const ad in hedef) t += this.w[ad] += (hedef[ad] - this.w[ad]) * f;
    this.oturus += ((eylem === "otur" ? 1 : 0) - this.oturus) * f;
    if (this.oturus > 0.002) {
      const [oy, oz] = this.model.oturmaPayi();
      this.ic.position.y = this.pay + (oy - this.pay) * this.oturus;
      this.ic.position.z = oz * this.oturus;
    } else this.ic.position.set(0, this.pay, 0);
    let boyu = 0,
      tt = 0;
    for (const ad of [y, "m_yavas", r]) {
      boyu += this.w[ad] * this.model.basma[ad] * b[ad].sure;
      tt += this.w[ad];
    }
    if (tt > 0.02) this.faz = (this.faz + (v * dt) / (boyu / tt)) % 1;
    this.bos = (this.bos + dt) % 840;
    for (const ad in hedef) {
      const a = this.e[ad],
        w = this.w[ad] / t;
      a.enabled = w > 0.004;
      a.setEffectiveWeight(w);
      a.time = ad in klip.ofset ? ((this.faz + klip.ofset[ad]) % 1) * b[ad].sure : this.bos % b[ad].sure;
    }
    this.m.update(0);
    this.tut?.forEach((q, ad) => this.kemik(ad).quaternion.copy(q));
    if (this.esya.size) this.dik();
  }
  /** Govdenin hizlanma, donus ve bakisa uymasi; guncelle'den sonra, ayakBas'tan once, her kare. */
  canlan(dt: number, v: number, bak?: THREE.Vector3) {
    (this.beden ??= new Beden((ad) => this.kemik(ad))).guncelle(dt, this.grup, v, bak);
  }
  /**
   * Duran kisinin ayagi bastigi yerde kalir. Govde donunce ya da durunca ayak geride kalirsa
   * once biri, sonra oteki kalkip yerine basar; havada kayan ayak olmaz.
   */
  private bastir(dt: number, olcek: number) {
    // Ilk karede ya da uzaktan yakina gelince onceki basis yeri yoktur
    if (!this.basti)
      for (const a of this.ayaklar) {
        a.nokta.copy(a.yer);
        a.taban.copy(a.ileri);
      }
    this.basti = true;
    for (const [i, a] of this.ayaklar.entries()) {
      const oteki = this.ayaklar[1 - i],
        u = Math.hypot(a.yer.x - a.nokta.x, a.yer.z - a.nokta.z),
        sapma = Math.abs(a.ileri.x * a.taban.z - a.ileri.z * a.taban.x) / (a.ileri.length() * a.taban.length() || 1);
      if (!this.duran || u > 0.9) {
        // Yuruyen ayak kendi hareketindedir; son yeri durunca kilitlenecek yerdir
        a.kilit = u > 0.9 ? 0 : a.kilit * Math.exp(-dt * 14);
        if (a.kilit < 0.02) a.kilit = 0;
        a.t = 1;
        if (!a.kilit) {
          a.nokta.copy(a.yer);
          a.taban.copy(a.ileri);
        }
        continue;
      }
      a.kilit = 1;
      if (a.t >= 1 && oteki.t >= 1 && (u > ADIM_ESIGI * olcek || sapma > 0.3)) {
        const o = Math.hypot(oteki.yer.x - oteki.nokta.x, oteki.yer.z - oteki.nokta.z);
        // Once yerinden en uzakta kalan ayak kalkar
        if (u + sapma * 0.1 >= o || oteki.kilit < 1) {
          a.t = 0;
          a.uzun = Math.max(u, sapma * 0.15);
          a.ilk.copy(a.nokta);
          a.ilkTaban.copy(a.taban);
        }
      }
      if (a.t < 1) {
        a.t = Math.min(1, a.t + dt / ADIM_SURESI);
        const e = a.t * a.t * (3 - 2 * a.t);
        a.nokta.lerpVectors(a.ilk, a.yer, e);
        a.taban.lerpVectors(a.ilkTaban, a.ileri, e);
      }
    }
  }
  /**
   * Ayaklari egime ve kaldirima bastirir: kalca alcak ayaga gore iner, yuksekteki ayak kalkar, taban yere yatar.
   * yer: o noktadaki yerin yuksekligi; grup yerine konduktan sonra cagrilir. Duz yerde iskelete dokunmaz.
   */
  ayakBas(dt: number, yer: (x: number, z: number) => number) {
    const { grup } = this,
      olcek = grup.scale.y,
      f = 1 - Math.exp(-dt * 14);
    grup.updateWorldMatrix(true, true);
    // Kat, basamak ya da oda zemini: haritanin yeri burasi degil, ayak kendi halinde kalir
    const yerde = Math.abs(yer(grup.position.x, grup.position.z) - grup.position.y) < 0.15;
    let alt = 0;
    for (const a of this.ayaklar) {
      const p = this.kemik(`Bip01_${a.y}_Foot`).getWorldPosition(v1),
        u = this.kemik(`Bip01_${a.y}_Toe0`).getWorldPosition(v2);
      a.ileri.copy(u).sub(p);
      const kot = yer(p.x, p.z),
        k = yerde ? sinirla(kot - grup.position.y, 0.3) : 0,
        // Parmak ucuna dogru yerin egimi; basamak kenarinda taban kirilmaz
        g = yerde ? sinirla((yer(u.x, u.z) - kot) / Math.max(0.05, Math.hypot(a.ileri.x, a.ileri.z)), 0.35) : 0;
      a.kay += (k - a.kay) * f;
      a.egim += (g - a.egim) * f;
      a.yer.copy(p);
      alt = Math.min(alt, a.kay);
    }
    this.bastir(dt, olcek);
    if (this.ayaklar.every((a) => !a.kilit && Math.abs(a.kay) < 0.006 && Math.abs(a.egim) < 0.02)) return;
    this.ic.position.y += alt / olcek;
    for (const a of this.ayaklar) {
      const basan = Math.max(0, Math.min(1, 1 - (a.yer.y - grup.position.y - 0.12 * olcek) / (0.14 * olcek)));
      if (a.kilit) {
        const kalk = a.t < 1 ? Math.sin(Math.PI * a.t) * Math.min(0.09, 0.03 + a.uzun * 0.2) * olcek : 0;
        a.yer.x += (a.nokta.x - a.yer.x) * a.kilit;
        a.yer.z += (a.nokta.z - a.yer.z) * a.kilit;
        a.yer.y += kalk;
        a.ileri.x += (a.taban.x - a.ileri.x) * a.kilit;
        a.ileri.z += (a.taban.z - a.ileri.z) * a.kilit;
      }
      a.yer.y += a.kay;
      // Diz ileri bakar
      v2.set(Math.sin(grup.rotation.y), 0.3, Math.cos(grup.rotation.y)).add(a.yer);
      ikiKemik(this.kemik(`Bip01_${a.y}_Thigh`), this.kemik(`Bip01_${a.y}_Calf`), this.kemik(`Bip01_${a.y}_Foot`), a.yer, v2);
      const ayak = this.kemik(`Bip01_${a.y}_Foot`),
        simdi = this.kemik(`Bip01_${a.y}_Toe0`).getWorldPosition(v2).sub(ayak.getWorldPosition(v1)).normalize();
      // Havadaki ayak kendi hareketinde kalir, basan ayak egime yatar
      a.ileri.y += Math.hypot(a.ileri.x, a.ileri.z) * a.egim * basan;
      cevir(ayak, simdi, a.ileri.normalize());
    }
  }
  kapat() {
    this.m.stopAllAction();
    this.m.uncacheRoot(this.ic);
    this.grup.removeFromParent();
    this.ozel.forEach((o) => o.dispose());
    this.ic.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose();
    });
  }
}
