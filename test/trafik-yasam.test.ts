import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import type { Parca, Temel } from "../src/ortak/bicim";
import { ParkAraclari } from "../src/oyun/arac/park-araclari";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { Cevre } from "../src/oyun/dunya/cevre";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import type { FizikDunya } from "../src/oyun/fizik/dunya";
import { AmbulansSeferi } from "../src/oyun/trafik/ambulans";
import { carpar } from "../src/oyun/trafik/kutu";
import { parkYolu, ParkOyunu } from "../src/oyun/trafik/park-manevra";
import { Hat, type TrafikAgi } from "../src/oyun/trafik/serit";
import { Trafik } from "../src/oyun/trafik/trafik";
import { kapiYeri, Yolcular } from "../src/oyun/trafik/yolcu";
import { oncelik, YolVer } from "../src/oyun/trafik/yolver";
import { Yayalar } from "../src/oyun/yaya/yuruyus";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
  ag = oku<TrafikAgi>("trafik"),
  temel = oku<Temel>("temel"),
  kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
  M = { x: 1200, z: -945 },
  TUR = ["yetiskin", "yetiskin", "yasli", "yetiskin", "cocuk"] as const;
let c: Cevre, cadde: Cevre;
const kur = async (M: { x: number; z: number }) => {
  const c = new Cevre(temel, bosMalzemeler(), { iste: (ad) => kurucu.kur(ad), kapat() {} }, null, 170);
  for (let i = 0, n = 0; i < 5000 && n < 6; i++) {
    c.akit(M.x, M.z, 50);
    if (i % 8 === 7) await new Promise<void>((r) => setTimeout(r, 0));
    n = !c["isler"].length && ![...c["yolda"].values()].some((t) => t > 0) ? n + 1 : 0;
  }
  return c;
};
/** Yol boyu park yeri cok olan sokaklar. */ const P = { x: 1440, z: -1030 };
beforeAll(async () => {
  c = await kur(M);
  cadde = await kur(P);
}, 200_000);

test("park yolu: serite tegettir, adimlari kesintisizdir", () => {
  const d = Float32Array.from([0, 0]),
    h = new Hat(d, Float32Array.from([0, 60]), d, 8, "serit", 0),
    // +z'ye giden seridin sagi -x
    r = parkYolu({ x: -2.3, z: 20, yon: 0.03 }, h)!,
    son = r.yol[r.yol.length - 1];
  expect(Math.abs(son.x)).toBeLessThan(0.02);
  expect(son.z).toBeCloseTo(r.son, 1);
  expect(Math.abs(son.yon)).toBeLessThan(0.02);
  expect(r.yol[0]).toMatchObject({ x: -2.3, z: 20 });
  r.yol.slice(1).forEach((q, i) => {
    const p = r.yol[i],
      u = Math.hypot(q.x - p.x, q.z - p.z);
    expect(u).toBeLessThan(0.13);
    // Arka dingil yana kaymaz
    if (i > 22) expect(Math.abs(Math.sin(Math.atan2(q.x - p.x, q.z - p.z) - q.yon))).toBeLessThan(0.05);
  });
  expect(parkYolu({ x: 2.3, z: 20, yon: 0 }, h)).toBeUndefined();
});

/** Bir cevreyi trafik, yaya, yolcu, yol verme ve parkla birlikte yasatir. */
function yasat(c: Cevre, M: { x: number; z: number }, dakika: number) {
  const park = new ParkAraclari({} as FizikDunya, c),
    t = new Trafik(ag, 34, 4);
  park.bosBirak();
  for (const [ad, p] of c.parcalar) park.ekle(ad, p.v.park);
  const y = new Yayalar(c.ag, 34, [...TUR], M, 3);
  y.saat = 8.3;
  y.hafta = 2;
  t.asfalt = (x, z) => c.asfaltta(x, z);
  const yolcu = new Yolcular(t, y, (x, z) => c.yukseklik(x, z)),
    yolVer = new YolVer(t),
    oyun = new ParkOyunu(
      t,
      park,
      (x, z) => t.yakinSeritler(x, z),
      () => yolcu,
      () => y.liste,
    ),
    DT = 1 / 20,
    say = () => [...park["hepsi"]()].length,
    o = { degen: 0, enUzun: 0, hiz: 0, yer: park.yerler.length, once: say(), son: 0, calisan: 0 };
  for (let i = 0; i < (dakika * 60) / DT; i++) {
    const yayalar = y.liste
      .filter((q) => !q.uyku && !q.iceride)
      .map((q) => ({ x: q.x, z: q.z, yolda: c.asfaltta(q.x, q.z), bekliyor: q.bekliyor }));
    yolcu.adim(DT, M);
    yolVer.adim(DT);
    oyun.adim(DT, M, [], yayalar, true);
    t.adim(DT, M, [], yayalar);
    if (i % 2 === 0) y.adim(DT * 2, [], M);
    for (const a of t.liste) {
      o.hiz += (a.v * DT) / (dakika * 60 * 34);
      if (!a.tut) o.enUzun = Math.max(o.enUzun, a.bekle);
      if (!a.man) continue;
      const K = t.kutu(a);
      for (const q of park.cevredekiler(K.x, K.z, 9)) {
        const n = new THREE.Vector3(0, 0, 1).applyQuaternion(q.q),
          T = TASITLAR[q.ad].olcu;
        if (carpar(K, { x: q.p.x, z: q.p.z, yon: Math.atan2(n.x, n.z), boy: T.boy, en: T.en }, 0)) o.degen++;
      }
    }
  }
  [o.son, o.calisan] = [say(), oyun.calisan];
  return { ...o, ...oyun.toplam, ...yolcu.toplam };
}
test("yarim saat: duraklarda binen ve inen var, trafik kilitlenmez", () => {
  const o = yasat(c, M, 30),
    ozet = JSON.stringify(o);
  if (process.env.OZET) throw new Error(ozet);
  expect(o.binen, ozet).toBeGreaterThan(3);
  expect(o.inen, ozet).toBeGreaterThan(3);
  expect(o.enUzun, ozet).toBeLessThan(110);
  expect(o.hiz, ozet).toBeGreaterThan(1.5);
}, 240_000);
test("yol boyu park: giren ve cikan var, park etmis araca degen yok, arac kaybolmaz", () => {
  const o = yasat(cadde, P, 15),
    ozet = JSON.stringify(o);
  if (process.env.OZET) throw new Error(ozet);
  expect(o.degen, ozet).toBe(0);
  expect(o.giren, ozet).toBeGreaterThan(1);
  expect(o.cikan, ozet).toBeGreaterThan(1);
  // Farki yalniz o an yola cikmakta olan arac acar
  expect(Math.abs(o.son - (o.once + o.giren - o.cikan)), ozet).toBeLessThanOrEqual(o.calisan);
}, 240_000);

test("ambulans: sirenle ayni yolu cok daha cabuk alir, kimseye degmez", () => {
  let degen = 0,
    n = 0;
  const hiz = [0, 0],
    varan = [0, 0];
  for (const tohum of [1, 2, 3, 4, 5, 6])
    for (const siren of [0, 1]) {
      const t = new Trafik(ag, 40, tohum),
        v = new YolVer(t),
        p = { x: 0, y: 0, z: 0 },
        m = { x: 900, z: -1000 };
      let k = tohum,
        en = 90,
        varis = 0;
      const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
      for (const i of t.yakinSeritler(1145.7, -965.2)) {
        t.serit[i].yer(t.serit[i].izdus(1145.7, -965.2), p);
        const u = Math.hypot(p.x - 1145.7, p.z + 965.2);
        if (u < en) [en, varis] = [u, i];
      }
      const sefer = new AmbulansSeferi(t, [varis], r);
      for (let i = 0; i < 20 * 20; i++) t.adim(0.05, m, [], []);
      const a = sefer.cagir(m, 60, 330)!;
      n += siren;
      if (!siren) [a.siren, a.istek] = [undefined, 1];
      let sure = 0,
        yol = 0;
      while (sure < 240 && !(a.hat.tur === "serit" && a.hat.no === varis)) {
        const K = t.kutu(a);
        v.adim(0.05);
        t.adim(0.05, K, [], []);
        sure += 0.05;
        yol += a.v * 0.05;
        if (!siren) continue;
        for (const o of t.liste)
          if (o !== a && Math.abs(t.kutu(o).y - t.kutu(a).y) < 2 && carpar(t.kutu(a), t.kutu(o), -0.05)) degen++;
      }
      hiz[siren] += yol / sure / 6;
      if (sure < 240) varan[siren]++;
    }
  const ozet = JSON.stringify({ n, varan, hiz, degen });
  if (process.env.OZET) throw new Error(ozet);
  expect(n).toBe(6);
  expect(varan[1], ozet).toBe(6);
  expect(hiz[1] / hiz[0], ozet).toBeGreaterThan(1.2);
  expect(degen, ozet).toBe(0);
}, 120_000);

test("dar geciste yokus cikan once gecer, sonra buyuk olan; inen saga cekilip bekler", () => {
  const t = new Trafik(ag, 0, 1),
    i = ag.s.findIndex((s, k) => s.s === 4 && t.serit[k].boy > 60),
    a = t.koy("sedan", i, 30, 3)!,
    j = ag.s.findIndex((s, k) => s.s === 4 && k !== i && t.serit[k].boy > 60),
    b = t.koy("minibus", j, 30, 3)!;
  expect(oncelik(t, a, b)).toBe(b);
  const yon = a.hat.yon(a.s);
  t.egim = (_x, _z, y) => 0.1 * Math.cos(y - yon);
  expect(oncelik(t, a, b)).toBe(a);
});
test("durak: otobus durur, bekleyenler kapidan biner, sonra yoluna gider", () => {
  const t = new Trafik(ag, 0, 2),
    p = { x: 0, y: 0, z: 0 },
    // Cevredeki duragi olan serit ve onun yaya duragi
    [no, d, u] = ag.s
      .flatMap((s, i) => (s.d ?? []).map((d) => [i, d / 10] as const))
      .filter(([, d]) => d > 24)
      .flatMap(([i, d]) => {
        t.serit[i].yer(d, p);
        return (c.ag.ugrak ?? [])
          .filter((u) => u.tur === "durak" && Math.hypot(u.x - p.x, u.z - p.z) < 14)
          .slice(0, 1)
          .map((u) => [i, d, u] as const);
      })[0],
    m = { x: u.x, z: u.z },
    y = new Yayalar(c.ag, 12, ["yetiskin"], m, 7),
    yolcu = new Yolcular(t, y, (x, z) => c.yukseklik(x, z)),
    a = t.koy("otobus", no, d - 11, 2)!,
    iz: string[] = [];
  y.saat = 10;
  for (let i = 0; i < 5; i++) y.adim(0.05, [], m);
  const bekleyen = y.liste.slice(0, 3);
  bekleyen.forEach((q, i) =>
    Object.assign(q, {
      x: u.ix + i * 0.7,
      z: u.iz,
      ugrak: { ...u },
      asama: 2,
      sure: 500,
      hedef: u.n,
      hal: "yuru",
      iceride: false,
    }),
  );
  let durdu = 0;
  for (let i = 0; i < 20 * 45; i++) {
    yolcu.adim(0.05, m);
    t.adim(0.05, m, [], []);
    y.adim(0.05, [], m);
    if (a.durak > 0) durdu += 0.05;
    if (i % 10 === 0)
      iz.push(
        `${(i / 20).toFixed(1)} v${a.v.toFixed(1)} durak${a.durak.toFixed(1)} binen${a.binen} ` +
          bekleyen.map((q) => `${q.ugrak?.tur ?? "-"}${q.asama ?? ""}${q.iceride ? "i" : ""}${q.hal}`).join(" "),
      );
  }
  const ozet = JSON.stringify({ ...yolcu.toplam, durdu, v: a.v }) + (process.env.OZET ? "\n" + iz.join("\n") : "");
  if (process.env.OZET) throw new Error(ozet);
  expect(yolcu.toplam.binen, ozet).toBe(3);
  expect(durdu, ozet).toBeGreaterThan(5);
  expect(durdu, ozet).toBeLessThan(26);
  expect(a.durak, ozet).toBe(0);
  expect(a.binen ?? 0).toBe(0);
});
test("kapi kaldirim yaninda, aracin saginda", () => {
  const t = new Trafik(ag, 0, 1),
    a = t.koy(
      "otobus",
      ag.s.findIndex((s, k) => s.s < 3 && t.serit[k].boy > 80),
      40,
      0,
    )!,
    k = kapiYeri(t, a),
    d = t.durus(a);
  const sag = (q: [number, number]) => -((q[0] - d.x) * Math.cos(d.yon) - (q[1] - d.z) * Math.sin(d.yon));
  expect(sag(k.dis)).toBeCloseTo(a.en / 2 + 0.55, 1);
  expect(sag(k.ic)).toBeLessThan(a.en / 2);
});
