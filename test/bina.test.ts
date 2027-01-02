import { existsSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { expect, test } from "vitest";
import { Arazi } from "../src/ortak/arazi";
import { noktalar, type BinaKaydi, type Parca, type Temel } from "../src/ortak/bicim";
import { icinde, uzaklik } from "../src/ortak/geo";
import { basamakKutulari, binaCarpisma } from "../src/oyun/dunya/bina";
import { BinaKatmani, binaGorseli } from "../src/oyun/dunya/katman";
import { elleAdi } from "../src/oyun/dunya/elle/plan";
import { binaPlani, bodrumSayisi } from "../src/oyun/dunya/plan";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
const kare = (i: number, x: number, z: number, w: number, d: number, ek: Partial<BinaKaydi> = {}): BinaKaydi => ({
  i,
  t: "konut",
  p: [x, z, x + w, z, x + w, z + d, x, z + d].map((v) => v * 10),
  h: 150,
  ...ek,
});
const sokakGuney = (_x: number, z: number) => (z > 14 ? 0.05 : 0.15);
const bir = [kare(1, 0, 0, 13, 10)],
  P = binaPlani(bir, sokakGuney)[0];
test("cephe kat ve bolmeye tam bolunur", () => {
  expect(P.zeminH).toBe(3.4);
  expect((P.h - P.zeminH) / (P.kat - 1)).toBeCloseTo(2.9, 0);
  expect(P.zeminH + (P.kat - 1) * P.katH).toBeCloseTo(P.h, 6);
  for (const c of P.cepheler) {
    expect(c.bolme).toBeGreaterThanOrEqual(2.8);
    expect(c.bolme).toBeLessThanOrEqual(3.8);
    expect(c.bosluk * 2 + c.n * c.bolme).toBeCloseTo(c.L, 6);
    expect(c.bosluk).toBeGreaterThanOrEqual(-1e-9);
  }
});
test("sokak cephesi cikmali, disa bakar; aciklik bolmenin icinde", () => {
  const s = P.cepheler.filter((c) => c.tur === "sokak");
  expect(s).toHaveLength(1);
  expect(s[0].d[1]).toBeCloseTo(1, 6);
  expect(Math.max(...P.zemin.map((q) => q[1]))).toBeCloseTo(9, 6);
  expect(Math.max(...P.ust.map((q) => q[1]))).toBeCloseTo(10, 6);
  for (const c of P.cepheler)
    for (const a of c.acikliklar) {
      expect(a.x0).toBeGreaterThan(0.25);
      expect(a.x1).toBeLessThan(c.L - 0.25);
      expect(a.y0).toBeGreaterThanOrEqual(0);
      expect(a.y1).toBeLessThan(P.h - 0.15);
    }
});
test("bitisik duvarda pencere ve balkon yok", () => {
  const [a, b] = binaPlani([kare(1, 0, 0, 13, 10), kare(2, 13, 0, 13, 10)], sokakGuney);
  for (const [p, x] of [
    [a, 13],
    [b, 13],
  ] as const) {
    const c = p.cepheler.find((q) => Math.abs(q.a[0] - x) < 0.1 && Math.abs(q.b[0] - x) < 0.1)!;
    expect(c.tur).toBe("bitisik");
    expect(c.acikliklar).toHaveLength(0);
  }
});
const AD = ["-2_-3", "-2_-2", "-1_-3", "-1_-2"],
  var_ = existsSync("public/harita/temel.json"),
  hepsi = var_ ? AD.flatMap((a) => (JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as Parca).b) : [];
const S = { x: [-500, -200], z: [-600, -300] },
  bolge = hepsi.filter((b) => {
    const q = noktalar(b.p)[0];
    return q[0] > S.x[0] && q[0] < S.x[1] && q[1] > S.z[0] && q[1] < S.z[1];
  }),
  planlar = binaPlani(bolge, () => 0.05, hepsi);
test("balkon komsuya girmez, kaldirimin 2,5 m ustunde kalir", () => {
  let n = 0;
  const icte: string[] = [],
    K = hepsi.map((k) => {
      const p = noktalar(k.p);
      return { i: k.i, p, o: p[0], r: Math.max(...p.map((q) => uzaklik(q, p[0]))) };
    });
  for (const p of planlar)
    for (const c of p.cepheler)
      for (const b of c.balkonlar) {
        n++;
        expect(b.y - 0.15).toBeGreaterThanOrEqual(2.5);
        for (const x of [b.x0, b.x1])
          for (const o of [0.4, b.der]) {
            const q: [number, number] = [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o];
            for (const k of K) if (k.i !== p.i && uzaklik(q, k.o) <= k.r && icinde(q, k.p)) icte.push(`${p.i} ${k.i}`);
          }
      }
  expect(icte).toEqual([]);
  expect(n).toBeGreaterThan(200);
});
const say = (g: THREE.Object3D) => {
  let u = 0,
    c = 0;
  g.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (m.isMesh) {
      c++;
      u += ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);
    }
  });
  return { u, c };
};
test("uzak gorunum ucgeni yakinin onda birini gecmez; bolge butcede", () => {
  const m = bosMalzemeler(),
    y = binaGorseli(planlar, m, "yakin"),
    u = binaGorseli(planlar, m, "uzak");
  const a = say(y),
    b = say(u);
  console.log("yakin", a, "uzak", b);
  expect(b.u).toBeLessThanOrEqual(a.u * 0.1);
  expect(b.c).toBeLessThanOrEqual(4);
  // Telefonda yakin gorunum 45 m icindeki binalardir
  let enCok = 0,
    cagri = 0;
  for (const [x, z] of [
    [-448, -480],
    [-450, -560],
    [-400, -400],
    [-350, -350],
    [-300, -500],
  ]) {
    const yk = planlar.filter((p) => uzaklik(p.orta, [x, z]) < 45),
      s = say(binaGorseli(yk, m, "yakin"));
    enCok = Math.max(enCok, s.u);
    cagri = Math.max(cagri, s.c);
  }
  console.log("45 m", enCok, cagri);
  expect(enCok + b.u).toBeLessThan(450000);
  expect(cagri).toBeLessThan(40);
});
test("carpisma duvarlari cikmanin altini bos birakir", () => {
  const { kose: k, sira: s } = binaCarpisma([P]);
  expect(s.length % 3).toBe(0);
  let alt = -Infinity;
  for (let i = 0; i < k.length; i += 3) if (k[i + 1] < 1) alt = Math.max(alt, k[i + 2]);
  expect(alt).toBeCloseTo(9, 4);
});
test("bozuk normal, olcek veya konum yok (tek bozuk piksel butun ekrani karartir)", () => {
  const bozuk = new Map<string, number>(),
    m = bosMalzemeler();
  for (const a of ["yakin", "uzak"] as const)
    binaGorseli(
      binaPlani(hepsi, () => 0.05),
      m,
      a,
    ).traverse((o) => {
      const q = o as THREE.InstancedMesh;
      if (!q.isMesh) return;
      const ad = `${a} ${q.name}`,
        say = () => bozuk.set(ad, (bozuk.get(ad) ?? 0) + 1),
        n = q.geometry.attributes.normal,
        p = q.geometry.attributes.position;
      for (let i = 0; i < n.count; i++)
        if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5) || !Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) say();
      if (q.isInstancedMesh)
        for (let i = 0; i < q.count; i++) {
          const e = q.instanceMatrix.array,
            b = i * 16;
          if (![0, 4, 8].every((s) => Math.hypot(e[b + s], e[b + s + 1], e[b + s + 2]) > 1e-3)) say();
        }
    });
  expect([...bozuk]).toEqual([]);
});

test("katman: yakindaki bina ayrintili, uzaktaki sade; geri donunce temizlenir", () => {
  const k = new BinaKatmani(bosMalzemeler()),
    kam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900);
  kam.position.set(-448, 2, -480);
  kam.updateMatrixWorld();
  k.ekle("a", planlar);
  k.guncelle(kam, 42, true);
  const acik = planlar.filter((p) => k.yakinMi(p.i));
  expect(acik.length).toBeGreaterThan(4);
  for (const p of planlar) {
    const u = Math.min(...p.ust.map((q) => uzaklik(q, [-448, -480])));
    if (u < 38) expect(k.yakinMi(p.i)).toBe(true);
    if (u > 60) expect(k.yakinMi(p.i)).toBe(false);
  }
  const s = say(k.grup);
  console.log("telefon katman", s);
  expect(s.c).toBeLessThan(90);
  kam.position.x += 5000;
  kam.updateMatrixWorld();
  k.guncelle(kam, 42, true);
  expect(planlar.some((p) => k.yakinMi(p.i))).toBe(false);
  k.kapat();
});
test("bodrum sayisi: aciga cikan her 3 m bir kat, en cok 4", () => {
  expect([0, 2.3, 2.4, 5.4, 15, 40].map(bodrumSayisi)).toEqual([0, 0, 1, 2, 4, 4]);
});
test("yamac: gomulme en cok 1,2 m, alt boslugu kapali, basamak sayisi dogru; duz arazide plan degismez", () => {
  const b = ["3_-5", "5_-5", "2_-4", "-2_-2"].flatMap((ad) => {
      const p = JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")) as Parca;
      // Elle modellenen binalarin kotu olculmustur, kurali test/elle.test.ts denetler
      return p.b.filter((q) => elleAdi(q.i) === undefined);
    }),
    temel = JSON.parse(readFileSync("public/harita/temel.json", "utf8")) as Temel,
    A = new Arazi(temel.kaba);
  for (const ad of temel.parcalar) A.ekle(ad, (JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")) as Parca).e);
  const kot = () => 0,
    duz = binaPlani(b, kot),
    P = binaPlani(b, kot, b, A.oku);
  expect(binaPlani(b, kot, b, () => 0)).toEqual(duz);
  expect(duz.every((p) => p.kot0 === 0 && !p.basamak && p.cepheler.every((c) => !c.alt.bodrum))).toBe(true);
  let bodrum = 0,
    basamak = 0,
    n = 0;
  for (const p of P) {
    if (p.taban) continue;
    n++;
    p.cepheler.forEach((c, i) => {
      const a = p.zemin[i],
        e = p.zemin[(i + 1) % p.zemin.length];
      for (let t = 0; t <= 1; t += 0.1) {
        const y = A.oku(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t);
        expect(y - p.kot0).toBeLessThan(1.35);
        expect(p.kot0 - c.alt.bosluk - 0.4).toBeLessThan(y);
      }
      bodrum += c.acikliklar.filter((q) => q.t === "bodrum").length;
      // Hicbir aciklik yerin altinda baslamaz
      for (const q of c.acikliklar) {
        const x = (q.x0 + q.x1) / 2;
        if (q.t !== "giris" && q.t !== "vitrin")
          expect(p.kot0 + q.y0 - A.oku(c.a[0] + c.u[0] * x + c.d[0] * 0.5, c.a[1] + c.u[1] * x + c.d[1] * 0.5)).toBeGreaterThan(
            0.05,
          );
      }
    });
    if (p.basamak) {
      basamak++;
      expect(p.basamak.fark).toBeGreaterThan(0.2);
      if (p.basamak.y > -11) expect(p.basamak.n).toBeLessThan(18);
      expect(p.basamak.n).toBe(Math.ceil(p.basamak.fark / 0.17));
    }
  }
  console.log({ n, bodrum, basamak });
  expect(bodrum).toBeGreaterThan(100);
  expect(basamak).toBeGreaterThan(20);
});
test("giris sahanligi asfalta tasmaz: yer varsa genis, yoksa dar", () => {
  const b = [kare(7, 0, 0, 13, 10)],
    kot = () => 0.15,
    arazi = (_: number, z: number) => (z > 5 ? -1 : 0),
    genis = binaPlani(b, kot, b, arazi)[0],
    c = genis.cepheler[genis.basamak!.cephe],
    // Asfalt, kapinin onunde 0,9 m'de baslar
    asfalt = (x: number, z: number) => (x - c.a[0]) * c.d[0] + (z - c.a[1]) * c.d[1] > 0.9,
    dar = binaPlani(b, kot, b, arazi, asfalt)[0],
    uc = (p: typeof dar) => Math.max(...basamakKutulari(p).map((k) => k[2] + k[5] / 2)) - c.iceri;
  expect(genis.basamak!.sahan).toBeCloseTo(1.1);
  expect(uc(dar)).toBeLessThan(0.9);
  expect(uc(dar)).toBeGreaterThan(0);
});
