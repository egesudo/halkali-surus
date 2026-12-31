// Binanin olculeri: katlar, cepheler, aciklik ve balkonlar. Yalniz hesap; cizim bina.ts'te.
import { noktalar, type BinaKaydi, type BinaTuru } from "../../ortak/bicim";
import { alan, icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";

export type AciklikTuru = "pencere" | "kapi" | "kucuk" | "vitrin" | "giris";
/** Cephe duzleminde metre; x soldan, y zeminden. */
export interface Aciklik {
  t: AciklikTuru;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  kat: number;
}
export type BalkonTuru = "demir" | "duvar" | "kapali";
export interface Balkon {
  t: BalkonTuru;
  x0: number;
  x1: number;
  y: number;
  der: number;
}
/** a: disaridan bakinca sol uc; u: saga dogru yon; d: disa dogru yon. */
/** Balkonun tohumlu secimi: 1 camasir, 2 saksi, 3 canak... bina.ts ve bayrak yeri ayni sonucu gorur. */
export const balkonZari = (bina: number, cephe: number, b: Balkon, t: number) =>
  sabitRastgele(bina, 5000 + cephe * 211 + Math.round(b.x0 * 7) + Math.round(b.y * 37) + t * 1009);
export const CAMASIR = 0.28;
export interface Cephe {
  a: Nokta;
  b: Nokta;
  u: Nokta;
  d: Nokta;
  L: number;
  n: number;
  bolme: number;
  bosluk: number;
  tur: "sokak" | "arka" | "bitisik";
  acikliklar: Aciklik[];
  balkonlar: Balkon[];
  iceri: number;
}
export interface BinaPlani {
  i: number;
  tur: BinaTuru;
  orta: Nokta;
  renk: number;
  vurgu: number;
  /** Giris kotu, mutlak; asagidaki butun olculer buradan. */ kot0: number;
  taban: number;
  h: number;
  kat: number;
  zeminH: number;
  katH: number;
  ust: Nokta[];
  zemin: Nokta[];
  cepheler: Cephe[];
  dukkan: boolean;
  cati: "kiremit" | "teras";
}

const RENKLER = [
  0xe9dfc8, 0xe3bfa6, 0xe8d9a8, 0xe8e5dd, 0xd6c8ad, 0xc9d3c0, 0xc3ced6, 0xcdcbc5, 0xcf9d80, 0xdccbb8, 0xe6d3bd, 0xb9b2a4,
];
const VURGU = [0x9b5f45, 0x8a7a63, 0xb98a4f, 0x7c8790, 0xf0ece2, 0x6f7f6a, 0xa8483a, 0xe9e4d8];
export const CAMI_RENGI = 0xd8ceb8,
  binaRengi = (i: number) => RENKLER[Math.floor(sabitRastgele(i, 5) * RENKLER.length)];
const CIKMA = 1,
  BALKON = 1.15,
  H = 24;

export function binaPlani(
  b: BinaKaydi[],
  kot: (x: number, z: number) => number,
  komsular: BinaKaydi[] = b,
  arazi: (x: number, z: number) => number = () => 0,
): BinaPlani[] {
  const iz = new Map<string, { i: number; p: Nokta[] }[]>();
  for (const k of komsular) {
    if (k.a) continue;
    const o = { i: k.i, p: noktalar(k.p) },
      xs = o.p.map((q) => q[0]),
      zs = o.p.map((q) => q[1]);
    for (let u = Math.floor((Math.min(...xs) - 3) / H); u <= Math.floor((Math.max(...xs) + 3) / H); u++)
      for (let v = Math.floor((Math.min(...zs) - 3) / H); v <= Math.floor((Math.max(...zs) + 3) / H); v++) {
        const a = `${u},${v}`,
          l = iz.get(a);
        if (l) l.push(o);
        else iz.set(a, [o]);
      }
  }
  const dolu = (q: Nokta, i: number) =>
    (iz.get(`${Math.floor(q[0] / H)},${Math.floor(q[1] / H)}`) ?? []).some((o) => o.i !== i && icinde(q, o.p));

  return b.map((k) => {
    const r = (t: number) => sabitRastgele(k.i, t),
      h = k.h / 10,
      taban = (k.a ?? 0) / 10;
    // Dis yon (-uz, ux) olsun diye halka yonu sabitlenir
    let ust = noktalar(k.p).filter((q, i, l) => uzaklik(q, l[(i + 1) % l.length]) > 0.05);
    if (alan(ust) > 0) ust = ust.reverse();
    const zeminH = taban ? 0 : Math.min(3.4, h),
      kat = Math.max(1, Math.round((h - taban - zeminH) / 2.9) + (zeminH ? 1 : 0)),
      katH = kat > 1 ? (h - taban - zeminH) / (kat - 1) : h - taban;
    const konut = k.t === "konut",
      cepheler: Cephe[] = ust.map((a, i) => {
        const c = ust[(i + 1) % ust.length],
          L = uzaklik(a, c),
          u: Nokta = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
          d: Nokta = [-u[1], u[0]],
          n = L < 2.6 ? 0 : Math.max(1, Math.round(L / 3.2)),
          bolme = n ? Math.min(3.8, Math.max(2.8, L / n)) : 3.2;
        const nn = n && n * bolme > L ? Math.max(1, Math.floor(L / 2.8)) : n,
          bb = nn ? Math.min(3.8, Math.max(Math.min(2.8, L), L / nn)) : bolme;
        const nokta = (t: number, o: number): Nokta => [a[0] + u[0] * L * t + d[0] * o, a[1] + u[1] * L * t + d[1] * o];
        const bitisik = [0.2, 0.5, 0.8].filter((t) => [0.3, 0.9, 1.7].some((o) => dolu(nokta(t, o), k.i))).length >= 2;
        const sokak =
          !bitisik &&
          [2, 3.5, 5, 7, 9].some((o) => {
            const q = nokta(0.5, o);
            return kot(q[0], q[1]) < 0.121;
          }) &&
          ![2, 4].some((o) => dolu(nokta(0.5, o), k.i));
        return {
          a,
          b: c,
          u,
          d,
          L,
          n: nn,
          bolme: Math.max(2.8, bb),
          bosluk: Math.max(0, (L - nn * bb) / 2),
          tur: bitisik ? "bitisik" : sokak ? "sokak" : "arka",
          acikliklar: [],
          balkonlar: [],
          iceri: 0,
        } as Cephe;
      });
    const buyukAlan = Math.abs(alan(ust)) > 55;
    if (konut && kat >= 3 && !taban && buyukAlan) for (const c of cepheler) if (c.tur === "sokak" && c.L > 5) c.iceri = CIKMA;
    let zemin = ust.map((q, i) => {
      const s = cepheler[(i + ust.length - 1) % ust.length],
        g = cepheler[i];
      return kose(q, s, g);
    });
    if (zemin.some((q, i) => uzaklik(q, ust[i]) > 1.8) || Math.sign(alan(zemin)) !== Math.sign(alan(ust))) {
      zemin = ust;
      cepheler.forEach((c) => (c.iceri = 0));
    }

    const dukkan = !!k.s && kat > 1 && cepheler.some((c) => c.tur === "sokak"),
      kalip = Math.floor(r(1) * 3),
      balkonTuru: BalkonTuru = r(2) < 0.55 ? "demir" : "duvar",
      genis = r(3) < 0.45;
    const giris = cepheler.reduce(
      (e, c, i) => (c.n && c.tur !== "bitisik" && (e < 0 || puan(c) > puan(cepheler[e])) ? i : e),
      -1,
    );
    cepheler.forEach((c, ci) => {
      if (c.tur === "bitisik" || !c.n) return;
      const mrk = (j: number) => c.bosluk + (j + 0.5) * c.bolme,
        ekle = (t: AciklikTuru, x: number, w: number, y0: number, y1: number, f: number) =>
          c.acikliklar.push({ t, x0: x - w / 2, x1: x + w / 2, y0, y1, kat: f });
      const daire = (o: number, x: number): Nokta => [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o];
      for (let f = taban ? 1 : 0; f < kat + (taban ? 1 : 0); f++) {
        const y = f ? (taban || zeminH) + (f - 1) * katH : 0,
          ustY = f ? y + katH : zeminH;
        for (let j = 0; j < c.n; j++) {
          const x = mrk(j);
          if (!f) {
            if (ci === giris && j === (c.n - 1) >> 1 && !(dukkan && c.n === 1))
              ekle("giris", x, 1.6, 0, Math.min(2.45, ustY - 0.3), 0);
            else if (dukkan && c.tur === "sokak") ekle("vitrin", x, c.bolme - 0.5, 0.12, Math.min(2.55, ustY - 0.4), 0);
            else if (konut) ekle("pencere", x, 1.35, 1.15, Math.min(2.4, ustY - 0.4), 0);
            else ekle("pencere", x, c.bolme - 1, 0.9, Math.min(2.6, ustY - 0.4), 0);
            continue;
          }
          const bal =
            konut &&
            (c.tur === "sokak"
              ? kalip === 0
                ? j % 2 === 0
                : kalip === 1
                  ? j === 0 || j === c.n - 1
                  : c.n < 3 || (j > 0 && j < c.n - 1)
              : c.n > 1 && j === c.n - 1 && r(20 + ci) < 0.6);
          const bw = c.bolme - 0.24,
            bos =
              bal && [x - bw / 2, x, x + bw / 2].every((q) => [0.4, BALKON, BALKON + 0.7].every((o) => !dolu(daire(o, q), k.i)));
          if (bos) {
            ekle("kapi", x, 2, y + 0.06, y + 2.2, f);
            c.balkonlar.push({
              t: sabitRastgele(k.i, 100 + f * 17 + j * 5 + ci) < 0.3 ? "kapali" : balkonTuru,
              x0: x - bw / 2,
              x1: x + bw / 2,
              y,
              der: BALKON,
            });
          } else if (konut && c.tur === "arka" && sabitRastgele(k.i, 300 + j * 3 + ci) < 0.3)
            ekle("kucuk", x, 0.62, y + 1.35, y + 2.05, f);
          else
            ekle(
              "pencere",
              x,
              konut ? (genis && c.tur === "sokak" ? 1.95 : 1.4) : c.bolme - 0.9,
              y + 0.92,
              y + Math.min(2.3, katH - 0.4),
              f,
            );
        }
      }
    });
    if (k.t === "cami")
      cepheler.forEach((c) => {
        c.n = 0;
        c.acikliklar = [];
        c.balkonlar = [];
      });
    return {
      i: k.i,
      tur: k.t,
      orta: ortalama(ust),
      renk: k.t === "cami" ? CAMI_RENGI : binaRengi(k.i),
      vurgu: VURGU[Math.floor(r(6) * VURGU.length)],
      kot0: girisKotu(zemin, cepheler, arazi),
      taban,
      h,
      kat,
      zeminH,
      katH,
      ust,
      zemin,
      cepheler,
      dukkan,
      cati: ust.length === 4 && konut && kat > 1 && r(7) < 0.72 ? "kiremit" : "teras",
    } satisfies BinaPlani;
  });
}
/** Yamacta en cok gomulme, metre. */
export const GOMME = 1.2;
/** Sokaga bakan cephelerin onundeki en yuksek zemin; hicbir kose GOMME'den cok gomulmez. */
function girisKotu(zemin: Nokta[], cepheler: Cephe[], arazi: (x: number, z: number) => number): number {
  const cevre = zemin.flatMap((a, i) => {
      const b = zemin[(i + 1) % zemin.length];
      return [0, 0.25, 0.5, 0.75].map((t) => arazi(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
    }),
    en = Math.max(...cevre),
    sokak = cepheler
      .filter((c) => c.tur === "sokak")
      .flatMap((c) => [0.1, 0.5, 0.9].map((t) => arazi(c.a[0] + c.u[0] * c.L * t + c.d[0], c.a[1] + c.u[1] * c.L * t + c.d[1])));
  return Math.max(en - GOMME, sokak.length ? Math.max(...sokak) : en - 0.3);
}
const puan = (c: Cephe) => (c.tur === "sokak" ? 100 : 0) + c.L;
/** Iki komsu cephenin iceri alinmis dogrularinin kesistigi kose. */
function kose(q: Nokta, s: Cephe, g: Cephe): Nokta {
  const p1: Nokta = [q[0] - s.d[0] * s.iceri, q[1] - s.d[1] * s.iceri],
    p2: Nokta = [q[0] - g.d[0] * g.iceri, q[1] - g.d[1] * g.iceri],
    c = s.u[0] * g.u[1] - s.u[1] * g.u[0];
  if (Math.abs(c) < 0.05) return p2;
  const t = ((p2[0] - p1[0]) * g.u[1] - (p2[1] - p1[1]) * g.u[0]) / c;
  return [p1[0] + s.u[0] * t, p1[1] + s.u[1] * t];
}
