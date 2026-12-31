// Asfalta tasan bina izini geri ceker: OSM'de cati izi cogu yerde duvardan genistir, dar sokagin genisligi de tahmindir.
import C from "clipper-lib";
import { alan, uzaklik, type Nokta } from "../src/ortak/geo";
import type { Bina } from "./binalar";
import type { Yol } from "./yollar";

const O = 1000,
  H = 20,
  /** Duvar ile asfalt kenari arasinda en az kalan yer. */ PAY = 0.6,
  /** Bundan alcak tabanli binanin altindan arac gecmez. */ ACIK = 4;
type Y = { X: number; Y: number }[];
const cev = (p: Nokta[]): Y => p.map((q) => ({ X: Math.round(q[0] * O), Y: Math.round(q[1] * O) }));

/** Uc noktasi cizgiden `d`den az ayrilan koseyi atar. */
function sadelestir(p: Nokta[], d: number): Nokta[] {
  const l = p.slice();
  for (let i = 0; l.length > 4 && i < l.length;) {
    const a = l[(i + l.length - 1) % l.length],
      b = l[i],
      c = l[(i + 1) % l.length],
      L = uzaklik(a, c);
    if (uzaklik(a, b) < 0.05 || (L > 0.1 && Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L < d))
      l.splice(i, 1);
    else i++;
  }
  return l;
}
/** Binalarin izini yerinde duzeltir; kac binanin kisaldigini ve atilan alani verir. */
export function geriCek(binalar: Bina[], yollar: Yol[]): { bina: number; alan: number; enCok: number } {
  const iz = new Map<string, { a: Nokta; b: Nokta; g: number }[]>();
  for (const y of yollar) {
    if (y.sinif < 0 || y.sinif > 4 || y.kot !== 0) continue;
    const g = y.g / 2 + PAY;
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]];
      for (let u = Math.floor((Math.min(a[0], b[0]) - g) / H); u <= Math.floor((Math.max(a[0], b[0]) + g) / H); u++)
        for (let v = Math.floor((Math.min(a[1], b[1]) - g) / H); v <= Math.floor((Math.max(a[1], b[1]) + g) / H); v++) {
          const k = `${u},${v}`,
            l = iz.get(k);
          if (l) l.push({ a, b, g });
          else iz.set(k, [{ a, b, g }]);
        }
    }
  }
  const s = { bina: 0, alan: 0, enCok: 0 };
  for (const b of binalar) {
    if (b.taban >= ACIK || b.delik.length) continue;
    const xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1]),
      l = new Set<{ a: Nokta; b: Nokta; g: number }>();
    for (let u = Math.floor(Math.min(...xs) / H); u <= Math.floor(Math.max(...xs) / H); u++)
      for (let v = Math.floor(Math.min(...zs) / H); v <= Math.floor(Math.max(...zs) / H); v++)
        for (const q of iz.get(`${u},${v}`) ?? []) l.add(q);
    if (!l.size) continue;
    const c = new C.Clipper(),
      r: Y[] = [];
    c.AddPath(cev(b.p) as never, C.PolyType.ptSubject, true);
    for (const q of l) {
      // Parcanin iki ucuna biraz pay: virajda serit dikdortgenleri arasinda kama kalmasin
      const L = uzaklik(q.a, q.b);
      if (L < 0.05) continue;
      const u: Nokta = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L],
        e = 0.5,
        k = (p: Nokta, i: number, j: number): Nokta => [p[0] + u[0] * i - u[1] * j, p[1] + u[1] * i + u[0] * j];
      c.AddPath(cev([k(q.a, -e, -q.g), k(q.b, e, -q.g), k(q.b, e, q.g), k(q.a, -e, q.g)]) as never, C.PolyType.ptClip, true);
    }
    c.Execute(C.ClipType.ctDifference as never, r as never, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    const once = Math.abs(alan(b.p)),
      en = r.map((q) => q.map((v): Nokta => [v.X / O, v.Y / O])).sort((p, q) => Math.abs(alan(q)) - Math.abs(alan(p)))[0],
      p = en && sadelestir(en, 0.12),
      kalan = p ? Math.abs(alan(p)) : 0;
    if (once - kalan < 0.05) continue;
    // Yarisindan cogu gidecekse yol genisligi yanlistir: bina oldugu gibi kalir
    if (kalan < once * 0.5 || p.length < 3) continue;
    b.p = Math.sign(alan(p)) === Math.sign(alan(b.p)) ? p : p.reverse();
    s.bina++;
    s.alan += once - kalan;
    s.enCok = Math.max(s.enCok, 1 - kalan / once);
  }
  return s;
}
