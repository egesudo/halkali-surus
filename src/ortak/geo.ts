export type Nokta = [x: number, z: number];

export const KUTU = { guney: 41.0145, kuzey: 41.0385, bati: 28.7625, dogu: 28.7985 };
const ENLEM0 = (KUTU.guney + KUTU.kuzey) / 2;
const BOYLAM0 = (KUTU.bati + KUTU.dogu) / 2;
const KX = 111320 * Math.cos((ENLEM0 * Math.PI) / 180);
const KZ = 111050;
export const YARIM_X = (KUTU.dogu - BOYLAM0) * KX;
export const YARIM_Z = (ENLEM0 - KUTU.guney) * KZ;

/** Enlem/boylamdan metreye; x dogu, z guney, baslangic kutunun ortasi. */
export const izdusur = (enlem: number, boylam: number): Nokta => [(boylam - BOYLAM0) * KX, (ENLEM0 - enlem) * KZ];

export const uzaklik = (a: Nokta, b: Nokta) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function alan(p: Nokta[]): number {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
}

export function ortalama(p: Nokta[]): Nokta {
  let x = 0,
    z = 0;
  for (const q of p) {
    x += q[0];
    z += q[1];
  }
  return [x / p.length, z / p.length];
}

export function icinde(q: Nokta, p: Nokta[]): boolean {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j];
    if (a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
}

const yon = (a: Nokta, b: Nokta, c: Nokta) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Iki dogru parcasi iclerinde kesisiyorsa kesisim noktasi. */
export function kesisim(a: Nokta, b: Nokta, c: Nokta, d: Nokta): Nokta | null {
  const s = yon(a, b, c),
    t = yon(a, b, d),
    u = yon(c, d, a),
    v = yon(c, d, b);
  if (s * t >= 0 || u * v >= 0) return null;
  const k = u / (u - v);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

export function kendiniKeser(p: Nokta[]): boolean {
  const n = p.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (kesisim(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true;
    }
  return false;
}

/** Kimlige bagli, her calistirmada ayni 0..1 sayisi. */
export function sabitRastgele(kimlik: number, tuz = 0): number {
  let h = (kimlik ^ Math.imul(tuz + 1, 0x9e3779b9) ^ Math.floor(kimlik / 4294967296)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
