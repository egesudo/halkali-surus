// Haritada kayitli kasisler: hangi yolda, hangi yonde, ne genislikte. Kayitsiz kasis eklenmez.
import type { KasisKaydi } from "../src/ortak/bicim";
import { uzaklik } from "../src/ortak/geo";
import { kutuda, type Ham } from "./oku";
import { SURULEBILIR, type Yol } from "./yollar";

const TUR: Record<string, KasisKaydi["t"]> = { bump: 0, mini_bumps: 0, hump: 1, cushion: 1, rumble_strip: 2, table: 3 };
export function kasisler(h: Pick<Ham, "noktalar">, yollar: Yol[]): KasisKaydi[] {
  const yer = new Map<number, [Yol, number][]>(),
    s: KasisKaydi[] = [];
  for (const y of yollar) if (y.sinif <= SURULEBILIR) y.dugum.forEach((d, i) => yer.set(d, [...(yer.get(d) ?? []), [y, i]]));
  for (const n of h.noktalar) {
    const t = TUR[n.etiket.traffic_calming],
      l = yer.get(n.kimlik);
    if (t === undefined || !l || !kutuda(n.p[0])) continue;
    const kol = l.reduce((m, [y, i]) => m + (i > 0 ? 1 : 0) + (i < y.p.length - 1 ? 1 : 0), 0),
      [y, i] = l[0];
    // Kavsagin ortasinda ve kopru rampasinda kasis olmaz
    if (kol > 2 || Math.abs(y.y[i]) > 0.05) continue;
    const a = y.p[Math.max(0, i - 1)],
      b = y.p[Math.min(y.p.length - 1, i + 1)],
      p = y.p[i];
    if (uzaklik(a, b) < 0.1 || s.some((q) => Math.hypot(q.p[0] / 100 - p[0], q.p[1] / 100 - p[1]) < 1)) continue;
    s.push({
      p: [Math.round(p[0] * 100), Math.round(p[1] * 100)],
      a: Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 1e4) / 1e4,
      g: Math.round(y.g * 100),
      t,
    });
  }
  return s;
}
