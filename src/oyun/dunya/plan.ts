// Binanin olculeri: katlar, cepheler, aciklik ve balkonlar. Yalniz hesap; cizim bina.ts'te.
import { dukkanlari, kapiX } from "./dukkanlar";
import type { Oda } from "./ic-mekan";
import { noktalar, type BinaKaydi, type BinaTuru } from "../../ortak/bicim";
import { sinifi, tohum, type Sinif } from "../../ortak/sinif";
import { alan, icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import { ellePlani, type EllePlani } from "./elle/plan";
import { agirlikli, gorunum, KURALLAR, type BalkonTuru } from "./cephe/kural";

export type AciklikTuru = "pencere" | "kapi" | "kucuk" | "vitrin" | "giris" | "bodrum" | "fabrika";
/** Cephe duzleminde metre; x soldan, y zeminden. */
export interface Aciklik {
  t: AciklikTuru;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  kat: number;
}
export type { BalkonTuru } from "./cephe/kural";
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
  /** Boyanmamis yan ve arka yuz: 1 kaba siva, 2 tugla. */ boyasiz?: 1 | 2;
  /** Giris kotunun altinda kalan duvar: en derin bosluk (m) ve pencereli bodrum sayisi. */ alt: {
    bosluk: number;
    bodrum: number;
  };
}
/** Kapi onundeki basamaklar. yan 0: disa iner; 1 ya da -1: cephe boyunca iner. */
export interface Basamak {
  cephe: number;
  x: number;
  /** Kapi esigi; kapi bodrumdaysa eksi. */ y: number;
  /** Esikten yere. */ fark: number;
  n: number;
  /** Sahanligin disari cikmasi, m. */ sahan: number;
  yan: -1 | 0 | 1;
}
export interface BinaPlani {
  i: number;
  tur: BinaTuru;
  orta: Nokta;
  sinif: Sinif;
  grup?: number;
  renk: number;
  vurgu: number;
  cerceve: number;
  /** Duvar kaplamasi, cephe/kural.ts KAPLAMA. */ kaplama: number;
  /** 0 yeni, 1 orta, 2 eski. */ yas: number;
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
  /** Bilinen dukkan turleri, bkz. ortak/dukkan.ts */ dukkanTurleri?: number[];
  /** Gercek adlari, ayni sirada. */ dukkanAdlari?: (string | 0)[];
  /** Kamu yapisinin adi. */ ad?: string;
  basamak?: Basamak;
  /** Yerden yuksekte kalan dukkan kapilarinin basamaklari. */ dukkanBasamak?: Basamak[];
  /** Icine girilen dukkanlari. */ odalar?: Oda[];
  cati: "kiremit" | "teras";
  /** Fotograftan elle modellenir: cephesini elle/binalar.ts cizer. */ elle?: true;
}

export const CAMI_RENGI = 0xd8ceb8;
export { binaRengi } from "./cephe/kural";
/** Haritadaki yukseklik kat basina 3 m + 0,8 m yazilir; zemin katin fazlasi dusunce kalan kat boyu. */
export const KAT = 3.02;
const CIKMA = 1,
  BALKON = 1.15,
  H = 24;

export function binaPlani(
  b: BinaKaydi[],
  kot: (x: number, z: number) => number,
  komsular: BinaKaydi[] = b,
  arazi: (x: number, z: number) => number = () => 0,
  asfaltta: (x: number, z: number) => boolean = () => false,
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

  const planlar = b.map((k) => {
    const r = (t: number) => sabitRastgele(k.i, t),
      el: EllePlani | undefined = ellePlani(k.i, arazi),
      h = el?.h ?? k.h / 10,
      taban = (k.a ?? 0) / 10,
      sinif = sinifi(k.t, k.c),
      R = KURALLAR[sinif],
      /** Gorunum zari: ayni sitenin bloklarinda ayni. */ st = (t: number) => sabitRastgele(tohum(k.i, k.g), t),
      [dar, bol] = [R.bolme - 0.4, R.bolme + 0.6],
      hol = !!R.hol && h - taban <= R.hol;
    // Dis yon (-uz, ux) olsun diye halka yonu sabitlenir
    let ust = noktalar(k.p).filter((q, i, l) => uzaklik(q, l[(i + 1) % l.length]) > 0.05);
    if (alan(ust) > 0) ust = ust.reverse();
    const zeminH = el ? el.zeminH : taban ? 0 : hol ? h : Math.min(R.zeminH, h),
      kat = el ? el.kat : Math.max(1, Math.round((h - taban - zeminH) / KAT) + (zeminH ? 1 : 0)),
      katH = kat > 1 ? (h - taban - zeminH) / (kat - 1) : h - taban;
    const konut = k.t === "konut",
      cepheler: Cephe[] = ust.map((a, i) => {
        const c = ust[(i + 1) % ust.length],
          L = uzaklik(a, c),
          u: Nokta = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
          d: Nokta = [-u[1], u[0]],
          n = L < 2.6 ? 0 : Math.max(1, Math.round(L / R.bolme)),
          bolme = n ? Math.min(bol, Math.max(dar, L / n)) : R.bolme;
        const nn = n && n * bolme > L ? Math.max(1, Math.floor(L / dar)) : n,
          bb = nn ? Math.min(bol, Math.max(Math.min(dar, L), L / nn)) : bolme;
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
          bolme: Math.max(Math.min(dar, Math.max(L, 2.8)), bb),
          bosluk: Math.max(0, (L - nn * bb) / 2),
          tur: bitisik ? "bitisik" : sokak ? "sokak" : "arka",
          acikliklar: [],
          balkonlar: [],
          iceri: 0,
          alt: { bosluk: 0, bodrum: 0 },
        } as Cephe;
      });
    const buyukAlan = Math.abs(alan(ust)) > 55;
    if (el) for (const c of cepheler) c.iceri = el.iceri(c.d);
    else if (konut && kat >= 3 && !taban && buyukAlan && st(8) < R.cikma)
      for (const c of cepheler) if (c.tur === "sokak" && c.L > 5) c.iceri = CIKMA;
    let zemin = ust.map((q, i) => {
      const s = cepheler[(i + ust.length - 1) % ust.length],
        g = cepheler[i];
      return kose(q, s, g);
    });
    if (zemin.some((q, i) => uzaklik(q, ust[i]) > 1.8) || Math.sign(alan(zemin)) !== Math.sign(alan(ust))) {
      zemin = ust;
      cepheler.forEach((c) => (c.iceri = 0));
    }

    const dukkan = el ? el.dukkan : !!k.s && kat > 1 && cepheler.some((c) => c.tur === "sokak"),
      kalip = Math.floor(st(1) * 3),
      B = R.balkon,
      balkonTuru: BalkonTuru = B ? agirlikli(B.tur, st(2)) : "demir",
      genis = R.genis && st(3) < 0.45 ? R.genis : R.pencere[0];
    if (R.boyasiz && !taban && !el)
      cepheler.forEach((c, i) => {
        if (c.tur !== "sokak" && r(60 + (c.tur === "arka" ? 0 : i)) < R.boyasiz) c.boyasiz = r(59) < 0.3 ? 2 : 1;
      });
    const kot0 = el ? el.kot0 : girisKotu(zemin, cepheler, arazi),
      /** Cephenin onundeki zeminin giris kotuna gore yuksekligi. */
      yer = (c: Cephe, x: number, o = 0.5) => {
        const u = o - c.iceri;
        return arazi(c.a[0] + c.u[0] * x + c.d[0] * u, c.a[1] + c.u[1] * x + c.d[1] * u) - kot0;
      };
    if (!taban)
      for (const c of cepheler) {
        const l: number[] = [],
          N = Math.max(2, Math.ceil(c.L / 2));
        for (let i = 0; i <= N; i++) l.push(yer(c, (c.L * i) / N, 0), yer(c, (c.L * i) / N, 0.6));
        const bosluk = Math.max(0, -Math.min(...l));
        c.alt = { bosluk, bodrum: bodrumSayisi(bosluk) };
      }
    let basamak: Basamak | undefined;
    const giris = cepheler.reduce(
      (e, c, i) => (c.n && c.tur !== "bitisik" && (e < 0 || puan(c) > puan(cepheler[e])) ? i : e),
      -1,
    );
    cepheler.forEach((c, ci) => {
      if (c.tur === "bitisik" || !c.n) return;
      const mrk = (j: number) => c.bosluk + (j + 0.5) * c.bolme,
        ekle = (t: AciklikTuru, x: number, w: number, y0: number, y1: number, f: number) =>
          c.acikliklar.push({ t, x0: x - w / 2, x1: x + w / 2, y0, y1, kat: f }),
        en = (w: number) => (w > 0 ? Math.min(w, c.bolme - 0.3) : c.bolme + w);
      let kapiKat = 0;
      /** Vitrini bodrum katina inen bolmeler. */
      const inen = new Set<number>();
      // Kapi, cephede yere en yakin bolmede; duzde ortada
      const orta = (c.n - 1) >> 1,
        kapi = Array.from({ length: c.n }, (_, j) => j).reduce(
          (e, j) => (Math.abs(yer(c, mrk(j))) < Math.abs(yer(c, mrk(e))) - 0.25 ? j : e),
          orta,
        );
      const daire = (o: number, x: number): Nokta => [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o];
      for (let f = taban ? 1 : 0; f < kat + (taban ? 1 : 0); f++) {
        const y = f ? (taban || zeminH) + (f - 1) * katH : 0,
          ustY = f ? y + katH : zeminH;
        for (let j = 0; j < c.n; j++) {
          const x = mrk(j);
          if (!f) {
            if (ci === giris && j === kapi && !(dukkan && c.n === 1)) {
              // Cok yuksekte kalan kapi bodrum katina iner
              const fark = -yer(c, x, 0.8);
              kapiKat = Math.max(0, Math.min(c.alt.bodrum, Math.floor((fark + 0.3) / BODRUM_H)));
              ekle(
                "giris",
                x,
                1.6,
                -kapiKat * BODRUM_H,
                kapiKat ? 2.4 - kapiKat * BODRUM_H : Math.min(2.45, ustY - 0.3),
                -kapiKat,
              );
              if (kapiKat && konut) ekle("pencere", x, 1.35, 1.15, Math.min(2.4, ustY - 0.4), 0);
              if (fark - kapiKat * BODRUM_H > 0.2)
                basamak = basamakKur(ci, c, x, -kapiKat * BODRUM_H, fark - kapiKat * BODRUM_H, yer, kot, asfaltta);
            } else if (dukkan && c.tur === "sokak") {
              // Yokusta dukkan sokak hizasindaki kata iner; toprak vitrini ortmez
              const yerY = yer(c, x),
                vk = Math.max(0, Math.min(c.alt.bodrum, Math.floor((0.9 - yerY) / BODRUM_H))),
                t = -vk * BODRUM_H,
                y0 = Math.max(t + 0.12, yerY + 0.1),
                y1 = t + (vk ? BODRUM_H - 0.4 : Math.min(2.55, ustY - 0.4));
              if (y1 - y0 > 1.35) {
                ekle("vitrin", x, c.bolme - 0.5, y0, y1, -vk);
                if (vk) inen.add(j);
              }
              if (vk || y1 - y0 <= 1.35) {
                const p0 = Math.max(1.05, yerY + 0.2),
                  p1 = Math.min(2.4, ustY - 0.4);
                if (p1 - p0 > 0.45) ekle("pencere", x, 1.35, p0, p1, 0);
              }
            } else if (hol) {
              // Fabrika: genis kapilar, aralarinda yukarida serit pencere
              const ust = ustY - 0.6;
              if (c.bolme > 3.4 && j % 3 === ci % 3 && yer(c, x) < 0.3 && yer(c, x) > -0.5 && ustY > 3.6)
                ekle("fabrika", x, c.bolme - 0.7, 0.04, Math.min(4.2, ustY - 0.9), 0);
              else {
                const y0 = Math.max(ust - 1.1, yer(c, x) + 0.2);
                if (ust - y0 > 0.45) ekle("pencere", x, en(R.zemin[0]), y0, ust, 0);
              }
            } else {
              // Yamaca giren yuzde pencere yerden yukarida baslar
              const y1 = Math.min(R.zemin[2] > 0 ? R.zemin[2] : 2.6, ustY - 0.4),
                y0 = Math.max(R.zemin[1] > 0 ? R.zemin[1] : 1, yer(c, x) + 0.2);
              if (y1 - y0 > 0.45) ekle("pencere", x, en(R.zemin[0]), y0, y1, 0);
            }
            continue;
          }
          const bal =
            !!B &&
            (c.tur === "sokak"
              ? kalip === 0
                ? j % 2 === 0
                : kalip === 1
                  ? j === 0 || j === c.n - 1
                  : c.n < 3 || (j > 0 && j < c.n - 1)
              : c.n > 1 && j === c.n - 1 && r(20 + ci) < B.arka);
          const bw = c.bolme - 0.24,
            bos =
              bal && [x - bw / 2, x, x + bw / 2].every((q) => [0.4, BALKON, BALKON + 0.7].every((o) => !dolu(daire(o, q), k.i)));
          if (bos) {
            ekle("kapi", x, 2, y + 0.06, y + 2.2, f);
            c.balkonlar.push({
              t:
                sabitRastgele(k.i, 100 + f * 17 + j * 5 + ci) < B!.kapali
                  ? balkonTuru === "cam"
                    ? "camli"
                    : "kapali"
                  : balkonTuru,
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
              en(c.tur === "sokak" ? genis : R.pencere[0]),
              y + R.pencere[1],
              y + Math.min(R.pencere[2], katH - 0.3),
              f,
            );
        }
      }
      for (let f = 1; f <= c.alt.bodrum; f++)
        for (let j = 0; j < c.n; j++) {
          if (ci === giris && f === kapiKat && j === kapi) continue;
          if (
            inen.has(j) &&
            c.acikliklar.some((q) => q.t === "vitrin" && q.kat === -f && Math.abs((q.x0 + q.x1) / 2 - mrk(j)) < 0.1)
          )
            continue;
          const y0 = -f * BODRUM_H + 1.05;
          if (yer(c, mrk(j)) < y0 - 0.25) ekle("bodrum", mrk(j), konut ? 1.2 : 1.6, y0, y0 + 1.15, -f);
        }
    });
    if (el) {
      basamak = undefined;
      for (const c of cepheler) {
        c.acikliklar = el.acikliklar(c.d, c.L, c.a);
        c.balkonlar = [];
        c.n = 0;
      }
    }
    if (k.t === "cami")
      cepheler.forEach((c) => {
        c.n = 0;
        c.acikliklar = [];
        c.balkonlar = [];
        c.alt.bodrum = 0;
      });
    const son = {
      i: k.i,
      tur: k.t,
      orta: ortalama(ust),
      sinif,
      ...(k.g && { grup: k.g }),
      ...gorunum(k.i, sinif, k.g),
      kot0,
      taban,
      h,
      kat,
      zeminH,
      katH,
      ust,
      zemin,
      cepheler,
      dukkan,
      ...(dukkan && k.s!.length && { dukkanTurleri: k.s }),
      ...(dukkan && k.ad && { dukkanAdlari: k.ad }),
      ...(k.kad && { ad: k.kad }),
      ...(basamak && k.t !== "cami" ? { basamak } : {}),
      ...(el && { elle: true as const }),
      cati: el
        ? "teras"
        : ust.length === 4 && konut && (kat > 1 || sinif === "tekKat") && st(7) < R.kiremit
          ? "kiremit"
          : "teras",
    } satisfies BinaPlani as BinaPlani;
    for (const d of dukkanlari(son)) {
      const x = kapiX(d),
        fark = d.taban - yer(cepheler[d.cephe], x);
      if (fark > 0.3 && fark < 1.7)
        (son.dukkanBasamak ??= []).push(basamakKur(d.cephe, cepheler[d.cephe], x, d.taban, fark, yer, kot, asfaltta));
    }
    return son;
  });
  // Yukarida baslayan yapi parcasi altindaki binanin kotunu alir
  for (const p of planlar)
    if (p.taban) {
      const alt = planlar.find((q) => !q.taban && icinde(p.orta, q.ust));
      if (alt) p.kot0 = alt.kot0;
    }
  return planlar;
}
/** Pencereli bodrum katinin yuksekligi. */
export const BODRUM_H = 2.9,
  BASAMAK = 0.17,
  BASAMAK_EN = 0.28,
  SAHANLIK = 1.1;
export const bodrumSayisi = (bosluk: number) => Math.min(4, Math.floor((bosluk + 0.6) / 3 + 1e-9));
function basamakKur(
  cephe: number,
  c: Cephe,
  x: number,
  y: number,
  fark: number,
  yer: (c: Cephe, x: number, o?: number) => number,
  kot: (x: number, z: number) => number,
  asfaltta: (x: number, z: number) => boolean,
): Basamak {
  const n = Math.ceil(fark / BASAMAK),
    uc = 0.4 + n * BASAMAK_EN - c.iceri,
    yolda = kot(c.a[0] + c.u[0] * x + c.d[0] * uc, c.a[1] + c.u[1] * x + c.d[1] * uc) < 0.121,
    boy = SAHANLIK + n * BASAMAK_EN,
    sag = x + boy < c.L,
    sol = x - boy > 0;
  // Uzun merdiven yola tasmasin: cephe boyunca, yerin alcaldigi yana iner
  const yan = (n <= 4 && !yolda) || (!sag && !sol) ? 0 : sag && (!sol || yer(c, x + boy) < yer(c, x - boy)) ? 1 : -1;
  // Kapi asfalta yakinsa sahanlik daralir: arac basamaga carpmaz
  const uclar = yan ? [x - 0.95, x + 0.95, x + yan * boy] : [x - 0.95, x + 0.95],
    derin = (o: number) => uclar.every((v) => !asfaltta(c.a[0] + c.u[0] * v + c.d[0] * o, c.a[1] + c.u[1] * v + c.d[1] * o)),
    sahan = [SAHANLIK, 0.85, 0.6].find((o) => derin(o + 0.3 - c.iceri)) ?? 0.4;
  return { cephe, x, y, fark, n, sahan, yan };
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
  return Math.max(en - GOMME, sokak.length ? Math.max(...sokak) : cevre.reduce((a, b) => a + b, 0) / cevre.length);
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
