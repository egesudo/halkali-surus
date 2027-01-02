import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { GRUP, type FizikDunya } from "./dunya";
import { boyunaSertlik, kaymaGecikmesi, lastikKuvveti } from "./lastik";
import { Motor, type Devirler } from "./motor";
import { ASFALT, type Zemin } from "./zemin";

export interface TekerAyari {
  x: number;
  z: number;
  r: number;
  yay: number;
  sikisma: number;
  acilma: number;
  denge: number;
  cekis: boolean;
  doner: boolean;
  frenPayi: number;
}
export interface TasitAyari {
  kutle: number;
  agirlikMerkezi: [number, number, number];
  govde: [w: number, h: number, d: number, y: number, z: number];
  eylemsizlik: [number, number, number];
  tekerler: TekerAyari[];
  tork: [devir: number, nm: number][];
  vitesler: number[];
  sonOran: number;
  geri: number;
  fren: number;
  havaDirenci: number;
  maksAci: number;
  tutunma: number;
  devirler?: Devirler;
  /** Bir tekerin donme eylemsizligi, kg·m². */ atalet?: number;
  /** Iki tekerlide en cok yatma acisi, radyan. */ yatma?: number;
}
export interface Girdi {
  gaz: number;
  fren: number;
  direksiyon: number;
  elFreni: boolean;
  kos?: boolean;
}
export interface TekerDurumu {
  yuk: number;
  boy: number;
  aci: number;
  donus: number;
  hiz: number;
  temas: boolean;
  kayma: number;
  /** Gerilen lastigin kayma acisi. */ aciG: number;
  /** Son temas noktasi ve oradaki tutus. */ yer: THREE.Vector3;
  tutus: number;
}
/** Carpmanin tekerde biraktigi bozukluk. */
export interface TekerBozuklugu {
  /** Tekerin yana bakmasi, radyan; arti sola. */ toe: number;
  /** Tekerin yatmasi, radyan; arti ustu sola. */ kamber: number;
  /** Yay carpani, 1 saglam. */ yay: number;
  /** Amortisor carpani, 1 saglam. */ sonum: number;
}
const SAGLAM: TekerBozuklugu = { toe: 0, kamber: 0, yay: 1, sonum: 1 };
export interface Yardim {
  abs: boolean;
  cekis: boolean;
  /** Savrulma onleyici. */ denge: boolean;
  /** Yokusta birakilinca geri kaymaz. */ yokus: boolean;
}

const teker = (x: number, z: number, on: boolean): TekerAyari => ({
  x,
  z,
  r: 0.384,
  yay: on ? 33000 : 28000,
  sikisma: 2500,
  acilma: 3300,
  denge: on ? 14000 : 10000,
  cekis: on,
  doner: on,
  frenPayi: on ? 0.33 : 0.17,
});
/** Olculer modelle ayni: +z on, +x sol; yer duzlemi y = 0. */
export const OTOMOBIL: TasitAyari = {
  kutle: 1350,
  agirlikMerkezi: [0, 0.48, 0.2],
  govde: [1.9, 0.72, 4.25, 0.66, 0.24],
  eylemsizlik: [1900, 2150, 520],
  tekerler: [teker(0.98, 1.485, true), teker(-0.98, 1.485, true), teker(0.98, -1.314, false), teker(-0.98, -1.314, false)],
  tork: [
    [800, 95],
    [1500, 128],
    [2500, 148],
    [3800, 160],
    [4800, 156],
    [5600, 143],
    [6300, 118],
    [6800, 0],
  ],
  vitesler: [3.75, 2.05, 1.37, 1.02, 0.82],
  sonOran: 4.35,
  geri: 3.5,
  fren: 7200,
  havaDirenci: 0.43,
  maksAci: 0.62,
  tutunma: 0.95,
};
const YOL = 0.2,
  SERTLIK = 160000;
const v = () => new THREE.Vector3();

/** Isinli suspansiyon, Pacejka lastik ve otomatik vitesli tasit. */
export class Arac {
  readonly govde: RAPIER.RigidBody;
  readonly carpici: RAPIER.Collider;
  readonly konum = v();
  readonly donus = new THREE.Quaternion();
  readonly yukari = new THREE.Vector3(0, 1, 0);
  readonly tekerler: TekerDurumu[];
  readonly motor: Motor;
  direksiyon = 0;
  frende = false;
  /** Ayagin o anki basisi, 0-1; geri giderken pedallar yer degistirmis haliyle. */ readonly pedal = { gaz: 0, fren: 0 };
  /** Tekerin altindaki yuzey; teker: kacinci teker. */ zemin: (x: number, z: number, y: number, teker: number) => Zemin = () =>
    ASFALT;
  /** Carpmada yamulan tekerler; yoksa hepsi saglam. */ bozuk?: readonly TekerBozuklugu[];
  yardim: Yardim = { abs: true, cekis: true, denge: true, yokus: true };
  /** Iki tekerlinin viraja yatmasi: sola arti, radyan. */ yatis = 0;
  private onceK = v();
  private onceD = new THREE.Quaternion();
  private geri = false;
  private kilit: (THREE.Vector3 | null)[];
  private ileri = v();
  private sol = v();
  private hz = v();
  private durma = 0;
  /** Durmus arac: govdenin yaylanmasi park frenini cozmesin. */ private durdu = false;
  constructor(
    private d: FizikDunya,
    readonly a: TasitAyari,
    konum: THREE.Vector3,
    yon: number,
  ) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yon),
      [w, h, l, y, z] = a.govde,
      [mx, my, mz] = a.agirlikMerkezi;
    this.govde = d.dunya.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(konum.x, konum.y + 0.03, konum.z)
        .setRotation(q)
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setAdditionalMassProperties(
          a.kutle,
          { x: mx, y: my, z: mz },
          { x: a.eylemsizlik[0], y: a.eylemsizlik[1], z: a.eylemsizlik[2] },
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setAngularDamping(0.08),
    );
    this.carpici = d.dunya.createCollider(
      RAPIER.ColliderDesc.roundCuboid(w / 2 - 0.12, h / 2 - 0.12, l / 2 - 0.12, 0.12)
        .setTranslation(0, y, z)
        .setDensity(0)
        .setFriction(0.25)
        .setRestitution(0.08)
        .setCollisionGroups(GRUP.arac),
      this.govde,
    );
    this.tekerler = a.tekerler.map(() => ({
      yuk: 0,
      boy: 0,
      aci: 0,
      donus: 0,
      hiz: 0,
      temas: false,
      kayma: 0,
      aciG: 0,
      yer: v(),
      tutus: 1,
    }));
    this.kilit = a.tekerler.map(() => null);
    this.motor = new Motor(a);
    this.oturt(konum, yon, 0.03);
  }
  /** Yerin egimine yatirarak koyar; altinda yuzey yoksa duz durur. */
  private oturt(k: THREE.Vector3, yon: number, pay: number) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yon),
      asagi = { x: 0, y: -1, z: 0 },
      p = this.a.tekerler.map((t) => {
        const n = v().set(t.x, 0, t.z).applyQuaternion(q).add(k),
          h = this.d.isin({ x: n.x, y: k.y + 1.2, z: n.z }, asagi, 3.4);
        return h && h.n.y > 0.8 ? n.setY(k.y + 1.2 - h.u) : null;
      });
    let y = k.y;
    if (p.every((n) => n) && p.length >= 2) {
      const l = p as THREE.Vector3[],
        iki = l.length === 2,
        on = iki ? l[0] : l[0].clone().add(l[1]).multiplyScalar(0.5),
        arka = iki ? l[1] : l.at(-1)!.clone().add(l.at(-2)!).multiplyScalar(0.5),
        i = on.clone().sub(arka).normalize(),
        sol = l[0].clone().sub(l[1]);
      if (!iki && sol.lengthSq() > 0.2) {
        const n = i.clone().cross(sol).normalize();
        q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().cross(i), n, i));
      } else
        q.setFromUnitVectors(new THREE.Vector3(Math.sin(yon), 0, Math.cos(yon)), i).multiply(
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yon),
        );
      // Govde merkezinin altindaki yer
      const t = this.a.tekerler;
      y = arka.y + ((on.y - arka.y) * -t.at(-1)!.z) / (t[0].z - t.at(-1)!.z);
    }
    this.govde.setTranslation({ x: k.x, y: y + pay, z: k.z }, true);
    this.govde.setRotation(q, true);
    this.oku();
    this.onceK.copy(this.konum);
    this.onceD.copy(this.donus);
  }
  kapat() {
    this.d.dunya.removeRigidBody(this.govde);
  }
  get hizKmh() {
    return Math.hypot(this.hz.x, this.hz.z) * 3.6;
  }
  get vites() {
    return this.geri ? "R" : String(this.motor.vites);
  }
  /** Yukaridan bakista yon (radyan, 0 = +z). */
  get yon() {
    return Math.atan2(this.ileri.x, this.ileri.z);
  }
  /** Govde yonundeki hiz, m/s; geri giderken eksi. */
  get ileriHiz() {
    return this.hz.dot(this.ileri);
  }
  hizVektoru(o: THREE.Vector3) {
    return o.copy(this.hz);
  }
  hizVer(ms: number) {
    const i = this.ileri;
    this.govde.setLinvel({ x: i.x * ms, y: i.y * ms, z: i.z * ms }, true);
    this.tekerler.forEach((t, j) => (t.hiz = ms / this.a.tekerler[j].r));
    if (ms > 20) this.motor.vites = this.a.vitesler.length;
    this.oku();
  }
  yerlestir(k: THREE.Vector3, yon: number) {
    this.govde.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.govde.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.tekerler.forEach((t) => (t.hiz = 0));
    this.kilit.fill(null);
    this.geri = false;
    this.motor.vites = 1;
    this.oturt(k, yon, 0.05);
  }
  araKonum(o: number) {
    return this.gecici.lerpVectors(this.onceK, this.konum, o);
  }
  araDonus(o: number) {
    return this.geciciD.slerpQuaternions(this.onceD, this.donus, o);
  }
  private gecici = v();
  private geciciD = new THREE.Quaternion();
  private oku() {
    const t = this.govde.translation(),
      r = this.govde.rotation(),
      h = this.govde.linvel();
    this.konum.set(t.x, t.y, t.z);
    this.donus.set(r.x, r.y, r.z, r.w);
    this.hz.set(h.x, h.y, h.z);
    this.yukari.set(0, 1, 0).applyQuaternion(this.donus);
    this.ileri.set(0, 0, 1).applyQuaternion(this.donus);
    this.sol.set(1, 0, 0).applyQuaternion(this.donus);
  }

  /** Kuvvetleri uygular; hemen ardindan dunyanin adimi atilmalidir. */
  adim(g: Girdi, dt: number) {
    this.oku();
    this.onceK.copy(this.konum);
    this.onceD.copy(this.donus);
    const a = this.a,
      EYLEMSIZLIK = a.atalet ?? 1.5,
      olcek = a.kutle / 1350,
      B = this.govde,
      hiz = this.hz.dot(this.ileri),
      mutlak = Math.abs(hiz);
    // Durunca fren pedali geri vitese, geri giderken gaz frene doner
    if (!this.geri && g.fren > 0.1 && g.gaz < 0.1 && hiz < 0.4) {
      this.durma += dt;
      if (this.durma > 0.25) this.geri = true;
    } else if (this.geri && g.gaz > 0.1 && hiz > -0.6) {
      this.geri = false;
      this.durma = 0;
    } else if (!this.geri) this.durma = 0;
    // Duzde geri gidis sakindir; yokus yukari geri cikarken pedal tam gaza kadar acilir
    const geriPay = 0.6 + 0.4 * Math.min(1, Math.max(0, -this.ileri.y - 0.03) / 0.07),
      gaz = this.geri ? (g.gaz > 0.1 ? 0 : g.fren * geriPay) : g.gaz,
      // Destek kapaliyken egimde birakilan arac kayar
      dogru = this.hz.length(),
      durdu = (this.durdu = gaz < 0.02 && (dogru < 0.35 || (this.durdu && dogru < 1.5))),
      park = durdu && g.fren < 0.02 && (this.yardim.yokus || Math.abs(this.ileri.y) < 0.03),
      // Kalkista motor yuku alana kadar geriye kaymayi tutar
      kalkis = this.yardim.yokus && gaz >= 0.02 && mutlak < 1 && (this.geri ? hiz > 0.02 : hiz < -0.02),
      fren = this.geri ? g.gaz : g.fren;
    this.frende = fren > 0.05;
    this.pedal.gaz = gaz;
    this.pedal.fren = fren;
    // Direksiyon: hizla kucuk aci ve yavas donus
    const sinir = Math.min(a.maksAci, 0.115 + 6.2 / Math.max(6, mutlak * mutlak)),
      hedef = g.direksiyon * sinir,
      // Birakilan direksiyonu teker ortalar: durana yakin agir, yol alirken cabuk
      toplar = g.direksiyon === 0 ? Math.min(3.2, 1.1 + mutlak * 0.26) : 3.2,
      hizD = (Math.abs(hedef) < Math.abs(this.direksiyon) ? toplar : 2.3) / (1 + mutlak * 0.045);
    this.direksiyon += Math.max(-hizD * dt, Math.min(hizD * dt, hedef - this.direksiyon));

    const temas = a.tekerler.map((t, i) => this.temasBul(t, this.tekerler[i])),
      av = B.angvel(),
      mk = B.worldCom(),
      cekis = a.tekerler.map((t, i) => (t.cekis ? i : -1)).filter((i) => i >= 0),
      ort = cekis.reduce((s, i) => s + this.tekerler[i].hiz, 0) / cekis.length;
    const yokus = a.kutle * 9.81 * this.ileri.y * a.tekerler[cekis[0]].r,
      tork = this.motor.adim(ort, gaz, this.geri, dt, this.geri || Math.abs(this.ileri.y) < 0.03 ? 0 : yokus) / cekis.length;
    // Arka kayarsa dis on teker frenlenir: burun yola geri doner
    const donme = av.y,
      dingil = Math.abs(a.tekerler[0].z - a.tekerler.at(-1)!.z),
      enCok = (0.9 * a.tutunma * 9.81 * this.tekerler[0].tutus) / Math.max(3, mutlak),
      istenen = Math.max(-enCok, Math.min(enCok, (hiz * this.direksiyon) / dingil)),
      savrulma =
        this.yardim.denge && !a.yatma && !g.elFreni && hiz > 6 && donme * (donme - istenen) > 0
          ? Math.min(1, Math.max(0, Math.abs(donme - istenen) - 0.1) * 3.5)
          : 0;
    const itme = (f: THREE.Vector3, p: THREE.Vector3) =>
      B.applyImpulseAtPoint({ x: f.x * dt, y: f.y * dt, z: f.z * dt }, p, true);
    a.tekerler.forEach((t, i) => {
      const s = this.tekerler[i],
        c = temas[i],
        bz = this.bozuk?.[i] ?? SAGLAM,
        frenA =
          a.fren * t.frenPayi * fren * t.r * 2 +
          (g.elFreni && !t.doner ? 2600 * olcek : 0) +
          (park || kalkis ? 2200 * olcek : 0) +
          6 * olcek +
          (t.doner && t.x * donme < 0 ? savrulma * a.fren * 0.5 * t.r : 0);
      s.aci = (t.doner ? this.direksiyon : 0) + bz.toe;
      if (!c) {
        s.yuk = 0;
        s.kayma = 0;
        s.aciG = 0;
        this.kilit[i] = null;
        s.hiz += ((t.cekis ? tork : 0) * dt) / EYLEMSIZLIK;
        const f = (frenA * dt) / EYLEMSIZLIK;
        s.hiz = Math.abs(s.hiz) < f ? 0 : s.hiz - Math.sign(s.hiz) * f;
        s.donus += s.hiz * dt;
        return;
      }
      const { p, n } = c,
        yuzey = this.zemin(p.x, p.z, p.y, i),
        tut = a.tutunma * yuzey.tutus,
        r = p.clone().sub(mk as THREE.Vector3),
        hp = new THREE.Vector3(av.x, av.y, av.z).cross(r).add(this.hz),
        dikey = hp.dot(n);
      const es = this.tekerler[i ^ 1],
        sik = t.r + YOL / 2 - s.boy,
        esSik = es.temas ? t.r + YOL / 2 - es.boy : sik * 0;
      let N = t.yay * bz.yay * sik + t.denge * (sik - esSik) - (dikey < 0 ? t.sikisma : t.acilma) * bz.sonum * dikey;
      if (sik > YOL * 0.72) N += SERTLIK * olcek * (sik - YOL * 0.72);
      N = Math.max(0, Math.min(N, a.kutle * 45));
      s.yuk = N * this.yukari.dot(n);
      s.yer.copy(p);
      s.tutus = yuzey.tutus;
      const frenT = frenA + N * (yuzey.direnc - ASFALT.direnc) * t.r;
      const yon = this.ileri.clone().applyAxisAngle(this.yukari, s.aci);
      yon.addScaledVector(n, -yon.dot(n)).normalize();
      const yan = new THREE.Vector3().crossVectors(n, yon),
        vx = hp.dot(yon),
        vy = hp.dot(yan),
        taban = Math.max(Math.abs(vx), 3),
        aci = (s.aciG = kaymaGecikmesi(s.aciG, Math.atan(vy / taban) - bz.kamber * 0.12, vx, dt));
      // Teker donusu: dort ara adimda, kayma sertligi ortuk
      let fx = 0,
        fy = 0;
      const D = dt / 4,
        sert = (boyunaSertlik(N, tut) * t.r * t.r) / taban;
      let T = t.cekis ? tork : 0;
      if (t.cekis && gaz > 0.02 && this.yardim.cekis) {
        const k = Math.abs((s.hiz * t.r - vx) / taban);
        if (k > 0.1) T *= Math.max(0.1, 1 - (k - 0.1) * 9);
      }
      for (let j = 0; j < 4; j++) {
        const kay = (s.hiz * t.r - vx) / taban,
          [bx, by] = lastikKuvveti(N, aci, kay, tut);
        fx = bx;
        fy = by;
        const abs =
            this.yardim.abs && !g.elFreni && mutlak > 2 && kay * Math.sign(vx || 1) < -0.1
              ? Math.max(0.08, 1 + (kay * Math.sign(vx || 1) + 0.1) * 14)
              : 1,
          payda = EYLEMSIZLIK + D * sert * (Math.abs(kay) < 0.12 ? 1 : 0.15);
        s.hiz += (D * (T - fx * t.r)) / payda;
        const f = (D * frenT * abs) / payda;
        s.hiz = Math.abs(s.hiz) < f ? 0 : s.hiz - Math.sign(s.hiz) * f;
      }
      s.kayma = Math.hypot((s.hiz * t.r - vx) / taban / 0.1, Math.tan(aci) / 0.13);
      s.donus += s.hiz * dt;
      // Duran ve kilitli teker: temas noktasina bagli yay (yokusta surunmez)
      const kayan = Math.hypot(vx, vy);
      let k = this.kilit[i];
      if (s.hiz === 0 && frenT > 100 * olcek && kayan < 0.35) {
        k ??= this.kilit[i] = p.clone();
        const o = p.clone().sub(k),
          KS = 260000 * olcek,
          CS = 15000 * olcek;
        fx = -(KS * o.dot(yon) + CS * vx);
        fy = -(KS * o.dot(yan) + CS * vy);
        const f = Math.hypot(fx, fy),
          en = N * tut;
        if (f > en) {
          fx *= en / f;
          fy *= en / f;
          k.addScaledVector(yon, o.dot(yon) * 0.05).addScaledVector(yan, o.dot(yan) * 0.05);
        }
      } else this.kilit[i] = null;
      itme(n.clone().multiplyScalar(N).addScaledVector(yon, fx).addScaledVector(yan, fy), p);
    });
    if (a.yatma) {
      // Surucu motoru dik tutar; viraja yatis goruntude tekerlerin altindan doner
      const yana = Math.asin(Math.max(-1, Math.min(1, this.sol.y))),
        hizi = av.x * this.ileri.x + av.y * this.ileri.y + av.z * this.ileri.z,
        T = -(a.eylemsizlik[2] * (1500 * yana + 75 * hizi)) * dt;
      B.applyTorqueImpulse({ x: this.ileri.x * T, y: this.ileri.y * T, z: this.ileri.z * T }, true);
      const h = Math.max(-a.yatma, Math.min(a.yatma, Math.atan((hiz * av.y) / 9.81)));
      this.yatis += (h - this.yatis) * Math.min(1, dt * 7);
    }
    const u = this.hz.length();
    if (u > 0.1) {
      const f = -(a.havaDirenci * u + (0.012 * a.kutle * 9.81) / Math.max(u, 2)) * dt;
      B.applyImpulse({ x: this.hz.x * f, y: this.hz.y * f * 0.3, z: this.hz.z * f }, true);
    }
  }
  /** Tekerin altinda uc isin; daire kesiti bordure yumusak cikar. */
  private temasBul(t: TekerAyari, s: TekerDurumu): { p: THREE.Vector3; n: THREE.Vector3 } | null {
    // Bagli nokta: teker merkezinin en ust yeri
    const ust = t.r + YOL / 2 + 0.35,
      asagi = this.yukari.clone().negate();
    let en = Infinity,
      n: THREE.Vector3 | undefined;
    const yon = this.ileri.clone().applyAxisAngle(this.yukari, t.doner ? this.direksiyon : 0);
    for (const o of [0, 0.24, -0.24]) {
      const b = new THREE.Vector3(t.x, ust, t.z).applyQuaternion(this.donus).add(this.konum).addScaledVector(yon, o),
        h = this.d.isin(b, asagi, ust + YOL);
      if (!h) continue;
      const u = h.u + (t.r - Math.sqrt(t.r * t.r - o * o)),
        dik = h.n.y < 0.35;
      // Duvara tirmanilmaz; kaldirim tasinin alcak yanagi ise tasir: temas birakilirsa o yan coker ve arac firlar
      if (dik && u < ust - 0.24) continue;
      if (u < en) {
        en = u;
        n = dik ? this.yukari.clone() : new THREE.Vector3(h.n.x, h.n.y, h.n.z);
      }
    }
    // boy: teker merkezinin temas noktasina uzakligi degil, suspansiyonun bosalma olcusu
    const bosluk = en - ust;
    s.boy = t.r + YOL / 2 + 0;
    s.temas = false;
    if (!n) {
      s.boy = t.r + YOL / 2;
      return null;
    }
    const statik = 0.105,
      sik = statik - bosluk;
    if (sik <= 0) return null;
    s.temas = true;
    s.boy = t.r + YOL / 2 - sik;
    const p = new THREE.Vector3(t.x, 0, t.z).applyQuaternion(this.donus).add(this.konum).addScaledVector(this.yukari, -bosluk);
    return { p, n };
  }
  /** Teker merkezinin govdeye gore yuksekligi. */
  tekerY(i: number) {
    const t = this.a.tekerler[i],
      s = this.tekerler[i];
    return t.r - (s.temas ? 0.105 - (t.r + YOL / 2 - s.boy) : 0.105);
  }
}
