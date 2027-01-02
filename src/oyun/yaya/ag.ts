// Yaya agi: kaldirim dugumleri, gecitler, ugrak yerleri; parcalar geldikce buyur. Goruntuden bagimsiz, iki boyutlu.
import { PARCA, type Parca } from "../../ortak/bicim";
import { boy, kenar } from "../dunya/serit";
import { icinde, uzaklik, type Nokta } from "../../ortak/geo";
import { Yigin } from "../rota";
import type { Cins, Rol } from "./niyet";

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
export interface Gecit {
  p: Nokta;
  a: number;
  g: number;
  uc: [number, number];
  /** Cizgisiz ara sokak gecisi. */ serbest?: boolean;
}
/** Yolun kiyisinda ugranan yer: girilip cikilan kapi, beklenen durak, oturulan bank, bakilan vitrin, toplanilan avlu. */
export interface UgrakYeri {
  tur: "kapi" | "durak" | "bank" | "vitrin" | "avlu";
  cins: Cins;
  /** Onundeki nokta. */ x: number;
  z: number;
  /** Kapinin ici ya da durakta durulan yer. */ ix: number;
  iz: number;
  /** Durakta bakilan yon. */ yon: number;
  /** Oda ya da basamakli kapi: onden sonraki adimlar x, z ve mutlak kot; son nokta durulan yer. */ yol?: [
    x: number,
    z: number,
    y: number,
  ][];
  /** Ayni odaya ayni anda tek kisi girer. */ oda?: number;
  /** Sonunda gorunmeden iceride kalinir (cami). */ kapali?: boolean;
  /** Genis bir on meydanin gerisinde: kaldirimdan uzun yurunur. */ uzak?: boolean;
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
export const ayniKat = (a?: number, b?: number) => Math.abs((a ?? 0) - (b ?? 0)) < 2;
export type Eylem = "otur" | "konus" | "dinle" | "telefon" | "telefonda" | "bekle" | "bak";
/** Kaldirim agi uzerinde en kisa yol: `bas`tan sonraki dugumler. Ulasilamazsa ya da `sinir` dugumu asarsa undefined. */
export function yolBul(
  ag: Pick<YayaAgi, "dugum">,
  bas: number,
  son: number,
  sinir = 1600,
  kapali?: (a: number, b: number) => boolean,
): number[] | undefined {
  const D = ag.dugum,
    h = D[son];
  if (!h || !D[bas]) return;
  if (bas === son) return [];
  const g = new Map([[bas, 0]]),
    once = new Map<number, number>(),
    bitti = new Set<number>(),
    y = new Yigin();
  y.koy(bas, 0);
  for (let i = y.al(), n = 0; i !== undefined && n < sinir; i = y.al()) {
    if (bitti.has(i)) continue;
    bitti.add(i);
    n++;
    if (i === son) {
      const l: number[] = [];
      for (let k = son; k !== bas; k = once.get(k)!) l.push(k);
      return l.reverse();
    }
    const d = D[i];
    for (const k of d.k) {
      const q = D[k];
      if (!q || bitti.has(k) || kapali?.(i, k)) continue;
      const t = g.get(i)! + Math.hypot(q.x - d.x, q.z - d.z);
      if (t >= (g.get(k) ?? Infinity)) continue;
      g.set(k, t);
      once.set(k, i);
      y.koy(k, t + Math.hypot(h.x - q.x, h.z - q.z));
    }
  }
}
export interface Yaya {
  x: number;
  z: number;
  /** Araziye gore kat. */ y?: number;
  /** Bastigi yerin mutlak kotu. */ zemin?: number;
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
  rol?: Rol;
  /** Su an yaptigi is; goruntu buna uyan hareketi calar. */ eylem?: Eylem;
  /** Elinde ya da kucaginda tasidigi. */ yuk?: "torba" | "koli";
  /** Yukun kalan suresi, s. */ yukSure?: number;
  /** Gidecegi yer ve oraya kalan dugumler. */ varis?: Ugrak;
  yol?: number[];
  /** Durdugunda yapacagi. */ durus?: Eylem;
  /** Yeni bir ise karar vermesine kalan sure, s. */ karar?: number;
  /** `ugrak.yol` uzerindeki adimi. */ adimNo?: number;
  /** Basamakta ve odada yerden ayri mutlak kot. */ kot?: number;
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
/** Cizgili gecit az oldugundan kaldirimlar ada ada kalir; insanlar ara sokakta karsiya dosdogru gecer. */
const SERBEST_SINIF = 2,
  SERBEST_EN = 11.5,
  SERBEST_ARA = 42;
function serbestGec(
  parcalar: (Parca & { ad: string })[],
  d: Dugum[],
  gecit: Gecit[],
  y: Pick<YayaAgi, "asfaltta" | "dolu">,
  cevre: (x: number, z: number, r: number) => number[],
  bagla: (a: number, b: number) => void,
) {
  const uclu = new Set(gecit.flatMap((g) => g.uc)),
    ust = d.map((_, i) => i),
    bul = (i: number): number => {
      while (ust[i] !== i) i = ust[i] = ust[ust[i]];
      return i;
    },
    yol = parcalar.flatMap((p) =>
      (p.y ?? [])
        .filter((q) => q.s <= 5)
        .flatMap((q) =>
          Array.from({ length: q.p.length / 2 - 1 }, (_, i) => ({
            a: [q.p[i * 2] / 10, q.p[i * 2 + 1] / 10] as Nokta,
            b: [q.p[i * 2 + 2] / 10, q.p[i * 2 + 3] / 10] as Nokta,
            olur: q.s >= SERBEST_SINIF && q.k === 0,
          })),
        ),
    );
  d.forEach((q, i) => q.k.forEach((k) => (ust[bul(i)] = bul(k))));
  const aday: [L: number, i: number, j: number][] = [];
  d.forEach((q, i) => {
    if (uclu.has(i) || !q.k.length) return;
    for (const j of cevre(q.x, q.z, SERBEST_EN)) {
      const r = d[j];
      if (j <= i || uclu.has(j) || !r.k.length || q.k.includes(j)) continue;
      const L = Math.hypot(r.x - q.x, r.z - q.z);
      if (L > 4.5) aday.push([L, i, j]);
    }
  });
  aday.sort((a, b) => a[0] - b[0]);
  const orta = gecit.map((g) => g.p);
  for (const [L, i, j] of aday) {
    if (uclu.has(i) || uclu.has(j)) continue;
    const [a, b] = [d[i], d[j]],
      m: Nokta = [(a.x + b.x) / 2, (a.z + b.z) / 2],
      ada = bul(i) !== bul(j);
    if (orta.some((q) => uzaklik(q, m) < (ada ? 9 : SERBEST_ARA))) continue;
    let asfalt = 0,
      gecer = y.asfaltta(m[0], m[1]);
    const n = Math.ceil(L / 0.4);
    for (let t = 0; gecer && t <= n; t++) {
      const x = a.x + ((b.x - a.x) * t) / n,
        z = a.z + ((b.z - a.z) * t) / n;
      if (y.dolu(x, z, 0.3)) gecer = false;
      if (y.asfaltta(x, z)) asfalt++;
    }
    if (!gecer || asfalt < n * 0.5) continue;
    // Yalniz ara sokak: caddede, koprude, baglanti yolunda karsiya cizgiden gecilir
    let en = 9,
      olur = false,
      yon = 0;
    for (const s of yol) {
      const l = uzaklik(s.a, s.b) || 1,
        t = Math.max(0, Math.min(1, ((m[0] - s.a[0]) * (s.b[0] - s.a[0]) + (m[1] - s.a[1]) * (s.b[1] - s.a[1])) / l / l)),
        u = Math.hypot(s.a[0] + (s.b[0] - s.a[0]) * t - m[0], s.a[1] + (s.b[1] - s.a[1]) * t - m[1]);
      if (u < en) {
        en = u;
        olur = s.olur;
        yon = Math.abs(((s.b[0] - s.a[0]) * (b.x - a.x) + (s.b[1] - s.a[1]) * (b.z - a.z)) / l / L);
      }
    }
    if (!olur || yon > 0.45) continue;
    bagla(i, j);
    gecit.push({ p: m, a: Math.atan2(-(b.x - a.x), b.z - a.z), g: L - 2.4, uc: [i, j], serbest: true });
    uclu.add(i).add(j);
    ust[bul(i)] = bul(j);
    orta.push(m);
  }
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
    const K = Math.ceil(r / 6);
    for (let u = -K; u <= K; u++)
      for (let v = -K; v <= K; v++)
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
  serbestGec(parcalar, d, gecit, y, cevre, bagla);
  const uclar = new Set(gecit.flatMap((g) => g.uc)),
    ugrak = yerler.flatMap((q): Ugrak[] => {
      if (!uygun(q.x, q.z, 0.25)) return [];
      // Avlu ve park banki kaldirimdan uzakta olabilir: arada duvar ve yol yoksa oraya yurunur
      const n = cevre(q.x, q.z, q.tur === "avlu" || q.uzak || (q.tur === "bank" && q.cins === "park") ? 17 : 6).find(
        (j) => !uclar.has(j) && d[j].k.length && acik(q, d[j]),
      );
      return n === undefined ? [] : [{ ...q, n }];
    });
  return { dugum: d, gecit, ugrak, ...y };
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
