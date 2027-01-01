// Oyuncu: aracta ya da yaya. Inme, binme ve yuruyus fizigi.
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { Arac, type Girdi } from "./fizik/arac";
import type { Hasar } from "./arac/hasar";
import type { Zemin } from "./fizik/zemin";
import { ADIM, GRUP, type FizikDunya } from "./fizik/dunya";
import type { ParkAraclari } from "./arac/park-araclari";
import { TASITLAR, type TasitAdi } from "./arac/tasitlar";

export const YURUME = 1.6,
  KOSMA = 4.3;
const R = 0.27,
  BOY = 1.74,
  YARI = BOY / 2 - R;
const kapsul = () => new RAPIER.Capsule(YARI, R);
/** Kapsul govdeli yuruyen: bordure ve basamaga cikar, duvara surtunerek kayar. */
export class Yuruyen {
  readonly konum = new THREE.Vector3();
  private once = new THREE.Vector3();
  private b: RAPIER.RigidBody;
  private c: RAPIER.Collider;
  private k: RAPIER.KinematicCharacterController;
  hiz = 0;
  private dusus = 0;
  private dt = ADIM * 2;
  private sira = 0;
  private ara_ = new THREE.Vector3();
  constructor(
    private f: FizikDunya,
    p: THREE.Vector3,
    public yon: number,
  ) {
    this.konum.copy(p);
    this.once.copy(p);
    this.b = f.dunya.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + BOY / 2, p.z));
    this.c = f.dunya.createCollider(RAPIER.ColliderDesc.capsule(YARI, R).setCollisionGroups(GRUP.yaya), this.b);
    this.k = f.dunya.createCharacterController(0.02);
    this.k.enableAutostep(0.32, 0.12, false);
    this.k.enableSnapToGround(0.3);
    this.k.setMaxSlopeClimbAngle(0.87);
    this.k.setApplyImpulsesToDynamicBodies(false);
  }
  /** Yon tuslari kameraya goredir. Fizik adiminda cagrilir; hareket iki adimda bir hesaplanir. */
  adim(g: Girdi, kameraYon: number) {
    if (this.sira++ % 2) return;
    const ileri = g.gaz - g.fren,
      sol = g.direksiyon,
      m = Math.min(1, Math.hypot(ileri, sol)),
      dt = this.dt;
    let hedef = 0;
    if (m > 0.08) {
      hedef = (g.kos ? KOSMA : YURUME) * Math.max(0.45, m);
      const f = kameraYon + Math.atan2(sol, ileri) - this.yon,
        a = Math.atan2(Math.sin(f), Math.cos(f));
      this.yon += a * Math.min(1, dt * 11);
      if (Math.abs(a) > 1.4) hedef *= 0.35;
    }
    this.hiz += Math.max(-9 * dt, Math.min(6 * dt, hedef - this.hiz));
    this.dusus = Math.max(-12, this.dusus - 9.81 * dt);
    this.k.computeColliderMovement(
      this.c,
      { x: Math.sin(this.yon) * this.hiz * dt, y: this.dusus * dt, z: Math.cos(this.yon) * this.hiz * dt },
      undefined,
      0x0004000b,
    );
    const d = this.k.computedMovement();
    if (this.k.computedGrounded()) this.dusus = -0.6;
    const t = this.b.translation();
    this.once.copy(this.konum);
    this.b.setNextKinematicTranslation({ x: t.x + d.x, y: t.y + d.y, z: t.z + d.z });
    this.konum.set(t.x + d.x, t.y + d.y - BOY / 2, t.z + d.z);
    this.gercek = Math.hypot(d.x, d.z) / dt;
  }
  gercek = 0;
  araKonum(o: number) {
    return this.ara_.lerpVectors(this.once, this.konum, this.sira % 2 ? o * 0.5 : 0.5 + o * 0.5);
  }
  yerlestir(p: THREE.Vector3) {
    this.konum.copy(p);
    this.once.copy(p);
    this.b.setTranslation({ x: p.x, y: p.y + BOY / 2, z: p.z }, true);
    this.dusus = 0;
  }
  kapat() {
    this.f.dunya.removeCharacterController(this.k);
    this.f.dunya.removeRigidBody(this.b);
  }
}
export interface Kimlik {
  ad: TasitAdi;
  renk: THREE.Color;
  no: number;
  hasar?: Hasar;
}
/** Oyuncunun o anki hali; arac ve yuruyen'den tam biri vardir. */
export class Oyuncu {
  arac: Arac | null;
  yuruyen: Yuruyen | null = null;
  private yer = new THREE.Vector3();
  /** Surus secimleri her yeni araca gecer. */
  private surus: { yardim: boolean; elle: boolean; zemin?: (x: number, z: number, y: number) => Zemin } = {
    yardim: true,
    elle: false,
  };
  constructor(
    private f: FizikDunya,
    private park: ParkAraclari,
    private kot: (x: number, z: number, ust?: number) => number,
    public kimlik: Kimlik,
    p: THREE.Vector3,
    yon: number,
  ) {
    this.arac = this.aracKur(kimlik.ad, p, yon);
  }
  private aracKur(ad: TasitAdi, p: THREE.Vector3, yon: number) {
    const a = new Arac(this.f, TASITLAR[ad].ayar, p, yon);
    this.surusUygula(a);
    return a;
  }
  private surusUygula(a: Arac) {
    const { yardim: y, elle, zemin } = this.surus;
    a.yardim = { abs: y, cekis: y, denge: y, yokus: y };
    a.motor.elle = elle;
    if (zemin) a.zemin = zemin;
  }
  surusSec(s: Partial<Oyuncu["surus"]>) {
    Object.assign(this.surus, s);
    if (this.arac) this.surusUygula(this.arac);
  }
  get konum(): THREE.Vector3 {
    return (this.arac ?? this.yuruyen)!.konum;
  }
  get yon(): number {
    return (this.arac ?? this.yuruyen)!.yon;
  }
  hizi(o: THREE.Vector3): THREE.Vector3 {
    if (this.arac) return this.arac.hizVektoru(o);
    const y = this.yuruyen!;
    return o.set(Math.sin(y.yon) * y.gercek, 0, Math.cos(y.yon) * y.gercek);
  }
  /** Ayakta duracak kadar bos mu. */
  bosMu(x: number, z: number, y: number, haric?: RAPIER.RigidBody) {
    return !this.f.dunya.intersectionWithShape(
      // Pay: egimli zemin ve alcak bordur engel sayilmaz
      { x, y: y + BOY / 2 + 0.15, z },
      { x: 0, y: 0, z: 0, w: 1 },
      kapsul(),
      undefined,
      0x0004000b,
      undefined,
      haric,
    );
  }
  /** Iner ya da biner; olmazsa nedenini dondurur. */
  degis(): string | undefined {
    if (this.arac) {
      const a = this.arac,
        T = TASITLAR[this.kimlik.ad];
      if (a.hizKmh > 7) return "İnmek için önce dur";
      const [kx, kz] = T.kapi,
        b = T.olcu.boy / 2 + 0.7;
      for (const [x, z] of [
        [kx, kz],
        [-kx, kz],
        [kx, kz - 1.2],
        [-kx, kz - 1.2],
        [0, -b],
        [0, b],
        [kx * 1.6, kz],
        [-kx * 1.6, kz],
      ]) {
        const p = this.yer.set(x, 0, z).applyQuaternion(a.donus).add(a.konum),
          y = this.kot(p.x, p.z, p.y + 1);
        // Yokusta aracin onu ile arkasi ayri kottadir: zemin, kapinin kendi hizasiyla karsilastirilir
        if (Math.abs(y - p.y) > 0.8 || !this.bosMu(p.x, p.z, y, a.govde)) continue;
        const kon = a.konum.clone(),
          don = a.donus.clone(),
          dir = a.direksiyon,
          yon = a.yon + (x > 0 ? 1 : x < 0 ? -1 : 0) * 1.2;
        a.kapat();
        this.arac = null;
        this.park.birak(this.kimlik.ad, this.kimlik.renk, this.kimlik.no, kon, don, dir, this.kimlik.hasar);
        this.yuruyen = new Yuruyen(this.f, new THREE.Vector3(p.x, y, p.z), yon);
        return;
      }
      return "Burada inecek yer yok";
    }
    const y = this.yuruyen!,
      p = this.park.yakin(y.konum.x, y.konum.z, y.konum.y);
    if (!p) return "Yakında boş taşıt yok";
    const i = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q);
    this.park.al(p);
    y.kapat();
    this.yuruyen = null;
    this.kimlik = { ad: p.ad, renk: p.renk, no: p.no, hasar: p.cizim.hasar };
    this.arac = this.aracKur(p.ad, new THREE.Vector3(p.p.x, p.p.y + 0.02, p.p.z), Math.atan2(i.x, i.z));
  }
  /** Ekrandaki oneri. */
  oneri(): string | undefined {
    if (this.arac) return this.arac.hizKmh < 7 ? "İn" : undefined;
    const y = this.yuruyen!,
      p = this.park.yakin(y.konum.x, y.konum.z, y.konum.y);
    return p ? `Bin: ${TASITLAR[p.ad].ad}` : undefined;
  }
  kapat() {
    this.arac?.kapat();
    this.yuruyen?.kapat();
    this.arac = this.yuruyen = null;
  }
}
