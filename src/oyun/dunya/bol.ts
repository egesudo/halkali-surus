// Zemin ucgenlerini arazi egrildikce boler. Karar yalniz kenarin iki ucuna bakar: kenari paylasan iki ucgen,
// ayri parcalarda bile, ayni yerden bolunur. Ucgenin icinde dogan kenarlarda pay kusakla buyur: siniri kil payi
// gecmeyen uzun bir kenarin yaninda bolme sonsuza gitmez.
import type { Arazi } from "../../ortak/arazi";
import type { Yigin } from "./yol";

export const PAY = 0.04;
const EN_KISA = 4,
  /** Bundan kisa kenar hic bolunmez; arasi yalniz belirgin sapmada. */ EN_AZ = 1,
  KABA = 0.07,
  EN_KUCUK = 6;

export function bol(y: Yigin, arazi: Arazi["oku"], pay = PAY) {
  const ekBoy = y.k.length ? y.ek.length / (y.k.length / 3) : 0,
    orta = new Map<number, number>(),
    kusak = new Map<number, number>(),
    { k, n, uv, ek } = y,
    yuk: number[] = [];
  const h = (i: number) => (yuk[i] ??= arazi(k[i * 3], k[i * 3 + 2]));
  const ad = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a),
    nesil = (a: number, b: number) => kusak.get(ad(a, b)) ?? 0;
  /** Kenar arazidan ayriliyorsa orta kosesi, yoksa -1. */
  const kes = (a: number, b: number): number => {
    if (a > b) [a, b] = [b, a];
    const no = ad(a, b),
      g = kusak.get(no) ?? 0,
      v = orta.get(no);
    if (v !== undefined) return v;
    let s = -1;
    const ax = k[a * 3],
      az = k[a * 3 + 2],
      dx = k[b * 3] - ax,
      dz = k[b * 3 + 2] - az;
    const uz = dx * dx + dz * dz,
      sinir = (uz >= EN_KISA * EN_KISA ? pay : KABA) * (1 + 0.4 * g);
    if (uz >= EN_AZ * EN_AZ) {
      const ha = h(a),
        hb = h(b);
      if ([0.25, 0.5, 0.75].some((t) => Math.abs(arazi(ax + dx * t, az + dz * t) - ha - (hb - ha) * t) > sinir)) {
        s = k.length / 3;
        if (g) {
          kusak.set(ad(a, s), g);
          kusak.set(ad(b, s), g);
        }
        const ara = (l: number[], b2: number, no: number) => (l[a * b2 + no] + l[b * b2 + no]) / 2;
        k.push(ara(k, 3, 0), ara(k, 3, 1), ara(k, 3, 2));
        n.push(ara(n, 3, 0), ara(n, 3, 1), ara(n, 3, 2));
        uv.push(ara(uv, 2, 0), ara(uv, 2, 1));
        for (let i = 0; i < ekBoy; i++) ek.push(ara(ek, ekBoy, i));
      }
    }
    orta.set(no, s);
    return s;
  };
  const son: number[] = [],
    is = y.s.slice();
  while (is.length) {
    const c = is.pop()!,
      b = is.pop()!,
      a = is.pop()!,
      m = [kes(a, b), kes(b, c), kes(c, a)],
      say = m.filter((q) => q >= 0).length;
    const g = Math.max(nesil(a, b), nesil(b, c), nesil(c, a)) + 1,
      ic = (u: number, v: number) => void kusak.set(ad(u, v), g);
    if (!say) {
      // Kenarlari oturan ama ortasi arazidan ayrilan ucgene orta kose
      const o = (e: number) => (k[a * 3 + e] + k[b * 3 + e] + k[c * 3 + e]) / 3,
        x = o(0),
        z = o(2),
        alan =
          Math.abs(
            (k[b * 3] - k[a * 3]) * (k[c * 3 + 2] - k[a * 3 + 2]) - (k[c * 3] - k[a * 3]) * (k[b * 3 + 2] - k[a * 3 + 2]),
          ) / 2;
      if (alan < EN_KUCUK || Math.abs(arazi(x, z) - (h(a) + h(b) + h(c)) / 3) <= pay * 1.5) {
        son.push(a, b, c);
        continue;
      }
      const s = k.length / 3,
        ort = (l: number[], b2: number, e: number) => (l[a * b2 + e] + l[b * b2 + e] + l[c * b2 + e]) / 3;
      k.push(x, o(1), z);
      n.push(ort(n, 3, 0), ort(n, 3, 1), ort(n, 3, 2));
      uv.push(ort(uv, 2, 0), ort(uv, 2, 1));
      for (let i = 0; i < ekBoy; i++) ek.push(ort(ek, ekBoy, i));
      ic(a, s);
      ic(b, s);
      ic(c, s);
      is.push(a, b, s, b, c, s, c, a, s);
      continue;
    }
    if (say === 3) {
      ic(m[0], m[1]);
      ic(m[1], m[2]);
      ic(m[2], m[0]);
      is.push(a, m[0], m[2], m[0], b, m[1], m[2], m[1], c, m[0], m[1], m[2]);
    } else {
      // Dondurerek: tek kesikte kesik ilk kenarda, iki kesikte saglam kenar sonda
      const i = say === 1 ? m.findIndex((q) => q >= 0) : (m.findIndex((q) => q < 0) + 1) % 3,
        [p, q, r] = [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ][i],
        x = m[i];
      if (say === 1) {
        ic(x, r);
        is.push(p, x, r, x, q, r);
      } else {
        const z = m[(i + 1) % 3];
        ic(x, z);
        ic(p, z);
        is.push(x, q, z, p, x, z, p, z, r);
      }
    }
  }
  y.s = son;
}
/** Koseleri araziye kaldirir; yukari bakan normaller egime yatar. */
export function yasla(y: Yigin, a: Arazi, kaldir = true) {
  const { k, n } = y;
  for (let i = 0; i < k.length; i += 3) {
    if (n[i + 1] > 0.99) {
      const [dx, dz] = a.egim(k[i], k[i + 2]),
        L = Math.hypot(dx, 1, dz);
      n[i] = -dx / L;
      n[i + 1] = 1 / L;
      n[i + 2] = -dz / L;
    }
    if (kaldir) k[i + 1] += a.oku(k[i], k[i + 2]);
  }
}
