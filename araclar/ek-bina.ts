// OSM'de bulunmayan binalar: uydu goruntusunden cikarilmis izler (ek-bina.py). Haritayla celisen iz alinmaz.
import { readFileSync } from "node:fs";
import { alan, icinde, izdusur, kendiniKeser, kesisim, ortalama, type Nokta } from "../src/ortak/geo";
import type { Oge } from "./oku";
import { SURULEBILIR, type Yol } from "./yollar";

const EN_KUCUK = 30,
  IZGARA = 60;

export function ekOku(dosya = "veri/ek-binalar.json"): Oge[] {
  const { binalar } = JSON.parse(readFileSync(dosya, "utf8")) as { binalar: [number, [number, number][]][] };
  return binalar.map(([kimlik, p]) => ({
    kimlik,
    etiket: { building: "yes" },
    dugum: [],
    p: p.map(([boylam, enlem]) => izdusur(enlem, boylam)),
  }));
}

interface Kutu {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
const kutusu = (p: Nokta[], pay = 0): Kutu => ({
  x0: Math.min(...p.map((q) => q[0])) - pay,
  z0: Math.min(...p.map((q) => q[1])) - pay,
  x1: Math.max(...p.map((q) => q[0])) + pay,
  z1: Math.max(...p.map((q) => q[1])) + pay,
});
const ayri = (a: Kutu, b: Kutu) => a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0;

/** Cokgenleri ortalarina dogru birkac santim ceker: yan yana duran binalar cakisma sayilmaz. */
const cek = (p: Nokta[], pay: number): Nokta[] => {
  const m = ortalama(p);
  return p.map(([x, z]) => {
    const u = Math.hypot(x - m[0], z - m[1]) || 1;
    return [x - ((x - m[0]) / u) * pay, z - ((z - m[1]) / u) * pay];
  });
};
const biner = (a: Nokta[], b: Nokta[]) =>
  a.some((q) => icinde(q, b)) ||
  b.some((q) => icinde(q, a)) ||
  a.some((q, i) => b.some((r, j) => kesisim(q, a[(i + 1) % a.length], r, b[(j + 1) % b.length])));

function parcayaUzaklik(q: Nokta, a: Nokta, b: Nokta) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dz * t);
}
const yolaGirer = (p: Nokta[], y: Yol, pay: number) => {
  for (let i = 1; i < y.p.length; i++) {
    const a = y.p[i - 1],
      b = y.p[i];
    if (icinde(a, p) || p.some((q, j) => kesisim(q, p[(j + 1) % p.length], a, b) || parcayaUzaklik(q, a, b) < pay)) return true;
    if (p.some((q, j) => [a, b].some((u) => parcayaUzaklik(u, q, p[(j + 1) % p.length]) < pay))) return true;
  }
  return false;
};

/** Izgaraya dizilmis kutular: yakindakileri hizli bulur. */
class Yakin<T> {
  private g = new Map<string, { k: Kutu; t: T }[]>();
  private *goz(k: Kutu) {
    for (let u = Math.floor(k.x0 / IZGARA); u <= Math.floor(k.x1 / IZGARA); u++)
      for (let v = Math.floor(k.z0 / IZGARA); v <= Math.floor(k.z1 / IZGARA); v++) yield `${u},${v}`;
  }
  ekle(k: Kutu, t: T) {
    for (const a of this.goz(k)) {
      const l = this.g.get(a);
      if (l) l.push({ k, t });
      else this.g.set(a, [{ k, t }]);
    }
  }
  bul(k: Kutu, f: (t: T) => boolean): boolean {
    for (const a of this.goz(k)) if (this.g.get(a)?.some((q) => !ayri(q.k, k) && f(q.t))) return true;
    return false;
  }
}

/** Eklenebilecek binalar: yeterince buyuk, bos yerde, suruledigi bilinen yolun ve yesil alanin disinda. */
export function ekBinalar(ek: Oge[], osm: Oge[], yollar: Yol[], yesil: Nokta[][]): Oge[] {
  const dolu = new Yakin<Nokta[]>(),
    yol = new Yakin<Yol>(),
    park = new Yakin<Nokta[]>();
  for (const b of osm) dolu.ekle(kutusu(b.p), b.p);
  for (const y of yollar) if (y.sinif <= SURULEBILIR) yol.ekle(kutusu(y.p, y.g / 2 + 1), y);
  for (const p of yesil) park.ekle(kutusu(p), p);
  return ek.filter((b) => {
    if (b.p.length < 3 || Math.abs(alan(b.p)) < EN_KUCUK || kendiniKeser(b.p)) return false;
    const ic = cek(b.p, 0.6),
      k = kutusu(b.p),
      m = ortalama(b.p);
    if (dolu.bul(k, (p) => biner(ic, p)) || park.bul(k, (p) => icinde(m, p))) return false;
    // Yol, bina yuzunden en cok ucte bir daralir (zemin.ts daralt)
    if (yol.bul(k, (y) => yolaGirer(b.p, y, y.g / 3 + 0.8))) return false;
    dolu.ekle(k, b.p);
    return true;
  });
}
