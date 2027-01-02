// Karda kim nereye basar: oyuncunun tekerleri ve ayaklari, trafik, yayalar, onceden gecilmis seritler. Yerde kar yokken hic calismaz.
import { EzikHaritasi, KarIzi, type Dikdortgen } from "../goruntu/kar-izi";
import type { Hat } from "../trafik/serit";
import type { Baglam } from "./baglam";

/** Bundan az karda iz secilmez. */ const EN_AZ = 0.06,
  /** Yagan karin izi kapatmasi, sn. */ KAPANMA = 150,
  /** Bu kot farkindan otesi baska yoldur. */ KAT = 4,
  ADIM_BOYU = 0.66,
  KARE = 24;
/** Duz parcayi dikdortgene kirpar. */
export function kirp(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  [x0, z0, x1, z1]: Dikdortgen,
): [number, number, number, number] | undefined {
  let a = 0,
    b = 1;
  const dx = bx - ax,
    dz = bz - az;
  for (const [p, q] of [
    [-dx, ax - x0],
    [dx, x1 - ax],
    [-dz, az - z0],
    [dz, z1 - az],
  ]) {
    if (!p) {
      if (q < 0) return;
      continue;
    }
    if (p < 0) a = Math.max(a, q / p);
    else b = Math.min(b, q / p);
  }
  return a < b ? [ax + dx * a, az + dz * a, ax + dx * b, az + dz * b] : undefined;
}
/** Seritlerin duz parcalari, kareye gore dizinli: pencereye giren yola gecmis araclarin izi basilir. */
export class SeritIzleri {
  /** Karede: parcanin sira numarasi. */ private kare = new Map<number, number[]>();
  private parca: [hat: Hat, i: number][] = [];
  constructor(hatlar: readonly Hat[]) {
    for (const h of hatlar)
      for (let i = 1; i < h.x.length; i++) {
        const no = this.parca.push([h, i]) - 1;
        for (let a = this.no(Math.min(h.x[i - 1], h.x[i]) - 1); a <= this.no(Math.max(h.x[i - 1], h.x[i]) + 1); a++)
          for (let b = this.no(Math.min(h.z[i - 1], h.z[i]) - 1); b <= this.no(Math.max(h.z[i - 1], h.z[i]) + 1); b++) {
            const l = this.kare.get(a * 4096 + b);
            if (l) l.push(no);
            else this.kare.set(a * 4096 + b, [no]);
          }
      }
  }
  private no(a: number) {
    return Math.floor(a / KARE);
  }
  bas(e: EzikHaritasi, d: Dikdortgen, kot: number) {
    const gorulen = new Set<number>();
    for (let a = this.no(d[0]); a <= this.no(d[2]); a++)
      for (let b = this.no(d[1]); b <= this.no(d[3]); b++)
        for (const no of this.kare.get(a * 4096 + b) ?? []) {
          const [h, i] = this.parca[no];
          if (gorulen.has(no) || Math.abs(h.y[i] - kot) > KAT) continue;
          gorulen.add(no);
          const dx = h.x[i] - h.x[i - 1],
            dz = h.z[i] - h.z[i - 1],
            L = Math.hypot(dx, dz);
          if (L < 0.01) continue;
          for (const s of [-0.74, 0.74]) {
            const ox = (dz / L) * s,
              oz = (-dx / L) * s,
              q = kirp(h.x[i - 1] + ox, h.z[i - 1] + oz, h.x[i] + ox, h.z[i] + oz, d);
            if (!q) continue;
            // Uzun parca alti metrelik dilimlerle basilir
            const n = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / 5.5);
            for (let j = 0; j < n; j++) {
              const [u, v] = [j / n, (j + 1) / n];
              e.bas(
                q[0] + (q[2] - q[0]) * u,
                q[1] + (q[3] - q[1]) * u,
                q[0] + (q[2] - q[0]) * v,
                q[1] + (q[3] - q[1]) * v,
                0.19,
                0.62,
              );
            }
          }
        }
  }
}
interface Ayak {
  x: number;
  z: number;
  sol: boolean;
}
export class KarIziSistemi {
  private cizen?: KarIzi;
  private serit?: SeritIzleri;
  private teker = new Map<string, { x: number; z: number; t: number }>();
  private ayak = new Map<object | string, Ayak>();
  private arac?: object | null;
  constructor(
    private b: Baglam,
    private e: EzikHaritasi,
  ) {
    b.kapatilacak.push(() => this.birak());
  }
  private birak() {
    this.cizen?.kapat();
    this.cizen = undefined;
    this.e.sifirla();
    this.teker.clear();
    this.ayak.clear();
  }
  private iz(ad: string, x: number, z: number, r: number, guc: number) {
    const o = this.teker.get(ad),
      t = this.b.sayac;
    // Arada gorunmemis teker eski yerinden cizgi cekmez
    if (o && t - o.t < 3) this.e.bas(o.x, o.z, x, z, r, guc);
    this.teker.set(ad, { x, z, t });
  }
  private bas(kim: object | string, x: number, z: number) {
    const o = this.ayak.get(kim);
    if (!o) return void this.ayak.set(kim, { x, z, sol: false });
    const dx = x - o.x,
      dz = z - o.z,
      u = Math.hypot(dx, dz);
    if (u < ADIM_BOYU) return;
    const s = o.sol ? 0.1 : -0.1,
      [a, b] = [dx / u, dz / u];
    if (u < 3) this.e.bas(x + b * s - a * 0.1, z - a * s - b * 0.1, x + b * s + a * 0.1, z - a * s + b * 0.1, 0.06, 0.9);
    Object.assign(o, { x, z, sol: !o.sol });
  }
  guncelle(dt: number) {
    const { hava, oy, trafik, insanlar, r, sayac, cevre } = this.b,
      { e } = this,
      K = oy.konum,
      // Trafik ve yayalar yerden yuksekligi tasir, denizden degil
      kot = K.y - cevre.arazi.oku(K.x, K.z);
    if (hava.ortu < EN_AZ) {
      if (this.cizen) this.birak();
      return;
    }
    this.cizen ??= new KarIzi(e);
    const ilk = !e.acik,
      bosalan = e.kaydir(K.x, K.z);
    if (trafik && !this.serit) {
      this.serit = new SeritIzleri(trafik.t.hatlar);
      if (!ilk) this.serit.bas(e, [e.cx - 24, e.cz - 24, e.cx + 24, e.cz + 24], kot);
    }
    for (const d of bosalan) this.serit?.bas(e, d, kot);
    if (oy.arac !== this.arac) {
      this.arac = oy.arac;
      for (const ad of this.teker.keys()) if (ad.startsWith("o")) this.teker.delete(ad);
    }
    if (oy.arac)
      oy.arac.tekerler.forEach(
        (t, i) => t.temas && this.iz(`o${i}`, t.yer.x, t.yer.z, oy.kimlik.ad === "motosiklet" ? 0.06 : 0.11, 1),
      );
    else if (!this.b.yolculuk.icinde) this.bas("oyuncu", K.x, K.z);
    for (const a of trafik?.t.liste ?? []) {
      const q = trafik!.t.kutu(a);
      if (Math.abs(q.x - e.cx) > 30 || Math.abs(q.z - e.cz) > 30 || Math.abs(q.y - kot) > KAT) continue;
      const s = Math.sin(q.yon),
        c = Math.cos(q.yon);
      for (const w of a.ad === "motosiklet" ? [0] : [-1, 1])
        this.iz(
          `${a.id}:${w}`,
          q.x - s * a.boy * 0.3 + c * w * a.en * 0.4,
          q.z - c * a.boy * 0.3 - s * w * a.en * 0.4,
          a.ad === "motosiklet" ? 0.06 : a.en > 2.2 ? 0.16 : 0.1,
          0.9,
        );
    }
    for (const y of insanlar?.yuruyus.liste ?? [])
      if (!y.uyku && Math.abs(y.x - e.cx) < 24 && Math.abs(y.z - e.cz) < 24 && Math.abs((y.y ?? 0) - kot) < KAT)
        this.bas(y, y.x, y.z);
    if (sayac % 600 === 0) for (const [ad, q] of this.teker) if (sayac - q.t > 60) this.teker.delete(ad);
    this.cizen.ciz(r, bosalan, dt, hava.kar / KAPANMA, K.y);
  }
}
/** Tekerin az onunde basilmis kar var mi: teker kendi izini okumasin diye gidis yonunde ileri bakilir. */
export function onundekiIz(e: EzikHaritasi, x: number, z: number, h?: { x: number; z: number }) {
  if (!e.acik) return 0;
  const v = h ? Math.hypot(h.x, h.z) : 0;
  return v > 0.3 ? e.oku(x + (h!.x / v) * 0.5, z + (h!.z / v) * 0.5) : e.oku(x, z);
}
