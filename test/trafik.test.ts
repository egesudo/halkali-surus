import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import * as THREE from "three";
import { Arac } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { TrafikAraclari } from "../src/oyun/trafik/gorsel";
import { Trafik, type Engel } from "../src/oyun/trafik/trafik";
import { seritHatti, tur, type TrafikAgi } from "../src/oyun/trafik/serit";
import { baglar, verim } from "../araclar/dalga";
const ag = JSON.parse(readFileSync("public/harita/trafik.json", "utf8")) as TrafikAgi;
test("serit agi: her seritten cikis var, donusler uclara oturur, sagdan akis", () => {
  expect(ag.s.length).toBeGreaterThan(600);
  const h = ag.s.map((s, i) => seritHatti(s, i));
  let km = 0;
  ag.s.forEach((s, i) => {
    km += h[i].boy / 1000;
    expect(ag.k[s.u].b.some((b) => b[0] === i)).toBe(true);
    expect(s.dur / 10).toBeLessThanOrEqual(h[i].boy);
  });
  expect(km).toBeGreaterThan(80);
  for (const k of ag.k)
    for (const [a, b] of k.b) {
      expect(ag.s[a].u).toBe(ag.s[b].b);
    }
  // Karsilikli iki serit: digeri solda kalir
  let ters = 0,
    n = 0;
  for (let i = 0; i + 1 < ag.s.length; i++) {
    const a = h[i],
      b = h[i + 1];
    if (ag.s[i].b !== ag.s[i + 1].u || ag.s[i].u !== ag.s[i + 1].b || ag.s[i].g !== ag.s[i + 1].g) continue;
    const p = a.yer(a.boy / 2, { x: 0, y: 0, z: 0 }),
      q = b.yer(b.boy / 2, { x: 0, y: 0, z: 0 }),
      y = a.yon(a.boy / 2);
    if (Math.hypot(p.x - q.x, p.z - q.z) > 12) continue;
    n++;
    if ((q.x - p.x) * Math.cos(y) - (q.z - p.z) * Math.sin(y) < 0) ters++;
  }
  expect(n).toBeGreaterThan(150);
  expect(ters / n).toBeLessThan(0.03);
});
test("isik evreleri: carpisan yonler ayni anda yesil yanmaz", () => {
  const h = (i: number) => seritHatti(ag.s[i], i),
    l = ag.k.filter((k) => k.e);
  expect(l.length).toBeGreaterThan(15);
  for (const k of l)
    for (const e of k.e!)
      k.b.forEach((b, i) => {
        if (e.includes(b[0]))
          for (const j of k.x[i]) {
            const q = k.b[j][0],
              f = Math.abs(Math.sin((h(q).yon(h(q).boy) - h(b[0]).yon(h(b[0]).boy)) / 2));
            if (f > 0.2) expect(e.includes(q), `${k.p}`).toBe(false);
          }
      });
  for (const k of l) {
    const y = new Set(k.e!.flat());
    for (const b of k.b) expect(y.has(b[0])).toBe(true);
  }
});
/** Yonlu iki dikdortgen ust uste mi (biraz icerden). */
type D = { x: number; z: number; y: number; yon: number; boy: number; en: number };
const kose = (a: D, p = 0.12) =>
  [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([u, w]) => {
    const s = Math.sin(a.yon),
      c = Math.cos(a.yon),
      U = u * (a.boy / 2 - p),
      W = w * (a.en / 2 - p);
    return [a.x + s * U + c * W, a.z + c * U - s * W];
  });
function ustUste(a: D, b: D) {
  if (Math.abs(a.y - b.y) > 2.5 || Math.hypot(a.x - b.x, a.z - b.z) > (a.boy + b.boy) / 2 + 2) return false;
  const A = kose(a),
    B = kose(b);
  for (const q of [a.yon, a.yon + Math.PI / 2, b.yon, b.yon + Math.PI / 2]) {
    const n = [Math.sin(q), Math.cos(q)],
      pr = (l: number[][]) => {
        const v = l.map((k) => k[0] * n[0] + k[1] * n[1]);
        return [Math.min(...v), Math.max(...v)];
      },
      [a0, a1] = pr(A),
      [b0, b1] = pr(B);
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
const kutu = (t: Trafik) => t.liste.map((a) => ({ ...t.kutu(a), a }));
test.each([
  ["Merkez", 0, 0],
  ["kuzeybati", -700, -600],
  ["guneydogu", 500, 500],
  ["Basin Ekspres", 2250, -250],
] as const)(
  "%s: 5 dakika carpisma yok, kirmizida gecen yok, trafik akar",
  (_, x, z) => {
    const t = new Trafik(ag, 40, 5);
    let carp = 0,
      kirmizi = 0,
      yol = 0,
      durgun = 0,
      n = 0,
      uzun = 0,
      enUzun = "";
    const once = new Map<number, string>(),
      kim: string[] = [];
    for (let i = 0; i < 5 * 60 * 30; i++) {
      t.adim(1 / 30, { x, z }, [], []);
      if (i < 60) continue;
      for (const a of t.liste) {
        yol += a.v / 30;
        if (a.bekle > uzun) {
          uzun = a.bekle;
          enUzun = `${a.ad} ${a.hat.tur}${a.hat.no}@${a.s.toFixed(0)}/${a.hat.boy.toFixed(0)} isik ${a.hat.tur === "serit" ? t.isik(a.hat.no) : ""} rez ${a.rezerve} sonra ${a.rota[1]?.boy.toFixed(0)}`;
        }
        const h = a.hat,
          k = `${h.tur}${h.no}`,
          e = once.get(a.id);
        if (h.tur === "donus" && e && e !== k && ag.k[h.kavsak].e) {
          const r = t.isik(ag.k[h.kavsak].b[h.no][0]);
          if (r === "kirmizi" || r === "hazir") kirmizi++;
        }
        once.set(a.id, k);
      }
      if (i % 8) continue;
      const l = kutu(t);
      for (let p = 0; p < l.length; p++) {
        n++;
        if (l[p].a.v < 0.2) durgun++;
        for (let q = p + 1; q < l.length; q++)
          if (ustUste(l[p], l[q])) {
            carp++;
            if (kim.length < 12)
              kim.push(
                `${(i / 30).toFixed(0)}sn ${l[p].a.ad} ${l[p].a.hat.tur}${l[p].a.hat.no}@${l[p].a.s.toFixed(0)} – ${l[q].a.ad} ${l[q].a.hat.tur}${l[q].a.hat.no}@${l[q].a.s.toFixed(0)} (${l[p].x.toFixed(0)},${l[p].z.toFixed(0)})`,
              );
          }
      }
    }
    console.log(
      {
        carp,
        kirmizi,
        km: +(yol / 1000).toFixed(1),
        durgun: +(durgun / n).toFixed(2),
        uzun: +uzun.toFixed(0),
        enUzun,
        arac: t.liste.length,
      },
      kim.join("\n"),
    );
    expect(t.liste.length).toBeGreaterThan(20);
    expect(carp).toBe(0);
    expect(kirmizi).toBe(0);
    expect(uzun).toBeLessThan(130);
    expect(durgun / n).toBeLessThan(0.55);
    expect(yol / t.liste.length / 300).toBeGreaterThan(2.5);
  },
  60_000,
);
test("cok seritli yolda yavasin yanindan serit degistirerek gecer; degmez, isaret verir, seridin ortasina oturur", () => {
  // Bos cok seritli bir yol: yanyana iki serit
  const t0 = new Trafik(ag, 0, 1),
    i = t0.komsu.findIndex((k, i) => k.length === 1 && t0.serit[i].boy > 300);
  expect(i).toBeGreaterThanOrEqual(0);
  let gecen = 0;
  for (const v of [2, 4]) {
    const t = new Trafik(ag, 0, 3),
      h = t.serit[i],
      yavas = t.koy("kamyonet", i, 60, v)!,
      a = t.koy("sedan", i, 18, 9)!;
    yavas.istek = 0.18;
    let isaret = 0,
      ust = 0;
    for (let k = 0; k < 30 * 30 && a.s < h.boy - 25; k++) {
      t.adim(1 / 30, h.yer(a.s, { x: 0, y: 0, z: 0 }), [], []);
      if (a.degis) isaret = Math.max(isaret, a.sinyal);
      const [p, q] = kutu(t);
      if (q && ustUste(p, q)) ust++;
    }
    expect(ust).toBe(0);
    expect(isaret).toBeGreaterThan(0);
    expect(a.hat).not.toBe(h);
    expect(Math.abs(a.yana)).toBeLessThan(0.05);
    if (a.s > yavas.s + 5) gecen++;
  }
  expect(gecen).toBe(2);
});
test("yandaki seritten hizla gelen varken serit degistirmez", () => {
  const t0 = new Trafik(ag, 0, 1),
    i = t0.komsu.findIndex((k, i) => k.length === 1 && t0.serit[i].boy > 300),
    t = new Trafik(ag, 0, 3),
    h = t.serit[i];
  t.koy("kamyonet", i, 90, 2)!.istek = 0.15;
  const a = t.koy("sedan", i, 45, 6)!,
    p = { x: 0, y: 0, z: 0 };
  // Oyuncu iki yandaki seritte de tam yaninda gider
  for (let k = 0; k < 8 * 30; k++) {
    h.yer(a.s - 3, p);
    const f = h.yon(a.s),
      e = [3.2, -3.2].map((o) => ({
        x: p.x + Math.cos(f) * o,
        z: p.z - Math.sin(f) * o,
        y: p.y,
        yon: f,
        boy: 4.4,
        en: 1.8,
        vx: Math.sin(f) * a.v,
        vz: Math.cos(f) * a.v,
      }));
    t.adim(1 / 30, p, e, []);
    expect(a.hat).toBe(h);
  }
});
test("yesil dalga: caddede isiktan kalkan grubun cogu sonraki isiga yesilde varir", () => {
  const l = baglar(ag.s, ag.k);
  expect(l.length).toBeGreaterThan(20);
  const v = l.map((q) => verim(ag.k, q, tur(ag.k[q.a]) * 2));
  console.log("dalga", l.length, (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2));
  expect(v.reduce((a, b) => a + b, 0) / v.length).toBeGreaterThan(0.6);
  for (const k of ag.k) if (k.f) for (const f of k.f) expect(f).toBeGreaterThanOrEqual(9);
});
test("ic sokaklarda ana caddeden az arac dolasir", () => {
  const t = new Trafik(ag, 40, 5);
  expect(t.yogunluk({ x: 2250, z: -250 })).toBeGreaterThan(0.6);
  expect(t.yogunluk({ x: 1e5, z: 0 })).toBe(0.35);
});
test("oyuncu kavsagi kapatir: ic ice girmez, acilinca cozulur", () => {
  const t = new Trafik(ag, 40, 9),
    k = ag.k
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => q.b.length >= 6)
      .sort((a, b) => Math.hypot(...a.q.p) - Math.hypot(...b.q.p))[0].q,
    e: Engel = { x: k.p[0] / 10, z: k.p[1] / 10, y: 0, yon: 0.4, boy: 4.6, en: 1.9, vx: 0, vz: 0 },
    m = { x: e.x, z: e.z };
  let carp = 0;
  for (let i = 0; i < 30 * 30; i++) t.adim(1 / 30, m, [], []);
  // Aracin yeri bosken konur
  for (let i = 0; i < 3000 && kutu(t).some((a) => Math.hypot(a.x - e.x, a.z - e.z) < 18); i++) t.adim(1 / 30, m, [], []);
  for (let i = 0; i < 90 * 30; i++) {
    t.adim(1 / 30, m, [e], []);
    const l = kutu(t);
    if (l.some((a) => ustUste(a, e)) || (i % 10 === 0 && l.some((a, p) => l.some((b, q) => q > p && ustUste(a, b))))) carp++;
  }
  expect(carp).toBe(0);
  let yol = 0;
  for (let i = 0; i < 60 * 30; i++) {
    t.adim(1 / 30, m, [], []);
    if (i > 900) for (const a of t.liste) yol += a.v / 30;
  }
  expect(yol / t.liste.length / 30).toBeGreaterThan(2);
}, 60_000);
test("gecitteki yayaya durur", () => {
  const t = new Trafik(ag, 1, 3),
    g = ag.c.find((c) => c.l.length >= 1 && c.k === undefined && ag.s[c.l[0][0]].dur > c.l[0][1] && c.l[0][1] > 450)!,
    a = t.koy("sedan", g.l[0][0], g.l[0][1] / 10 - 32, 11)!,
    p = { x: g.p[0] / 100, z: g.p[1] / 100, yolda: true };
  expect(a).toBeTruthy();
  let en = 99;
  for (let i = 0; i < 30 * 9; i++) {
    t.adim(1 / 30, p, [], [p]);
    const b = t.kutu(a);
    en = Math.min(en, Math.hypot(b.x + (Math.sin(b.yon) * b.boy) / 2 - p.x, b.z + (Math.cos(b.yon) * b.boy) / 2 - p.z));
  }
  expect(a.v).toBeLessThan(0.1);
  expect(en).toBeGreaterThan(1);
  expect(en).toBeLessThan(7);
  for (let i = 0; i < 90; i++) t.adim(1 / 30, p, [], []);
  expect(a.v).toBeGreaterThan(2);
});
test("carpma: trafik araci itilir, oyuncu icinden gecmez, sonra yoluna doner", async () => {
  await FizikDunya.hazirla();
  const f = new FizikDunya(),
    t = new Trafik(ag, 0, 3),
    i = ag.s.findIndex((s, n) => s.s <= 1 && t.serit[n].boy > 150 && !s.y),
    h = t.serit[i],
    p = h.yer(60, { x: 0, y: 0, z: 0 }),
    yon = h.yon(60);
  f.yuzey(
    new Float32Array([-4000, 0, -4000, 4000, 0, -4000, 4000, 0, 4000, -4000, 0, 4000]),
    new Uint32Array([0, 2, 1, 0, 3, 2]),
    1,
  );
  const cevre = {
      hazir: () => true,
      yukseklik: () => 0,
      katta: (_x: number, _z: number, kot: number) => kot,
      arazi: { oku: () => 0 },
    } as never,
    g = new TrafikAraclari(t, f, cevre),
    a = t.koy("sedan", i, 80, 0)!;
  a.kaza = 1e3;
  const b = new Arac(f, TASITLAR.sedan.ayar, new THREE.Vector3(p.x, 0, p.z), yon);
  let guc = 0,
    icinde = 0;
  const bas = t.kutu(a);
  for (let n = 0; n < 120 * 12; n++) {
    const fren = guc > 0;
    b.adim({ gaz: fren ? 0 : 1, fren: fren ? 1 : 0, direksiyon: 0, elFreni: false } as never, ADIM);
    g.fizik({ konum: b.konum, yon: b.yon, hiz: b.hizVektoru(new THREE.Vector3()), govde: b.a.govde }, ADIM);
    f.adim();
    guc = Math.max(guc, g.carpma());
    if (n % 4 === 0) g.adim(4 * ADIM, b.konum, [], []);
    const k = t.kutu(a);
    if (n > 10 && ustUste({ ...k, y: 0 }, { x: b.konum.x, z: b.konum.z, y: 0, yon: b.yon, boy: 4.2, en: 1.6 })) icinde++;
  }
  const k = t.kutu(a);
  expect(guc).toBeGreaterThan(4);
  expect(icinde).toBeLessThan(4);
  const u = Math.hypot(k.x - bas.x, k.z - bas.z);
  expect(u).toBeGreaterThan(0.4);
  expect(u).toBeLessThan(14);
  expect(b.yukari.y).toBeGreaterThan(0.95);
  f.kapat();
});
test("yaya duran trafik aracina degince kaza olmaz, icinden de gecmez", async () => {
  await FizikDunya.hazirla();
  const f = new FizikDunya(),
    t = new Trafik(ag, 0, 3),
    i = ag.s.findIndex((s, n) => s.s <= 1 && t.serit[n].boy > 150 && !s.y),
    g = new TrafikAraclari(t, f, {
      hazir: () => true,
      yukseklik: () => 0,
      katta: (_x: number, _z: number, kot: number) => kot,
      arazi: { oku: () => 0 },
    } as never),
    a = t.koy("sedan", i, 80, 0)!;
  a.kaza = 1e3;
  const k = t.kutu(a),
    s = Math.sin(k.yon),
    c = Math.cos(k.yon);
  for (let n = 0; n < 240; n++) {
    const u = 6 - n * 0.02;
    g.fizik(
      {
        konum: new THREE.Vector3(k.x + s * u, 0, k.z + c * u),
        yon: k.yon + Math.PI,
        hiz: { x: -s * 2.4, z: -c * 2.4 },
        govde: [0.5, 1.7, 0.5, 0.9, 0],
        yaya: true,
      },
      ADIM,
    );
    f.adim();
    if (n % 4 === 0) g.adim(4 * ADIM, { x: k.x, z: k.z }, [], []);
  }
  expect(g.itilen).toBe(0);
  expect(g.carpma()).toBe(0);
  expect(g.govdeSayisi).toBe(1);
  f.kapat();
});
test("yokusta: araclar yola yatar, agir tasit yavaslar, 10 dakikada kilit olmaz", async () => {
  await FizikDunya.hazirla();
  const f = new FizikDunya(),
    E = 0.1,
    kot = (_x: number, z: number) => z * E,
    kur = (egimli: boolean) => {
      const t = new Trafik(ag, 40, 5);
      if (egimli) t.egim = (_x, _z, yon) => Math.cos(yon) * E;
      return t;
    },
    t = kur(true),
    g = new TrafikAraclari(t, f, {
      hazir: () => false,
      yukseklik: kot,
      katta: kot,
      arazi: { oku: kot },
    } as never),
    m = { x: 0, z: 0 };
  let bak = 0;
  for (let i = 0; i < 60; i++) g.adim(1 / 30, m, [], []);
  for (const a of t.liste) {
    const { q } = (g as unknown as { durus(a: unknown): { q: THREE.Quaternion } }).durus(a),
      i = new THREE.Vector3(0, 0, 1).applyQuaternion(q),
      yol = Math.atan((E * i.z) / Math.hypot(i.x, i.z));
    expect(Math.abs(Math.asin(i.y) - yol)).toBeLessThan(0.035);
    bak++;
  }
  expect(bak).toBeGreaterThan(20);
  let yol = 0;
  for (let i = 0; i < 600 * 30; i++) {
    t.adim(1 / 30, m, [], []);
    if (i > 570 * 30) for (const a of t.liste) yol += a.v / 30;
  }
  expect(yol / t.liste.length / 30).toBeGreaterThan(1.5);
  // Ayni hatta egimli ve duz son hiz
  const k = ag.s.findIndex((_, n) => t.serit[n].boy > 250 && Math.abs(Math.cos(t.serit[n].yon(60))) > 0.9),
    hiz = (egimli: boolean, ad: "otobus" | "sedan") => {
      const T = kur(egimli);
      T.sayi = 0;
      const a = T.koy(ad, k, 20, 8)!;
      let en = 0;
      for (let i = 0; i < 30 * 12; i++) {
        T.adim(1 / 30, T.kutu(a), [], []);
        if (i > 120) en = Math.max(en, a.v);
      }
      return en;
    };
  expect(hiz(true, "otobus")).toBeLessThan(hiz(false, "otobus") * 0.9);
  expect(hiz(true, "sedan")).toBeCloseTo(hiz(false, "sedan"), 1);
  f.kapat();
}, 60_000);

test("koprude yavas giden arac ve yaya alttaki kavsagi bekletmez", () => {
  const t = new Trafik(ag, 1, 3),
    p = { x: 0, y: 0, z: 0 },
    g0 = ag.s.findIndex((s) => s.dur > 400),
    a = t.koy("sedan", g0, 20, 5)!;
  let n = 0;
  for (const d of ag.k
    .flatMap((_, k) => t["donusler"](k))
    .filter((d) => d.boy > 8)
    .slice(0, 400)) {
    const [g, c] = ag.k[d.kavsak].b[d.no];
    const izin = (y: number) => {
      d.yer(d.boy / 2, p);
      const e: Engel = { x: p.x, z: p.z, y: p.y + y, yon: 0, boy: 4, en: 2, vx: 0, vz: 0 };
      return t["izin"](a, t["serit"][g], d, t["serit"][c], 5, [e], false);
    };
    if (!t["izin"](a, t["serit"][g], d, t["serit"][c], 5, [], false)) continue;
    n++;
    expect(izin(0)).toBe(false);
    expect(izin(6)).toBe(true);
  }
  expect(n).toBeGreaterThan(20);
  ag.c.forEach((c, i) => {
    if (!c.l.length || t.yayaIsigi(i) !== undefined) return;
    const yer = t["serit"][c.l[0][0]].yer(c.l[0][1] / 10, p).y,
      bak = (y: number) => {
        t.adim(0, { x: 0, z: 0 }, [], [{ x: c.p[0] / 100, z: c.p[1] / 100, y, yolda: true, bekliyor: false }]);
        return t["mesgul"].has(i);
      };
    if (i % 5) return;
    expect(bak(yer)).toBe(true);
    expect(bak(yer + 6)).toBe(false);
  });
});
/** Uzun, duz, karsi seridi olan bir serit; ortasinda duran engel ve arkasindan gelen arac. */
function solama({ karsi = 0, dar = false, sabit = true, sonra = 0, sure = 30 } = {}) {
  const t = new Trafik(ag, 0, 5),
    p = { x: 0, y: 0, z: 0 },
    q = { x: 0, y: 0, z: 0 },
    // Karsi serit: ayni kavsaklar arasinda ters yone giden, 6 m'den yakin
    [no, ters] = ag.s
      .flatMap((s, i) => {
        const h = t.serit[i];
        if (h.boy < 150 || h.boy > 400 || Math.abs(h.yer(h.boy / 2, p).y) > 0.2) return [];
        if (Math.abs(Math.sin(h.yon(h.boy * 0.2) - h.yon(h.boy * 0.9))) > 0.12) return [];
        const j = ag.s.findIndex(
          (o, j) =>
            j !== i && o.u === s.b && o.b === s.u && Math.hypot(t.serit[j].yer(t.serit[j].boy / 2, q).x - p.x, q.z - p.z) < 6,
        );
        return j < 0 ? [] : [[i, j] as const];
      })
      .sort((a, b) => a[0] - b[0])[0],
    h = t.serit[no],
    S = h.boy * 0.55;
  h.yer(S, p);
  const e: Engel = { ...p, yon: h.yon(S), boy: 4.5, en: 1.8, vx: 0, vz: 0, sabit },
    m = { x: p.x, z: p.z },
    a = t.koy("sedan", no, S - 40, 8)!;
  // Asfalt: iki serit kadar; darsa yalniz kendi seridi
  const yol = (dar ? [h] : [h, t.serit[ters]]).flatMap((k) =>
    Array.from({ length: Math.floor(k.boy) }, (_, u) => [k.yer(u, q).x, q.z]),
  );
  t.asfalt = (x, z) => yol.some((k) => Math.hypot(k[0] - x, k[1] - z) < 1.7);
  t.gizli = () => false;
  let deger = 0,
    ust = 0,
    enYana = 0,
    sol = 0;
  const T = t.serit[ters];
  for (let i = 0; i < sure * 30; i++) {
    // Araliksiz karsi akis
    // Uzaklasan arac silinmesin ki akis kesilmesin
    t.sayi = i < karsi * 30 ? 30 : 0;
    const giris = T.boy * 0.45 - 40;
    if (i < karsi * 30 && i % 45 === 0 && !t.liste.some((o) => o.hat === T && Math.abs(o.s - giris) < 7))
      t.koy("hatchback", ters, giris, 8);
    t.adim(1 / 30, m, [], []);
    e.sabit = sabit && i >= sonra * 30;
    t.ekEngel = [e];
    const l = kutu(t);
    if (l.some((k) => ustUste(k, e))) deger++;
    if (l.some((k, i) => l.some((o, j) => j > i && ustUste(k, o)))) ust++;
    enYana = Math.max(enYana, Math.abs(a.yana));
    sol = Math.max(sol, a.yana);
  }
  h.yer(S, p);
  const k = t.kutu(a),
    gecti = !t.liste.includes(a) || a.hat !== h || a.s > S + 8;
  return { gecti, deger, ust, enYana, sol, yana: a.yana, k };
}
test("duran engelin yanindan gecilir, seride donulur, hicbir seye degilmez", () => {
  const s = solama();
  expect(s.deger).toBe(0);
  expect(s.gecti).toBe(true);
  expect(s.sol).toBeGreaterThan(1.5);
  expect(Math.abs(s.yana)).toBeLessThan(0.1);
});
test("dibinde durulan engel: biraz geri cekilip yanindan gecilir", () => {
  const s = solama({ sonra: 12, sure: 45 });
  expect(s.deger).toBe(0);
  expect(s.gecti).toBe(true);
});
test("karsidan arac gelirken, yol darken ya da engel gecici ise beklenir", () => {
  const k = solama({ karsi: 25, sure: 25 });
  expect(k.deger + k.ust).toBe(0);
  expect(k.gecti).toBe(false);
  expect(k.enYana).toBe(0);
  // Akis bitince gecer
  const b = solama({ karsi: 25, sure: 75 });
  expect(b.deger + b.ust).toBe(0);
  expect(b.gecti).toBe(true);
  const d = solama({ dar: true });
  expect(d.gecti).toBe(false);
  expect(d.enYana).toBe(0);
  const g = solama({ sabit: false });
  expect(g.gecti).toBe(false);
  expect(g.enYana).toBe(0);
});
