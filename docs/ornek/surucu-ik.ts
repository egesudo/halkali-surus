// Surucunun elleri direksiyonu, ayaklari pedali izler: animasyondan sonra calisan iki kemikli ters kinematik.
import * as THREE from "three";

const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  C = new THREE.Vector3(),
  D = new THREE.Vector3(),
  P = new THREE.Vector3(),
  E = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  pq = new THREE.Quaternion();

/** Kemigi dunyada `bu` yonunden `su` yonune cevirir. */
function cevir(k: THREE.Object3D, bu: THREE.Vector3, su: THREE.Vector3) {
  q.setFromUnitVectors(bu.normalize(), su.normalize());
  k.parent!.getWorldQuaternion(pq);
  k.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  k.updateWorldMatrix(false, true);
}
/** ust-alt-uc zinciri (omuz-dirsek-bilek ya da kalca-diz-bilek) hedefe uzanir; kutup: dirsegin bakacagi yer. Hepsi dunya uzayinda. */
export function ikiKemik(
  ust: THREE.Object3D,
  alt: THREE.Object3D,
  uc: THREE.Object3D,
  hedef: THREE.Vector3,
  kutup: THREE.Vector3,
) {
  ust.updateWorldMatrix(true, true);
  A.setFromMatrixPosition(ust.matrixWorld);
  B.setFromMatrixPosition(alt.matrixWorld);
  C.setFromMatrixPosition(uc.matrixWorld);
  const a = A.distanceTo(B),
    b = B.distanceTo(C),
    // Kol hic tam gerilmez: duz kolda dirsegin yonu belirsizdir
    d = Math.min((a + b) * 0.999, Math.max(Math.abs(a - b) * 1.001 + 1e-5, A.distanceTo(hedef)));
  D.subVectors(hedef, A).normalize();
  P.subVectors(kutup, A);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-8) P.set(0, -1, 0).addScaledVector(D, D.y);
  P.normalize();
  const c = (a * a + d * d - b * b) / (2 * a * d),
    dirsek = E.copy(A)
      .addScaledVector(D, a * c)
      .addScaledVector(P, a * Math.sqrt(Math.max(0, 1 - c * c)))
      .clone();
  cevir(ust, B.clone().sub(A), dirsek.clone().sub(A));
  B.setFromMatrixPosition(alt.matrixWorld);
  C.setFromMatrixPosition(uc.matrixWorld);
  cevir(alt, C.clone().sub(B), A.clone().addScaledVector(D, d).sub(B));
}

const F = new THREE.Vector3(),
  N = new THREE.Vector3(),
  M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  yon = (a: THREE.Object3D, b: THREE.Object3D, o: THREE.Vector3) =>
    o.setFromMatrixPosition(b.matrixWorld).sub(A.setFromMatrixPosition(a.matrixWorld)).normalize();
/** Eli cevirir: parmaklar `ileri`, avuc `avuc` yonune bakar; sonra parmaklar simidin cevresine kapanir. */
function kavra(bul: (ad: string) => THREE.Object3D, y: "L" | "R", ileri: THREE.Vector3, avuc: THREE.Vector3, kapan: number) {
  const el = bul(`Bip01_${y}_Hand`),
    f = yon(el, bul(`Bip01_${y}_Finger2`), new THREE.Vector3()),
    yana = yon(bul(`Bip01_${y}_Finger1`), bul(`Bip01_${y}_Finger4`), new THREE.Vector3()),
    // Avuc normali: sag ve sol el ayna goruntusudur
    n = N.crossVectors(f, yana)
      .multiplyScalar(y === "L" ? 1 : -1)
      .normalize();
  M1.makeBasis(f, n, F.crossVectors(f, n)).invert();
  const a = avuc.clone().addScaledVector(ileri, -avuc.dot(ileri)).normalize();
  M2.makeBasis(ileri, a, F.crossVectors(ileri, a)).multiply(M1);
  q.setFromRotationMatrix(M2);
  el.parent!.getWorldQuaternion(pq);
  el.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  el.updateWorldMatrix(false, true);
  const eksen = new THREE.Vector3().crossVectors(ileri, a);
  for (const p of [1, 2, 3, 4])
    for (const b of ["", "1", "2"]) {
      const k = bul(`Bip01_${y}_Finger${p}${b}`);
      if (!k) continue;
      q.setFromAxisAngle(eksen, kapan * (b ? 1 : 0.8));
      k.parent!.getWorldQuaternion(pq);
      k.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
      k.updateWorldMatrix(false, true);
    }
}

/** Aracin kendi olculerinde (x sol, y yukari, z on); tasit.json'daki `kokpit` alanindan gelir. */
export interface Kokpit {
  kalca: [number, number, number];
  direksiyon: {
    yer: [number, number, number];
    /** Simidin yatikligi, radyan. */ egim: number;
    r: number;
    /** Gorunen simit / teker acisi. */ oran: number;
  };
  vites: [number, number, number];
  pedal: { gaz: [number, number, number]; fren: [number, number, number]; debriyaj?: [number, number, number] };
}
export interface SurusHali {
  /** Arac.direksiyon, radyan, sol arti. */ aci: number;
  gaz: number;
  fren: number;
  vites: number;
}
interface El {
  y: "L" | "R";
  /** Duz giderken simitteki yeri. */ faz: number;
  /** Elin simide tutundugu andaki simit acisi. */ bas: number;
  /** Yeni tutusa gecis: 1'de biter. */ t: number;
  once: number;
}
/** Govde kemiklerini surucu koltuguna baglar. */
export class SurucuIk {
  /** Cizilen simit acisi: fizikteki ani donusu elin yetisebilecegi hizda izler. */ simit = 0;
  private el: El[] = [
    { y: "L", faz: 0.26, bas: 0, t: 1, once: 0.26 },
    { y: "R", faz: Math.PI - 0.26, bas: 0, t: 1, once: Math.PI - 0.26 },
  ];
  private vites = NaN;
  private vitesT = 1;
  private ayak = { L: new THREE.Vector3(), R: new THREE.Vector3() };
  constructor(
    private i: { grup: THREE.Object3D; kemik(ad: string): THREE.Object3D },
    readonly k: Kokpit,
  ) {
    this.ayak.L.set(...(k.pedal.debriyaj ?? [k.pedal.fren[0] + 0.16, k.pedal.fren[1], k.pedal.fren[2]]));
    this.ayak.R.set(...k.pedal.gaz);
  }
  private simitte(faz: number, kalk: number, o: THREE.Vector3) {
    const { yer, egim, r } = this.k.direksiyon,
      s = Math.sin(egim),
      c = Math.cos(egim),
      x = Math.cos(faz) * r,
      y = Math.sin(faz) * r;
    // Simit duzlemi: sol ve (0, c, s); surucuye bakan yuzu (0, s, -c). Bilek simidin gerisinde ve disindadir, simit avucun icine oturur
    return o.set(yer[0] + x * 1.13, yer[1] + y * 1.13 * c + (0.075 + kalk) * s, yer[2] + y * 1.13 * s - (0.075 + kalk) * c);
  }
  /** Iskeletin oturma hareketi bu karede uygulandiktan sonra cagrilir. arac: govdenin dunya matrisi. */
  guncelle(dt: number, h: SurusHali, arac: THREE.Matrix4) {
    const K = this.k,
      hedef = h.aci * K.direksiyon.oran,
      v = new THREE.Vector3(),
      kutup = new THREE.Vector3();
    this.simit += Math.max(-8 * dt, Math.min(8 * dt, hedef - this.simit));
    if (h.vites !== this.vites) {
      if (!Number.isNaN(this.vites)) this.vitesT = 0;
      this.vites = h.vites;
    }
    this.vitesT = Math.min(1, this.vitesT + dt / 0.55);
    const vitesPay = K.pedal.debriyaj ? THREE.MathUtils.smoothstep(Math.sin(this.vitesT * Math.PI), 0, 0.75) : 0;
    for (const e of this.el) {
      const oteki = this.el.find((q) => q !== e)!;
      // Simit elden fazla donduyse ya da duzelince el yanlis yerde kaldiysa, ve oteki el tutuyorsa el yeniden kavrar
      if (
        e.t >= 1 &&
        oteki.t >= 1 &&
        (Math.abs(this.simit - e.bas) > 1.05 || (Math.abs(this.simit) < 0.1 && Math.abs(e.bas) > 0.25))
      ) {
        e.once = e.faz - (this.simit - e.bas);
        e.bas = this.simit;
        e.t = 0;
      }
      e.t = Math.min(1, e.t + dt / 0.17);
      const w = THREE.MathUtils.smoothstep(e.t, 0, 1),
        faz = (e.faz - (this.simit - e.bas)) * w + e.once * (1 - w);
      this.simitte(faz, 0.07 * Math.sin(Math.PI * e.t), v);
      if (e.y === "R" && vitesPay) v.lerp(A.set(...K.vites), vitesPay);
      kutup.set(K.kalca[0] + (e.y === "L" ? 0.5 : -0.5), K.kalca[1] - 0.2, K.kalca[2] - 0.1).applyMatrix4(arac);
      ikiKemik(...this.zincir(e.y, "UpperArm", "Forearm", "Hand"), v.applyMatrix4(arac), kutup);
      // Avuc simidin merkezine, parmaklar surucuden uzaga bakar
      const { egim } = K.direksiyon,
        sn = Math.sin(egim),
        cs = Math.cos(egim);
      v.set(-Math.cos(faz), -Math.sin(faz) * cs, -Math.sin(faz) * sn).transformDirection(arac);
      kavra(
        (ad) => this.i.kemik(ad),
        e.y,
        kutup.set(0, -sn, cs).transformDirection(arac),
        v,
        0.95 - 0.6 * Math.sin(Math.PI * e.t),
      );
    }
    for (const y of ["L", "R"] as const) {
      const sag = y === "R",
        p = sag ? (h.fren > 0.03 ? K.pedal.fren : K.pedal.gaz) : K.pedal.debriyaj,
        bas = sag ? Math.max(h.gaz * +(h.fren <= 0.03), h.fren) : vitesPay,
        yer = this.ayak[y];
      // Ayak pedaldan pedala saniyenin altida birinde gecer
      if (p) yer.lerp(v.set(p[0], p[1] - 0.03 * bas, p[2] + 0.055 * bas), 1 - Math.exp(-dt * 18));
      kutup.set(K.kalca[0] + (sag ? -0.16 : 0.2), K.kalca[1] + 1, K.kalca[2] + 0.5).applyMatrix4(arac);
      ikiKemik(...this.zincir(y, "Thigh", "Calf", "Foot"), v.copy(yer).applyMatrix4(arac), kutup);
    }
  }
  private zincir(y: string, ...ad: [string, string, string]) {
    return ad.map((a) => this.i.kemik(`Bip01_${y}_${a}`)) as [THREE.Object3D, THREE.Object3D, THREE.Object3D];
  }
}
