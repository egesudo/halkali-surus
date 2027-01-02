// Yolun kasisleri: 5 cm'lik profil yola biner, tekerler onu yol gibi hisseder. Yerleri haritada kayitlidir (araclar/kasis.ts).
import type { KasisKaydi } from "../../ortak/bicim";
import type { Nokta } from "../../ortak/geo";
import { Yigin } from "./yol";

/** Profilin yol boyunca uzunlugu, m. Titresim seridi ardarda ince cubuklardir. */
export const KASIS_BOYU = [0.42, 3.6, 0.22, 4.6] as const,
  KASIS_YUK = [0.05, 0.05, 0.012, 0.05] as const,
  /** Titresim cubuklarinin yerleri, yol boyunca. */ CUBUK = [-2.4, -1.2, 0, 1.2, 2.4] as const;
/** u: kasisin ortasindan yol boyunca uzaklik. */
export function kasisYuk(t: KasisKaydi["t"], u: number): number {
  const L = KASIS_BOYU[t] / 2,
    a = Math.abs(u) / L;
  if (a >= 1) return 0;
  // Lastik kasis ve tumsek yay, gecit iki yani rampali duzluk, cubuk ince kutu
  const s = t === 3 ? Math.min(1, (1 - a) * L) : t === 2 ? Math.min(1, (1 - a) * 4) : Math.cos((a * Math.PI) / 2) ** (t ? 2 : 1);
  return KASIS_YUK[t] * (t === 3 ? s * s * (3 - 2 * s) : s);
}
/** Yuzey: yer, o noktadaki yolun mutlak yuksekligi. dusuk: kose basina profilin payi, goreli kottan dusulur. */
export function kasisKur(k: KasisKaydi, yer: (x: number, z: number) => number, y = new Yigin(), dusuk: number[] = []) {
  const c = Math.cos(k.a),
    s = Math.sin(k.a),
    yari = k.g / 200 - 0.06,
    L = KASIS_BOYU[k.t] / 2,
    n = k.t === 0 ? 8 : k.t === 2 ? 3 : 14,
    enine = [
      -yari,
      ...Array.from(
        { length: 2 * Math.ceil(yari / 1.2) - 1 },
        (_, i, l = Math.ceil(yari / 1.2)) => ((i + 1 - l) / l) * (yari - 0.25),
      ),
      yari,
    ];
  enine.splice(1, 0, 0.25 - yari);
  enine.splice(-1, 0, yari - 0.25);
  for (const o0 of k.t === 2 ? CUBUK : [0]) {
    const bas = y.k.length / 3,
      m = enine.length;
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * 2 * L,
        h0 = kasisYuk(k.t, u),
        e = (kasisYuk(k.t, u + 0.02) - kasisYuk(k.t, u - 0.02)) / 0.04;
      enine.forEach((o, j) => {
        const x = k.p[0] / 100 + c * (u + o0) - s * o,
          z = k.p[1] / 100 + s * (u + o0) + c * o,
          // Uclari ve yanlari yolun biraz altina girer, arada bosluk kalmaz
          h = j === 0 || j === m - 1 || i === 0 || i === n ? -0.006 : h0,
          l = Math.hypot(e, 1);
        y.kose(x, yer(x, z) + h, z, o / 1.6, u / 1.6, k.t === 0 ? [o + 50, 1] : [1], [(-e * c) / l, 1 / l, (-e * s) / l]);
        dusuk.push(h);
      });
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = bas + i * m + j;
        y.uc(a, a + 1, a + m);
        y.uc(a + 1, a + m + 1, a + m);
      }
  }
  return { y, dusuk };
}
/** Boyanin yonu: kasisin enine uzanan cizgi icin. */
export const enineYon = (k: KasisKaydi): { p: Nokta; a: number } => ({ p: [k.p[0] / 100, k.p[1] / 100], a: k.a + Math.PI / 2 });
