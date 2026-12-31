import { uzaklik, type Nokta } from "../../ortak/geo";

/** Cizginin iki yanindaki kenarlar; once/sonra komsu dugumlerdir, ek yerinde aci ayni cikar. */
export function kenar(p: Nokta[], g: number, once?: Nokta, sonra?: Nokta): [Nokta[], Nokta[]] {
  const t = [...(once ? [once] : []), ...p, ...(sonra ? [sonra] : [])],
    o = once ? 1 : 0;
  const yon = (i: number, d: 1 | -1): Nokta | undefined => {
    for (let j = i + d; j >= 0 && j < t.length; j += d) {
      const u = uzaklik(t[i], t[j]);
      if (u > 1e-3) return [((t[j][0] - t[i][0]) * d) / u, ((t[j][1] - t[i][1]) * d) / u];
    }
  };
  const sol: Nokta[] = [],
    sag: Nokta[] = [];
  p.forEach((q, i) => {
    const a = yon(i + o, -1),
      b = yon(i + o, 1),
      u = a ?? b ?? [1, 0],
      v = b ?? a ?? [1, 0];
    let nx = -(u[1] + v[1]),
      nz = u[0] + v[0],
      l = Math.hypot(nx, nz);
    if (l < 1e-3) {
      nx = -u[1];
      nz = u[0];
      l = 1;
    }
    nx /= l;
    nz /= l;
    const k = (Math.min(1.8, 1 / Math.max(0.01, nx * -v[1] + nz * v[0])) * g) / 2;
    sol.push([q[0] - nx * k, q[1] - nz * k]);
    sag.push([q[0] + nx * k, q[1] + nz * k]);
  });
  return [sol, sag];
}

/** Cizgi uzerinde [bas, son] araligini en cok `adim` arayla ornekler; nokta ve yon. */
export function ornekle(p: Nokta[], bas: number, son: number, adim: number): { p: Nokta; y: Nokta; m: number }[] {
  const s: { p: Nokta; y: Nokta; m: number }[] = [],
    n = Math.max(1, Math.ceil((son - bas) / adim)),
    hedef = Array.from({ length: n + 1 }, (_, i) => bas + ((son - bas) * i) / n);
  let m = 0,
    k = 0;
  for (let i = 1; i < p.length && k < hedef.length; i++) {
    const u = uzaklik(p[i - 1], p[i]);
    if (u < 1e-6) continue;
    const y: Nokta = [(p[i][0] - p[i - 1][0]) / u, (p[i][1] - p[i - 1][1]) / u];
    while (k < hedef.length && hedef[k] <= m + u + 1e-6) {
      const t = hedef[k] - m;
      s.push({ p: [p[i - 1][0] + y[0] * t, p[i - 1][1] + y[1] * t], y, m: hedef[k] });
      k++;
    }
    m += u;
  }
  return s;
}
export const boy = (p: Nokta[]) => p.reduce((t, q, i) => t + (i ? uzaklik(p[i - 1], q) : 0), 0);
