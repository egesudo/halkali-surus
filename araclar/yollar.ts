import { icinde, kesisim, uzaklik, sinirda, type Nokta } from "../src/ortak/geo";
import { sayi, type Duzeltmeler } from "./binalar";
import { egrile } from "./egri";
import type { Ham } from "./oku";

export interface Yol {
  kimlik: number;
  sinif: number;
  g: number;
  kot: -1 | 0 | 1;
  tekYon: boolean;
  serit: number;
  ad: string;
  dugum: number[];
  p: Nokta[];
  y: number[];
  /** Kilit tasi, parke ya da arnavut kaldirimi kapli. */ tas?: boolean;
}

const GENISLIK: Record<string, number> = {
  primary: 10.5,
  secondary: 9,
  tertiary: 8,
  residential: 6,
  unclassified: 6,
  living_street: 5,
  service: 4,
  primary_link: 5,
  secondary_link: 5,
  tertiary_link: 5,
  pedestrian: 4,
  footway: 2,
  path: 1.6,
  steps: 2,
  cycleway: 2,
};
const SINIF: Record<string, number> = {
  primary: 0,
  secondary: 1,
  tertiary: 2,
  primary_link: 3,
  secondary_link: 3,
  tertiary_link: 3,
  residential: 4,
  unclassified: 4,
  living_street: 4,
  service: 5,
  pedestrian: 6,
  footway: 7,
  path: 7,
  steps: 7,
  cycleway: 8,
};
const TAS = /^(paving_stones|sett|cobblestone|unhewn_cobblestone)/;
/** Bu sinifa kadar olan yollarda arac gider. */
export const SURULEBILIR = 5;
export const ACIKLIK = 4.5;
const KAT = 6,
  EGIM = 0.08,
  EGIM_DAR = 0.12;

export function genislik(t: Record<string, string>): number {
  const s = SINIF[t.highway] <= SURULEBILIR ? sayi(t.lanes) : undefined;
  return s ? Math.max(3.5, s * 3.25) : GENISLIK[t.highway];
}

function katman(t: Record<string, string>): number {
  const l = parseInt(t.layer ?? "0", 10) || 0;
  if (t.bridge && t.bridge !== "no") return Math.max(l, 1);
  if (t.tunnel && t.tunnel !== "no" && t.tunnel !== "building_passage") return Math.min(l, -1);
  return 0;
}

export interface Capraz {
  a: number;
  b: number;
  p: Nokta;
  fark: number;
  kotFarkli: boolean;
}
/** Dugum paylasmadan ust uste gecen surulebilir yollar. */
export function caprazlar(yollar: Yol[]): Capraz[] {
  const H = 60,
    iz = new Map<string, [Yol, number][]>(),
    s: Capraz[] = [],
    gor = new Set<string>();
  for (const y of yollar)
    if (y.sinif <= SURULEBILIR)
      for (let i = 1; i < y.p.length; i++) {
        const [a, b] = [y.p[i - 1], y.p[i]];
        for (let u = Math.floor(Math.min(a[0], b[0]) / H); u <= Math.floor(Math.max(a[0], b[0]) / H); u++)
          for (let v = Math.floor(Math.min(a[1], b[1]) / H); v <= Math.floor(Math.max(a[1], b[1]) / H); v++) {
            const k = `${u},${v}`,
              l = iz.get(k) ?? [];
            for (const [o, j] of l) {
              if (o === y && Math.abs(i - j) < 2) continue;
              const c = o.p[j - 1],
                d = o.p[j],
                q = kesisim(a, b, c, d),
                ad = `${y.kimlik}/${i}/${o.kimlik}/${j}`;
              if (!q || gor.has(ad)) continue;
              gor.add(ad);
              const ya = y.y[i - 1] + ((y.y[i] - y.y[i - 1]) * uzaklik(a, q)) / uzaklik(a, b),
                yb = o.y[j - 1] + ((o.y[j] - o.y[j - 1]) * uzaklik(c, q)) / uzaklik(c, d);
              s.push({ a: y.kimlik, b: o.kimlik, p: q, fark: Math.abs(ya - yb), kotFarkli: y.kot !== o.kot });
            }
            l.push([y, i]);
            iz.set(k, l);
          }
      }
  return s;
}

/** Nokta yere oturan bir binanin icinde mi. */
function binaIci(l: Ham["binalar"]): (q: Nokta) => boolean {
  const H = 40,
    g = new Map<string, Ham["binalar"]>();
  for (const b of l) {
    const [x0, z0, x1, z1] = kutusu(b.p);
    for (let u = Math.floor(x0 / H); u <= x1 / H; u++)
      for (let v = Math.floor(z0 / H); v <= z1 / H; v++) {
        const k = `${u},${v}`;
        g.set(k, [...(g.get(k) ?? []), b]);
      }
  }
  return (q) =>
    (g.get(`${Math.floor(q[0] / H)},${Math.floor(q[1] / H)}`) ?? []).some(
      (b) => !b.etiket.min_height && !b.etiket["building:min_level"] && icinde(q, b.p) && !b.delik?.some((d) => icinde(q, d)),
    );
}
/** egri: kirik cizgi egriye cevrilir; karsilastirma icin kapatilabilir. */
export function yolKur(h: Ham, d: Duzeltmeler, egri = true): Yol[] {
  const yakin = (p: Nokta[]) => p.some((q) => sinirda(q));
  const yollar: Yol[] = h.yollar
    .filter((o) => o.etiket.highway in SINIF && !d.silYol.includes(o.kimlik) && o.etiket.area !== "yes" && yakin(o.p))
    .map((o) => {
      const t = o.etiket,
        sinif = SINIF[t.highway],
        g = d.yolGenislik[o.kimlik] ?? genislik(t);
      return {
        kimlik: o.kimlik,
        sinif,
        g,
        kot: Math.sign(katman(t)) as -1 | 0 | 1,
        tekYon: t.oneway === "yes" || t.junction === "roundabout",
        serit: Math.max(1, Math.round(g / 3.25)),
        ad: t.name ?? "",
        dugum: o.dugum,
        p: o.p,
        y: [],
        ...(sinif <= SURULEBILIR && TAS.test(t.surface ?? "") && { tas: true }),
      };
    });
  const etiket = new Map(h.yollar.map((o) => [o.kimlik, o.etiket]));
  const komsu = new Map<number, [number, number][]>(),
    sabit = new Map<number, number>();
  const ekle = (a: number, b: number, u: number) => {
    if (!komsu.has(a)) komsu.set(a, []);
    komsu.get(a)!.push([b, u]);
  };
  const bagla = () => {
    komsu.clear();
    for (const y of yollar) {
      if (y.sinif > SURULEBILIR) continue;
      for (let i = 1; i < y.p.length; i++) {
        const u = uzaklik(y.p[i - 1], y.p[i]);
        ekle(y.dugum[i - 1], y.dugum[i], u);
        ekle(y.dugum[i], y.dugum[i - 1], u);
      }
    }
  };
  bagla();
  for (const y of yollar)
    if (y.sinif <= SURULEBILIR) {
      const k = katman(etiket.get(y.kimlik)!) * KAT;
      if (k) for (const i of y.dugum) if (Math.abs(k) > Math.abs(sabit.get(i) ?? 0)) sabit.set(i, k);
    }
  // Kopru ve tunel uclarindan yol agi boyunca sabit egimle inen kot.
  let binen = new Map<number, number>();
  const yay = (isaret: number, egim: number) => {
    const s = new Map<number, number>(),
      q = new Map([...binen, ...sabit].filter(([, k]) => k * isaret > 0).map(([i, k]) => [i, Math.abs(k)]));
    // En yuksek once: ikili yigin; eskiyen kayit cikinca atlanir
    const y: [number, number][] = [],
      it = (i: number, k: number) => {
        let c = y.push([i, k]) - 1;
        for (let a = (c - 1) >> 1; c > 0 && y[a][1] < y[c][1]; c = a, a = (c - 1) >> 1) [y[a], y[c]] = [y[c], y[a]];
      },
      cek = () => {
        const en = y[0],
          son = y.pop()!;
        if (y.length) {
          y[0] = son;
          for (let c = 0; ;) {
            const l = 2 * c + 1,
              b = l + 1 < y.length && y[l + 1][1] > y[l][1] ? l + 1 : l;
            if (l >= y.length || y[b][1] <= y[c][1]) break;
            [y[b], y[c]] = [y[c], y[b]];
            c = b;
          }
        }
        return en;
      };
    for (const [i, k] of q) it(i, k);
    while (y.length) {
      const [i, b] = cek();
      if (s.has(i)) continue;
      s.set(i, b);
      for (const [j, u] of komsu.get(i) ?? []) {
        const k = b - u * egim;
        if (k > 0 && !s.has(j) && k > (q.get(j) ?? 0)) {
          q.set(j, k);
          it(j, k);
        }
      }
    }
    return s;
  };
  const kotla = (egim: number) => {
    const U = yay(1, egim),
      A = yay(-1, egim),
      kot = (i: number) => sabit.get(i) ?? binen.get(i) ?? (U.get(i) ?? 0) - (A.get(i) ?? 0);
    for (const y of yollar) y.y = y.sinif <= SURULEBILIR ? y.dugum.map(kot) : y.p.map(() => y.kot * KAT);
  };
  // Yamaca oturan ayak yerden az yuksektir; tabliye oradan kopru kotuna egimle cikar
  const ayaklar = new Map(Object.entries(d.ayak).map(([i, k]) => [Number(i), k]));
  for (const [i, k] of ayaklar) if (sabit.has(i)) sabit.set(i, k);
  const tabliye = (y: Yol, j: number, q: Nokta, k: number) => {
    const uc = [j - 1, j].filter((i) => ayaklar.has(y.dugum[i]));
    if (!uc.length) return k;
    return Math.min(KAT, ...uc.map((i) => ayaklar.get(y.dugum[i])! + EGIM * uzaklik(y.p[i], q)));
  };
  // Rampaya deginen yollar sik dugumle hesaplanir: uzun bir kenarin ortasinda egim biter, kot dogru kalir
  const no = { n: -1 },
    sik = new Set<number>();
  const sikla = () => {
    let n = 0;
    yollar.forEach((y, i) => {
      if (sik.has(i) || y.sinif > SURULEBILIR || !y.y.some((v) => v > 0) || y.y.some((v) => v < 0)) return;
      sik.add(i);
      n++;
      const s = (yollar[i] = siklastir(y, no));
      // Iki ucu da sabit kenar (kopru tabliyesi, tunel) boydan boya sabittir
      for (let j = 1; j < y.dugum.length; j++) {
        if (!sabit.has(y.dugum[j - 1]) || !sabit.has(y.dugum[j])) continue;
        const ilk = s.p.indexOf(y.p[j - 1]),
          son = s.p.indexOf(y.p[j], ilk + 1);
        for (let k = ilk + 1; k < son; k++) sabit.set(s.dugum[k], tabliye(y, j, s.p[k], s.y[k]));
      }
    });
    if (n) bagla();
    return n;
  };
  // Altindan gecilen bir tabliyenin acikligini bozan kolun ucundan kisilir
  const kisa = new Map<string, number>(),
    dar = (pay = 0) => caprazlar(yollar).reduce((t, c) => t + (c.kotFarkli ? Math.max(0, ACIKLIK + pay - c.fark) : 0), 0);
  const kur = (egim: number) => {
    binen = new Map();
    kotla(egim);
    let once = "";
    for (let i = 0; i < 6; i++) {
      // Ana yola binen kol onun kotunu alir; kolun gerisi ve bagli ara yol oradan ayni egimle iner
      const n = sikla();
      if (n) kotla(egim);
      const z = binenKotlar(yollar);
      binen = new Map();
      for (const [ad, l] of z)
        for (const [d, k] of l.slice(0, Math.max(0, l.length - (kisa.get(ad) ?? 0))))
          binen.set(d, Math.max(k, binen.get(d) ?? 0));
      kotla(egim);
      const simdi = JSON.stringify([...binen]);
      if (!n && simdi === once) break;
      once = simdi;
    }
    return [...binenKotlar(yollar).keys()];
  };
  let egim = EGIM,
    kollar = kur(egim);
  if (dar() > 0) kollar = kur((egim = EGIM_DAR));
  // Dosemenin kalinligi ve kenari da hesaba girsin diye fazladan pay aranir
  for (let tur = 0, d = dar(0.35); d > 0 && tur < 12; tur++) {
    let en = "";
    const yer = caprazlar(yollar).filter((c) => c.kotFarkli && c.fark < ACIKLIK + 0.35);
    for (const ad of kollar) {
      const y = yollar.find((y) => y.kimlik === Number(ad.split("/")[0]))!;
      if (!y.p.some((q) => yer.some((c) => uzaklik(c.p, q) < 60))) continue;
      const k = kisa.get(ad) ?? 0;
      kisa.set(ad, k + 1);
      kur(egim);
      const kalan = dar(0.35);
      if (kalan < d - 0.02) {
        d = kalan;
        en = ad;
      }
      kisa.set(ad, k);
    }
    if (en) kisa.set(en, (kisa.get(en) ?? 0) + 1);
    kur(egim);
    if (!en) break;
  }
  yollar.forEach((y, i) => (yollar[i] = sadelestir(y)));
  yanasikEsitle(yollar, no);
  return egri ? egrile(yollar, no, binaIci(h.binalar)) : yollar;
}

/** Yola 4 m'de bir ara dugum koyar; ara dugum numaralari eksidir. */
function siklastir(y: Yol, no: { n: number }): Yol {
  const d: number[] = [],
    p: Nokta[] = [],
    h: number[] = [];
  y.p.forEach((b, i) => {
    if (i) {
      const a = y.p[i - 1],
        n = Math.ceil(uzaklik(a, b) / 4);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        d.push(no.n--);
        p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        h.push(y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t);
      }
    }
    d.push(y.dugum[i]);
    p.push(b);
    h.push(y.y[i]);
  });
  return { ...y, dugum: d, p, y: h };
}
/** Kotu iki yanindakinin dogrusunda kalan ara dugumleri atar. */
function sadelestir(y: Yol): Yol {
  const kal: number[] = [0];
  let u = 0;
  for (let i = 1; i < y.p.length - 1; i++) {
    const [a, L] = [kal[kal.length - 1], uzaklik(y.p[i], y.p[i + 1])];
    u += uzaklik(y.p[i - 1], y.p[i]);
    const h = y.y[a] + ((y.y[i + 1] - y.y[a]) * u) / (u + L);
    if (y.dugum[i] > 0 || Math.abs(h - y.y[i]) > 0.01) {
      kal.push(i);
      u = 0;
    }
  }
  kal.push(y.p.length - 1);
  return { ...y, dugum: kal.map((i) => y.dugum[i]), p: kal.map((i) => y.p[i]), y: kal.map((i) => y.y[i]) };
}
/** q'nun a-b dogrusundaki izdusumu: 0 a'da, 1 b'de. */
const iz = (q: Nokta, a: Nokta, b: Nokta) =>
  ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1);
/** Buyukten kucuge: ust uste binen iki yoldan ilki kotu belirler. */
const once = (a: Yol, b: Yol) => a.sinif - b.sinif || b.g - a.g || a.kimlik - b.kimlik;
/**
 * Bir ucuyla yuksek bir ana yola baglanan kolun, o yolun asfaltina bindigi surece dugumlerinin alacagi kotlar.
 * Anahtar: kimlik/yon; degerler baglanti ucundan uzaklasan sirada [dugum, kot].
 */
const kutusu = (p: Nokta[]): [number, number, number, number] => {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of p) {
    x0 = Math.min(x0, x);
    z0 = Math.min(z0, z);
    x1 = Math.max(x1, x);
    z1 = Math.max(z1, z);
  }
  return [x0, z0, x1, z1];
};
export function binenKotlar(yollar: Yol[]): Map<string, [dugum: number, kot: number][]> {
  const r = new Map<string, [number, number][]>(),
    yuksek = yollar.filter((y) => y.sinif <= SURULEBILIR && y.kot >= 0 && y.y.some((h) => h > 0.3)),
    dugumde = new Map<number, Set<Yol>>(),
    kutu = new Map(yuksek.map((y) => [y, kutusu(y.p)]));
  for (const y of yuksek)
    for (const d of y.dugum) {
      const l = dugumde.get(d);
      if (l) l.add(y);
      else dugumde.set(d, new Set([y]));
    }
  for (const y of yollar) {
    if (y.sinif > SURULEBILIR || y.kot) continue;
    for (const yon of [1, -1]) {
      const bas = yon > 0 ? 0 : y.p.length - 1;
      const bagli = [...(dugumde.get(y.dugum[bas]) ?? [])].filter((o) => o !== y && once(o, y) < 0);
      if (!bagli.length) continue;
      const kendi = kutusu(y.p),
        ustun = yuksek.filter((o) => {
          const k = kutu.get(o)!,
            pay = (o.g + y.g) / 2 + 0.1;
          return (
            kendi[0] < k[2] + pay &&
            kendi[2] > k[0] - pay &&
            kendi[1] < k[3] + pay &&
            kendi[3] > k[1] - pay &&
            o !== y &&
            once(o, y) < 0
          );
        });
      const zincir: [number, number][] = [];
      for (let i = bas + yon; i > 0 && i < y.p.length - 1; i += yon) {
        const [qx, qz] = y.p[i],
          [ax, az] = [y.p[i][0] - y.p[i - yon][0], y.p[i][1] - y.p[i - yon][1]];
        let en = Infinity,
          kot = 0;
        for (const o of ustun) {
          for (let j = 1; j < o.p.length; j++) {
            const [a, b] = [o.p[j - 1], o.p[j]],
              [dx, dz] = [b[0] - a[0], b[1] - a[1]],
              T = iz(y.p[i], a, b);
            // Yolun ucundan otesi binme sayilmaz; iki parca arasindaki kirigin disi sayilir
            if (T < 0 || (T > 1 && !(j + 1 < o.p.length && iz(y.p[i], b, o.p[j + 1]) < 0))) continue;
            const t = Math.min(1, T),
              u = Math.hypot(a[0] + dx * t - qx, a[1] + dz * t - qz),
              m = u - (o.g + y.g) / 2;
            if (m > 0 || m >= en) continue;
            // Acili kol ancak baglandigi ana yolun asfaltindayken onun kotundadir
            if (
              (u > o.g / 2 + 0.5 || !bagli.includes(o)) &&
              Math.abs(ax * dx + az * dz) < 0.85 * Math.hypot(ax, az) * Math.hypot(dx, dz)
            )
              continue;
            en = m;
            kot = o.y[j - 1] + (o.y[j] - o.y[j - 1]) * t;
          }
        }
        if (en === Infinity) break;
        if (kot > 0.05) zincir.push([y.dugum[i], kot]);
      }
      if (zincir.length) r.set(`${y.kimlik}/${yon}`, zincir);
    }
  }
  return r;
}
/** Birbirinin ustune binen kotlu yollar (katilma, ayrilma) ayni yukseklikte olsun: kucuk yol buyugune uyar, egim yumusak kalir. */
export function yanasikEsitle(yollar: Yol[], no = { n: -1 }): number[] {
  const atlanan: number[] = [],
    kotlu = yollar.filter((y) => y.sinif <= SURULEBILIR && y.kot >= 0 && y.y.some((h) => Math.abs(h) > 0.05)),
    say = new Map<number, number>();
  for (const y of yollar) if (y.sinif <= SURULEBILIR) for (const d of y.dugum) say.set(d, (say.get(d) ?? 0) + 1);
  const degisen: { y: Yol; eski: Pick<Yol, "dugum" | "p" | "y"> }[] = [],
    dar = () =>
      new Set(
        caprazlar(yollar)
          .filter((c) => c.kotFarkli && c.fark < ACIKLIK - 1e-6)
          .flatMap((c) => [c.a, c.b]),
      ),
    onceDar = dar();
  const sirali = [...kotlu].sort(once);
  sirali.forEach((asil, sira) => {
    const y = siklastir(asil, no);
    const sabit = new Map<number, number>(),
      uc = new Set(y.dugum.filter((d) => d > 0));
    let oynadi = false;
    y.dugum.forEach((d, i) => {
      if (i === 0 || i === y.dugum.length - 1 || (say.get(d) ?? 0) > 1) sabit.set(i, y.y[i]);
    });
    y.p.forEach((q, i) => {
      if (sabit.has(i)) return;
      for (const o of sirali.slice(0, sira))
        for (let j = 1; j < o.p.length; j++) {
          const a = o.p[j - 1],
            b = o.p[j];
          if (
            Math.min(a[0], b[0]) - q[0] > 12 ||
            q[0] - Math.max(a[0], b[0]) > 12 ||
            Math.min(a[1], b[1]) - q[1] > 12 ||
            q[1] - Math.max(a[1], b[1]) > 12
          )
            continue;
          const dx = b[0] - a[0],
            dz = b[1] - a[1],
            t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1);
          if (t < 0 || t > 1 || Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]) > (o.g + y.g) / 2 + 0.2) continue;
          const h = o.y[j - 1] + (o.y[j] - o.y[j - 1]) * t;
          if (Math.abs(h - y.y[i]) < (o.dugum.some((d) => uc.has(d)) ? 4.4 : 1.8)) {
            if (Math.abs(h - y.y[i]) > 0.03) oynadi = true;
            sabit.set(i, h);
            return;
          }
        }
    });
    if (!oynadi) return;
    const u = [0];
    for (let i = 1; i < y.p.length; i++) u.push(u[i - 1] + uzaklik(y.p[i - 1], y.p[i]));
    const h2 = y.y.map((h, i) => {
      if (sabit.has(i)) return sabit.get(i)!;
      let alt = -99,
        ust = 99;
      for (const [j, v] of sabit) {
        const e = 0.08 * Math.abs(u[i] - u[j]);
        alt = Math.max(alt, v - e);
        ust = Math.min(ust, v + e);
      }
      return alt > ust ? (alt + ust) / 2 : Math.max(alt, Math.min(ust, h));
    });
    // Duzeltme yolu dikey bir basamaga ceviriyorsa eski kot kalir
    if (h2.every((h, i) => !i || Math.abs(h - h2[i - 1]) <= 0.14 * (u[i] - u[i - 1]) + 0.01)) {
      degisen.push({ y: asil, eski: { dugum: asil.dugum, p: asil.p, y: asil.y } });
      Object.assign(asil, { dugum: y.dugum, p: y.p, y: h2 });
    } else atlanan.push(y.kimlik);
  });
  if (degisen.length) {
    const d = dar();
    for (const { y, eski } of degisen)
      if (d.has(y.kimlik) && !onceDar.has(y.kimlik)) {
        Object.assign(y, eski);
        atlanan.push(y.kimlik);
      }
  }
  return atlanan;
}
