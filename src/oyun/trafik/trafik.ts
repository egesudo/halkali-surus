// Yapay suruculer: serit agi uzerinde takip mesafesi, viraj hizi, isik, gecit, kavsak onceligi ve oyuncu. Goruntuden bagimsiz.
import type { Nokta } from "../../ortak/geo";
import { TASITLAR, sec, type TasitAdi } from "../arac/tasitlar";
import { Yigin } from "../rota";
import { BOS_ARA, donusHatti, FREN, HAZIR, Hat, SARI, seritHatti, type TrafikAgi } from "./serit";

import { carpar, icte, izdeki, KAT, kaydirNokta, komsular } from "./kutu";
import type { Engel, IsikRengi, Komsu, TrafikAraci, YolYayasi } from "./tur";

export * from "./tur";
export { carpar, type Kutu } from "./kutu";

const TURLER: [TasitAdi, number][] = [
  ["sedan", 36],
  ["hatchback", 25],
  ["taksi", 13],
  ["minibus", 10],
  ["kamyonet", 8],
  ["motosiklet", 7],
  ["otobus", 6],
];
const IVME: Record<TasitAdi, number> = {
  sedan: 1.7,
  hatchback: 1.7,
  taksi: 1.9,
  minibus: 1.3,
  kamyonet: 1.3,
  motosiklet: 2.1,
  otobus: 0.95,
  deville: 1.7,
  ambulans: 1.9,
};
/** Dingil arasi, on tampon cikintisi, arka dingilin model merkezine uzakligi. */
const DINGIL = (ad: TasitAdi): [number, number, number] => {
  const { tekerler: t, govde: g } = TASITLAR[ad].ayar,
    on = Math.max(...t.map((q) => q.z)),
    ar = Math.min(...t.map((q) => q.z));
  return [on - ar, Math.max(0.2, g[4] + g[2] / 2 - on), -ar];
};
const YAKIN = 60,
  UZAK = 235,
  SIL = 285,
  T = 1.25,
  S0 = 2.1;
/** Yol sinifina gore aracin orada belirme payi: otoyol ve ana cadde, cadde, sokak. */
const YOGUN = [1, 1, 0.85, 0.5, 0.32];
type Kavsak = { icinde: Map<TrafikAraci, number> };

export class Trafik {
  readonly liste: TrafikAraci[] = [];
  readonly serit: Hat[];
  readonly komsu: Komsu[][];
  private donus: Hat[][] = [];
  /** Butun seritler ve kavsak donusleri. */
  get hatlar(): Hat[] {
    return [...this.serit, ...this.donus.flat().filter(Boolean)];
  }
  private cikis: number[][][] = [];
  private kavsak: Kavsak[];
  zaman = 0;
  private tohum: number;
  private sayac = 0;
  private izgara = new Map<string, [number, number][]>();
  private isgal = new Map<Hat, { a: TrafikAraci; bas: number; son: number }[]>();
  private gecitler = new Map<number, [s: number, gecit: number][]>();
  private mesgul = new Set<number>();
  private ayrim = new Map<string, number>();
  private doldurma = 0;
  private gor = { x: 0, y: 0, z: 0 };
  /** Verilen yerde arac belirebilir mi (kamera gormuyorsa evet). */ gizli: (x: number, z: number, u: number) => boolean = () =>
    true;
  /** Verilen yer asfalt mi: yandan gecen arac kaldirima cikmaz. */ asfalt?: (x: number, z: number) => boolean;
  /** Yolu kapatan duran araclar (yoldan kaymis ya da birakilmis). */ ekEngel: Engel[] = [];
  constructor(
    readonly ag: TrafikAgi,
    public sayi: number,
    tohum = 1,
  ) {
    this.tohum = tohum;
    this.serit = ag.s.map(seritHatti);
    this.komsu = komsular(ag, this.serit);
    this.kavsak = ag.k.map(() => ({ icinde: new Map() }));
    ag.s.forEach((s, i) => {
      const h = this.serit[i];
      for (let u = 14; u < s.dur / 10 - 6; u += 24) {
        h.yer(u, this.gor);
        const k = `${Math.floor(this.gor.x / 80)},${Math.floor(this.gor.z / 80)}`,
          v = this.izgara.get(k);
        if (v) v.push([i, u]);
        else this.izgara.set(k, [[i, u]]);
      }
    });
    ag.c.forEach((c, i) =>
      c.l.forEach(([s, u]) => {
        const v = this.gecitler.get(s);
        if (v) v.push([u / 10, i]);
        else this.gecitler.set(s, [[u / 10, i]]);
      }),
    );
    this.gecitler.forEach((v) => v.sort((a, b) => a[0] - b[0]));
  }
  private r() {
    this.tohum = (this.tohum * 1664525 + 1013904223) >>> 0;
    return this.tohum / 4294967296;
  }
  donusler(k: number): Hat[] {
    return (this.donus[k] ??= this.ag.k[k].b.map(([a, b], i) => donusHatti(this.serit[a], this.serit[b], i, k)));
  }
  /** Seridin isigi; isiksiz kavsakta undefined. */
  isik(serit: number): IsikRengi | undefined {
    const k = this.ag.k[this.ag.s[serit].u];
    if (!k.e) return undefined;
    const [no, t, y] = this.evre(this.ag.s[serit].u);
    if (!k.e[no].includes(serit)) return "kirmizi";
    return t < HAZIR ? "hazir" : t < HAZIR + y ? "yesil" : t < HAZIR + y + SARI ? "sari" : "kirmizi";
  }
  /** [evre, evrenin icindeki sure, yesil suresi]. */
  evre(k: number): [number, number, number] {
    const q = this.ag.k[k],
      f = q.f!,
      tam = f.reduce((a, b) => a + b + SARI + BOS_ARA + HAZIR, 0);
    let t = (this.zaman + (q.o ?? 0)) % tam;
    for (let i = 0; i < f.length; i++) {
      const u = f[i] + SARI + BOS_ARA + HAZIR;
      if (t < u) return [i, t, f[i]];
      t -= u;
    }
    return [0, 0, f[0]];
  }
  /** Yaya bu gecitten gecebilir mi: isik yoksa undefined. */
  yayaIsigi(g: number): boolean | undefined {
    const c = this.ag.c[g];
    if (c.k === undefined || !c.s?.length) return undefined;
    const k = this.ag.k[c.k],
      [no, t, y] = this.evre(c.k),
      kapali = (e: number) => !k.e![e].some((s) => c.s!.includes(s));
    if (!kapali(no)) return false;
    const kalan = HAZIR + y + SARI + BOS_ARA - t;
    return kapali((no + 1) % k.e!.length) || kalan > 7;
  }
  private sonraki(a: TrafikAraci, serit: number): Hat[] {
    const k = this.ag.s[serit].u,
      l = (this.cikis[serit] ??= [this.ag.k[k].b.flatMap((b, i) => (b[0] === serit ? [i] : []))])[0];
    if (a.varis !== undefined) {
      const u = this.uzaklar(a.varis);
      let en = l[0];
      for (const i of l) if (u[this.ag.k[k].b[i][1]] < u[this.ag.k[k].b[en][1]]) en = i;
      if (u[this.ag.k[k].b[en][1]] < Infinity) return [this.donusler(k)[en], this.serit[this.ag.k[k].b[en][1]]];
    }
    let t = 0;
    const w = l.map((i) => {
      const [, b, d] = this.ag.k[k].b[i],
        s = this.ag.s[b];
      const q =
        (a.ad === "otobus" && s.s > 3 ? 0.001 : 1) *
        (s.s <= 2 ? 1.3 : s.s === 3 ? 0.6 : 0.5) *
        (Math.abs(d) > 100 ? 0.25 : 1) *
        (s.d && (a.ad === "otobus" || a.ad === "minibus") ? 2.5 : 1) *
        (this.serit[b].boy < 10 ? 0.5 : 1);
      t += q;
      return q;
    });
    let x = this.r() * t,
      no = l[l.length - 1];
    for (let i = 0; i < l.length; i++)
      if ((x -= w[i]) < 0) {
        no = l[i];
        break;
      }
    return [this.donusler(k)[no], this.serit[this.ag.k[k].b[no][1]]];
  }
  private uzaklik = new Map<number, Float32Array>();
  /** Her seridin basindan verilen seride kalan yol, m. */
  uzaklar(varis: number): Float32Array {
    let u = this.uzaklik.get(varis);
    if (u) return u;
    u = new Float32Array(this.ag.s.length).fill(Infinity);
    const giren: number[][] = this.ag.s.map(() => []);
    for (const k of this.ag.k) for (const [a, b] of k.b) giren[b].push(a);
    u[varis] = 0;
    const q = new Yigin();
    q.koy(varis, 0);
    for (let i = q.al(); i !== undefined; i = q.al())
      for (const a of giren[i]) {
        const d = u[i] + this.serit[a].boy + 8;
        if (d < u[a] - 0.01) {
          u[a] = d;
          q.koy(a, d);
        }
      }
    if (this.uzaklik.size > 6) this.uzaklik.clear();
    this.uzaklik.set(varis, u);
    return u;
  }
  /** Yolu degisen arac: girdigi kavsaktan sonrasini yeniden secer. */
  yenidenSec(a: TrafikAraci, varis?: number) {
    a.varis = varis;
    if (a.rezerve || a.hat.tur === "donus") a.rota.length = Math.min(a.rota.length, a.hat.tur === "donus" ? 1 : 2);
    else a.rota = [];
    if (a.zincir.length) a.zincir = a.zincir.filter((h) => a.rota.includes(h));
    this.uzat(a);
  }
  private uzat(a: TrafikAraci) {
    let L = a.hat.boy - a.s + a.rota.reduce((t, h) => t + h.boy, 0),
      son = a.rota.length ? a.rota[a.rota.length - 1] : a.hat;
    while (L < 90 || a.rota.length < 2) {
      if (son.tur === "donus") {
        son = this.serit[this.ag.k[son.kavsak].b[son.no][1]];
        a.rota.push(son);
        L += son.boy;
        continue;
      }
      const [d, s] = this.sonraki(a, son.no);
      a.rota.push(d, s);
      L += d.boy + s.boy;
      son = s;
    }
  }
  /** Aracin yoldaki olculeri. */
  olculer(ad: TasitAdi) {
    const [dingil, onCikinti, arka] = DINGIL(ad),
      { boy, en } = TASITLAR[ad].olcu;
    return { dingil, onCikinti, arka, boy, en };
  }
  /** Noktanin cevresindeki seritler. */
  yakinSeritler(x: number, z: number): number[] {
    const u = Math.floor(x / 80),
      v = Math.floor(z / 80),
      l = new Set<number>();
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) for (const [s] of this.izgara.get(`${u + i},${v + j}`) ?? []) l.add(s);
    return [...l];
  }
  koy(ad: TasitAdi, serit: number, s: number, v?: number): TrafikAraci | null {
    const t = TASITLAR[ad],
      h = this.serit[serit],
      { boy, en } = t.olcu;
    if (s > h.boy || s < 1) return null;
    const [dingil, onCikinti, arka] = DINGIL(ad),
      a: TrafikAraci = {
        id: ++this.sayac,
        ad,
        boy,
        en: ad === "motosiklet" ? 0.8 : en,
        dingil,
        onCikinti,
        arka,
        hat: h,
        s,
        v: v ?? h.hiz(s) * 0.8,
        a: 0,
        rota: [],
        gecmis: [],
        rezerve: false,
        zincir: [],
        cekil: 0,
        izinli: 0,
        bekle: 0,
        durak: 0,
        durakta: -1,
        no: Math.floor(this.r() * 120),
        renk: sec(t.renkler, this.r()),
        teker: 0,
        direksiyon: 0,
        sinyal: 0,
        istek: 0.8 + this.r() * 0.25,
        korna: 0,
        kaza: 0,
        engel: 0,
        yana: 0,
        yanaH: 0,
        yanaE: 0,
        yanaU: 0,
        yanaDene: 0,
        degis: 0,
        degisSure: 2 + this.r() * 4,
        geri: 0,
        yol: 0,
        yanaIz: [],
      };
    // Kuyrugun altina bir onceki yol: kavsaga tasmasin diye yalniz yeri belli olan
    if (s < boy) {
      const k = this.ag.k[this.ag.s[serit].b],
        i = k.b.findIndex((b) => b[1] === serit);
      if (i >= 0) a.gecmis = [this.donusler(this.ag.s[serit].b)[i], this.serit[k.b[i][0]]];
    }
    this.uzat(a);
    this.liste.push(a);
    return a;
  }
  /** Cevredeki yollarin tasiyacagi arac payi: ana caddede 1, ic sokaklarda daha az. */
  yogunluk(m: { x: number; z: number }) {
    const R = Math.ceil(UZAK / 80),
      u0 = Math.floor(m.x / 80),
      v0 = Math.floor(m.z / 80);
    let t = 0;
    for (let u = -R; u <= R; u++)
      for (let v = -R; v <= R; v++)
        for (const [s] of this.izgara.get(`${u0 + u},${v0 + v}`) ?? []) t += YOGUN[Math.min(4, this.ag.s[s].s)];
    return Math.max(0.35, Math.min(1, t / 150));
  }
  private doldur(m: { x: number; z: number }, ilk: boolean) {
    const aday: [number, number][] = [],
      R = Math.ceil(UZAK / 80),
      u0 = Math.floor(m.x / 80),
      v0 = Math.floor(m.z / 80);
    for (let u = -R; u <= R; u++)
      for (let v = -R; v <= R; v++) for (const q of this.izgara.get(`${u0 + u},${v0 + v}`) ?? []) aday.push(q);
    if (!aday.length) return;
    for (let i = 0, n = ilk ? 400 : 8; i < n && this.liste.length < this.sayi; i++) {
      const [s, u0] = aday[Math.floor(this.r() * aday.length)],
        S = this.ag.s[s],
        h = this.serit[s],
        ad = sec(TURLER, this.r());
      if (this.r() > YOGUN[Math.min(4, S.s)] || (ad === "otobus" && S.s > 2) || (ad === "minibus" && S.s > 3)) continue;
      const boy = TASITLAR[ad].olcu.boy,
        u = u0 + this.r() * 8;
      if (u > S.dur / 10 - 3 || u < boy + 2) continue;
      h.yer(u, this.gor);
      const { x, z } = this.gor,
        d = Math.hypot(x - m.x, z - m.z);
      if (d > UZAK || d < (ilk ? 34 : YAKIN) || (!ilk && d < 180 && !this.gizli(x, z, d))) continue;
      if (
        this.liste.some((o) => {
          const k = this.kutu(o);
          return Math.hypot(k.x - x, k.z - z) < 13 + (o.boy + boy) / 2;
        })
      )
        continue;
      // Durma cizgisinden once rahatca durabilecegi hizla baslar
      this.koy(ad, s, u, Math.min(h.hiz(u) * 0.8, Math.sqrt(4 * (S.dur / 10 - u))));
    }
  }
  /** Ortasi, yonu ve olculeri: arka dingil on dingilin izinden gelir. */
  kutu(a: TrafikAraci) {
    if (a.itik) return { ...a.itik, boy: a.boy, en: a.en };
    const p = this.durus(a),
      o = a.onCikinti - (a.boy - a.dingil - a.onCikinti),
      c = (a.dingil + o) / 2;
    return { x: p.ax + Math.sin(p.yon) * c, z: p.az + Math.cos(p.yon) * c, y: p.ay, yon: p.yon, boy: a.boy, en: a.en };
  }
  private iz(a: TrafikAraci, s: number, o: { x: number; y: number; z: number }) {
    const geri = a.s - s;
    let h = a.hat;
    for (let i = 0; s < 0 && i < a.gecmis.length; i++) {
      h = a.gecmis[i];
      s += h.boy;
    }
    h.yer(s, o);
    if (a.yanaIz.length) kaydirNokta(o, h.yon(Math.max(0, s)), izdeki(a.yanaIz, a.yol - geri));
    return o;
  }
  /** On tampondan u ileride aracin serit ekseninden kaymasi. */
  private ileriYana(a: TrafikAraci, u: number, H = a.yanaH, E = a.yanaE, U = a.yanaU) {
    if (!H && !a.yana) return 0;
    const git = (x: number, h: number, d: number) => x + Math.max(-d, Math.min(d, h - x)),
      k = H ? Math.max(0, Math.min(u, U - a.yol)) : 0,
      x = git(a.yana, H, k * E);
    return git(x, 0, (u - k) * (E || 0.3));
  }
  /** Duran engelin solundan, olmazsa sagindan bos bir gecis arar. */
  private yanindanGec(a: TrafikAraci, e: Engel, g: number, engeller: Engel[]) {
    // Isiga az kala one gecilmez
    if (!a.siren && a.hat.tur === "serit" && a.hat.boy - a.s < 40 && this.isik(a.hat.no) && this.isik(a.hat.no) !== "yesil")
      return;
    const p = { x: 0, y: 0, z: 0 },
      f = a.hat.yon(a.s),
      boy = Math.abs(Math.cos(e.yon - f)) * e.boy + Math.abs(Math.sin(e.yon - f)) * e.en,
      yakin = engeller.filter((o) => o.kim !== a && Math.hypot(o.x - e.x, o.z - e.z) < 40),
      hareketli = [...this.yan].filter(([o, k]) => o !== a && !o.itik && Math.hypot(k.x - e.x, k.z - e.z) < 75);
    const uygun = (H: number, E: number, U: number) => {
      let i = 0,
        h = a.hat,
        s = a.s;
      const iz: Nokta[] = [],
        g = { x: 0, y: 0, z: 0 },
        izde = (k: number): Nokta => {
          if (k >= 0) return iz[Math.min(iz.length - 1, Math.round(k / 0.8))];
          this.iz(a, a.s + k, g);
          return [g.x, g.z];
        };
      const son = U - a.yol + Math.abs(H) / E + 4;
      for (let u = 0; u < son; u += 0.8) {
        h.yer(s, p);
        const y = h.yon(s);
        kaydirNokta(p, y, this.ileriYana(a, u, H, E, U));
        if (this.asfalt)
          for (const w of [-1, 1]) {
            const q = { ...p };
            kaydirNokta(q, y, w * (a.en / 2 - 0.35));
            if (!this.asfalt(q.x, q.z)) return false;
          }
        for (const o of yakin) if (Math.abs(o.y - p.y) < KAT && icte(o, p.x, p.z, a.en / 2 + 0.32)) return false;
        // Govde donerken arkasi iceriden gelir: on ve arka dingil arasindaki kiris de bos olmali
        iz.push([p.x, p.z]);
        const on = izde(u - a.onCikinti),
          ar = izde(u - a.onCikinti - a.dingil),
          L = Math.hypot(on[0] - ar[0], on[1] - ar[1]) || 1,
          c = (on[0] - ar[0]) / L,
          n = (on[1] - ar[1]) / L;
        for (let k = a.dingil + a.onCikinti - a.boy; k <= a.dingil + a.onCikinti; k += 0.7)
          for (const o of yakin)
            if (Math.abs(o.y - p.y) < KAT && icte(o, ar[0] + c * k, ar[1] + n * k, a.en / 2 + 0.2)) return false;
        // Karsidan gelen, bu sure icinde nerede olacak
        const sure = u / 2.6;
        for (const [o, k] of hareketli) {
          if (Math.abs(k.y - p.y) > KAT) continue;
          const ayni = Math.cos(k.yon - y) > 0.5;
          if (ayni && o.v > 1 && this.ileriYana(a, u, H, E, U) < 0.6 && u > 6) continue;
          for (let z = 0; z <= sure + 1.5; z += 0.6) {
            const d = o.v * z;
            if (
              icte({ ...k, x: k.x + Math.sin(k.yon) * d, z: k.z + Math.cos(k.yon) * d, vx: 0, vz: 0 }, p.x, p.z, a.en / 2 + 0.45)
            )
              return false;
            if (o.v < 0.3) break;
          }
        }
        s += 0.8;
        while (s > h.boy) {
          if (!a.rota[i]) return false;
          s -= h.boy;
          h = a.rota[i++];
        }
      }
      return true;
    };
    for (const E of [0.35, 0.65, 1.1, 1.7])
      for (const H of [0.6, 1, 1.4, 1.8, 2.2, 2.6, 3, 3.4, -0.6, -1, -1.4, -1.8, -2.2]) {
        const U = a.yol + g + boy + 1.2;
        if (!uygun(H, E, U)) continue;
        a.yanaH = H;
        a.yanaE = E;
        a.yanaU = U;
        return;
      }
    // Donus payi kalmamissa ve arkasi bossa biraz geri cekilir
    if (g > 4.6 || a.v > 0.1 || a.hat.tur !== "serit" || a.s < a.boy + 4) return;
    const bos = (k: number) => {
      this.iz(a, a.s - a.boy - k, p);
      return ![...yakin, ...[...this.yan].filter(([o]) => o !== a).map(([, k]) => k)].some(
        (o) => Math.abs(o.y - p.y) < KAT && icte({ vx: 0, vz: 0, ...o }, p.x, p.z, a.en / 2 + 0.1),
      );
    };
    let k = 0;
    while (k < 4.8 - g && bos(k + 0.9)) k += 0.4;
    a.geri = k;
  }
  /** Cok seritli yolda onundeki yavassa bos yandaki seride gecer. */
  private seritDegis(a: TrafikAraci, dt: number, engeller: Engel[]) {
    a.degisSure -= dt;
    if (a.degisSure > 0 || a.hat.tur !== "serit") return;
    a.degisSure = 0.5 + this.r() * 0.6;
    const l = this.komsu[a.hat.no],
      S = this.ag.s[a.hat.no];
    if (!l.length || a.rezerve || a.yanaH || a.yana || a.kaza > 0 || a.v < 2.5 || a.s < a.boy + 3 || a.zincir.length) return;
    if (S.d && (a.ad === "otobus" || a.ad === "minibus")) return;
    const [g, hiz] = this.onculer(a, 60),
      istenen = Math.min(14, a.hat.hiz(a.s) * a.istek) * this.hizCarpani,
      yavas = g < 38 && hiz < istenen * 0.86;
    if (!yavas && this.r() > 0.02) return;
    const E = Math.max(0.09, Math.min(0.28, 1.1 / a.v)),
      p = a.hat.yer(a.s, { x: 0, y: 0, z: 0 });
    // Yana kayarken kendi seridindekine degmez
    if (g < (2.3 / E) * Math.max(0.15, 1 - hiz / a.v) + 3.5) return;
    let en: { k: Komsu; s: number; bos: number } | undefined;
    for (const k of l) {
      const s = k.h.izdus(p.x, p.z),
        kalan = this.ag.s[k.h.no].dur / 10 - s;
      if (s < a.boy + 3 || kalan < Math.abs(k.o) / E + 10 + (a.v * a.v) / 5) continue;
      const bos = this.seritBos(a, k, s, engeller);
      if (bos > (yavas ? g + 9 : 24) && (!en || bos > en.bos)) en = { k, s, bos };
    }
    if (!en) return;
    // Arac yeni seridin eskisi kadar yaninda sayilir, sonra ortasina kayar
    const { k, s } = en;
    a.gecmis = [];
    const K = this.ag.k[S.b],
      i = K.b.findIndex((b) => b[1] === k.h.no);
    if (i >= 0) a.gecmis = [this.donusler(S.b)[i], this.serit[K.b[i][0]]];
    a.hat = k.h;
    a.s = s;
    a.rota = [];
    this.uzat(a);
    a.yana = k.o;
    a.yanaE = E;
    a.yanaIz = [
      [a.yol - a.boy - 12, k.o],
      [a.yol, k.o],
    ];
    a.degis = -Math.sign(k.o);
    a.degisSure = 9 + this.r() * 8;
  }
  /** Yandaki seritte onundeki bosluk; arkadan gelen ya da yanda duran varsa 0. */
  private seritBos(a: TrafikAraci, k: Komsu, s: number, engeller: Engel[]) {
    const p = k.h.yer(s, { x: 0, y: 0, z: 0 }),
      f = k.h.yon(s),
      sn = Math.sin(f),
      c = Math.cos(f);
    let bos = 70;
    const bak = (q: { x: number; y: number; z: number; boy: number; en: number; yon: number }, v: number, ayniSerit: boolean) => {
      const dx = q.x - p.x,
        dz = q.z - p.z;
      if (Math.abs(q.y - p.y) > KAT || Math.abs(dx) + Math.abs(dz) > 110) return true;
      const u = dx * sn + dz * c,
        w = Math.abs(dx * c - dz * sn),
        cap = (Math.abs(Math.cos(q.yon - f)) * q.boy + Math.abs(Math.sin(q.yon - f)) * q.en) / 2;
      // Uzaktaki serit kivrilabilir: yakinda yanal uzaklik, uzakta serit numarasi belirler
      if (!ayniSerit && w > (a.en + q.en) / 2 + 0.7) return true;
      const on = u - cap,
        arka = -a.boy - (u + cap);
      if (on > 0) {
        if (on < 6 + a.v * 0.7 + Math.max(0, a.v - v) * 2.2) return false;
        bos = Math.min(bos, on + Math.max(0, v - a.v) * 4);
        return true;
      }
      return arka > 4 + v * 0.9 + Math.max(0, v - a.v) * 3;
    };
    for (const [o, q] of this.yan) if (o !== a && !bak(q, o.itik ? 0 : o.v, o.hat === k.h)) return 0;
    for (const e of engeller) if (e.kim !== a && !bak(e, Math.max(0, e.vx * sn + e.vz * c), false)) return 0;
    return bos;
  }
  /** Dingil ortalari: a arka, o on. */
  durus(a: TrafikAraci) {
    const p = { x: 0, y: 0, z: 0 },
      q = { x: 0, y: 0, z: 0 };
    if (a.man) {
      Object.assign(q, { x: a.man.x, z: a.man.z });
      Object.assign(p, { x: q.x + Math.sin(a.man.yon) * a.dingil, z: q.z + Math.cos(a.man.yon) * a.dingil });
    } else {
      this.iz(a, a.s - a.onCikinti, p);
      this.iz(a, a.s - a.onCikinti - a.dingil, q);
    }
    const yon = Math.atan2(p.x - q.x, p.z - q.z),
      u = Math.hypot(p.x - q.x, p.z - q.z) || 1;
    return {
      ax: p.x - ((p.x - q.x) / u) * a.dingil,
      az: p.z - ((p.z - q.z) / u) * a.dingil,
      ay: q.y,
      ox: p.x,
      oz: p.z,
      oy: p.y,
      yon,
      x: p.x - ((p.x - q.x) / u) * (a.dingil - a.arka),
      z: p.z - ((p.z - q.z) / u) * (a.dingil - a.arka),
    };
  }
  private ayrilma(a: Hat, b: Hat): number {
    const k = `${a.kavsak}:${a.no}:${b.no}`;
    let v = this.ayrim.get(k);
    if (v === undefined) {
      const p = { x: 0, y: 0, z: 0 },
        q = { x: 0, y: 0, z: 0 };
      for (v = 0; v < Math.min(a.boy, b.boy); v += 0.5) {
        a.yer(v, p);
        b.yer(v, q);
        if (Math.hypot(p.x - q.x, p.z - q.z) > 2.6) break;
      }
      this.ayrim.set(k, v);
    }
    return v;
  }
  private onculer(a: TrafikAraci, menzil: number): [bosluk: number, hiz: number, oncu?: TrafikAraci] {
    let u = -a.s,
      en = Infinity,
      hiz = 0,
      kim: TrafikAraci | undefined;
    const hatlar = [a.hat, ...a.rota];
    for (let i = 0; i < hatlar.length && u < menzil; i++) {
      const h = hatlar[i];
      for (const q of this.isgal.get(h) ?? [])
        if (q.a !== a && !(a.siren && q.a.yolver && q.a.v < 0.5) && (i || q.son > a.s || (q.son === a.s && q.a.id > a.id))) {
          const g = u + q.bas;
          if (g < en) {
            en = g;
            hiz = q.a.v;
            kim = q.a;
          }
        }
      if (h.tur === "donus")
        for (const [o, l] of this.isgal)
          if (
            o !== h &&
            o.tur === "donus" &&
            o.kavsak === h.kavsak &&
            this.ag.k[h.kavsak].b[o.no][0] === this.ag.k[h.kavsak].b[h.no][0]
          ) {
            const m = this.ayrilma(h, o);
            for (const q of l)
              if (q.a !== a && q.bas < m + 0.5 && (i || q.son > a.s)) {
                const g = u + q.bas;
                if (g < en) {
                  en = g;
                  hiz = q.a.v;
                  kim = q.a;
                }
              }
          }
      u += h.boy;
    }
    return [en, hiz, kim];
  }
  private kavsagaYakin(o: TrafikAraci, k: number) {
    return o.hat.tur === "serit" && this.ag.s[o.hat.no].u === k && o.hat.boy - o.s < 45;
  }
  /** Seridin sonuna kalan yol; gectiyse eksi. */
  private kala(a: TrafikAraci, h: Hat): number {
    if (a.hat === h) return h.boy - a.s;
    if (a.gecmis.includes(h)) return -1;
    let u = a.hat.boy - a.s;
    for (const q of a.rota) {
      u += q.boy;
      if (q === h) return u;
    }
    return 1e6;
  }
  /** Cikistaki serit aracin sigmayacagi kadar kisaysa sonraki kavsagin izni de birlikte alinir. */
  private zincirleme(a: TrafikAraci, l: Hat[], g: number, e: Engel[]): boolean {
    const z: Hat[] = [];
    for (let i = 0; i + 2 < l.length; i += 2) {
      if (!this.izin(a, l[i], l[i + 1], l[i + 2], g, e, !i)) return false;
      if (i) z.push(l[i]);
      if (this.ag.s[l[i + 2].no].dur / 10 > a.boy + 1 || i > 8) break;
      g += l[i + 1].boy + l[i + 2].boy;
    }
    a.zincir = z;
    return true;
  }
  /** Kavsaga girme izni: isik, carpisan donusler, cikista yer ve oncelik. */
  private izin(a: TrafikAraci, serit: Hat, d: Hat, cik: Hat, bosluk: number, engeller: Engel[], ilk = true): boolean {
    const kv = this.ag.k[d.kavsak],
      K = this.kavsak[d.kavsak],
      r = a.siren || a.acele ? undefined : this.isik(serit.no);
    if (r === "kirmizi" || r === "hazir") return false;
    if (r === "sari" && bosluk > (a.v * a.v) / 5.5) return false;
    for (const [o, n] of K.icinde) if (o !== a && kv.x[d.no].includes(n)) return false;
    // Cikista yer yoksa kavsagi kapatmaz
    let yer = cik.boy + (cik.boy < a.boy + 4 ? 30 : 0);
    for (const q of this.isgal.get(cik) ?? [])
      if (q.a !== a && !(a.siren && q.a.yolver)) yer = Math.min(yer, q.bas + (q.a.v > 2.5 && cik.boy - q.a.s > 20 ? 12 : 0));
    for (const [o, n] of K.icinde)
      if (
        o !== a &&
        kv.b[n][1] === cik.no &&
        o.hat !== cik &&
        (kv.b[n][0] !== serit.no || this.kala(o, serit) < this.kala(a, serit))
      )
        yer -= o.boy + 2.5;
    if (yer < a.boy + 2.5) return false;
    if (engeller.length) {
      const p = this.gor;
      for (let s = 0; s <= d.boy; s += 1.2) {
        d.yer(s, p);
        if (
          engeller.some(
            (e) =>
              !(e.cekildi && a.siren) &&
              Math.abs(e.y - p.y) < KAT &&
              Math.hypot(e.vx, e.vz) < 2 &&
              icte(e, p.x, p.z, a.en / 2 + 0.35),
          )
        )
          return false;
      }
    }
    // Ayni cikisi cok daha uzun bekleyen once girer
    if (ilk && !a.siren && !a.acele)
      for (const o of this.liste)
        if (
          o !== a &&
          !o.rezerve &&
          o.bekle > 18 &&
          o.bekle < 50 &&
          o.bekle > a.bekle + 6 &&
          o.hat !== serit &&
          o.hat.tur === "serit" &&
          this.ag.s[o.hat.no].u === d.kavsak &&
          (o.rota[1] === cik || (!r && o.rota[0] && kv.x[d.no].includes(o.rota[0].no))) &&
          o.hat.boy - o.s < 9 &&
          !/kirmizi|hazir/.test(this.isik(o.hat.no) ?? "")
        )
          return false;
    if (a.siren) return true;
    // Sirenli yaklasirken kavsaga girilmez
    if (this.liste.some((o) => o.siren && o.hat !== serit && this.kavsagaYakin(o, d.kavsak))) return false;
    if (r || a.bekle > 7) return true;
    const [s0, , don] = kv.b[d.no],
      S = this.ag.s[s0],
      yon = serit.yon(serit.boy);
    for (const o of this.liste) {
      if (o === a || o.hat.tur !== "serit" || this.ag.s[o.hat.no].u !== d.kavsak || o.hat === serit || o.rezerve) continue;
      const c = o.rota[0];
      if (!c || !kv.x[d.no].includes(c.no)) continue;
      const u = this.ag.s[o.hat.no].dur / 10 - o.s;
      if (o.v < 1 ? u > 4 || o.bekle < a.bekle : u / o.v > 3.6) continue;
      const O = this.ag.s[o.hat.no];
      let ust = O.s - S.s;
      if (!ust) {
        const f = Math.sin(o.hat.yon(o.hat.boy) - yon);
        ust = Math.abs(f) < 0.5 ? (Math.abs(don) > 40 && don > 0 && Math.abs(kv.b[c.no][2]) < 40 ? -1 : 0) : f > 0 ? -1 : 1;
      }
      if (ust < 0) return false;
    }
    return true;
  }
  private yan = new Map<TrafikAraci, ReturnType<Trafik["kutu"]>>();
  adim(dt: number, m: { x: number; z: number }, engeller: Engel[], yayalar: YolYayasi[]) {
    this.zaman += dt;
    for (let i = this.liste.length - 1; i >= 0; i--) {
      const a = this.liste[i];
      if (a.tut || a.man) continue;
      this.iz(a, a.s, this.gor);
      if (
        Math.hypot(this.gor.x - m.x, this.gor.z - m.z) > SIL ||
        this.liste.length > this.sayi + 4 ||
        (a.bekle > 50 && !a.itik && Math.hypot(this.gor.x - m.x, this.gor.z - m.z) > 45 && this.gizli(this.gor.x, this.gor.z, 0))
      )
        this.sil(i);
    }
    this.doldurma -= dt;
    if (this.liste.length < this.sayi && this.doldurma <= 0) {
      this.doldur(m, this.zaman <= dt * 1.5);
      this.doldurma = 0.25;
    }
    this.isgal.clear();
    const kay = (h: Hat, a: TrafikAraci, bas: number, son: number) => {
      const v = this.isgal.get(h);
      if (v) v.push({ a, bas, son });
      else this.isgal.set(h, [{ a, bas, son }]);
    };
    for (const a of this.liste) {
      // Yoldan itilen arac artik seridinde degil: duran engel sayilir
      if (a.itik || a.man) continue;
      kay(a.hat, a, a.s - a.boy - (a.arkaPay ?? 0), a.s);
      let k = a.boy - a.s;
      for (let i = 0; k > 0 && i < a.gecmis.length; i++) {
        const h = a.gecmis[i];
        kay(h, a, h.boy - k, h.boy + 1e3);
        k -= h.boy;
      }
    }
    this.mesgul.clear();
    for (const y of yayalar)
      this.ag.c.forEach((c, i) => {
        const x = c.p[0] / 100 - y.x,
          z = c.p[1] / 100 - y.z;
        if (x * x + z * z < 81 && c.l.length) {
          const h = this.serit[c.l[0][0]],
            f = h.yon(c.l[0][1] / 10),
            b = Math.abs(x * Math.sin(f) + z * Math.cos(f));
          if (
            b < 2.4 &&
            Math.abs(h.yer(c.l[0][1] / 10, this.gor).y - (y.y ?? 0)) < KAT &&
            (y.yolda || (y.bekliyor && this.yayaIsigi(i) !== false))
          )
            this.mesgul.add(i);
        }
      });
    // Asfalttaki yaya ve yoldan itilmis arac da engeldir
    const tum = [...engeller, ...this.ekEngel];
    for (const y of yayalar) if (y.yolda) tum.push({ x: y.x, z: y.z, y: y.y ?? 0, yon: 0, boy: 0.3, en: 0.6, vx: 0, vz: 0 });
    this.yan.clear();
    for (const a of this.liste) {
      const k = this.kutu(a);
      this.yan.set(a, k);
      if (a.itik) tum.push({ ...k, vx: 0, vz: 0, sabit: a.bekle > 4 });
      else if (a.man) {
        // Geri gelen aracin arkasi da bos birakilir
        const g = a.arkaPay ?? 0;
        tum.push({
          ...k,
          x: k.x - (Math.sin(k.yon) * g) / 2,
          z: k.z - (Math.cos(k.yon) * g) / 2,
          boy: k.boy + g,
          vx: 0,
          vz: 0,
          kim: a,
        });
      }
      // Karsi seride tasan siren herkesin onundedir
      else if (a.siren && Math.abs(a.yana) > 0.3)
        tum.push({ ...k, vx: Math.sin(k.yon) * a.v, vz: Math.cos(k.yon) * a.v, kim: a });
      else if (a.yolver && a.v < 0.5) tum.push({ ...k, vx: 0, vz: 0, kim: a, cekildi: true });
      // Yandan gecen arac karsidakine de engeldir
      else if (Math.abs(a.yana) > 0.5) tum.push({ ...k, vx: Math.sin(k.yon) * a.v, vz: Math.cos(k.yon) * a.v, kim: a });
    }
    for (const a of this.liste) if (!a.itik && !a.man) this.surucu(a, dt, tum);
    for (const a of this.liste)
      if (a.man) a.bekle = 0;
      else if (!a.itik) this.ilerle(a, dt);
      else a.bekle += dt;
  }
  /** Yagmurda ve siste yavaslarlar. */ hizCarpani = 1;
  /** Okul onunde, giris ve cikis saatinde yavas gidilir. */ okul = false;
  /** Yolun gidis yonundeki egimi; arazisi olmayan sinamada 0. */ egim: (x: number, z: number, yon: number) => number = () => 0;
  /** Agir tasit %6'dan dik yolda yavaslar: cikista guc yetmez, iniste fren yorulur. */
  private yokusCarpani(a: TrafikAraci) {
    if (a.ad !== "otobus" && a.ad !== "kamyonet") return 1;
    const p = a.hat.yer(a.s, this.gor),
      e = Math.abs(this.egim(p.x, p.z, a.hat.yon(a.s)));
    return e > 0.06 ? Math.max(0.5, 0.9 - (e - 0.06) * 3) : 1;
  }
  private surucu(a: TrafikAraci, dt: number, engeller: Engel[]) {
    this.uzat(a);
    this.seritDegis(a, dt, engeller);
    const menzil = 14 + (a.v * a.v) / 3 + a.v * 1.5;
    let v0 =
        Math.min(a.hat.hiz(a.s) * (a.hat.tur === "donus" ? 1 : a.istek), a.ad === "otobus" ? 11.5 : a.siren ? 18 : 14) *
        (a.siren ? 1 : this.hizCarpani * (this.okul ? 0.75 : 1)) *
        this.yokusCarpani(a),
      u = a.hat.boy - a.s;
    for (const h of a.rota) {
      if (u > menzil + 20) break;
      v0 = Math.min(v0, Math.sqrt(h.vs[0] ** 2 + 2 * FREN * Math.max(0, u)));
      u += h.boy;
    }
    let [bosluk, hiz, oncu] = this.onculer(a, menzil + 10);
    a.engel = 0;
    const dur = (g: number, v = 0) => {
      if (g < bosluk) {
        bosluk = g;
        hiz = v;
        oncu = undefined;
        return true;
      }
      return false;
    };
    // Isik ve kavsak: izin alinana kadar cizgide sanal bir arac
    let taban = -a.s;
    const hatlar = [a.hat, ...a.rota];
    for (let i = 0; i < hatlar.length && taban < menzil; i++) {
      const h = hatlar[i];
      if (h.tur === "serit") {
        const S = this.ag.s[h.no],
          g = taban + S.dur / 10;
        // Once durak: kavsak icin beklerken donguden cikilir
        if (S.d && (a.ad === "otobus" || a.ad === "minibus") && i === 0)
          for (const s of S.d) {
            const q = s / 10 - a.s;
            if (a.durakta !== s && q > -1 && q < menzil) {
              if (q < 1.4 && a.v < 0.3) {
                a.durak += dt;
                if (a.durak > (a.ad === "otobus" ? 9 : 5) && !(a.binen && a.durak < 24)) {
                  a.durakta = s;
                  a.durak = 0;
                }
              }
              dur(Math.max(0.1, q) + S0 - 0.6);
            }
          }
        for (const [s, c] of this.gecitler.get(h.no) ?? []) {
          const q = taban + s - 2.4;
          if (q > -0.5 && this.mesgul.has(c) && (q > (a.v * a.v) / 9 || a.v < 1)) dur(q + S0 - 0.3);
        }
        if (i + 2 < hatlar.length && !(i === 0 && a.rezerve) && !a.zincir.includes(h) && g > -0.8) {
          const d = hatlar[i + 1];
          if (
            i === 0 &&
            a.cekil <= 0 &&
            !(oncu?.hat === h && !oncu.rezerve && oncu.s > a.s) &&
            g < (a.v * a.v) / (2 * 1.7) + 5 &&
            this.zincirleme(a, hatlar, Math.max(0, g), engeller)
          ) {
            a.rezerve = true;
            this.kavsak[d.kavsak].icinde.set(a, d.no);
            for (const h of a.zincir) {
              const n = hatlar[hatlar.indexOf(h) + 1];
              this.kavsak[n.kavsak].icinde.set(a, n.no);
            }
          } else {
            dur(g + S0 - 0.3);
            break;
          }
        }
      }
      taban += h.boy;
    }
    if (a.dur) {
      const q = this.yere(a, a.dur.serit, a.dur.s);
      if (q < -1.5 || q === Infinity) a.dur = undefined;
      else if (q < menzil) {
        if (q < 1.6 && a.v < 0.3) a.dur.vardi += dt;
        dur(Math.max(0.1, q) + S0 - 0.6);
      }
    }
    if (a.yolver) {
      a.yolver = Math.max(0, a.yolver - dt);
      if (a.yolver <= 0) {
        a.yolver = undefined;
        a.yanaU = a.yol;
      } else if (a.hat.tur === "serit" && a.s > 4) {
        // Kayma bitene kadar yavasca yurur, sonra durur
        v0 = Math.min(v0, 3.2);
        a.yanaU = a.yol + 3;
        if (!a.yanaH || Math.abs(a.yana - a.yanaH) < 0.06) dur(S0 * 0.55 + (a.v * a.v) / 5);
      }
    }
    if (a.acele) {
      a.acele = Math.max(0, a.acele - dt) || undefined;
      v0 *= 1.25;
    }
    if (a.dar) {
      a.dar = Math.max(0, a.dar - dt) || undefined;
      v0 = Math.min(v0, 2.8);
    }
    // Oyuncu ve duran engeller: gidecegi yol boyunca bakar
    {
      // Yan yana birlesen yollar: onde olan gecer
      const k = this.yan.get(a)!,
        sn = Math.sin(k.yon),
        cs = Math.cos(k.yon);
      for (const [o, q] of this.yan) {
        if (o === a || o === oncu || o.itik || Math.abs(q.y - k.y) > 2.5) continue;
        const dx = q.x - k.x,
          dz = q.z - k.z;
        if (dx * dx + dz * dz > 625 || Math.cos(q.yon - k.yon) < 0.5) continue;
        const on = dx * sn + dz * cs + (o.boy - a.boy) / 2;
        if (on < 0 || (on < 0.3 && o.id > a.id)) continue;
        const e: Engel = { ...q, vx: 0, vz: 0 },
          p = this.gor;
        let i = 0,
          h = a.hat,
          s = a.s;
        for (let g = 0; g < Math.min(24, bosluk); g += 0.8) {
          h.yer(s, p);
          if (a.yanaH || a.yana) kaydirNokta(p, h.yon(s), this.ileriYana(a, g));
          if (icte(e, p.x, p.z, a.en / 2 + 0.22)) {
            dur(g, o.v);
            break;
          }
          s += 0.8;
          while (s > h.boy && a.rota[i]) {
            s -= h.boy;
            h = a.rota[i++];
          }
        }
      }
    }
    if (engeller.length) {
      const p = this.gor;
      for (const e of engeller) {
        if (e.kim === a || (e.cekildi && !a.siren)) continue;
        this.iz(a, a.s, p);
        if (Math.hypot(e.x - p.x, e.z - p.z) > menzil + 12 || Math.abs(e.y - p.y) > KAT) continue;
        let i = 0,
          h = a.hat,
          s = a.s;
        for (let g = 0; g < Math.min(menzil, bosluk); g += 0.8) {
          h.yer(s, p);
          if (a.yanaH || a.yana) kaydirNokta(p, h.yon(s), this.ileriYana(a, g));
          if (icte(e, p.x, p.z, a.en / 2 + 0.28)) {
            const f = h.yon(s),
              v = e.vx * Math.sin(f) + e.vz * Math.cos(f);
            // Uzun suredir duran engelin arkasinda donus payi birakir
            if (dur(e.sabit ? Math.max(0, g - 2.5) : g, Math.max(0, v))) a.engel = 1;
            if ((e.sabit || (e.cekildi && a.siren)) && g < 24 && !a.yanaH && Math.abs(a.yana) < 0.05 && a.yanaDene <= 0) {
              a.yanaDene = 0.5;
              this.yanindanGec(a, e, g, engeller);
            }
            break;
          }
          s += 0.8;
          while (s > h.boy && a.rota[i]) {
            s -= h.boy;
            h = a.rota[i++];
          }
        }
        // Uzun arac donerken arkasi ice keser: govde degecekse durur
        if (
          bosluk > 0.6 &&
          a.v < 9 &&
          (a.siren || a.hat.tur === "donus") &&
          Math.hypot(e.x - this.gor.x, e.z - this.gor.z) < 40
        ) {
          const s0 = a.s;
          a.s += 0.7 + a.v * 0.35;
          const k = this.kutu(a);
          a.s = s0;
          if (carpar(k, e, 0.12) && dur(0.5)) a.engel = 1;
        }
      }
    }
    if (a.kaza > 0) {
      a.kaza -= dt;
      dur(S0 * 0.5);
    }
    // Yana kayarken yavas gider
    if ((a.yanaH || a.yana) && !a.degis) v0 = Math.min(v0, a.yanaE > 1 ? 1.4 : a.yanaE > 0.5 ? 2.6 : a.siren ? 8 : 5);
    a.yanaDene -= dt;
    const b = 2,
      dv = a.v - hiz,
      g = Math.max(0.05, bosluk - 0),
      yildiz = S0 + Math.max(0, a.v * T + (a.v * dv) / (2 * Math.sqrt(IVME[a.ad] * b))),
      serbest = a.v <= v0 ? IVME[a.ad] * (1 - (a.v / Math.max(0.1, v0)) ** 4) : -Math.min(3.4, (a.v - v0) * 2.2);
    a.a = bosluk === Infinity ? serbest : Math.min(serbest, IVME[a.ad] * (1 - (yildiz / g) ** 2));
    if (bosluk < S0 && a.v < 0.6 && hiz < 0.3) a.a = Math.min(a.a, -a.v / dt);
    a.a = Math.max(-8, a.a);
    // Iznini almis ama yandaki arac yuzunden giremiyorsa izni birakir: karsilikli bekleyis cozulur
    a.cekil -= dt;
    a.izinli = a.rezerve && a.v < 0.1 ? a.izinli + dt : 0;
    if (a.izinli > 3 && a.hat.tur === "serit") {
      a.rezerve = false;
      a.cekil = 3 + this.r() * 3;
      for (const h of [a.rota[0], ...a.zincir.map((q) => a.rota[a.rota.indexOf(q) + 1])])
        if (h) this.kavsak[h.kavsak].icinde.delete(a);
      a.zincir = [];
      for (const h of a.gecmis) if (h.tur === "donus" && this.iceride(a, h)) this.kavsak[h.kavsak].icinde.set(a, h.no);
    }
    a.bekle = a.v < 0.4 ? a.bekle + dt : 0;
    if (a.engel && a.bekle > 3.5 && a.korna <= 0) a.korna = 5 + this.r() * 7;
    else a.korna -= dt;
  }
  /** Arac bu kavsagin icinde ya da oraya girme izni elinde mi. */
  private izinliMi(a: TrafikAraci, k: number): boolean {
    if (a.hat.tur === "donus" && a.hat.kavsak === k) return true;
    return a.rota.some(
      (h, i) => h.tur === "donus" && h.kavsak === k && ((a.rezerve && !i) || (i > 0 && a.zincir.includes(a.rota[i - 1]))),
    );
  }
  private ilerle(a: TrafikAraci, dt: number) {
    a.v = Math.max(0, a.v + a.a * dt);
    if (a.v < 0.02 && a.a <= 0) a.v = 0;
    if (!a.engel || a.yanaH || a.v > 0.1) a.geri = 0;
    const gk = Math.min(a.geri, 0.7 * dt),
      d = gk > 0 ? -gk : a.v * dt;
    a.geri -= gk;
    a.s += d;
    a.yol += d;
    if (a.yanaH || a.yana || a.yanaIz.length) {
      if (a.yanaH && a.yol >= a.yanaU) a.yanaH = 0;
      const k = d * (a.yanaE || 0.3);
      a.yana += Math.max(-k, Math.min(k, a.yanaH - a.yana));
      if (Math.abs(a.yana) < 1e-4) a.yana = a.degis = 0;
      if (d) a.yanaIz.push([a.yol, a.yana]);
      while (a.yanaIz.length > 2 && a.yanaIz[1][0] < a.yol - a.boy - 2) a.yanaIz.shift();
      if (!a.yana && !a.yanaH && a.yanaIz.every((q) => !q[1])) a.yanaIz = [];
    }
    a.teker = (a.teker + d / TASITLAR[a.ad].ayar.tekerler[0].r) % (Math.PI * 2);
    while (a.s >= a.hat.boy && a.rota.length) {
      const h = a.hat;
      a.s -= h.boy;
      a.gecmis.unshift(h);
      a.hat = a.rota.shift()!;
      if (a.gecmis.length > 5) a.gecmis.pop();
      if (a.hat.tur === "serit") {
        a.rezerve = a.zincir[0] === a.hat;
        if (a.rezerve) a.zincir.shift();
        a.durakta = -1;
        a.durak = 0;
      }
    }
    for (const [i, h] of a.gecmis.entries())
      if (h.tur === "donus") {
        let k = a.s;
        for (let j = 0; j < i; j++) k += a.gecmis[j].boy;
        // Donup ayni kavsaga yeniden girecek aracin yeni izni, eski gecisiyle silinmez
        if (k > a.boy + 0.4 && !this.izinliMi(a, h.kavsak)) this.kavsak[h.kavsak].icinde.delete(a);
      }
    const h = a.s - a.onCikinti,
      y0 = this.yonu(a, h),
      y1 = this.yonu(a, h - a.dingil);
    a.direksiyon +=
      (Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(y0 - y1), Math.cos(y0 - y1)))) - a.direksiyon) * Math.min(1, dt * 8);
    const n = a.hat.tur === "donus" ? a.hat : a.hat.boy - a.s < 32 ? a.rota[0] : undefined;
    a.sinyal =
      a.kaza > 0
        ? 3
        : a.degis
          ? a.degis > 0
            ? 1
            : 2
          : a.durak > 0 || a.yolver || (a.dur?.isaret && this.yere(a, a.dur.serit, a.dur.s) < 30)
            ? 2
            : n && n.tur === "donus"
              ? ((q) => (q > 28 ? 1 : q < -28 ? 2 : 0))(this.ag.k[n.kavsak].b[n.no][2])
              : 0;
  }
  /** Aracin onunden seritteki yere kalan yol, m; rotasinda degilse Infinity. */
  yere(a: TrafikAraci, serit: number, s: number): number {
    if (a.hat.tur === "serit" && a.hat.no === serit) return s - a.s;
    let u = a.hat.boy - a.s;
    for (const h of a.rota) {
      if (h.tur === "serit" && h.no === serit) return u + s;
      u += h.boy;
    }
    return Infinity;
  }
  /** Arac seridin bu yerinde rahatca durabilir mi: yaklasmaya yer var, gecit ve kavsak uzak. */
  durulur(a: TrafikAraci, serit: number, s: number, enCok = 75): boolean {
    const q = this.yere(a, serit, s),
      S = this.ag.s[serit];
    return (
      q > 7 + (a.v * a.v) / 3.2 &&
      q < enCok &&
      s > a.boy + 2 &&
      s < S.dur / 10 - 5 &&
      !(this.gecitler.get(serit) ?? []).some(([u]) => s > u - 3.5 && s - a.boy < u + 2)
    );
  }
  /** Manevraya girmeden once bos yer: seritteki araclar ve ek engeller disinda kutulari verir. */
  kutular() {
    return this.yan;
  }
  /** Kuyrugu hala bu donuste mi. */
  private iceride(a: TrafikAraci, h: Hat) {
    let k = a.s;
    for (const q of a.gecmis) {
      if (q === h) return k <= a.boy + 0.4;
      k += q.boy;
    }
    return false;
  }
  private yonu(a: TrafikAraci, s: number) {
    let h = a.hat;
    for (let i = 0; s < 0 && i < a.gecmis.length; i++) {
      h = a.gecmis[i];
      s += h.boy;
    }
    return h.yon(Math.max(0, s));
  }
  sil(i: number) {
    const a = this.liste[i];
    for (const h of [a.hat, ...a.gecmis, ...a.rota]) if (h.tur === "donus") this.kavsak[h.kavsak].icinde.delete(a);
    this.liste.splice(i, 1);
  }
}
