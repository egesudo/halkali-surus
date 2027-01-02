// Yol agindan serit agi: kavsaklar, donusler, carpisan donusler, isik evreleri, gecitler ve duraklar.
import { yesilDalga } from "./dalga";
import { boy } from "../src/oyun/dunya/serit";
import {
  donusHatti,
  kaydir,
  seritHatti,
  YANAL,
  yakin,
  type GecitHatti,
  type Hat,
  type KavsakKaydi,
  type SeritKaydi,
  type TrafikAgi,
} from "../src/oyun/trafik/serit";
import type { KasisKaydi } from "../src/ortak/bicim";
import { sinirda, uzaklik, type Nokta } from "../src/ortak/geo";
import { parkTarafi, SERIT_KAYMA, SERIT_YARI } from "../src/oyun/arac/park";
import type { Yol } from "./yollar";

interface Kol {
  a: number;
  b: number;
  p: Nokta[];
  y: number[];
  g: number;
  s: number;
  tek: boolean;
  n: number;
  ic: boolean;
  yol: number;
  /** Park seridi yuzunden kayma, kolun yonune gore saga arti. */ kay: number;
}
const HIZ = [13.9, 13.9, 12.5, 8.9, 8.3],
  aciFark = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 57.2958;
export interface TrafikGirdisi {
  yollar: Yol[];
  /** Isik dugumleri. */ isik: Set<number>;
  /** Donel kavsak yollari. */ donel: Set<number>;
  gecitler: { p: [number, number]; a: number; g: number }[];
  kasisler?: KasisKaydi[];
  duraklar: Nokta[];
}

export function trafikKur(
  { yollar, isik, donel, gecitler, kasisler = [], duraklar }: TrafikGirdisi,
  kutu?: { x: number; z: number },
): TrafikAgi {
  // Iki aracin yan yana gecemedigi dar yollara yapay arac girmez
  const l = yollar.filter((y) => y.sinif <= 4 && y.p.length > 1 && (y.tekYon ? y.g >= 3 : y.g >= 3.95)),
    kol = new Map<number, Set<number>>(),
    yer = new Map<number, { p: Nokta; y: number }>(),
    disari = (p: Nokta) => (kutu ? Math.abs(p[0]) > kutu.x || Math.abs(p[1]) > kutu.z : !sinirda(p, -12));
  const bag = (a: number, b: number) => {
    let s = kol.get(a);
    if (!s) kol.set(a, (s = new Set()));
    s.add(b);
  };
  l.forEach((y) =>
    y.dugum.forEach((d, i) => {
      yer.set(d, { p: y.p[i], y: y.y[i] });
      if (i) {
        bag(d, y.dugum[i - 1]);
        bag(y.dugum[i - 1], d);
      }
    }),
  );
  // Isik dugumu bir kavsaga 35 m'den yakinsa kavsagin isigidir; degilse yolun ortasinda yaya isigidir
  const cok = new Set([...kol].filter(([, s]) => s.size > 2).map(([i]) => i)),
    kavsakIsigi = new Map<number, number>(),
    yayaIsigi = new Set<number>();
  for (const i of isik) {
    if (!kol.has(i)) continue;
    if (cok.has(i)) {
      kavsakIsigi.set(i, i);
      continue;
    }
    let en = 35,
      no = -1;
    const q: [number, number, number][] = [[i, -1, 0]];
    while (q.length) {
      const [d, once, u] = q.pop()!;
      if (cok.has(d)) {
        if (u < en) {
          en = u;
          no = d;
        }
        continue;
      }
      for (const k of kol.get(d)!)
        if (k !== once) {
          const v = u + uzaklik(yer.get(d)!.p, yer.get(k)!.p);
          if (v < 35) q.push([k, d, v]);
        }
    }
    if (no >= 0) kavsakIsigi.set(i, no);
    else yayaIsigi.add(i);
  }
  // Dar yolun keskin dirsegi de kavsak gibi islenir: karsilikli iki arac ayni anda donemez
  const kose = new Set<number>(),
    dar = new Map<number, number>();
  for (const y of l) for (const d of y.dugum) dar.set(d, Math.min(dar.get(d) ?? 99, y.tekYon ? 99 : y.g));
  for (const [d, s] of kol) {
    if (s.size !== 2 || dar.get(d)! > 5.8) continue;
    const [a, b] = [...s].map((i) => yer.get(i)!.p),
      c = yer.get(d)!.p,
      f = 180 - aciFark(Math.atan2(a[0] - c[0], a[1] - c[1]), Math.atan2(b[0] - c[0], b[1] - c[1]));
    if (f > 38) kose.add(d);
  }
  const ucmu = (d: number, y: Yol) =>
      cok.has(d) ||
      kose.has(d) ||
      yayaIsigi.has(d) ||
      kol.get(d)!.size === 1 ||
      y.dugum[0] === d ||
      y.dugum[y.dugum.length - 1] === d,
    kollar: Kol[] = [];
  // Yol parcalari: iki kavsak arasi; duz devam eden ayri yollar sonra eklenir
  for (const y of l) {
    let i0 = 0;
    const w = parkTarafi({ i: y.kimlik, s: y.sinif, t: y.tekYon, g: y.g, k: y.kot }),
      kay = w === 1 ? -SERIT_KAYMA : w === -1 ? SERIT_KAYMA : 0;
    // Tek yonde bir yana park edilen dar sokakta tek serit kalir
    const n = y.tekYon ? (kay ? 1 : Math.max(1, Math.floor(y.g / 3.1))) : Math.max(1, Math.floor(y.g / 2 / 3.1));
    for (let i = 1; i < y.p.length; i++)
      if (ucmu(y.dugum[i], y)) {
        const p = y.p.slice(i0, i + 1);
        if (boy(p) > 0.5)
          kollar.push({
            a: y.dugum[i0],
            b: y.dugum[i],
            p,
            y: y.y.slice(i0, i + 1),
            g: y.g,
            s: y.sinif,
            tek: y.tekYon,
            n,
            ic: false,
            yol: y.kimlik,
            kay,
          });
        i0 = i;
      }
  }
  for (let oldu = true; oldu;) {
    oldu = false;
    const uc = new Map<number, Kol[]>();
    for (const k of kollar)
      for (const d of [k.a, k.b]) {
        const v = uc.get(d);
        if (v) v.push(k);
        else uc.set(d, [k]);
      }
    for (const [d, v] of uc) {
      if (v.length !== 2 || v[0] === v[1] || cok.has(d) || kose.has(d) || yayaIsigi.has(d)) continue;
      let [p, q] = v;
      if (p.tek !== q.tek || !kollar.includes(p) || !kollar.includes(q)) continue;
      const cevir = (k: Kol): Kol => ({ ...k, a: k.b, b: k.a, p: [...k.p].reverse(), y: [...k.y].reverse(), kay: -k.kay });
      const P = p,
        Q = q;
      if (p.b !== d) {
        if (p.tek) [p, q] = [q, p];
        else p = cevir(p);
      }
      if (q.a !== d) {
        if (q.tek) continue;
        q = cevir(q);
      }
      if (p.b !== d || p.kay !== q.kay) continue;
      const uzun = boy(p.p) > boy(q.p) ? p : q;
      kollar.splice(kollar.indexOf(P), 1);
      kollar.splice(kollar.indexOf(Q), 1);
      kollar.push({
        a: p.a,
        b: q.b,
        p: [...p.p, ...q.p.slice(1)],
        y: [...p.y, ...q.y.slice(1)],
        g: Math.min(p.g, q.g),
        s: uzun.s,
        tek: p.tek,
        n: Math.min(p.n, q.n),
        ic: false,
        yol: uzun.yol,
        kay: p.kay,
      });
      oldu = true;
    }
  }
  // Birbirine cok yakin kavsaklar tek kavsaktir
  const ata = new Map<number, number>(),
    bul = (i: number): number => {
      let k = i;
      while ((ata.get(k) ?? k) !== k) k = ata.get(k)!;
      return k;
    },
    uye = new Map<number, number[]>();
  for (const k of kollar) for (const d of [k.a, k.b]) if (!uye.has(d)) uye.set(d, [d]);
  for (const k of [...kollar].sort((a, b) => boy(a.p) - boy(b.p))) {
    if (
      boy(k.p) > 17 ||
      donel.has(k.yol) ||
      yayaIsigi.has(k.a) ||
      yayaIsigi.has(k.b) ||
      !(cok.has(k.a) || kose.has(k.a)) ||
      !(cok.has(k.b) || kose.has(k.b))
    )
      continue;
    const a = bul(k.a),
      b = bul(k.b);
    if (a === b) {
      k.ic = true;
      continue;
    }
    const u = [...uye.get(a)!, ...uye.get(b)!];
    if (u.some((p) => u.some((q) => uzaklik(yer.get(p)!.p, yer.get(q)!.p) > 34))) continue;
    ata.set(b, a);
    uye.set(a, u);
    k.ic = true;
  }
  for (const k of kollar) if (bul(k.a) === bul(k.b) && boy(k.p) < 24) k.ic = true;
  // Kume icinde izinli yonde gidilebilen dugumler
  const icBag = new Map<number, number[]>();
  for (const k of kollar)
    if (k.ic) {
      icBag.set(k.a, [...(icBag.get(k.a) ?? []), k.b]);
      if (!k.tek) icBag.set(k.b, [...(icBag.get(k.b) ?? []), k.a]);
    }
  const varir = (a: number, b: number) => {
    const g = new Set([a]),
      q = [a];
    while (q.length)
      for (const k of icBag.get(q.pop()!) ?? [])
        if (!g.has(k)) {
          g.add(k);
          q.push(k);
        }
    return g.has(b);
  };
  // Kirpma payi: kesen yolun yari eni kadar
  const dis = kollar.filter((k) => !k.ic),
    uclar = new Map<number, { k: Kol; bas: boolean; yon: number }[]>(),
    ucYon = (k: Kol, bas: boolean) => {
      const p = bas ? k.p : [...k.p].reverse();
      let i = 1,
        u = 0;
      while (i < p.length - 1 && (u += uzaklik(p[i - 1], p[i])) < 6) i++;
      return Math.atan2(p[i][0] - p[0][0], p[i][1] - p[0][1]);
    };
  for (const k of dis)
    for (const bas of [true, false]) {
      const c = bul(bas ? k.a : k.b),
        v = uclar.get(c) ?? [];
      v.push({ k, bas, yon: ucYon(k, bas) });
      uclar.set(c, v);
    }
  const pay = (k: Kol, bas: boolean) => {
    const d = bas ? k.a : k.b,
      v = uclar.get(bul(d))!,
      ben = v.find((q) => q.k === k && q.bas === bas)!;
    if (v.length < 2) return 0;
    if (v.length === 2) return yayaIsigi.has(d) ? 2.5 : kose.has(d) ? 4.5 : 0.6;
    let r = 3;
    for (const q of v) {
      if (q === ben) continue;
      const f = aciFark(q.yon, ben.yon),
        u = uzaklik(yer.get(d)!.p, yer.get(q.bas ? q.k.a : q.k.b)!.p);
      if (f > 25 && f < 155)
        r = Math.max(r, (q.k.g / 2 + 2) / Math.sin(f / 57.3) + (Math.cos(f / 57.3) * (k.g / 2)) / Math.sin(f / 57.3) - 0 * u);
      else if (f <= 25) r = Math.max(r, 9);
    }
    return Math.min(16, r);
  };
  const S: (SeritKaydi & { hat: Hat; kol: Kol; ileri: boolean; sira: number })[] = [],
    kNo = new Map<number, number>(),
    kavsakNo = (d: number) => {
      const c = bul(d);
      let n = kNo.get(c);
      if (n === undefined) kNo.set(c, (n = kNo.size));
      return n;
    };
  for (const k of dis) {
    const L = boy(k.p);
    let r0 = pay(k, true),
      r1 = pay(k, false);
    if (L - r0 - r1 < 7) {
      const o = Math.max(0, L - 7) / (r0 + r1 || 1);
      r0 *= Math.min(1, o);
      r1 *= Math.min(1, o);
    }
    for (const ileri of k.tek ? [true] : [true, false])
      for (let i = 0; i < k.n; i++) {
        const p = ileri ? k.p : [...k.p].reverse(),
          y = ileri ? k.y : [...k.y].reverse(),
          w = k.tek ? k.g / k.n : k.g / 2 / k.n,
          o = k.tek
            ? k.kay || k.g / 2 - (i + 0.5) * w
            : k.kay
              ? (ileri ? k.kay : -k.kay) + SERIT_YARI
              : Math.max(k.g / 2 - (i + 0.5) * w, 1.15),
          c = kaydir(p, y, Math.abs(o) < 0.05 ? 0 : o, ileri ? r0 : r1, ileri ? r1 : r0);
        if (c.p.length < 2) continue;
        const kay: SeritKaydi = {
          // Santimetreye kadar: desimetrede egrinin yonu titrer, arac bos yere yavaslar
          p: c.p.flatMap((q) => [Math.round(q[0] * 100) / 10, Math.round(q[1] * 100) / 10]),
          s: k.s,
          v: HIZ[k.s],
          g: Math.round(k.g * 10),
          b: kavsakNo(ileri ? k.a : k.b),
          u: kavsakNo(ileri ? k.b : k.a),
          dur: 0,
        };
        if (c.y.some((h) => Math.abs(h) > 0.05)) kay.y = c.y.map((h) => Math.round(h * 10));
        const hat = seritHatti(kay, S.length);
        if (hat.boy < 3 || c.p.some(disari)) continue;
        kay.dur = Math.floor((hat.boy - 0.6) * 10);
        S.push({ ...kay, hat, kol: k, ileri, sira: i });
      }
  }
  // Donusler
  const kumeOf = [...kNo.keys()],
    B: { a: number; b: number; d: number; k: number }[] = [];
  for (let k = 0; k < kNo.size; k++) {
    const gir = S.flatMap((s, i) => (s.u === k ? [i] : [])),
      cik = S.flatMap((s, i) => (s.b === k ? [i] : []));
    for (const i of gir) {
      const a = S[i],
        don = a.ileri ? a.kol.b : a.kol.a,
        aday = cik
          .filter((j) => {
            const b = S[j];
            return b.kol !== a.kol && varir(don, b.ileri ? b.kol.a : b.kol.b);
          })
          .map((j) => {
            const b = S[j],
              f =
                Math.atan2(Math.sin(b.hat.yon(0) - a.hat.yon(a.hat.boy)), Math.cos(b.hat.yon(0) - a.hat.yon(a.hat.boy))) *
                57.2958;
            return { j, f };
          })
          .filter((q) => Math.abs(q.f) < 142);
      const n = a.kol.n,
        iyi = aday.filter(({ j, f }) => {
          const b = S[j],
            m = b.kol.n;
          if (n === 1) return b.sira === (f > 40 ? m - 1 : 0) || (Math.abs(f) <= 40 && b.sira === 0);
          if (f < -40) return a.sira === 0 && b.sira === 0;
          if (f > 40) return a.sira === n - 1 && b.sira === m - 1;
          return b.sira === Math.min(a.sira, m - 1);
        });
      for (const { j, f } of iyi.length ? iyi : aday) B.push({ a: i, b: j, d: Math.round(f), k });
    }
  }
  // Cikmaz olmayan cekirdek: her seritten her seride gidilebilir en buyuk parca
  const ileriB = new Map<number, number[]>(),
    geriB = new Map<number, number[]>();
  for (const b of B) {
    ileriB.set(b.a, [...(ileriB.get(b.a) ?? []), b.b]);
    geriB.set(b.b, [...(geriB.get(b.b) ?? []), b.a]);
  }
  const gez = (m: Map<number, number[]>, i: number) => {
    const g = new Set([i]),
      q = [i];
    while (q.length)
      for (const j of m.get(q.pop()!) ?? [])
        if (!g.has(j)) {
          g.add(j);
          q.push(j);
        }
    return g;
  };
  let cek = new Set<number>();
  const gor = new Set<number>();
  S.forEach((_, i) => {
    if (gor.has(i)) return;
    const f = gez(ileriB, i),
      g = gez(geriB, i),
      c = new Set([...f].filter((j) => g.has(j)));
    c.forEach((j) => gor.add(j));
    if (c.size > cek.size) cek = c;
  });
  const yeniS = new Map<number, number>();
  [...cek].sort((a, b) => a - b).forEach((i, n) => yeniS.set(i, n));
  const yeniK = new Map<number, number>(),
    kk = (k: number) => {
      let n = yeniK.get(k);
      if (n === undefined) yeniK.set(k, (n = yeniK.size));
      return n;
    };
  const serit = [...yeniS.keys()].map((i) => ({ ...S[i], b: kk(S[i].b), u: kk(S[i].u) })),
    hat = serit.map((s, i) => seritHatti(s, i)),
    kavsak: KavsakKaydi[] = [];
  for (const [eski, no] of [...yeniK].sort((a, b) => a[1] - b[1])) {
    const c = kumeOf[eski],
      P = yer.get(c)!.p,
      b = B.filter((q) => q.k === eski && yeniS.has(q.a) && yeniS.has(q.b)).map(
        (q) => [yeniS.get(q.a)!, yeniS.get(q.b)!, q.d] as [number, number, number],
      ),
      don = b.map((q, i) => donusHatti(hat[q[0]], hat[q[1]], i, no));
    const x = b.map((q, i) =>
        b.flatMap((w, j) =>
          i !== j &&
          q[0] !== w[0] &&
          (q[1] === w[1] ||
            yakin(
              don[i],
              don[j],
              Math.abs(q[2]) < 20 &&
                Math.abs(w[2]) < 20 &&
                aciFark(hat[q[0]].yon(hat[q[0]].boy), hat[w[0]].yon(hat[w[0]].boy)) > 150
                ? 1.95
                : YANAL,
            ))
            ? [j]
            : [],
        ),
      ),
      kay: KavsakKaydi = { p: [Math.round(P[0] * 10), Math.round(P[1] * 10)], b, x },
      u = uye.get(c) ?? [c],
      yaya = u.some((d) => yayaIsigi.has(d));
    if (yaya || [...kavsakIsigi.values()].some((d) => bul(d) === c)) {
      // Ayni kolun seritleri birlikte; carpismayan kollar ayni evrede
      const g = new Map<Kol, number[]>();
      b.forEach(([a]) => {
        const v = g.get(serit[a].kol) ?? [];
        if (!v.includes(a)) v.push(a);
        g.set(serit[a].kol, v);
      });
      const e: number[][] = [],
        cakisir = (p: number[], q: number[]) => b.some((m, i) => p.includes(m[0]) && x[i].some((j) => q.includes(b[j][0])));
      for (const v of [...g.values()].sort((p, q) => serit[p[0]].s - serit[q[0]].s)) {
        const o = e.find((t) => !cakisir(t, v));
        if (o) o.push(...v);
        else e.push([...v]);
      }
      if (yaya || e.length > 1) {
        kay.e = e;
        kay.f = e.map((v) => (Math.min(...v.map((i) => serit[i].s)) <= 1 ? 20 : 13));
        if (yaya || e.length < 2) {
          kay.e.push([]);
          kay.f.push(9);
        }
        kay.o = Math.round((no * 7.3) % 40);
      }
    }
    kavsak.push(kay);
  }
  const dalga = yesilDalga(serit, kavsak);
  console.log(
    `yesil dalga: ${dalga.grup} cadde grubu, yesilde varan pay %${(dalga.once * 100).toFixed(0)} -> %${(dalga.sonra * 100).toFixed(0)}`,
  );
  // Bekleyen aracin burnu, kavsaktan donen baska bir aracin yoluna girmez
  kavsak.forEach((k, no) => {
    const don = k.b.map((q, i) => donusHatti(hat[q[0]], hat[q[1]], i, no)),
      o = { x: 0, y: 0, z: 0 };
    for (const i of new Set(k.b.map((q) => q[0]))) {
      const h = hat[i],
        bas = serit[i].dur / 10,
        en = Math.max(6, bas - 9);
      let d = bas;
      const deger = (s: number) => {
        h.yer(s, o);
        return !don.some(
          (t, j) =>
            k.b[j][0] !== i && t.x.some((x, m) => Math.abs(t.y[m] - o.y) < 3 && (x - o.x) ** 2 + (t.z[m] - o.z) ** 2 < 2.15 ** 2),
        );
      };
      while (d > en && !deger(d)) d -= 0.5;
      if (d > en) serit[i].dur = Math.min(serit[i].dur, Math.floor(d * 10));
    }
  });
  // Gecitler ve durma cizgileri
  const izg = new Map<string, [number, number][]>();
  hat.forEach((h, i) => {
    for (let s = 0; s <= h.boy; s += 2) {
      const o = h.yer(s, { x: 0, y: 0, z: 0 }),
        k = `${Math.floor(o.x / 12)},${Math.floor(o.z / 12)}`,
        v = izg.get(k);
      if (v) v.push([i, s]);
      else izg.set(k, [[i, s]]);
    }
  });
  const enYakin = (x: number, z: number, r: number) => {
    const m = new Map<number, [number, number]>(),
      o = { x: 0, y: 0, z: 0 };
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++)
        for (const [i, s0] of izg.get(`${Math.floor(x / 12) + u},${Math.floor(z / 12) + v}`) ?? [])
          for (let s = Math.max(0, s0 - 1); s <= Math.min(hat[i].boy, s0 + 1); s += 0.5) {
            hat[i].yer(s, o);
            const d = Math.hypot(o.x - x, o.z - z);
            if (Math.abs(o.y) < 1.5 && d < r && d < (m.get(i)?.[1] ?? 99)) m.set(i, [s, d]);
          }
    return m;
  };
  const gecit: GecitHatti[] = gecitler.map((g) => {
    const x = g.p[0] / 100,
      z = g.p[1] / 100,
      y = [...enYakin(x, z, g.g / 200 + 0.6)].filter(([i, [s]]) => {
        const f = aciFark(hat[i].yon(s), Math.atan2(Math.cos(g.a), Math.sin(g.a)));
        return f < 35 || f > 145;
      }),
      r: GecitHatti = { p: g.p, l: y.map(([i, [s]]) => [i, Math.round(s * 10)]) };
    for (const [i, [s]] of y) {
      const k = serit[i],
        son = hat[i].boy - s < 18;
      if (son && s > 11) k.dur = Math.min(k.dur, Math.round((s - 2.6) * 10));
      const kv = son ? k.u : s < 18 ? k.b : -1;
      if (kv >= 0 && kavsak[kv].e) {
        r.k = kv;
        const ayni = serit.flatMap((q, j) => (q.u === kv && (j === i || q.kol === k.kol) ? [j] : []));
        r.s = [...new Set([...(r.s ?? []), ...ayni])];
      }
    }
    return r;
  });
  for (const q of kasisler) {
    // Titresim seridinde yavaslanmaz
    if (q.t === 2) continue;
    for (const [i, [s]] of enYakin(q.p[0] / 100, q.p[1] / 100, q.g / 200 + 0.3)) {
      const f = aciFark(hat[i].yon(s), Math.atan2(Math.cos(q.a), Math.sin(q.a)));
      if (f < 35 || f > 145) (serit[i].h ??= []).push(Math.round(s * 10));
    }
  }
  for (const d of duraklar) {
    const e = [...enYakin(d[0], d[1], 9)]
      .filter(([i, [s]]) => {
        const a = hat[i].yon(s),
          o = hat[i].yer(s, { x: 0, y: 0, z: 0 });
        return (d[0] - o.x) * -Math.cos(a) + (d[1] - o.z) * Math.sin(a) > 0;
      })
      .sort((a, b) => a[1][1] - b[1][1])[0];
    if (!e) continue;
    const k = serit[e[0]],
      s = Math.round((e[1][0] + 5) * 10);
    if (s > 130 && s < k.dur - 40) (k.d ??= []).push(s);
  }
  return {
    s: serit.map(({ p, y, s, v, g, b, u, dur, d, h }) => ({
      p,
      ...(y && { y }),
      s,
      v,
      g,
      b,
      u,
      dur,
      ...(d && { d: d.sort((q, w) => q - w) }),
      ...(h && { h: h.sort((q, w) => q - w) }),
    })),
    k: kavsak,
    c: gecit,
  };
}
