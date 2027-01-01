// Yaya agi ve yuruyus: goruntuden bagimsiz, iki boyutlu.
import * as THREE from "three";
import { PARCA, type Parca } from "../../ortak/bicim";
import { boy, kenar } from "../dunya/serit";
import { icinde, uzaklik, type Nokta } from "../../ortak/geo";
import type { Arac } from "../fizik/arac";

export type YayaTuru = "yetiskin" | "yasli" | "cocuk";
export interface AracDurumu {
  x: number;
  z: number;
  /** Kopru ustundeki arac alttaki yayayi ilgilendirmez. */ y?: number;
  yon: number;
  hiz: [number, number];
  boy: number;
  en: number;
  /** Yola savrulmus cansiz esya: icinden gecilmez ama gecitte beklenmez. */ esya?: boolean;
}
interface Dugum {
  x: number;
  z: number;
  k: number[];
}
interface Gecit {
  p: Nokta;
  a: number;
  g: number;
  uc: [number, number];
}
/** Yolun kiyisinda ugranan yer: girilip cikilan bir kapi ya da beklenen bir durak. */
export interface UgrakYeri {
  tur: "kapi" | "durak";
  /** Onundeki nokta. */ x: number;
  z: number;
  /** Kapinin ici ya da durakta durulan yer. */ ix: number;
  iz: number;
  /** Durakta bakilan yon. */ yon: number;
}
export interface Ugrak extends UgrakYeri {
  /** Yol dugumu. */ n: number;
}
export interface YayaAgi {
  dugum: Dugum[];
  gecit: Gecit[];
  ugrak?: Ugrak[];
  asfaltta(x: number, z: number): boolean;
  dolu(x: number, z: number, r: number): boolean;
  /** Metre basina yukselme (dogu, guney); verilmezse duz. */ egim?(x: number, z: number): [number, number];
}
/** Yurume hizinin yokustaki payi: cikista adim kisalir, iniste yarisi kadar. */
export const egimHizi = (egim: number) => Math.max(0.5, 1 - (egim > 0 ? 2 : -1) * egim);
/** Ayni katta mi: kopru ustu ile alti ayridir. */
const ayniKat = (a?: number, b?: number) => Math.abs((a ?? 0) - (b ?? 0)) < 2;
export interface Yaya {
  x: number;
  z: number;
  /** Zemin kotu. */ y?: number;
  /** Kalabalik azken uyuyan: haritada yoktur. */ uyku?: boolean;
  yon: number;
  hiz: number;
  dogal: number;
  tur: YayaTuru;
  hal: "yuru" | "bekle" | "dur" | "kac" | "dustu";
  /** 0..1; herkes yuruyusun baska aninda baslar */ faz: number;
  /** olculen hiz, m/s */ gercek: number;
  son: number;
  hedef: number;
  yan: number;
  sure: number;
  takili: number;
  /** Duran engelin cevresinden dolasirken tuttugu yan ve kalan sure. */ yanYon: number;
  yanSure: number;
  /** Kaldirim tamamen kapali: engelin cevresinden yola inerek gecer. */ yanYol: boolean;
  yanDon: number;
  /** Gecit basinda karsiya gecmek istiyor. */ bekliyor?: boolean;
  /** Yan yana yurudugu kisinin sirasi: onu izler. */ lider?: number;
  /** Kendisini izleyenin sirasi. */ es?: number;
  /** Girdigi kapi ya da bekledigi durak ve hangi adiminda oldugu. */ ugrak?: Ugrak;
  asama?: 0 | 1 | 2 | 3 | 4;
  /** Binanin icinde: gorunmez. */ iceride?: boolean;
}

/** Cizgi uzerinde esit aralikli noktalar; uclar korunur. */
function arala(p: Nokta[], m: number): Nokta[] {
  const L = boy(p),
    n = Math.max(1, Math.round(L / m)),
    r: Nokta[] = [];
  let i = 1,
    g = 0;
  for (let k = 0; k <= n; k++) {
    const t = (L * k) / n;
    while (i < p.length - 1 && g + uzaklik(p[i - 1], p[i]) < t) g += uzaklik(p[i - 1], p[i++]);
    const u = Math.min(1, (t - g) / (uzaklik(p[i - 1], p[i]) || 1));
    r.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]);
  }
  return r;
}
/** Yuruyus cizgisi bordurun 1,2 m icinden gecer; gecitler karsi kaldirima baglar. */
export function yayaAgi(
  parcalar: (Parca & { ad: string })[],
  y: Pick<YayaAgi, "asfaltta" | "dolu">,
  yerler: UgrakYeri[] = [],
): YayaAgi {
  const d: Dugum[] = [],
    izgara = new Map<string, number[]>(),
    an = (x: number, z: number) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`;
  const uygun = (x: number, z: number, r = 0.35) => !y.asfaltta(x, z) && !y.dolu(x, z, r),
    acik = (a: { x: number; z: number }, b: { x: number; z: number }) => {
      const L = Math.hypot(b.x - a.x, b.z - a.z),
        n = Math.ceil(L / 0.4);
      for (let i = 1; i < n; i++) if (!uygun(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.3)) return false;
      return true;
    };
  const ekle = (x: number, z: number) => {
    const i = d.push({ x, z, k: [] }) - 1,
      k = an(x, z),
      l = izgara.get(k);
    if (l) l.push(i);
    else izgara.set(k, [i]);
    return i;
  };
  const bagla = (a: number, b: number) => {
    if (a !== b && !d[a].k.includes(b)) {
      d[a].k.push(b);
      d[b].k.push(a);
    }
  };
  const cevre = (x: number, z: number, r: number) => {
    const l: [number, number][] = [];
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++)
        for (const i of izgara.get(an(x + u * 6, z + v * 6)) ?? []) {
          const m = Math.hypot(d[i].x - x, d[i].z - z);
          if (m <= r) l.push([m, i]);
        }
    return l.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  };
  for (const p of parcalar) {
    const [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA);
    for (const c of p.k ?? []) {
      const h: Nokta[] = [];
      for (let i = 0; i < c.length; i += 3) h.push([X + c[i] / 100, Z + c[i + 1] / 100]);
      if (h.length < 2 || boy(h) < 3) continue;
      const kapali = h.length > 2 && uzaklik(h[0], h.at(-1)!) < 0.02,
        o = arala(h, 2),
        [sol] = kenar(o, 2, kapali ? o.at(-2) : undefined, kapali ? o[1] : undefined);
      let once = -1,
        ilk = -1,
        sonI = 0;
      o.forEach((a, i) => {
        const nx = a[0] - sol[i][0],
          nz = a[1] - sol[i][1],
          l = Math.hypot(nx, nz) || 1;
        let no = -1,
          yedek = -1;
        // Agac veya direk araya girerse icerden ya da disardan dolasir
        for (const u of [1.2, 0.8, 1.7, 2.3]) {
          const x = a[0] + (nx / l) * u,
            z = a[1] + (nz / l) * u;
          if (!uygun(x, z)) continue;
          const v = cevre(x, z, 0.7)[0];
          if (once < 0 || v === once || (uzaklik([d[once].x, d[once].z], [x, z]) < 6.6 && acik(d[once], { x, z }))) {
            no = v ?? ekle(x, z);
            break;
          }
          yedek = yedek < 0 ? u : yedek;
        }
        if (no < 0) {
          if (yedek < 0 || i - sonI < 3) return;
          no = ekle(a[0] + (nx / l) * yedek, a[1] + (nz / l) * yedek);
          once = -1;
        }
        if (ilk < 0) ilk = no;
        if (once >= 0 && acik(d[once], d[no])) bagla(once, no);
        once = no;
        sonI = i;
      });
      if (kapali && once >= 0 && ilk >= 0 && uzaklik([d[once].x, d[once].z], [d[ilk].x, d[ilk].z]) < 4.5 && acik(d[once], d[ilk]))
        bagla(once, ilk);
    }
  }
  // Bosta kalan uclar komsuya baglanir
  d.forEach((q, i) => {
    if (q.k.length < 2)
      for (const j of cevre(q.x, q.z, 5.5))
        if (j !== i && !q.k.includes(j) && !q.k.some((k) => d[k].k.includes(j)) && acik(q, d[j])) {
          bagla(i, j);
          break;
        }
  });
  const gecit: Gecit[] = [];
  for (const p of parcalar)
    for (const c of p.c ?? []) {
      const m: Nokta = [c.p[0] / 100, c.p[1] / 100],
        g = c.g / 100,
        s = Math.sin(c.a),
        k = Math.cos(c.a),
        uc = [-1, 1].map((yn) => {
          for (const u of [1.1, 0.7, 1.6]) {
            const o = yn * (g / 2 + u),
              x = m[0] - s * o,
              z = m[1] + k * o;
            if (!uygun(x, z, 0.25)) continue;
            const kom = cevre(x, z, 5)
              .filter((j) => acik({ x, z }, d[j]))
              .slice(0, 3);
            if (!kom.length) continue;
            const n = ekle(x, z);
            kom.forEach((j) => bagla(n, j));
            return n;
          }
          return -1;
        });
      if (uc[0] < 0 || uc[1] < 0) continue;
      bagla(uc[0], uc[1]);
      gecit.push({ p: m, a: c.a, g, uc: [uc[0], uc[1]] });
    }
  const uclar = new Set(gecit.flatMap((g) => g.uc)),
    ugrak = yerler.flatMap((q): Ugrak[] => {
      if (!uygun(q.x, q.z, 0.25)) return [];
      const n = cevre(q.x, q.z, 6).find((j) => !uclar.has(j) && d[j].k.length && acik(q, d[j]));
      return n === undefined ? [] : [{ ...q, n }];
    });
  return { dugum: d, gecit, ugrak, ...y };
}

const aci = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  ARA = 0.56,
  UZAK = 95,
  KACIS = 3.1,
  /** Arac cok yakinken sicrayip cekilme hizi. */ SICRAMA = 4.6;
/** Nokta aracin (paylı) dikdortgeni icinde mi; disina en yakin itme. */
function itme(a: AracDurumu, x: number, z: number, pay: number): Nokta | null {
  const c = Math.cos(a.yon),
    s = Math.sin(a.yon),
    dx = x - a.x,
    dz = z - a.z,
    u = dx * s + dz * c,
    w = dx * c - dz * s,
    U = a.boy / 2 + pay - Math.abs(u),
    W = a.en / 2 + pay - Math.abs(w);
  if (U <= 0 || W <= 0) return null;
  if (W < U) {
    const t = W * (Math.sign(w) || 1);
    return [c * t, -s * t];
  }
  const t = U * (Math.sign(u) || 1);
  return [s * t, c * t];
}

/** Parcalar geldikce buyuyen, gittikce kuculen yuruyus agi. Dugum numaralari parca basina sabit araliktadir. */
export class CanliAg implements YayaAgi {
  readonly dugum: Dugum[] = [];
  gecit: Gecit[] = [];
  ugrak: Ugrak[] = [];
  surum = 0;
  private p = new Map<string, { bas: number; n: number; gecit: Gecit[]; ugrak: Ugrak[] }>();
  constructor(
    private sira: Map<string, number>,
    readonly asfaltta: YayaAgi["asfaltta"],
    readonly dolu: YayaAgi["dolu"],
    readonly egim?: YayaAgi["egim"],
  ) {}
  ekle(ad: string, a: Pick<YayaAgi, "dugum" | "gecit" | "ugrak">) {
    const bas = this.sira.get(ad)! * 20000,
      [u, v] = ad.split("_").map(Number),
      sinir = (d: Dugum) =>
        Math.min(
          Math.abs(d.x - u * PARCA),
          Math.abs(d.x - (u + 1) * PARCA),
          Math.abs(d.z - v * PARCA),
          Math.abs(d.z - (v + 1) * PARCA),
        ) < 3.4,
      komsu: number[] = [];
    for (const [k, q] of this.p) {
      const [s, t] = k.split("_").map(Number);
      if (Math.abs(s - u) < 2 && Math.abs(t - v) < 2)
        for (let i = q.bas; i < q.bas + q.n; i++) {
          const d = this.dugum[i];
          if (
            d.k.length < 3 &&
            d.x > u * PARCA - 4 &&
            d.x < (u + 1) * PARCA + 4 &&
            d.z > v * PARCA - 4 &&
            d.z < (v + 1) * PARCA + 4
          )
            komsu.push(i);
        }
    }
    a.dugum.forEach((d, i) => {
      this.dugum[bas + i] = { x: d.x, z: d.z, k: d.k.map((k) => k + bas) };
    });
    a.dugum.forEach((d, i) => {
      if (d.k.length > 1 || !sinir(d)) return;
      let e = 4.2,
        no = -1;
      for (const j of komsu) {
        const q = this.dugum[j],
          m = Math.hypot(q.x - d.x, q.z - d.z);
        if (m < e && !this.asfaltta((q.x + d.x) / 2, (q.z + d.z) / 2) && !this.dolu((q.x + d.x) / 2, (q.z + d.z) / 2, 0.3)) {
          e = m;
          no = j;
        }
      }
      if (no >= 0) {
        this.dugum[bas + i].k.push(no);
        this.dugum[no].k.push(bas + i);
      }
    });
    this.p.set(ad, {
      bas,
      n: a.dugum.length,
      gecit: a.gecit.map((g) => ({ ...g, uc: [g.uc[0] + bas, g.uc[1] + bas] })),
      ugrak: (a.ugrak ?? []).map((u) => ({ ...u, n: u.n + bas })),
    });
    this.topla();
    this.surum++;
  }
  /** Engel kalkinca cevresinden dolasan yol dogrulur, orada kopan uclar birlesir. */
  duzelt(x: number, z: number) {
    const D = this.dugum,
      acik = (a: Dugum, b: Dugum) => {
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.4);
        for (let i = 0; i <= n; i++) {
          const u = a.x + ((b.x - a.x) * i) / n,
            v = a.z + ((b.z - a.z) * i) / n;
          if (this.asfaltta(u, v) || this.dolu(u, v, 0.3)) return false;
        }
        return true;
      },
      yakin: number[] = [];
    for (const q of this.p.values())
      for (let i = q.bas; i < q.bas + q.n; i++) if (Math.hypot(D[i].x - x, D[i].z - z) < 5) yakin.push(i);
    for (const i of yakin) {
      if (D[i].k.length > 1) continue;
      const j = yakin.find((j) => j !== i && !D[i].k.includes(j) && !D[i].k.some((k) => D[k].k.includes(j)) && acik(D[i], D[j]));
      if (j === undefined) continue;
      D[i].k.push(j);
      D[j].k.push(i);
    }
    for (let tur = 0; tur < 8; tur++)
      for (const i of yakin) {
        const d = D[i];
        if (d.k.length !== 2) continue;
        const [a, b] = d.k.map((k) => D[k]),
          ux = b.x - a.x,
          uz = b.z - a.z,
          u = Math.hypot(ux, uz);
        if (u < 0.5 || u > 9) continue;
        const w = ((d.x - a.x) * uz - (d.z - a.z) * ux) / u,
          e = ((x - a.x) * uz - (z - a.z) * ux) / u,
          y = { x: d.x - (w * uz) / u, z: d.z + (w * ux) / u, k: d.k };
        // Yalniz kalkan engele dogru: baska seyden kacan kivrim yerinde kalir
        if (w * (e - w) >= 0 || Math.abs(w) < 0.05 || !acik(a, y) || !acik(y, b)) continue;
        d.x = y.x;
        d.z = y.z;
      }
  }
  var(ad: string) {
    return this.sira.has(ad);
  }
  cikar(ad: string) {
    const q = this.p.get(ad);
    if (!q) return;
    this.p.delete(ad);
    for (let i = q.bas; i < q.bas + q.n; i++) {
      for (const k of this.dugum[i].k)
        if (k < q.bas || k >= q.bas + q.n) {
          const d = this.dugum[k];
          if (d) d.k = d.k.filter((j) => j !== i);
        }
      delete this.dugum[i];
    }
    this.topla();
    this.surum++;
  }
  private topla() {
    this.gecit = [...this.p.values()].flatMap((q) => q.gecit);
    this.ugrak = [...this.p.values()].flatMap((q) => q.ugrak);
  }
}

export class Yayalar {
  readonly liste: Yaya[] = [];
  private tohum: number;
  private gecitUcu = new Map<number, Gecit>();
  private dolu: number[] = [];
  private ugrakta = new Map<number, Ugrak[]>();
  isikli = false;
  /** Gecidin yaya isigi; isiksizsa undefined. */ isik: (g: Gecit) => boolean | undefined = () => undefined;
  constructor(
    readonly ag: YayaAgi,
    sayi: number,
    turler: YayaTuru[],
    merkez: { x: number; z: number },
    tohum = 1,
    /** Birlikte yuruyenler: lider ve onu izleyen. */ esler: [number, number][] = [],
  ) {
    this.tohum = tohum;
    this.yenile();
    for (let i = 0; i < sayi; i++) {
      const tur = turler[i % turler.length],
        r = this.r(),
        y: Yaya = {
          x: 0,
          z: 0,
          yon: 0,
          hiz: 0,
          dogal: tur === "yasli" ? 0.83 + r * 0.14 : tur === "cocuk" ? 1.12 + r * 0.16 : 1.13 + r * 0.27,
          tur,
          hal: "yuru",
          faz: (i * 0.618 + this.r() * 0.01) % 1,
          gercek: 0,
          son: -1,
          hedef: 0,
          yan: 0,
          sure: 0,
          takili: 0,
          yanYon: 0,
          yanSure: 0,
          yanYol: false,
          yanDon: 0,
        };
      this.liste.push(y);
      this.yerlestir(y, merkez, 8, 62);
    }
    for (const [a, b] of esler) {
      const l = this.liste[a],
        y = this.liste[b];
      if (!l || !y) continue;
      l.es = b;
      y.lider = a;
      l.dogal = y.dogal = Math.min(l.dogal, y.dogal);
      this.ugrakBirak(l);
      this.ugrakBirak(y);
      this.yanina(y, l);
    }
  }
  /** Ag degisti: yuklenen ve silinen parcalar. Yolu silinen yaya yeniden yerlestirilir. */
  yenile() {
    const { ag } = this;
    this.gecitUcu.clear();
    for (const g of ag.gecit) {
      this.gecitUcu.set(g.uc[0], g);
      this.gecitUcu.set(g.uc[1], g);
    }
    this.ugrakta.clear();
    for (const u of ag.ugrak ?? []) this.ugrakta.set(u.n, [...(this.ugrakta.get(u.n) ?? []), u]);
    this.dolu = Object.keys(ag.dugum)
      .map(Number)
      .filter((i) => ag.dugum[i].k.length && !this.gecitUcu.has(i));
    for (const y of this.liste)
      if (!ag.dugum[y.hedef] || (y.son >= 0 && !ag.dugum[y.son]) || (y.ugrak && !ag.dugum[y.ugrak.n])) {
        this.ugrakBirak(y);
        y.x = 1e6;
        y.son = -1;
        y.hedef = this.dolu[0] ?? 0;
      }
  }
  private r() {
    this.tohum = (this.tohum * 1664525 + 1013904223) >>> 0;
    return this.tohum / 4294967296;
  }
  /** Cevredeki dukkan ve apartman kapisi yogunlugu, 0..1: carsida kalabalik, sanayide tenha. */
  canlilik(m: { x: number; z: number }) {
    let n = 0;
    for (const u of this.ag.ugrak ?? []) if (Math.hypot(u.x - m.x, u.z - m.z) < 80) n++;
    return Math.min(1, n / 16);
  }
  private ugrakBirak(y: Yaya) {
    y.ugrak = y.asama = undefined;
    y.iceride = false;
  }
  /** Izleyen, liderinin yanina ya da arkasina konur. */
  private yanina(y: Yaya, l: Yaya) {
    const s = Math.sin(l.yon),
      c = Math.cos(l.yon);
    for (const [yan, geri] of [
      [0.72, 0],
      [-0.72, 0],
      [0, 0.95],
      [0, 1.6],
    ]) {
      const x = l.x + c * yan - s * geri,
        z = l.z - s * yan - c * geri;
      if (
        this.ag.asfaltta(x, z) ||
        this.ag.dolu(x, z, 0.25) ||
        this.liste.some((o) => o !== y && Math.hypot(o.x - x, o.z - z) < ARA)
      )
        continue;
      Object.assign(y, { x, z, yon: l.yon, son: l.son, hedef: l.hedef, hiz: l.hiz, hal: "yuru", takili: 0 });
      return true;
    }
    return false;
  }
  private yerlestir(y: Yaya, m: { x: number; z: number }, az: number, cok: number) {
    this.ugrakBirak(y);
    const kapilar =
      y.es === undefined && y.lider === undefined
        ? (this.ag.ugrak ?? []).filter((u) => {
            const r = Math.hypot(u.x - m.x, u.z - m.z);
            return u.tur === "kapi" && r >= Math.min(az, 14) && r <= cok && !this.liste.some((o) => o.ugrak === u);
          })
        : [];
    // Kapidan cikan yaya yakinda da belirebilir: iceriden gelir
    if (kapilar.length && this.r() < 0.4) {
      const u = kapilar[Math.floor(this.r() * kapilar.length)];
      Object.assign(y, { ugrak: u, asama: 2, sure: 0.5 + this.r() * 9, son: -1, hedef: u.n, hiz: 0, hal: "yuru", takili: 0 });
      this.iceriAl(y, u);
      return;
    }
    const aday = this.dolu.filter((i) => {
      const d = this.ag.dugum[i],
        u = Math.hypot(d.x - m.x, d.z - m.z);
      return u >= az && u <= cok;
    });
    if (!aday.length) return;
    // Ucte biri bir gecide dogru yola cikar: karsiya gecenler seyrek kalmasin
    if (this.r() < 0.34) {
      const uc = [...this.gecitUcu.keys()].filter((i) => {
        const d = this.ag.dugum[i],
          u = Math.hypot(d.x - m.x, d.z - m.z);
        return u >= az && u <= cok;
      });
      if (uc.length) {
        const h = uc[Math.floor(this.r() * uc.length)],
          g = this.gecitUcu.get(h)!;
        let son = h,
          i = this.ag.dugum[h].k.filter((k) => !g.uc.includes(k))[0];
        for (let n = Math.floor(this.r() * 9); n > 0; n--) {
          const s = this.ag.dugum[i].k.filter((k) => k !== son && !this.gecitUcu.has(k))[0];
          if (s === undefined) break;
          son = i;
          i = s;
        }
        const d = this.ag.dugum[i],
          q = this.ag.dugum[son];
        if (!this.liste.some((o) => o !== y && Math.hypot(o.x - d.x, o.z - d.z) < 1.4)) {
          Object.assign(y, {
            x: d.x,
            z: d.z,
            son: i,
            hedef: son,
            yan: (this.r() - 0.5) * 0.5,
            yon: Math.atan2(q.x - d.x, q.z - d.z),
            hiz: y.dogal,
            hal: "yuru",
            takili: 0,
          });
          return;
        }
      }
    }
    for (let k = 0; k < 40; k++) {
      const i = aday[Math.floor(this.r() * aday.length)],
        d = this.ag.dugum[i];
      if (this.liste.some((o) => o !== y && Math.hypot(o.x - d.x, o.z - d.z) < 1.4)) continue;
      y.x = d.x;
      y.z = d.z;
      y.son = i;
      y.hedef = d.k[Math.floor(this.r() * d.k.length)];
      y.yan = (this.r() - 0.5) * 0.5;
      const h = this.ag.dugum[y.hedef];
      y.yon = Math.atan2(h.x - d.x, h.z - d.z);
      y.hiz = y.dogal;
      y.hal = "yuru";
      y.takili = 0;
      return;
    }
  }
  private iceriAl(y: Yaya, u: Ugrak) {
    const L = Math.hypot(u.ix - u.x, u.iz - u.z) || 1;
    y.iceride = true;
    y.gercek = 0;
    y.x = u.ix + ((u.ix - u.x) / L) * 3;
    y.z = u.iz + ((u.iz - u.z) / L) * 3;
    y.yon = Math.atan2(u.x - u.ix, u.z - u.iz);
  }
  /** Kapiya ya da duraga ugrayan yaya: onune gelir, girer (ya da bekler), cikar, yola doner. */
  private ugrakAdimi(y: Yaya, u: Ugrak, dt: number, araclar: AracDurumu[]) {
    const kapi = u.tur === "kapi";
    y.bekliyor = false;
    if (y.asama === 2) {
      y.sure -= dt;
      y.gercek = 0;
      if (!kapi) {
        const f = aci(u.yon - y.yon);
        y.yon = aci(y.yon + Math.max(-2.4 * dt, Math.min(2.4 * dt, f)));
        if (araclar.some((a) => itme(a, y.x, y.z, 0.9) && Math.hypot(...a.hiz) > 1.5)) y.sure = 0;
      }
      if (y.sure > 0) return;
      // Esikte biri varsa bekler
      if (kapi && this.liste.some((o) => o !== y && Math.hypot(o.x - u.x, o.z - u.z) < 0.9)) return;
      y.asama = 3;
      if (kapi) {
        y.iceride = false;
        y.x = u.ix;
        y.z = u.iz;
      }
      return;
    }
    const d = this.ag.dugum[u.n],
      [hx, hz] = y.asama === 1 ? [u.ix, u.iz] : y.asama === 4 ? [d.x, d.z] : [u.x, u.z],
      m = Math.hypot(hx - y.x, hz - y.z),
      // Kapidan gecerken durulmaz
      esikte = kapi && (y.asama === 1 || y.asama === 3),
      tehlike = !esikte && araclar.some((a) => Math.hypot(...a.hiz) > 1.5 && Math.hypot(a.x - y.x, a.z - y.z) < 9);
    if (tehlike || y.takili > 4) {
      this.ugrakBirak(y);
      y.takili = 0;
      this.don(y);
      return;
    }
    if (m < 0.16 || (y.asama === 4 && m < 0.5)) {
      if (y.asama === 4) {
        y.son = -1;
        y.hedef = u.n;
        this.ugrakBirak(y);
        this.sonraki(y, false);
        return;
      }
      y.asama = (y.asama! + 1) as Yaya["asama"];
      if (y.asama === 2) {
        y.hiz = 0;
        y.sure = kapi ? 6 + this.r() * 22 : 18 + this.r() * 45;
        if (kapi) this.iceriAl(y, u);
      }
      return;
    }
    const f = aci(Math.atan2(hx - y.x, hz - y.z) - y.yon);
    y.yon = aci(y.yon + Math.max(-4.2 * dt, Math.min(4.2 * dt, f)));
    const v = Math.abs(f) > 0.8 ? 0.2 : Math.min(y.dogal * 0.85, 0.35 + m * 1.4);
    y.hiz += Math.max(-4 * dt, Math.min(1.8 * dt, v - y.hiz));
    // Son santimlerde dogrudan hedefe: donerken cevresinde dolanmaz
    const yon = m < 0.6 ? Math.atan2(hx - y.x, hz - y.z) : y.yon,
      a = Math.min(m, y.hiz * dt),
      x = y.x + Math.sin(yon) * a,
      z = y.z + Math.cos(yon) * a,
      kapali =
        this.liste.some((o) => {
          const r = Math.hypot(o.x - x, o.z - z);
          return o !== y && r < ARA && r < Math.hypot(o.x - y.x, o.z - y.z);
        }) ||
        (!esikte && araclar.some((k) => itme(k, x, z, 0.3)));
    if (kapali && !esikte) {
      y.takili += dt;
      y.gercek = 0;
      y.hiz *= 0.7;
      return;
    }
    y.takili = Math.max(0, y.takili - dt * 0.5);
    y.gercek = a / dt;
    y.x = x;
    y.z = z;
  }
  /** Uyuyan yaya haritadan cikar; uyaninca adim() onu goz onunden uzaga yerlestirir. */
  uyut(i: number, a: boolean) {
    const y = this.liste[i];
    if (!!y.uyku === a) return;
    y.uyku = a;
    y.x = 1e6;
    y.z = 0;
    y.gercek = 0;
    y.bekliyor = false;
    this.ugrakBirak(y);
  }
  /** Sinama icin: yayayi gecidin uzerine koyar; o 0 bir yaka, 1 karsi yaka. */
  gecide(i: number, g: number, o: number) {
    const y = this.liste[i],
      q = this.ag.gecit[g],
      [a, b] = q.uc.map((k) => this.ag.dugum[k]);
    y.x = a.x + (b.x - a.x) * o;
    y.z = a.z + (b.z - a.z) * o;
    y.yon = Math.atan2(b.x - a.x, b.z - a.z);
    y.son = o < 0 ? a.k.find((k) => k !== q.uc[1])! : q.uc[0];
    y.hedef = o < 0 ? q.uc[0] : q.uc[1];
    y.hal = "yuru";
    y.hiz = y.dogal;
    y.yan = 0;
  }
  private sonraki(y: Yaya, ugrar = true) {
    if (ugrar && y.tur !== "cocuk" && y.lider === undefined && (y.es === undefined || this.liste[y.es].uyku))
      for (const u of this.ugrakta.get(y.hedef) ?? []) {
        if (this.liste.some((o) => o.ugrak === u) || this.r() > (u.tur === "durak" ? 0.35 : 0.11)) continue;
        y.ugrak = u;
        y.asama = 0;
        y.takili = 0;
        return;
      }
    const d = this.ag.dugum[y.hedef],
      g = this.gecitUcu.get(y.hedef),
      l = d.k.filter((k) => k !== y.son);
    if (!l.length) {
      const t = y.son;
      y.son = y.hedef;
      y.hedef = t;
      return;
    }
    const kars = g && g.uc[g.uc[0] === y.hedef ? 1 : 0],
      a = l.map((k) => {
        const q = this.ag.dugum[k];
        return (
          (k === kars ? (y.tur === "cocuk" ? 0.5 : 2.2) : this.gecitUcu.has(k) ? 0.9 : 0.12) +
          Math.max(0, Math.cos(aci(Math.atan2(q.x - d.x, q.z - d.z) - y.yon))) ** 2
        );
      });
    let t = this.r() * a.reduce((p, q) => p + q, 0),
      i = 0;
    while (i < l.length - 1 && (t -= a[i]) > 0) i++;
    y.son = y.hedef;
    y.hedef = l[i];
    if (this.r() < 0.012 && l[i] !== kars) {
      y.hal = "dur";
      y.sure = 5 + this.r() * 9;
    }
  }
  private gecitte(y: Yaya) {
    const g = this.gecitUcu.get(y.hedef);
    return g && g === this.gecitUcu.get(y.son) && (g.uc[0] === y.hedef ? g.uc[1] : g.uc[0]) === y.son ? g : undefined;
  }
  /** Gozden cikan yaya yeniden yerlestirilir; esi de uzaktaysa birlikte. */
  private uzaktan(y: Yaya, m: { x: number; z: number }) {
    const u = (o: Yaya) => Math.hypot(o.x - m.x, o.z - m.z),
      l = y.lider === undefined ? undefined : this.liste[y.lider];
    if (l && !l.uyku && l.hal === "yuru" && u(l) > 48 && u(l) <= UZAK && this.yanina(y, l)) return;
    this.yerlestir(y, m, 48, 88);
    const e = y.es === undefined ? undefined : this.liste[y.es];
    if (e && !e.uyku && e.hal === "yuru" && u(e) > 80) this.yanina(e, y);
  }
  adim(dt: number, hepsi: AracDurumu[], merkez?: { x: number; z: number }) {
    const { ag } = this;
    if (!this.dolu.length) return;
    for (const y of this.liste) {
      if (y.uyku || y.hal === "dustu") continue;
      const araclar = hepsi.filter((a) => ayniKat(a.y, y.y));
      if (merkez && Math.hypot(y.x - merkez.x, y.z - merkez.z) > UZAK) this.uzaktan(y, merkez);
      if (y.ugrak) {
        this.ugrakAdimi(y, y.ugrak, dt, araclar);
        continue;
      }
      const l = y.lider === undefined ? undefined : this.liste[y.lider],
        lu = l ? Math.hypot(l.x - y.x, l.z - y.z) : 0;
      // Liderinden ayri bir gecitte kaldiysa once karsiya gecer
      const ayri = l && this.gecitte(y) && !(l.son === y.son && l.hedef === y.hedef),
        birlikte = !!l && !l.uyku && l.hal !== "dustu" && l.hal !== "kac" && y.hal !== "kac" && lu < 14;
      if (birlikte && !ayri) [y.son, y.hedef] = [l.son, l.hedef];
      const h = ag.dugum[y.hedef],
        s = ag.dugum[y.son] ?? h,
        L = Math.hypot(h.x - s.x, h.z - s.z) || 1,
        karsi = this.gecitte(y),
        yolda = ag.asfaltta(y.x, y.z),
        yan = karsi ? y.yan * 2 : y.yan;
      let hx = h.x - ((h.z - s.z) / L) * yan,
        hz = h.z + ((h.x - s.x) / L) * yan,
        hedefHiz = y.dogal;
      if (birlikte && !ayri) {
        // Yaninda yer varsa yan yana, darda arkasindan
        const s = Math.sin(l.yon),
          c = Math.cos(l.yon),
          yer = (o: number): Nokta => [l.x + c * o + s * 0.5, l.z - s * o + c * 0.5],
          yanda = (y.yan < 0 ? [-0.72, 0.72] : [0.72, -0.72]).find((o) => {
            const q = yer(o);
            return !ag.dolu(q[0], q[1], 0.3) && (yolda || !ag.asfaltta(q[0], q[1]));
          }),
          geri = (l.x - y.x) * s + (l.z - y.z) * c - (yanda === undefined ? 1 : 0);
        if (yanda !== undefined) y.yan = Math.sign(yanda) * Math.max(0.05, Math.abs(y.yan));
        [hx, hz] = yanda === undefined ? [l.x, l.z] : yer(yanda);
        // Lider durunca yaninda durur; geride kalinca adimini acar
        hedefHiz = Math.max(0, Math.min(y.dogal * 1.45, l.hiz + geri * 1.1));
        if (l.hiz < 0.1 && lu < 1.1) hedefHiz = 0;
      } else if (Math.hypot(hx - y.x, hz - y.z) < 0.55 && y.hal === "yuru" && birlikte) [y.son, y.hedef] = [l.son, l.hedef];
      else if (Math.hypot(hx - y.x, hz - y.z) < 0.55 && y.hal === "yuru") {
        this.sonraki(y);
        if (y.ugrak) continue;
        const q = ag.dugum[y.hedef];
        hx = q.x;
        hz = q.z;
      }
      if (y.hal === "dur") {
        y.sure -= dt;
        hedefHiz = 0;
        if (y.sure <= 0) y.hal = "yuru";
      }
      const e = y.es === undefined ? undefined : this.liste[y.es];
      if (e && !e.uyku && !yolda && e.hal !== "dustu") {
        // Geride kalani bekler
        const u = Math.hypot(e.x - y.x, e.z - y.z);
        if (u > 2.6 && u < 14) hedefHiz = Math.min(hedefHiz, y.dogal * 0.4);
      }
      // Gecide inmeden gelen araca bakar
      const g = this.gecitte(y);
      y.bekliyor = !!g && !yolda;
      if (y.hal !== "kac") {
        if (g && !yolda) {
          const gelen =
            this.isik(g) === false ||
            araclar.some((a) => {
              if (a.esya) return false;
              const v = Math.hypot(...a.hiz);
              if (v < 0.8) return Math.hypot(a.x - g.p[0], a.z - g.p[1]) < 3.4;
              const u = ((g.p[0] - a.x) * a.hiz[0] + (g.p[1] - a.z) * a.hiz[1]) / v;
              return (
                u > -2 && u < v * 5.5 + 3 && Math.abs((g.p[0] - a.x) * a.hiz[1] - (g.p[1] - a.z) * a.hiz[0]) / v < g.g / 2 + 2
              );
            });
          if (gelen) {
            y.hal = "bekle";
            hedefHiz = 0;
          } else if (y.hal === "bekle") y.hal = "yuru";
        } else if (y.hal === "bekle") y.hal = "yuru";
      }
      // Engelin cevresinden dolasirken kenari boyunca bakar
      const [Hx, Hz] = [hx, hz];
      if (y.yanSure > 1.7) {
        hx = y.x + Math.sin(y.yanDon) * 2;
        hz = y.z + Math.cos(y.yanDon) * 2;
      }
      // Uzerine gelen arac
      let tehlike = false,
        kala = 9;
      for (const a of araclar) {
        const v = Math.hypot(...a.hiz);
        if (v < 1.5) continue;
        const c = a.hiz[0] / v,
          n = a.hiz[1] / v,
          dx = y.x - a.x,
          dz = y.z - a.z,
          u = dx * c + dz * n,
          w = dx * n - dz * c;
        if (u < -a.boy / 2 || u > v * 2.05 + a.boy / 2 + 0.6 || Math.abs(w) > a.en / 2 + 0.65) continue;
        tehlike = true;
        kala = Math.max(0, u - a.boy / 2) / v;
        const t = Math.sign(w) || 1,
          yol = [t, -t].flatMap((q) => [0, 0.7, -0.7].map((b) => Math.atan2(n * q, -c * q) + b));
        // Kac adim bos: once kaldirimda 1,8 m; yoksa en cok yer olan yan, gerekirse yola
        const bos = (q: number, yolaDa: boolean) => {
          let k = 0;
          for (; k < 3; k++) {
            const x = y.x + Math.sin(q) * (k + 1) * 0.6,
              z = y.z + Math.cos(q) * (k + 1) * 0.6;
            if (ag.dolu(x, z, 0.3) || (!yolaDa && ag.asfaltta(x, z))) break;
          }
          return k;
        };
        const e = yol.find((q) => bos(q, yolda) === 3) ?? yol.reduce((i, q) => (bos(q, true) > bos(i, true) ? q : i), yol[0]);
        hx = y.x + Math.sin(e) * 3;
        hz = y.z + Math.cos(e) * 3;
        break;
      }
      if (tehlike) {
        y.hal = "kac";
        y.sure = 0.7;
        hedefHiz = kala < 1.1 ? SICRAMA : KACIS;
      } else if (y.hal === "kac") {
        y.sure -= dt;
        if (y.sure <= 0) {
          y.hal = "yuru";
          this.don(y);
        }
        hx = y.x + Math.sin(y.yon) * 3;
        hz = y.z + Math.cos(y.yon) * 3;
        hedefHiz = yolda ? KACIS : y.dogal;
        if (yolda) y.sure = 0.3;
        if (
          ag.dolu(y.x + Math.sin(y.yon) * 0.7, y.z + Math.cos(y.yon) * 0.7, 0.3) ||
          (!yolda && ag.asfaltta(y.x + Math.sin(y.yon) * 0.7, y.z + Math.cos(y.yon) * 0.7))
        ) {
          y.hal = "yuru";
          this.don(y);
        }
      }
      // Karsilasan sagdan gecer
      let ix = hx - y.x,
        iz = hz - y.z;
      const il = Math.hypot(ix, iz) || 1;
      ix /= il;
      iz /= il;
      const ox = ix,
        oz = iz;
      if (hedefHiz > 0)
        for (const o of this.liste) {
          if (o === y || (birlikte && o === l) || (e && o === e)) continue;
          const dx = y.x - o.x,
            dz = y.z - o.z,
            u = Math.hypot(dx, dz);
          if (u > 2.4 || u < 1e-3) continue;
          const on = -(dx * ox + dz * oz) / u;
          if (on < 0.1) continue;
          const w = ((2.4 - u) / 1.6) * on;
          ix += (dx / u) * w * 0.35 - oz * w * 0.8;
          iz += (dz / u) * w * 0.35 + ox * w * 0.8;
          if (y.hal !== "kac" && o.hal !== "kac" && Math.cos(o.yon - y.yon) > 0.6 && u < 1.2)
            hedefHiz = Math.min(hedefHiz, Math.max(0.35, o.hiz * 0.95));
        }
      const f = aci(Math.atan2(ix, iz) - y.yon),
        don = (y.hal === "kac" ? 11 : 3.4) * dt;
      if (hedefHiz > 0) y.yon = aci(y.yon + Math.max(-don, Math.min(don, f)));
      if (Math.abs(f) > 1.1 && y.hal !== "kac") hedefHiz = Math.min(hedefHiz, 0.35);
      if (hedefHiz > 0 && y.hal !== "kac" && ag.egim) {
        const [ex, ez] = ag.egim(y.x, y.z);
        hedefHiz *= egimHizi(ex * Math.sin(y.yon) + ez * Math.cos(y.yon));
      }
      y.yanSure -= dt;
      y.hiz += Math.max(-4 * dt, Math.min((y.hal === "kac" ? 14 : 1.8) * dt, hedefHiz - y.hiz));
      if (hedefHiz === 0 && y.hiz < 0.05) y.hiz = 0;
      let nx = y.x + Math.sin(y.yon) * y.hiz * dt,
        nz = y.z + Math.cos(y.yon) * y.hiz * dt;
      const kac = y.hal === "kac";
      const olmaz = (x: number, z: number) =>
        ag.dolu(x, z, 0.16) ||
        (!kac && !yolda && !g && !(y.yanYol && y.yanSure > 0) && ag.asfaltta(x, z)) ||
        this.liste.some((o) => {
          if (o === y) return false;
          const u = Math.hypot(o.x - x, o.z - z);
          return u < ARA && u < Math.hypot(o.x - y.x, o.z - y.z);
        });
      for (const a of araclar) {
        const t = itme(a, nx, nz, 0.32);
        if (t) {
          const m = Math.min(1, (KACIS * 1.5 * dt) / (Math.hypot(...t) || 1));
          nx += t[0] * m;
          nz += t[1] * m;
          // Duran engelin dibinde kalmaz, kenari boyunca dolasir
          if (hedefHiz > 0 && Math.hypot(...a.hiz) < 0.3 && (Hx - y.x) * t[0] + (Hz - y.z) * t[1] < 0) {
            const T = Math.hypot(...t) || 1,
              k: Nokta = [t[1] / T, -t[0] / T],
              [bx, bz] = [y.x + t[0] * m, y.z + t[1] * m],
              ilerle = (q: number, u: number): Nokta => [bx + k[0] * q * u, bz + k[1] * q * u];
            if (y.yanSure <= 0) {
              // Kosesine yakin yandan; o yan kapaliysa otekinden, ikisi de kapaliysa yola inerek
              const w = (y.x - a.x) * k[0] + (y.z - a.z) * k[1],
                yakin = Math.sign(w) || 1,
                U = Math.abs(k[0] * Math.sin(a.yon) + k[1] * Math.cos(a.yon)) > 0.7 ? a.boy / 2 : a.en / 2,
                derin = a.boy + a.en - 2 * U + 0.4,
                acik = (q: number) => {
                  // Once kose, sonra engelin yani
                  const son = U + 0.45 - w * q,
                    kose = ilerle(q, son);
                  for (let u = 0.25; u < son; u += 0.25) if (olmaz(...ilerle(q, u))) return false;
                  for (let u = 0; u < derin; u += 0.25)
                    if (olmaz(kose[0] - (t[0] / T) * u, kose[1] - (t[1] / T) * u)) return false;
                  return true;
                },
                sec = () => [yakin, -yakin].find(acik);
              y.yanYol = false;
              let q = sec();
              if (!q && a.esya) {
                y.yanYol = true;
                y.yanSure = 2;
                q = sec();
              }
              // Gecit yok: geldigi yere doner
              if (!q && y.son >= 0 && !yolda) [y.son, y.hedef] = [y.hedef, y.son];
              y.yanYon = q ?? yakin;
            }
            y.yanSure = 2;
            // Varacagi yer engelin altinda kaldiysa sonrakine gider
            if (itme(a, Hx, Hz, 0.5)) this.sonraki(y);
            y.yanDon = Math.atan2(k[0] * y.yanYon, k[1] * y.yanYon);
            [nx, nz] = ilerle(y.yanYon, Math.max(0.5, y.dogal * 0.8) * dt);
          }
        }
      }
      if (y.hiz > 0 && olmaz(nx, nz)) {
        const yanal = [0.9, -0.9, 1.5, -1.5]
          .map((q) => [y.x + Math.sin(y.yon + q) * y.hiz * dt * 0.6, y.z + Math.cos(y.yon + q) * y.hiz * dt * 0.6])
          .find((q) => !olmaz(q[0], q[1]) && !araclar.some((a) => itme(a, q[0], q[1], 0.25)));
        if (yanal) [nx, nz] = yanal;
        else {
          nx = y.x;
          nz = y.z;
          y.hiz *= 0.6;
        }
        y.takili += dt;
        if (y.takili > 1.6) {
          y.takili = 0;
          const t = y.son;
          if (t >= 0 && !yolda) {
            y.son = y.hedef;
            y.hedef = t;
          }
        }
      } else y.takili = Math.max(0, y.takili - dt * 0.5);
      y.gercek = Math.hypot(nx - y.x, nz - y.z) / dt;
      y.x = nx;
      y.z = nz;
    }
  }
  /** Dusen yaya kalkti: bulundugu yerden yoluna doner. */
  kaldir(i: number, yon: number) {
    const y = this.liste[i];
    y.hal = "yuru";
    y.yon = yon;
    y.hiz = y.gercek = y.takili = 0;
    this.don(y);
  }
  /** Kacistan sonra en yakin ulasilabilir dugume doner. */
  private don(y: Yaya) {
    // Yakindan uzaga ilk acik yol; aday sayisi sinirli: butun semti yoklamak kareyi 300 ms durduruyordu
    const aday: [u: number, i: number][] = [];
    for (const i of this.dolu) {
      const d = this.ag.dugum[i],
        u = Math.hypot(d.x - y.x, d.z - y.z);
      if (u > 0.6 && u < DON_UZAK) aday.push([u, i]);
    }
    aday.sort((a, b) => a[0] - b[0]);
    const acik = ([u, i]: [number, number]) => {
      const d = this.ag.dugum[i];
      for (let t = 0.4; t < u; t += 0.5)
        if (this.ag.asfaltta(y.x + ((d.x - y.x) * t) / u, y.z + ((d.z - y.z) * t) / u)) return false;
      return true;
    };
    const no = aday.slice(0, DON_ADAY).find(acik)?.[1] ?? y.hedef;
    y.son = -1;
    y.hedef = no;
  }
}
/** Yolunu yitiren yaya bu uzakliktaki en yakin dugumlere bakar. */
const DON_UZAK = 60,
  DON_ADAY = 24;
/** Bu hizin altinda (m/s) arac yayayi yalniz iter. */
const DUSURME = 3;
/** Aracin degdigi yayalar ve her birine gececek hiz. Kuvvetlerden sonra, dunya adimindan once cagrilir. */
export function yayaCarp(
  a: Arac,
  yayalar: { x: number; z: number; y?: number; hal?: Yaya["hal"]; uyku?: boolean }[],
  dt: number,
  /** Aracin araziye goreli kotu; yayanin y'si de goreli. */ kot = a.konum.y,
): { i: number; hiz: THREE.Vector3 }[] {
  const h = a.govde.linvel(),
    w = a.govde.angvel(),
    [en, , boyu, , mz] = a.a.govde,
    c = Math.cos(a.yon),
    s = Math.sin(a.yon),
    l: { i: number; hiz: THREE.Vector3 }[] = [];
  yayalar.forEach((y, i) => {
    const dx = y.x - a.konum.x,
      dz = y.z - a.konum.z;
    if (y.uyku || y.hal === "dustu" || dx * dx + dz * dz > 100 || (y.y !== undefined && !ayniKat(y.y, kot))) return;
    // Yayaya en yakin govde noktasi ve onun hizi
    const u = dx * s + dz * c,
      q = dx * c - dz * s,
      pu = Math.max(mz - boyu / 2, Math.min(mz + boyu / 2, u)),
      pq = Math.max(-en / 2, Math.min(en / 2, q)),
      rx = pu * s + pq * c,
      rz = pu * c - pq * s,
      vx = h.x + w.y * rz,
      vz = h.z - w.y * rx,
      v = Math.hypot(vx, vz);
    let nx = dx - rx,
      nz = dz - rz;
    const d = Math.hypot(nx, nz);
    if (v < DUSURME || d > 0.24 + v * dt) return;
    if (d > 1e-3) {
      nx /= d;
      nz /= d;
      if (vx * nx + vz * nz < 1.2) return;
    }
    // Aracin onunden, yakin oldugu yana dogru savrulur
    const k = Math.min(11, v * 1.02) / v,
      t = (Math.sign(q) || 1) * Math.min(3, 1.2 + v * 0.14);
    l.push({ i, hiz: new THREE.Vector3(vx * k + c * t, Math.min(2.2, 0.7 + v * 0.1), vz * k - s * t) });
  });
  return l;
}
export const aracDurumu = (a: Arac): AracDurumu => {
  const h = a.hizVektoru(new THREE.Vector3()),
    mz = a.a.govde[4];
  return {
    y: a.konum.y,
    x: a.konum.x + Math.sin(a.yon) * mz,
    z: a.konum.z + Math.cos(a.yon) * mz,
    yon: a.yon,
    hiz: [h.x, h.z],
    boy: a.a.govde[2],
    en: a.a.govde[0],
  };
};

/** Noktaya r yakinlikta dolu yer var mi. sil: engel kalkti, yeri acildi. */
export type Doluluk = ((x: number, z: number, r: number) => boolean) & { sil(q: { x: number; z: number; r: number }): void };
/** Bina ve engellerin 8 metrelik izgarasi. */
export function doluluk(binalar: { zemin: Nokta[] }[], engeller: { x: number; z: number; r: number }[]): Doluluk {
  const H = 8,
    b = new Map<string, Nokta[][]>(),
    e = new Map<string, { x: number; z: number; r: number }[]>(),
    koy = <T>(m: Map<string, T[]>, k: string, v: T) => {
      const l = m.get(k);
      if (l) l.push(v);
      else m.set(k, [v]);
    };
  for (const { zemin: p } of binalar) {
    const x = p.map((q) => q[0]),
      z = p.map((q) => q[1]);
    for (let u = Math.floor((Math.min(...x) - 1) / H); u <= Math.floor((Math.max(...x) + 1) / H); u++)
      for (let v = Math.floor((Math.min(...z) - 1) / H); v <= Math.floor((Math.max(...z) + 1) / H); v++) koy(b, `${u},${v}`, p);
  }
  for (const q of engeller)
    for (let u = Math.floor((q.x - 2) / H); u <= Math.floor((q.x + 2) / H); u++)
      for (let v = Math.floor((q.z - 2) / H); v <= Math.floor((q.z + 2) / H); v++) koy(e, `${u},${v}`, q);
  const bak = (x: number, z: number, r: number) => {
    const k = `${Math.floor(x / H)},${Math.floor(z / H)}`;
    if (e.get(k)?.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + r) ** 2)) return true;
    return !!b.get(k)?.some(
      (p) =>
        icinde([x, z], p) ||
        p.some((a, i) => {
          const c = p[(i + 1) % p.length],
            dx = c[0] - a[0],
            dz = c[1] - a[1],
            t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
          return (a[0] + dx * t - x) ** 2 + (a[1] + dz * t - z) ** 2 < r * r;
        }),
    );
  };
  return Object.assign(bak, {
    sil(q: { x: number; z: number; r: number }) {
      for (const [k, l] of e)
        if (l.includes(q))
          e.set(
            k,
            l.filter((o) => o !== q),
          );
    },
  });
}
