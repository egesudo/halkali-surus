// Yesil dalga: ayni cadde uzerindeki isiklar ortak bir tura baglanir, bastan kalkan grup sonrakine yesilde varir.
import { boy } from "../src/oyun/dunya/serit";
import { HAZIR, tur, type KavsakKaydi, type SeritKaydi } from "../src/oyun/trafik/serit";

export interface Bag {
  /** Cikilan ve varilan isikli kavsak. */ a: number;
  b: number;
  /** Oralarda bekledikleri giren seritler. */ sa: number;
  sb: number;
  /** Aradaki sure, sn. */ t: number;
}
const MENZIL = 520,
  DUZ = 35;
const uzunluk = (s: SeritKaydi) =>
  boy(Array.from({ length: s.p.length / 2 }, (_, i): [number, number] => [s.p[i * 2] / 10, s.p[i * 2 + 1] / 10]));
/** Caddeyi duz izleyerek bir isiktan digerine giden baglar. */
export function baglar(serit: SeritKaydi[], kavsak: KavsakKaydi[]): Bag[] {
  const l: Bag[] = [];
  kavsak.forEach((k, a) => {
    if (!k.e) return;
    for (const [sa, ilk, d0] of k.b) {
      if (Math.abs(d0) > DUZ || serit[sa].s > 2) continue;
      let s = ilk,
        u = 0,
        t = 2;
      for (let n = 0; n < 12; n++) {
        const S = serit[s],
          L = uzunluk(S);
        if (S.s > 2) break;
        u += L;
        t += L / (S.v * 0.85);
        if (u > MENZIL) break;
        if (kavsak[S.u].e) {
          if (S.u !== a) l.push({ a, b: S.u, sa, sb: s, t });
          break;
        }
        const j = kavsak[S.u].b.filter((q) => q[0] === s).sort((p, q) => Math.abs(p[2]) - Math.abs(q[2]))[0];
        if (!j || Math.abs(j[2]) > DUZ) break;
        s = j[1];
        t += 1.2;
      }
    }
  });
  return l;
}
/** Serit t aninda yesil mi. */
export function yesil(k: KavsakKaydi, serit: number, t: number): boolean {
  const T = tur(k);
  let u = (((t + (k.o ?? 0)) % T) + T) % T;
  for (let i = 0; i < k.f!.length; i++) {
    const L = k.f![i] + T0;
    if (u < L) return k.e![i].includes(serit) && u >= HAZIR && u < HAZIR + k.f![i];
    u -= L;
  }
  return false;
}
/** Yesil disinda kalan sabit sure: sari, bos ara ve hazir. */
const T0 = tur({ p: [0, 0], b: [], x: [], f: [0] });
/** a'dan yesilde kalkanlarin b'ye yesilde varan payi. */
export function verim(kavsak: KavsakKaydi[], q: Bag, C: number): number {
  let n = 0,
    m = 0;
  for (let t = 0; t < C; t++)
    if (yesil(kavsak[q.a], q.sa, t)) {
      n++;
      if (yesil(kavsak[q.b], q.sb, t + q.t)) m++;
    }
  return n ? m / n : 0;
}
export function yesilDalga(serit: SeritKaydi[], kavsak: KavsakKaydi[]): { grup: number; once: number; sonra: number } {
  const l = baglar(serit, kavsak),
    kok = new Map<number, number>(),
    bul = (i: number): number => {
      const p = kok.get(i) ?? i;
      return p === i ? i : bul(p);
    };
  for (const q of l) kok.set(bul(q.a), bul(q.b));
  const gruplar = new Map<number, Bag[]>();
  for (const q of l) gruplar.set(bul(q.a), [...(gruplar.get(bul(q.a)) ?? []), q]);
  let once = 0,
    sonra = 0;
  for (const g of gruplar.values()) {
    const uye = [...new Set(g.flatMap((q) => [q.a, q.b]))],
      C = Math.ceil(Math.max(...uye.map((i) => tur(kavsak[i]))) / 2) * 2;
    for (const q of g) once += verim(kavsak, q, 360) / l.length;
    for (const i of uye) {
      const k = kavsak[i],
        T = tur(k),
        // Kisa turlu kavsak iki kez doner: bosuna bekletmez
        hedef = T <= C / 2 ? C / 2 : C,
        f = k.f!,
        top = f.reduce((a, b) => a + b, 0),
        ek = hedef - T;
      let kalan = ek;
      k.f = f.map((v, j) => {
        const p = j === f.length - 1 ? kalan : Math.round((ek * v) / top);
        kalan -= p;
        return v + p;
      });
      k.o = 0;
    }
    // Sirayla her kavsagin kaymasi, bagli oldugu isiklarla en cok ortusene getirilir
    const puan = (i: number) => g.reduce((t, q) => (q.a === i || q.b === i ? t + verim(kavsak, q, C) : t), 0);
    for (let tekrar = 0; tekrar < 6; tekrar++) {
      let degisti = false;
      for (const i of uye) {
        const k = kavsak[i];
        let en = puan(i),
          o = k.o!;
        for (let v = 0; v < tur(k); v++) {
          k.o = v;
          const p = puan(i);
          if (p > en + 1e-6) {
            en = p;
            o = v;
            degisti = true;
          }
        }
        k.o = o;
      }
      if (!degisti) break;
    }
    for (const q of g) sonra += verim(kavsak, q, C) / l.length;
  }
  return { grup: gruplar.size, once, sonra };
}
