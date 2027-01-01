// Yol verme: dar geciste kimin once gececegi ve sirene yol acma.
import type { Trafik } from "./trafik";
import type { TrafikAraci } from "./tur";

const ARALIK = 0.2,
  /** Siren bu kadar uzaktan duyulur. */ SIREN = 60;
export class YolVer {
  private sayac = 0;
  constructor(private t: Trafik) {}
  adim(dt: number) {
    if ((this.sayac -= dt) > 0) return;
    this.sayac = ARALIK;
    const { t } = this,
      l = t.liste.filter((a) => !a.itik && !a.man && a.hat.tur === "serit");
    for (const s of t.liste) if (s.siren && !s.itik) this.yolAc(s);
    const k = t.kutular(),
      p = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const a = l[i],
          b = l[j],
          A = k.get(a),
          B = k.get(b);
        if (!A || !B || a.siren || b.siren || a.yolver || b.yolver || a.tut || b.tut || a.dar || b.dar) continue;
        const dx = B.x - A.x,
          dz = B.z - A.z,
          u = Math.hypot(dx, dz);
        if (u > 34 || u < 9 || Math.abs(A.y - B.y) > 2.5 || Math.cos(A.yon - B.yon) > -0.85) continue;
        if (dx * Math.sin(A.yon) + dz * Math.cos(A.yon) < 7 || a.bekle > 8 || b.bekle > 8) continue;
        a.hat.yer(a.hat.izdus(B.x, B.z), p);
        const ara = Math.hypot(p.x - B.x, p.z - B.z);
        if (ara < 0.8 || ara > (a.en + b.en) / 2 + 0.25) continue;
        const o = oncelik(t, a, b),
          y = o === a ? b : a;
        if (!this.cek(y, 0.45)) continue;
        y.yolver = Math.min(9, u / Math.max(2, a.v + b.v) + 2.5);
        o.dar = y.yolver;
      }
  }
  /** Saga cekilir; yer yoksa oldugu yerde durur. */
  private cek(a: TrafikAraci, en: number): boolean {
    if (a.hat.tur !== "serit" || a.yanaH > 0 || a.yana > 0.1 || a.degis) return false;
    if (a.yanaH <= 0.02 - en) return true;
    const p = { x: 0, y: 0, z: 0 };
    for (const w of [en, en * 0.66, en * 0.4]) {
      let bos = true;
      for (const u of [1, 5, 9]) {
        a.hat.yer(a.s + u, p);
        const f = a.hat.yon(a.s + u),
          r = w + a.en / 2 - 0.3;
        if (this.t.asfalt && !this.t.asfalt(p.x - Math.cos(f) * r, p.z + Math.sin(f) * r)) bos = false;
      }
      if (!bos) continue;
      a.yanaH = -w;
      a.yanaE = 0.3;
      a.yanaU = a.yol + 4;
      return true;
    }
    return true;
  }
  /** Sirenin onunde oyalanan aracin suresi. */ private onde = new WeakMap<TrafikAraci, number>();
  private yolAc(s: TrafikAraci) {
    const { t } = this,
      K = t.kutu(s),
      sn = Math.sin(K.yon),
      cs = Math.cos(K.yon),
      yolu = [s.hat, ...s.rota],
      p = { x: 0, y: 0, z: 0 };
    for (const o of t.liste) {
      // Kavsagin icinde durulmaz
      if (o === s || o.itik || o.man || o.siren || o.hat.tur !== "serit") continue;
      const B = t.kutu(o),
        dx = B.x - K.x,
        dz = B.z - K.z;
      if (Math.hypot(dx, dz) > SIREN || Math.abs(B.y - K.y) > 3) continue;
      const on = dx * sn + dz * cs;
      if (Math.cos(B.yon - K.yon) < -0.5) {
        // Karsidan gelen saga yanasir; yol darsa siren gecene kadar durur
        if (on < -5 || Math.abs(dx * cs - dz * sn) > 7) continue;
        o.hat.yer(o.s, p);
        const q = s.hat.yer(s.hat.izdus(p.x, p.z), { x: 0, y: 0, z: 0 });
        this.cek(o, 1.1);
        // Uzaktayken durur; yakina gelmisse ya da siren ilerleyemiyorsa yuruyup yolu bosaltir
        if (Math.hypot(p.x - q.x, p.z - q.z) < 3.2 && (on > 14 || o.yolver) && s.bekle < 4 && o.bekle < 12) o.yolver = 1.6;
        continue;
      }
      if (!yolu.includes(o.hat)) continue;
      const u = t.yere(s, o.hat.no, o.s);
      if (u <= 0 || u === Infinity) continue;
      // Onde giden hizlanip yolu acar; gecilecek yer varsa saga cekilip durur
      const n = (this.onde.get(o) ?? 0) + ARALIK;
      this.onde.set(o, u < 26 ? n : 0);
      if (u < 26 && n % 18 > 1.5 && n % 18 < 8 && this.gecilir(s, o)) {
        this.cek(o, 1.1);
        o.yolver = 0.6;
      } else o.acele = 1;
    }
  }
  /** Saga cekilen aracin solundan siren gecebilir mi: asfalt var, karsidan gelen yok. */
  private gecilir(s: TrafikAraci, o: TrafikAraci): boolean {
    const p = { x: 0, y: 0, z: 0 },
      sol = s.en + 0.35;
    if (o.hat.boy - o.s < 14) return false;
    for (const u of [-8, -4, 0, 4, 8]) {
      const k = o.s - o.boy / 2 + u;
      o.hat.yer(k, p);
      const f = o.hat.yon(k),
        x = p.x + Math.cos(f) * sol,
        z = p.z - Math.sin(f) * sol;
      if (this.t.asfalt && !this.t.asfalt(x, z)) return false;
      for (const q of this.t.liste) {
        if (q === o || q === s) continue;
        const B = this.t.kutu(q);
        if (Math.abs(B.y - p.y) < 2.5 && Math.hypot(B.x - x, B.z - z) < 6 + (u > 0 ? q.v * 4 : q.v * 1.5)) return false;
      }
    }
    return true;
  }
}
/** Dar geciste once gecen: yokus cikan, sonra buyuk olan. */
export function oncelik(t: Trafik, a: TrafikAraci, b: TrafikAraci): TrafikAraci {
  const p = a.hat.yer(a.s, { x: 0, y: 0, z: 0 }),
    e = t.egim(p.x, p.z, a.hat.yon(a.s));
  if (Math.abs(e) > 0.04) return e > 0 ? a : b;
  if (Math.abs(a.boy - b.boy) > 1) return a.boy > b.boy ? a : b;
  return a.id < b.id ? a : b;
}
