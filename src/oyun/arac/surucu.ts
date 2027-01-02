// Surucu: elleri donen direksiyonu, ayaklari pedali izler; govdesi aracin ivmesiyle savrulur. Oturma hareketinden sonra calisir.
import * as THREE from "three";
import type { AynaYeri } from "../goruntu/yansima/ayna";
import { cevir, dondur, ikiKemik } from "../yaya/ik";

type Yer = readonly [x: number, y: number, z: number];
export interface Pedal {
  yer: Yer;
  /** Tabanin yerle acisi, radyan. */ egim: number;
}
/** Aracin kendi olculerinde: x sol, y yukari, z on. */
export interface Kokpit {
  /** Surucunun kalca eklemi. */ kalca: Yer;
  /** Sirtin geriye yatikligi, radyan. */ sirt: number;
  direksiyon: { yer: Yer; /** Simidin dikten yatikligi, radyan. */ egim: number; r: number };
  vites: Yer;
  /** Calisan hiz gostergesi; yalniz icine bakilan aracta. */ kadran?: { yer: Yer; egim: number; en: number; boy: number };
  /** Iceriden bakarken sahneyi gosteren aynalar. */ aynalar?: readonly AynaYeri[];
  pedal: { gaz: Pedal; fren: Pedal; /** Debriyaj ya da sol ayagin dinlendigi yer. */ sol: Pedal };
}
export interface SurusHali {
  /** On teker acisi, radyan, sol arti. */ aci: number;
  gaz: number;
  fren: number;
  vites: number;
  /** Vitesi oyuncu degistiriyor: el kola, sol ayak debriyaja gider. */ elle: boolean;
  /** Govdenin kendi eksenlerinde ivmesi, m/s2. */ ivme: THREE.Vector3;
  /** m/s; simide yoldan gelen titresim bununla artar. */ hiz?: number;
}
/** Gorunen simit / teker acisi. Gercegi 14'e yakin; klavyeyle teker cok hizli dondugu icin el yetisemezdi. */
const ORAN = 4,
  SIMIT_HIZI = 7.5,
  /** Simidin yayi, 1/s, ve sonumu: birakilan simit ortaya doner, cok hafif asar. */ SIMIT_YAYI = 24,
  SIMIT_SONUMU = 0.82,
  /** El degistirme suresi: parmaklar acilir, el simitte kayar, parmaklar sirayla kapanir. */ KAVRAMA = 0.3,
  /** Kayan elin simitten uzaklasmasi, m: avuc degmeyi surdurur. */ KALKIS = 0.014,
  /** Elin simide egikligi: isaret parmagi yukari, bilek asagida. */ EL_EGIMI = 0.36,
  /** Tutan parmagin bogumlarinin kapanisi, radyan: 2,6 cm'lik simidi sarar. */ KAPANIS = [0.95, 1.4, 1.15],
  /** El kemikleri simidin ortasindan bu kadar disarida gecer: simit avucun etine oturur, m. */ AVUC_PAYI = 0.011,
  VITES_SURESI = 0.55,
  CARPMA_SURESI = 0.4,
  DER = Math.PI / 180;
/** Elin duz giderkenki yeri ve simitte gezebildigi aralik. Aci soldan baslar, tepede pi/2 olur. */
export const ELLER = {
  L: { faz: 0.35, aralik: [-0.75, 1.35] },
  R: { faz: Math.PI - 0.35, aralik: [Math.PI - 1.35, Math.PI + 0.75] },
} as const;
type Yan = keyof typeof ELLER;
interface El {
  y: Yan;
  faz: number;
  /** Yeni tutusa gecis: 1'de biter. */ t: number;
  /** Simit avucundan kayiyor: parmaklar gevser, 0-1. */ kay: number;
  once: number;
  hedef: number;
}
const sinir = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)),
  yumusak = (t: number) => t * t * (3 - 2 * t),
  /** Gecisin elin yer degistirdigi bolumu. */ kayis = (t: number) => yumusak(sinir((t - 0.16) / 0.56, 0, 1));
/** Kayan elin simitten uzakligi, m. */
export const kalkis = (t: number) => KALKIS * Math.sin(Math.PI * kayis(t));
/** Parmagin kapanisi, 0-1; p: 1 isaret, 4 serce. Once acilir, el yerine varinca isaretten serceye dogru kapanir. */
export const parmak = (t: number, p: number, kay = 0) => {
  const ac = yumusak(sinir((t + 0.05 - p * 0.02) / 0.2, 0, 1)),
    kapa = yumusak(sinir((t - 0.5 - p * 0.07) / 0.22, 0, 1));
  return (t >= 1 ? 1 : 1 - 0.55 * ac * (1 - kapa)) * (1 - 0.16 * kay);
};

/** Simidin ve ellerin durusu: cizimden bagimsiz. */
export class Direksiyon {
  /** Cizilen simit acisi: fizikteki ani donusu elin yetisebilecegi hizda izler. */ aci = 0;
  readonly eller: El[] = (["L", "R"] as const).map((y) => ({ y, faz: ELLER[y].faz, t: 1, kay: 0, once: 0, hedef: 0 }));
  private duran = 0;
  private h = 0;
  guncelle(dt: number, teker: number) {
    const once = this.aci;
    // Simidin kendi agirligi vardir: ani baslayip ani durmaz
    const hedef = teker * ORAN;
    for (let k = dt; k > 1e-6; k -= 1 / 240) {
      const s = Math.min(k, 1 / 240);
      this.h += (SIMIT_YAYI * SIMIT_YAYI * (hedef - this.aci) - 2 * SIMIT_SONUMU * SIMIT_YAYI * this.h) * s;
      this.h = sinir(this.h, -SIMIT_HIZI, SIMIT_HIZI);
      this.aci += this.h * s;
    }
    if (Math.abs(hedef - this.aci) < 1e-5 && Math.abs(this.h) < 1e-4) {
      this.aci = hedef;
      this.h = 0;
    }
    const d = this.aci - once,
      hiz = dt > 0 ? d / dt : 0;
    this.duran = Math.abs(hiz) < 0.4 ? this.duran + dt : 0;
    for (const e of this.eller) {
      const { faz, aralik } = ELLER[e.y];
      if (e.t < 1) {
        e.t = Math.min(1, e.t + dt / KAVRAMA);
        e.faz = e.once + (e.hedef - e.once) * kayis(e.t);
        e.kay *= Math.exp(-dt * 20);
        continue;
      }
      // El simitle doner; araligin sonunda oteki el birakana kadar simit avucundan kayar
      const ham = e.faz - d;
      e.faz = sinir(ham, aralik[0], aralik[1]);
      e.kay += ((Math.abs(ham - e.faz) > 1e-4 ? 1 : 0) - e.kay) * (1 - Math.exp(-dt * 14));
      if (this.eller.some((q) => q !== e && q.t < 1)) continue;
      const yon = Math.sign(hiz),
        bitti = this.duran === 0 && (yon > 0 ? e.faz < aralik[0] + 0.12 : e.faz > aralik[1] - 0.12),
        kaymis = this.duran > (Math.abs(this.aci) < 0.1 ? 0.05 : 0.5) && Math.abs(e.faz - faz) > 0.3;
      if (!bitti && !kaymis) continue;
      e.once = e.faz;
      // Donerken el donusun geldigi yana uzanir: cekip birakarak cevirir
      e.hedef = bitti ? sinir(faz + yon * 0.85, aralik[0] + 0.15, aralik[1] - 0.15) : faz;
      e.t = 0;
    }
  }
}
/** 2 Hz'lik sonumlu yay: govde ivmeyi gecikerek izler. */
class Yay {
  v = 0;
  private h = 0;
  guncelle(dt: number, hedef: number) {
    const w = 2 * Math.PI * 2;
    for (let k = dt; k > 1e-6; k -= 1 / 120) {
      const s = Math.min(k, 1 / 120);
      this.h += (w * w * (hedef - this.v) - 2 * 0.75 * w * this.h) * s;
      this.v += this.h * s;
    }
    return this.v;
  }
}
type Kemikler = { kemik(ad: string): THREE.Object3D };
const v = new THREE.Vector3(),
  w = new THREE.Vector3(),
  u = new THREE.Vector3(),
  kutup = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  aracQ = new THREE.Quaternion(),
  M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1);

/** Govde kemiklerini surucu koltuguna baglar. */
export class SurucuIk {
  readonly simit = new Direksiyon();
  /** Kalcanin dikey sarsintisi, m. */ sarsinti = 0;
  /** Yoldan gelen titresim: simit ve tutan eller birlikte oynar, radyan. */ titreme = 0;
  private puruz = 0;
  private zaman = 0;
  /** Govdenin savrulmasi: x yana, z one, -1..1. */ readonly savrulma = new THREE.Vector3();
  private vites = NaN;
  private vitesT = 1;
  private yan = new Yay();
  private one = new Yay();
  private dikey = new Yay();
  private carpmaT = 1;
  private carpmaGuc = 0;
  private ayak = { L: new THREE.Vector3(NaN), R: new THREE.Vector3(NaN) };
  private bul = new Map<string, THREE.Object3D>();
  private ayakBoyu: number;
  /** Bilekten parmak koklerine. */ private avucBoyu: number;
  constructor(
    private i: Kemikler,
    readonly k: Kokpit,
  ) {
    this.kemik("Bip01").updateWorldMatrix(true, true);
    const boy = (a: string, b: string) =>
      v.setFromMatrixPosition(this.kemik(a).matrixWorld).distanceTo(w.setFromMatrixPosition(this.kemik(b).matrixWorld));
    this.ayakBoyu = boy("Bip01_R_Foot", "Bip01_R_Toe0");
    this.avucBoyu = boy("Bip01_R_Hand", "Bip01_R_Finger2");
  }
  private kemik(ad: string) {
    let k = this.bul.get(ad);
    if (!k) this.bul.set(ad, (k = this.i.kemik(ad)));
    return k;
  }
  /** Carpmada bas one gider; guc: yitirilen hiz, m/s. */
  carp(guc: number) {
    if (guc < 2) return;
    this.carpmaT = 0;
    this.carpmaGuc = Math.min(1, guc / 10);
  }
  /** Kalcanin yeri sarsintiyi da icerir: oturma hareketinden once sorulur. */
  kalca(o: THREE.Vector3) {
    return o.set(this.k.kalca[0], this.k.kalca[1] + this.sarsinti, this.k.kalca[2]);
  }
  /** Simitte tutan bilegin yeri; kalk: simitten uzaklasma. Bilek simidin gerisinde ve disindadir, simit avucun icine oturur. */
  bilek(faz0: number, kalk: number, o: THREE.Vector3) {
    const faz = faz0 - this.titreme,
      [, ys, yc] = this.parmakYonu(faz);
    const { yer, egim, r } = this.k.direksiyon,
      s = Math.sin(egim),
      c = Math.cos(egim),
      x = Math.cos(faz) * (r + AVUC_PAYI),
      y = Math.sin(faz) * (r + AVUC_PAYI),
      a = this.avucBoyu,
      // Parmaklar eldeki egimle one bakar: bilek o kadar geride ve asagida kalir
      dik = y - a * ys,
      g = a * yc - 0.004 + kalk;
    return o.set(yer[0] + x - a * this.parmakYonu(faz)[0], yer[1] + dik * c + g * s, yer[2] + dik * s - g * c);
  }
  /** Parmaklarin simit duzlemindeki yonu: x, y (duzlemde yukari) ve duzleme dik, surucuden uzaga. */
  private parmakYonu(faz: number): [number, number, number] {
    const yan = faz < Math.PI / 2 ? 1 : -1,
      e = Math.sin(EL_EGIMI);
    return [-Math.sin(faz) * yan * e, Math.cos(faz) * yan * e, Math.cos(EL_EGIMI)];
  }
  /** Simidin aracin olculerindeki donusu. */
  simitMatrisi(o: THREE.Matrix4) {
    const { yer, egim } = this.k.direksiyon;
    return o
      .makeTranslation(...yer)
      .multiply(M1.makeRotationAxis(v.set(0, Math.sin(egim), -Math.cos(egim)), this.simit.aci + this.titreme))
      .multiply(M1.makeTranslation(-yer[0], -yer[1], -yer[2]));
  }
  private ekle(ad: string, eksen: THREE.Vector3, aci: number) {
    if (Math.abs(aci) > 1e-5) dondur(this.kemik(ad), q.setFromAxisAngle(w.copy(eksen).applyQuaternion(aracQ), aci));
  }
  /** Oturma hareketi bu karede uygulandiktan sonra cagrilir. arac: govdenin dunya matrisi. */
  guncelle(dt: number, h: SurusHali, arac: THREE.Matrix4) {
    const K = this.k;
    aracQ.setFromRotationMatrix(arac);
    this.simit.guncelle(dt, h.aci);
    this.titre(dt, h);
    this.kemik("Bip01").updateWorldMatrix(true, true);
    this.govde(dt, h);
    if (h.vites !== this.vites) {
      if (!Number.isNaN(this.vites) && h.elle) this.vitesT = 0;
      this.vites = h.vites;
    }
    this.vitesT = Math.min(1, this.vitesT + dt / VITES_SURESI);
    const vites = yumusak(sinir(Math.sin(this.vitesT * Math.PI) / 0.75, 0, 1));
    this.uzan(arac);
    for (const e of this.simit.eller) this.kol(e, e.y === "R" ? vites : 0, arac);
    for (const y of ["L", "R"] as const) {
      const sag = y === "R",
        frende = h.fren > 0.03;
      this.bacak(dt, y, sag ? (frende ? K.pedal.fren : K.pedal.gaz) : K.pedal.sol, sag ? (frende ? h.fren : h.gaz) : vites, arac);
    }
  }
  /** Hizla ince, tumsek ve kaba zeminde iri titresim. */
  private titre(dt: number, h: SurusHali) {
    const hiz = Math.abs(h.hiz ?? 0),
      vurus = sinir((Math.abs(h.ivme.y) - 1.5) / 8, 0, 1) * sinir(hiz / 4, 0, 1);
    this.puruz = Math.max(vurus, this.puruz * Math.exp(-dt * 5));
    this.zaman = (this.zaman + dt) % 1000;
    const t = this.zaman;
    this.titreme = (Math.sin(t * 71) + 0.6 * Math.sin(t * 117 + 1)) * (0.0011 * sinir((hiz - 3) / 22, 0, 1) + 0.014 * this.puruz);
  }
  private govde(dt: number, h: SurusHali) {
    const doy = (a: number) => sinir(a / 7, -1, 1),
      yan = this.yan.guncelle(dt, doy(h.ivme.x)),
      one = this.one.guncelle(dt, doy(h.ivme.z));
    this.savrulma.set(yan, 0, one);
    this.sarsinti = sinir(this.dikey.guncelle(dt, sinir(-h.ivme.y * 0.004, -0.03, 0.03)), -0.03, 0.03);
    this.carpmaT = Math.min(1, this.carpmaT + dt / CARPMA_SURESI);
    const carpma = Math.sin(Math.PI * this.carpmaT) * this.carpmaGuc;
    // Hizlanirken geriye, frende one, virajda disa yatar; bas daha az egilir
    for (const ad of ["Bip01_Spine", "Bip01_Spine1"]) {
      this.ekle(ad, X, (-K_OMURGA * one - this.k.sirt) / 2 + carpma * 2.5 * DER);
      this.ekle(ad, Z, (K_OMURGA * yan) / 2);
    }
    this.ekle("Bip01_Neck", X, (K_OMURGA - K_BAS) * one + this.k.sirt * 0.8 + carpma * 12 * DER);
    this.ekle("Bip01_Neck", Z, (K_BAS - K_OMURGA) * yan);
    this.ekle("Bip01_Head", X, carpma * 10 * DER);
    // Donulen yana bakar
    this.ekle("Bip01_Head", Y, sinir(this.simit.aci * 0.14, -0.35, 0.35));
  }
  /** Kolu yetismeyen surucu omzunu one verir. */
  private uzan(arac: THREE.Matrix4) {
    let eksik = 0;
    for (const e of this.simit.eller) {
      const [a, b, c] = this.zincir(e.y, "UpperArm", "Forearm", "Hand").map((k) => k.matrixWorld),
        omuz = v.setFromMatrixPosition(a),
        dirsek = w.setFromMatrixPosition(b),
        boy = omuz.distanceTo(dirsek) + dirsek.distanceTo(u.setFromMatrixPosition(c));
      eksik = Math.max(eksik, omuz.distanceTo(this.bilek(e.faz, 0, w).applyMatrix4(arac)) - boy * 0.96);
    }
    this.ekle("Bip01_Spine1", X, Math.min(0.35, eksik / 0.32));
  }
  private kol(e: El, vites: number, arac: THREE.Matrix4) {
    const K = this.k,
      { egim } = K.direksiyon,
      sn = Math.sin(egim),
      cs = Math.cos(egim),
      sol = e.y === "L",
      faz = e.faz - this.titreme,
      [px, py, pz] = this.parmakYonu(faz);
    this.bilek(e.faz, kalkis(e.t), v);
    if (vites) v.lerp(w.set(K.vites[0], K.vites[1] + 0.05, K.vites[2] - 0.06), vites);
    kutup.set(K.kalca[0] + (sol ? 0.55 : -0.55), K.kalca[1] - 0.25, K.kalca[2] - 0.1).applyMatrix4(arac);
    ikiKemik(...this.zincir(e.y, "UpperArm", "Forearm", "Hand"), v.applyMatrix4(arac), kutup);
    // Avuc simidin merkezine, parmaklar surucuden uzaga bakar; kolda avuc asagi doner
    v.set(-Math.cos(faz), -Math.sin(faz) * cs, -Math.sin(faz) * sn)
      .lerp(w.set(0, -1, 0), vites)
      .transformDirection(arac);
    kutup.set(px, py * cs - pz * sn, py * sn + pz * cs).lerp(w.set(0, 0, 1), vites);
    this.kavra(e.y, kutup.transformDirection(arac), v, (p) => (vites ? 0.72 : parmak(e.t, p, e.kay)));
  }
  /** Eli cevirir: parmaklar `ileri`, avuc `avuc` yonune bakar; sonra parmaklar kapanir. */
  private kavra(y: Yan, ileri: THREE.Vector3, avuc: THREE.Vector3, kapan: (p: number) => number) {
    this.burk(y, avuc);
    const el = this.kemik(`Bip01_${y}_Hand`),
      f = this.yon(`Bip01_${y}_Hand`, `Bip01_${y}_Finger2`, new THREE.Vector3()),
      n = this.avucYonu(y);
    M1.makeBasis(f, n, u.crossVectors(f, n)).invert();
    const ileri0 = ileri.clone(),
      a = avuc.clone().addScaledVector(ileri, -avuc.dot(ileri)).normalize();
    M2.makeBasis(ileri, a, u.crossVectors(ileri, a)).multiply(M1);
    dondur(el, q.setFromRotationMatrix(M2));
    const eksen = u.crossVectors(ileri, a);
    for (const p of [1, 2, 3, 4])
      for (const [i, b] of ["", "1", "2"].entries()) {
        const k = this.kemik(`Bip01_${y}_Finger${p}${b}`);
        if (k) dondur(k, q.setFromAxisAngle(eksen, kapan(p) * KAPANIS[i]));
      }
    // Basparmak simidin surucuye bakan yanindan, oteki parmaklarin karsisindan dolanir
    const yukari = this.yon(`Bip01_${y}_Finger4`, `Bip01_${y}_Finger1`, new THREE.Vector3()),
      s = kapan(1);
    for (const [b, c, yk, ic] of [
      ["", "1", 0.85, 0.5 * s],
      ["1", "2", 0.55, 1.05 * s],
    ] as const) {
      const k = this.kemik(`Bip01_${y}_Finger0${b}`);
      if (k)
        cevir(
          k,
          this.yon(`Bip01_${y}_Finger0${b}`, `Bip01_${y}_Finger0${c}`, v),
          kutup.copy(yukari).multiplyScalar(yk).addScaledVector(a, ic).addScaledVector(ileri0, 0.2).normalize(),
        );
    }
  }
  /** Avucun baktigi yon; sag ve sol el ayna goruntusudur. */
  private avucYonu(y: Yan) {
    return this.yon(`Bip01_${y}_Hand`, `Bip01_${y}_Finger2`, new THREE.Vector3())
      .cross(this.yon(`Bip01_${y}_Finger1`, `Bip01_${y}_Finger4`, new THREE.Vector3()))
      .multiplyScalar(y === "L" ? 1 : -1)
      .normalize();
  }
  /** Bilegin burkulmasinin cogunu onkol ustlenir: donusu tek eklem tasiyinca deri bogulur. */
  private burk(y: Yan, avuc: THREE.Vector3) {
    const d = this.yon(`Bip01_${y}_Forearm`, `Bip01_${y}_Hand`, new THREE.Vector3()),
      n = this.avucYonu(y),
      a = avuc.clone().addScaledVector(d, -avuc.dot(d));
    n.addScaledVector(d, -n.dot(d));
    if (a.lengthSq() < 0.02 || n.lengthSq() < 0.02) return;
    const aci = Math.atan2(u.crossVectors(n, a).dot(d), n.dot(a));
    dondur(this.kemik(`Bip01_${y}_Forearm`), q.setFromAxisAngle(d, sinir(aci, -2.2, 2.2) * 0.62));
  }
  private yon(a: string, b: string, o: THREE.Vector3) {
    return o
      .setFromMatrixPosition(this.kemik(b).matrixWorld)
      .sub(w.setFromMatrixPosition(this.kemik(a).matrixWorld))
      .normalize();
  }
  private bacak(dt: number, y: Yan, p: Pedal, bas: number, arac: THREE.Matrix4) {
    const K = this.k,
      s = Math.sin(p.egim),
      c = Math.cos(p.egim),
      yer = this.ayak[y];
    // Parmak kokleri pedala basar; bilek ayak boyu kadar geride. Basinca pedal tabanin baktigi yone iner
    v.set(p.yer[0], p.yer[1] + 0.045 * c - this.ayakBoyu * s, p.yer[2] - 0.045 * s - this.ayakBoyu * c);
    v.y -= 0.035 * bas * c;
    v.z += 0.035 * bas * s;
    // Ayak pedaldan pedala saniyenin altida birinde gecer
    if (Number.isNaN(yer.x)) yer.copy(v);
    else yer.lerp(v, 1 - Math.exp(-dt * 18));
    kutup.set(K.kalca[0] + (y === "R" ? -0.14 : 0.2), K.kalca[1] + 1, K.kalca[2] + 0.5).applyMatrix4(arac);
    ikiKemik(...this.zincir(y, "Thigh", "Calf", "Foot"), v.copy(yer).applyMatrix4(arac), kutup);
    cevir(
      this.kemik(`Bip01_${y}_Foot`),
      this.yon(`Bip01_${y}_Foot`, `Bip01_${y}_Toe0`, v),
      kutup
        .set(y === "R" ? -0.06 : 0.1, s, c)
        .normalize()
        .transformDirection(arac),
    );
  }
  private zincir(y: Yan, ...ad: [string, string, string]) {
    return ad.map((a) => this.kemik(`Bip01_${y}_${a}`)) as [THREE.Object3D, THREE.Object3D, THREE.Object3D];
  }
}
const K_OMURGA = 6 * DER,
  K_BAS = 4 * DER;
