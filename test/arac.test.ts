import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { FizikDunya, SabitAdim } from "../src/oyun/fizik/dunya";
import { Arac, OTOMOBIL, type Girdi } from "../src/oyun/fizik/arac";
import { kaymaGecikmesi } from "../src/oyun/fizik/lastik";
import { zeminTutusu, type ZeminSinifi } from "../src/oyun/fizik/zemin";
beforeAll(() => FizikDunya.hazirla());
const DT = 1 / 120,
  bos: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
/** Duz zemin; egim: +z yonunde yukselis orani. */
function kur(yon = 0, egim = 0, hiz = 0) {
  const d = new FizikDunya(),
    B = 4000;
  d.yuzey(
    new Float32Array([-B, -B * egim, -B, B, -B * egim, -B, B, B * egim, B, -B, B * egim, B]),
    new Uint32Array([0, 2, 1, 0, 3, 2]),
  );
  const a = new Arac(d, OTOMOBIL, new THREE.Vector3(0, 0, 0), yon);
  for (let i = 0; i < 240; i++) {
    a.adim({ ...bos, elFreni: true }, DT);
    d.adim();
  }
  if (hiz) a.hizVer(hiz);
  return { d, a };
}
const kos = (
  { d, a }: ReturnType<typeof kur>,
  sn: number,
  g: Partial<Girdi> | ((t: number) => Partial<Girdi>),
  her?: (t: number) => boolean | void,
) => {
  let t = 0;
  for (; t < sn; t += DT) {
    a.adim({ ...bos, ...(typeof g === "function" ? g(t) : g) }, DT);
    d.adim();
    if (her?.(t)) break;
  }
  return t;
};
test("hizlanma, fren ve son hiz gercekci", () => {
  const k = kur(),
    sifirdanYuze = kos(k, 20, { gaz: 1 }, () => k.a.hizKmh >= 100);
  expect(sifirdanYuze).toBeGreaterThan(10);
  expect(sifirdanYuze).toBeLessThan(14);
  const z = k.a.konum.z;
  kos(k, 8, { fren: 1 }, () => k.a.hizKmh < 0.5);
  const dur = k.a.konum.z - z;
  expect(dur).toBeGreaterThan(38);
  expect(dur).toBeLessThan(50);
  expect(Math.abs(k.a.konum.x)).toBeLessThan(0.5);
  const s = kur(0, 0, 150 / 3.6);
  kos(s, 60, { gaz: 1 });
  expect(s.a.hizKmh).toBeGreaterThan(165);
  expect(s.a.hizKmh).toBeLessThan(195);
});
test("viraj siniri 0,88 g; dis yuk artar; ani donuste devrilmez", () => {
  const k = kur(0, 0, 60 / 3.6);
  let en = 0,
    dis = 0,
    ic = 0;
  const v = new THREE.Vector3(),
    o = new THREE.Vector3(),
    s: number[] = [];
  kos(
    k,
    9,
    (t) => ({ direksiyon: Math.min(1, t / 6), gaz: k.a.hizKmh < 58 ? 0.6 : 0.1 }),
    () => {
      k.a.hizVektoru(v);
      s.push(v.x, v.z);
      if (s.length > 120) {
        const n = s.length,
          a = Math.hypot(s[n - 2] - s[n - 62], s[n - 1] - s[n - 61]) / (30 * DT) / 9.81;
        if (a > en) {
          en = a;
          const y = k.a.tekerler.map((q) => q.yuk);
          [ic, dis] = [y[1] + y[3], y[0] + y[2]].sort((p, q) => p - q);
        }
      }
      o.copy(v);
    },
  );
  expect(en).toBeCloseTo(0.88, 1);
  expect(dis).toBeGreaterThan(ic * 1.6);
  const d = kur(0, 0, 60 / 3.6);
  let egik = 1;
  kos(
    d,
    4,
    (t) => ({ direksiyon: t < 1 ? 1 : t < 2 ? -1 : 1 }),
    () => {
      egik = Math.min(egik, d.a.yukari.y);
    },
  );
  expect(egik).toBeGreaterThan(0.9);
});
test("duz gider; yukler agirliga esit; frende one biner", () => {
  const k = kur(0, 0, 100 / 3.6),
    t = () => k.a.tekerler.reduce((a, q) => a + q.yuk, 0);
  kos(k, 7.2, { gaz: 0.35 });
  expect(k.a.konum.z).toBeGreaterThan(190);
  expect(Math.abs(k.a.konum.x)).toBeLessThan(0.5);
  expect(t() / (OTOMOBIL.kutle * 9.81)).toBeGreaterThan(0.98);
  expect(t() / (OTOMOBIL.kutle * 9.81)).toBeLessThan(1.02);
  const on = k.a.tekerler[0].yuk + k.a.tekerler[1].yuk;
  kos(k, 0.8, { fren: 1 });
  expect(k.a.tekerler[0].yuk + k.a.tekerler[1].yuk).toBeGreaterThan(on * 1.2);
});
test("yuzde 8 yokusta el freniyle kaymaz; geri vitese gecer", () => {
  const k = kur(0, 0.08),
    a = k.a.konum.clone();
  kos(k, 10, { elFreni: true });
  expect(k.a.konum.distanceTo(a)).toBeLessThan(0.02);
  const g = kur();
  kos(g, 3, { fren: 1 });
  expect(g.a.konum.z).toBeLessThan(-2);
  expect(g.a.vites).toBe("R");
  kos(g, 4, { gaz: 1 });
  expect(g.a.hizKmh).toBeGreaterThan(10);
  expect(g.a.vites).not.toBe("R");
});
test("30, 60 ve 144 kare/s ayni yere varir", () => {
  const son = [30, 60, 144].map((f) => {
    const k = kur(),
      s = new SabitAdim();
    for (let i = 0; i < f * 10; i++) {
      const t = i / f;
      s.ilerle(1 / f, () => {
        k.a.adim({ ...bos, gaz: 0.8, direksiyon: 0.15 }, DT);
        k.d.adim();
      });
      void t;
    }
    return k.a.araKonum(s.oran).clone();
  });
  expect(son[0].distanceTo(son[1])).toBeLessThan(0.1);
  expect(son[0].distanceTo(son[2])).toBeLessThan(0.1);
  expect(son[0].length()).toBeGreaterThan(50);
});
test("50 km/s ile bordur ve duvar: arac dunyada kalir, ucmaz", () => {
  for (const aci of [0, 0.5, 1.2]) {
    const d = new FizikDunya(),
      B = 400,
      h = 0.15;
    d.yuzey(
      new Float32Array([-B, 0, -B, B, 0, -B, B, 0, 10, -B, 0, 10, B, h, 10, -B, h, 10, B, h, 400, -B, h, 400]),
      new Uint32Array([0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4, 5, 6, 4, 5, 7, 6]),
    );
    d.yuzey(new Float32Array([-B, 0, 18, B, 0, 18, B, 12, 18, -B, 12, 18]), new Uint32Array([0, 1, 2, 0, 2, 3]));
    const a = new Arac(d, OTOMOBIL, new THREE.Vector3(0, 0, 0), aci);
    for (let i = 0; i < 120; i++) {
      a.adim(bos, DT);
      d.adim();
    }
    a.hizVer(50 / 3.6);
    let y = 0;
    kos({ d, a }, 4, { gaz: 0.5 }, () => {
      y = Math.max(y, a.konum.y);
    });
    expect(Number.isFinite(a.konum.x + a.konum.y + a.konum.z)).toBe(true);
    expect(y).toBeLessThan(1.15);
    expect(a.konum.y).toBeGreaterThan(-0.2);
    expect(a.konum.z).toBeLessThan(18);
    expect(a.yukari.y).toBeGreaterThan(0.6);
  }
});
test("yan kuvvet gecikmeli dogar: tepe degerin %63'u tekerin 0,3-0,7 m yolunda", () => {
  for (const v of [8, 60 / 3.6, 30]) {
    let a = 0,
      yol = 0;
    while (a < 0.632 * 0.08) {
      a = kaymaGecikmesi(a, 0.08, v, DT);
      yol += v * DT;
    }
    expect(yol).toBeGreaterThan(0.3);
    expect(yol).toBeLessThan(0.75);
  }
});
test("islakta fren yolu uzar, cimde kalkis yavaslar", () => {
  const dur = (sinif: ZeminSinifi, islak: number) => {
      const k = kur(0, 0, 50 / 3.6),
        z = k.a.konum.z;
      k.a.zemin = () => zeminTutusu(sinif, islak);
      kos(k, 8, { fren: 1 }, () => k.a.hizKmh < 0.5);
      return k.a.konum.z - z;
    },
    kalk = (sinif: ZeminSinifi) => {
      const k = kur();
      k.a.zemin = () => zeminTutusu(sinif, 0);
      return kos(k, 20, { gaz: 1 }, () => k.a.hizKmh >= 50);
    };
  const oran = dur(1, 1) / dur(1, 0);
  expect(oran).toBeGreaterThan(1.25);
  expect(oran).toBeLessThan(1.6);
  expect(kalk(2)).toBeGreaterThan(kalk(1) * 1.3);
});
test("elle vites: kendiliginden artmaz, devir sinirda durur, asiri devre kuculmez", () => {
  const k = kur();
  k.a.motor.elle = true;
  kos(k, 10, { gaz: 1 });
  expect(k.a.motor.vites).toBe(1);
  expect(k.a.hizKmh).toBeLessThan(62);
  k.a.motor.vitesDegis(1);
  k.a.motor.vitesDegis(1);
  expect(k.a.motor.vites).toBe(3);
  kos(k, 9, { gaz: 1 });
  expect(k.a.hizKmh).toBeGreaterThan(90);
  k.a.motor.vitesDegis(-1);
  k.a.motor.vitesDegis(-1);
  expect(k.a.motor.vites).toBeGreaterThan(1);
});
test("yardimlar kapaliyken teker kilitlenir ve islakta arac daha cok savrulur", () => {
  const en = (yardim: boolean) => {
      const k = kur(0, 0, 70 / 3.6);
      k.a.yardim = { abs: yardim, cekis: yardim, denge: yardim, yokus: yardim };
      k.a.zemin = () => zeminTutusu(1, 1);
      let kilit = 0;
      kos(k, 1.5, { fren: 1 }, () => {
        if (k.a.tekerler[0].hiz === 0 && k.a.hizKmh > 10) kilit++;
      });
      return kilit;
    },
    sav = (yardim: boolean) => {
      const k = kur(0, 0, 80 / 3.6);
      k.a.yardim = { abs: yardim, cekis: yardim, denge: yardim, yokus: yardim };
      k.a.zemin = () => zeminTutusu(1, 1);
      let s = 0;
      const h = new THREE.Vector3();
      kos(
        k,
        4,
        (t) => ({ direksiyon: t < 0.7 ? 1 : t < 1.6 ? -1 : 0, fren: t < 0.5 ? 0.35 : 0 }),
        () => {
          k.a.hizVektoru(h);
          if (h.length() > 3) s = Math.max(s, Math.abs(Math.sin(Math.atan2(h.x, h.z) - k.a.yon)));
        },
      );
      return s;
    };
  expect(en(true)).toBe(0);
  expect(en(false)).toBeGreaterThan(10);
  expect(sav(true)).toBeLessThanOrEqual(sav(false));
});
test("kaldirim tasinin yanagina binen tekerler yere tutunur: arac cokmez, firlamaz", () => {
  for (const ad of ["sedan", "kamyonet", "otobus"] as const)
    for (const taraf of [1, -1]) {
      const f = new FizikDunya(),
        { ayar } = TASITLAR[ad],
        // Dik yanak 5 cm genisliginde, 15 cm yuksekliginde; tekerler boylu boyunca ustunde
        X = Math.max(...ayar.tekerler.map((t) => t.x)),
        en = [-60, X - 0.025, X + 0.025, 60],
        yuk = [0, 0, 0.15, 0.15],
        k: number[] = [],
        u: number[] = [];
      en.forEach((x, i) => k.push(x * taraf, yuk[i], -20, x * taraf, yuk[i], 200));
      for (let i = 0; i < 3; i++) {
        const [a, b, c, d] = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3];
        u.push(...(taraf > 0 ? [a, b, c, c, b, d] : [a, c, b, c, d, b]));
      }
      f.yuzey(new Float32Array(k), new Uint32Array(u));
      const a = new Arac(f, ayar, new THREE.Vector3(0, 0.1, 0), 0);
      let yatis = 1,
        alt = 9,
        ust = -9;
      for (let i = 0; i < 120 * 5; i++) {
        if (i === 60) a.hizVer(12);
        a.adim({ gaz: 0.3, fren: 0, direksiyon: 0, elFreni: false }, 1 / 120);
        f.adim();
        if (i < 60) continue;
        yatis = Math.min(yatis, a.yukari.y);
        alt = Math.min(alt, a.konum.y);
        ust = Math.max(ust, a.konum.y);
      }
      expect(yatis, `${ad} ${taraf}`).toBeGreaterThan(0.985);
      expect(alt, `${ad} ${taraf}`).toBeGreaterThan(-0.1);
      expect(ust, `${ad} ${taraf}`).toBeLessThan(0.25);
    }
});
