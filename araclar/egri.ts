// Arac yollarinin kirik cizgisini egriye cevirir. Kavsak dugumleri oynamaz; eklenen dugumlerin numarasi eksidir.
// Kotlar duz cizgide hesaplanmistir; egri onlari yol boyunca ayni yerde tasir, egim degismez.
import { uzaklik, type Nokta } from "../src/ortak/geo";
import { SURULEBILIR, type Yol } from "./yollar";

/** Cizginin gercek egriden ayrilabilecegi en cok uzaklik, m. */
export const SAPMA = 0.03;
/** Bundan sert kirik sokak kosesidir: dugumden gecen egri yerine yay doner. */
const KOSE = Math.PI / 4;
/** Yay, kosedeki dugumden en cok bu kadar iceri girer, m. */
export const KOSE_PAYI = 1;
/** Bu acidan kucuk kirik gozle secilmez. */
const DUZ = 0.8 / 57.3;

const aciFarki = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const yon = (a: Nokta, b: Nokta) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** a'dan b'ye, uclarda ta ve tb yonunde giden egri ve kac parcada cizilecegi. */
function egri(a: Nokta, b: Nokta, ta: number, tb: number): { n: number; oku: (t: number) => Nokta } {
  const L = uzaklik(a, b),
    y = yon(a, b),
    donus = Math.abs(aciFarki(y, ta)) + Math.abs(aciFarki(y, tb));
  if (donus < DUZ || L < 1.5) return { n: 1, oku: (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] };
  const k = L / 3 / Math.max(0.7, Math.cos(donus / 4)),
    c: Nokta = [a[0] + Math.cos(ta) * k, a[1] + Math.sin(ta) * k],
    d: Nokta = [b[0] - Math.cos(tb) * k, b[1] - Math.sin(tb) * k];
  return {
    // n parcali kirisin sapmasi ~ L * donus / (8 n^2)
    n: Math.max(1, Math.min(Math.ceil(Math.sqrt((L * donus) / (8 * SAPMA))), Math.ceil(L))),
    oku: (t) => {
      const s = 1 - t,
        [A, B, C, D] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      return [A * a[0] + B * c[0] + C * d[0] + D * b[0], A * a[1] + B * c[1] + C * d[1] + D * b[1]];
    },
  };
}

/** dolu: bina ici; verilirse oraya giren egri cizilmez. */
export function egrile(yollar: Yol[], no: { n: number }, dolu?: (q: Nokta) => boolean): Yol[] {
  const arac = (y: Yol) => y.sinif <= SURULEBILIR && y.p.length > 1,
    /** Dugume bagli kollar: komsu noktanin yeri ve yolu. */ kol = new Map<number, { y: Yol; q: Nokta }[]>();
  /** Haritanin kendi dugumleri; aradakiler yalniz kot tasir. */
  const asil = new Map(
    yollar.filter(arac).map((y) => [y, y.dugum.flatMap((d, i) => (d > 0 || i === 0 || i === y.dugum.length - 1 ? [i] : []))]),
  );
  for (const [y, l] of asil)
    l.forEach((i, s) => {
      for (const j of [l[s - 1], l[s + 1]])
        if (j !== undefined && uzaklik(y.p[j], y.p[i]) > 0.05)
          kol.set(y.dugum[i], [...(kol.get(y.dugum[i]) ?? []), { y, q: y.p[j] }]);
    });
  return yollar.map((y0) => {
    const secili = asil.get(y0);
    if (!secili) return y0;
    const y = { ...y0, p: secili.map((i) => y0.p[i]), dugum: secili.map((i) => y0.dugum[i]), y: secili.map((i) => y0.y[i]) },
      n = y.p.length,
      /** Dugumdeki yon; yoksa orada kirik kalir. */ teget: (number | undefined)[] = [],
      kose = new Map<number, Nokta[]>();
    for (let i = 0; i < n; i++) {
      const k = kol.get(y.dugum[i]) ?? [],
        o = y.p[i - 1] ?? k.find((e) => e.y !== y0)?.q,
        s = y.p[i + 1] ?? k.find((e) => e.y !== y0)?.q;
      // Yalniz iki kolun bulustugu yer: kavsak ve cikmaz kirik kalir
      if (k.length !== 2 || !o || !s) continue;
      const a = yon(o, y.p[i]),
        b = yon(y.p[i], s),
        f = aciFarki(a, b),
        [La, Lb] = [uzaklik(o, y.p[i]), uzaklik(y.p[i], s)];
      if (Math.abs(f) <= KOSE) {
        // Uzun kol duz kalir, donus kisa kola biner
        teget[i] = a + (f * Lb) / (La + Lb);
        continue;
      }
      if (i === 0 || i === n - 1) continue;
      const yarim = Math.abs(f) / 2,
        r = Math.min(
          y.g / 2 + 1,
          KOSE_PAYI / (1 / Math.cos(Math.min(yarim, 1.45)) - 1),
          (0.45 * Math.min(La, Lb)) / Math.tan(Math.min(yarim, 1.5)),
        ),
        T = r * Math.tan(Math.min(yarim, 1.5));
      if (T < 0.3 || yarim > 1.5) continue;
      const bas: Nokta = [y.p[i][0] - Math.cos(a) * T, y.p[i][1] - Math.sin(a) * T],
        yan = a + (Math.sign(f) * Math.PI) / 2,
        m: Nokta = [bas[0] + Math.cos(yan) * r, bas[1] + Math.sin(yan) * r],
        adim = 2 * Math.max(1, Math.ceil(Math.abs(f) / 2 / Math.max(0.2, 2 * Math.acos(Math.max(0, 1 - SAPMA / r)))));
      kose.set(
        i,
        Array.from({ length: adim + 1 }, (_, j) => {
          const q = a + (f * j) / adim - (Math.sign(f) * Math.PI) / 2;
          return [m[0] + Math.cos(q) * r, m[1] + Math.sin(q) * r] as Nokta;
        }),
      );
    }
    const p: Nokta[] = [],
      d: number[] = [],
      h: number[] = [],
      koy = (q: Nokta, dugum: number) => {
        p.push(q);
        d.push(dugum);
      };
    /** Duz cizgideki kot dizisi: [yol payi, kot]. */
    const dizi = (i: number): [number, number][] => {
      const L = uzaklik(y.p[i - 1], y.p[i]) || 1;
      return y0.p.slice(secili[i - 1], secili[i] + 1).map((q, j) => [uzaklik(y.p[i - 1], q) / L, y0.y[secili[i - 1] + j]]);
    };
    for (let i = 0; i < n; i++) {
      const k = kose.get(i);
      if (i) {
        const A = y.p[i - 1],
          B = y.p[i],
          L = uzaklik(A, B) || 1,
          onceki = kose.get(i - 1),
          bas = onceki ? onceki.at(-1)! : A,
          son = k ? k[0] : B,
          [t0, t1] = [uzaklik(A, bas) / L, 1 - uzaklik(B, son) / L],
          duz = yon(A, B),
          e = egri(bas, son, onceki ? duz : (teget[i - 1] ?? duz), k ? duz : (teget[i] ?? duz)),
          pay = dizi(i)
            .slice(1, -1)
            .map(([t]) => (t - t0) / (t1 - t0));
        for (let j = 1, l = pay.slice(); j < e.n; j++) if (!l.some((t) => Math.abs(t - j / e.n) < 0.25 / e.n)) pay.push(j / e.n);
        for (const t of pay.filter((t) => t > 1e-3 && t < 1 - 1e-3).sort((a, b) => a - b)) koy(e.oku(t), no.n--);
      }
      if (k) k.forEach((q, j) => koy(q, j === k.length >> 1 ? y.dugum[i] : no.n--));
      else koy(y.p[i], y.dugum[i]);
    }
    // Binanin icinden gecen egri yerine haritanin kendi cizgisi kalir
    if (dolu && p.some((q, i) => d[i] < 0 && dolu(q))) return y0;
    // Kot, iki dugum arasinda yol payina gore tasinir
    for (let i = 1, j = 0; i < n; i++) {
      const s = d.indexOf(y.dugum[i], j + 1),
        u = [0];
      for (let m = j + 1; m <= s; m++) u.push(u.at(-1)! + uzaklik(p[m - 1], p[m]));
      const l = dizi(i);
      for (let m = j; m <= s; m++) {
        const t = u[m - j] / (u.at(-1)! || 1);
        let q = 1;
        while (q < l.length - 1 && l[q][0] < t) q++;
        const [[a, v], [b, w]] = [l[q - 1], l[q]];
        h[m] =
          m === j ? y.y[i - 1] : m === s ? y.y[i] : b - a < 1e-9 ? w : v + (w - v) * Math.max(0, Math.min(1, (t - a) / (b - a)));
      }
      j = s;
    }
    return { ...y, p, dugum: d, y: h };
  });
}
