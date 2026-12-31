import { readFileSync } from "node:fs";
import * as THREE from "three";
import { beforeAll, expect, test, vi } from "vitest";
import { PARCA, type Parca, type Temel } from "../src/ortak/bicim";
import { Cevre, dilim } from "../src/oyun/dunya/cevre";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { aktarilan, meshKur, ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { kotOku } from "../src/oyun/dunya/yol";
import { FizikDunya } from "../src/oyun/fizik/dunya";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
  temel = oku<Temel>("temel"),
  m = bosMalzemeler();
const kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
  bellek = new Map<string, Promise<ParcaVerisi>>();
/** Isci gibi: verinin kopyasini verir, eklenince asil kopya bozulmaz. */
const iste = async (ad: string) => {
  let p = bellek.get(ad);
  if (!p) bellek.set(ad, (p = kurucu.kur(ad)));
  return structuredClone(await p);
};
beforeAll(() => FizikDunya.hazirla());
const bosalt = () => new Promise<void>((r) => setTimeout(r, 0));
async function dur(c: Cevre, x: number, z: number) {
  for (let i = 0; i < 4000; i++) {
    c.akit(x, z, 50);
    if (i % 12 === 11) await bosalt();
    if (!c["isler"].length && ![...c["yolda"].values()].some((t) => t > 0) && i > 40) break;
  }
}

test("parca verisi aktarilabilir ve sahneye cevrilir", async () => {
  const v = await iste("-2_-2"),
    t = aktarilan(v),
    k = structuredClone(v, { transfer: t });
  expect(t.length).toBeGreaterThan(20);
  expect(v.yuzey.kose.byteLength).toBe(0);
  const o = k.mesh.map((q) => meshKur(q, m));
  expect(o.some((q) => q.material === m.asfalt)).toBe(true);
  expect(o.some((q) => q.name === "levha-dur" && (q as THREE.InstancedMesh).count > 0)).toBe(true);
  expect(o.every((q) => Number.isFinite(q.geometry.boundingSphere!.radius))).toBe(true);
});
test("komsu parcalarin ortak kenarinda zemin kesintisiz", async () => {
  let olculen = 0;
  for (const [a, b, yatay] of [
    ["-2_-2", "-1_-2", true],
    ["-2_-3", "-2_-2", false],
    ["-3_-2", "-2_-2", true],
  ] as const) {
    const [A, B] = [await iste(a), await iste(b)],
      [u, v] = b.split("_").map(Number);
    let kotu = 0;
    for (let t = 1; t < PARCA; t += 1.7) {
      const x = yatay ? u * PARCA : u * PARCA + t,
        z = yatay ? v * PARCA + t : v * PARCA,
        e = 0.01,
        [ha, ia] = kotOku(A.yuzey, yatay ? x - e : x, yatay ? z : z - e),
        [hb, ib] = kotOku(B.yuzey, yatay ? x + e : x, yatay ? z : z + e);
      if (ia < 0 || ib < 0) {
        kotu++;
        continue;
      }
      olculen++;
      // Kenar koseleri iki parcada ayri olabilir: bolme payi kadar fark
      if (Math.abs(ha - hb) > 0.06) kotu++;
    }
    expect(kotu, `${a} ${b}`).toBeLessThan(4);
  }
  expect(olculen).toBeGreaterThan(400);
});
test("sehri gezip donunce bellek, carpisma ve yaya agi buyumez", async () => {
  const f = new FizikDunya(),
    c = new Cevre(temel, m, { iste, kapat() {} }, f, 260),
    say = () => ({
      parca: c.parcalar.size,
      carp: f.dunya.colliders.len(),
      dugum: Object.keys(c.ag.dugum).length,
      grup: c.grup.children.length,
      bina: c.binalar.grup.children.length,
    });
  await dur(c, -447, -452);
  const ilk = say();
  expect(ilk.parca).toBeGreaterThan(5);
  expect(ilk.carp).toBeGreaterThan(20);
  expect(ilk.dugum).toBeGreaterThan(2000);
  expect(c.hazir(-447, -452)).toBe(true);
  expect(c.hazir(900, 900)).toBe(false);
  let enCok = 0;
  const tur = async () => {
    for (const [x, z] of [
      [-100, -400],
      [300, -350],
      [650, -300],
      [300, -350],
      [-100, -400],
      [-447, -452],
    ]) {
      await dur(c, x, z);
      enCok = Math.max(enCok, c.parcalar.size);
      expect(c.hazir(x, z)).toBe(true);
    }
    return say();
  };
  const bir = await tur(),
    iki = await tur();
  expect(iki).toEqual(bir);
  expect(enCok).toBeLessThanOrEqual(25);
  for (const d of Object.values(c.ag.dugum)) for (const k of d.k) expect(c.ag.dugum[k]).toBeDefined();
  expect(c.sokakAdi(-447, -452)).toContain("Yunus Emre");
  c.kapat();
  expect(f.dunya.colliders.len()).toBe(0);
  f.kapat();
}, 60_000);
test("inmeyen parca yeniden istenir, oyun surer", async () => {
  let n = 0,
    t = 0;
  const c = new Cevre(
    temel,
    m,
    {
      iste: async (ad) => {
        if (ad === "-2_-2" && n++ < 2) throw new Error("503");
        return iste(ad);
      },
      kapat() {},
    },
    null,
    60,
    () => t,
  );
  for (let i = 0; i < 900 && !c.parcalar.has("-2_-2"); i++) {
    t += 16;
    c.akit(-447, -452);
    await bosalt();
  }
  expect(n).toBe(3);
  expect(c.parcalar.has("-2_-2")).toBe(true);
});
test("her parca kurulur; tek is ana parcacigi uzun tutmaz", async () => {
  // Butun sehir agir: esit aralikli kirk parca
  const ornek = temel.parcalar.filter((_, i) => i % 4 === 0);
  let bos = 0;
  for (const ad of ornek) {
    const v = await kurucu.kur(ad);
    const ham = JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")) as { z?: { m: string }[] };
    // Yalniz cimden olusan kenar parcasinda yukselen yuzey yoktur
    if (!v.yuzey.sira.length && ham.z?.some((z) => z.m !== "cim" && z.m !== "su")) bos++;
    expect(v.yuzey.kose.every(Number.isFinite), ad).toBe(true);
  }
  expect(bos).toBe(0);
  let en = 0;
  const c = new Cevre(temel, m, { iste, kapat() {} }, null, 60);
  for (let i = 0; i < 400 && !c.parcalar.has("-2_-2"); i++) {
    c.akit(-447, -452, 0);
    await bosalt();
  }
  const l = c["isler"];
  while (l.length) {
    const a = performance.now();
    l.shift()!.f();
    en = Math.max(en, performance.now() - a);
  }
  console.log("en uzun is", en.toFixed(1), "ms");
  expect(en).toBeLessThan(60);
}, 60_000);
test("carpisma dilimleri butun ucgenleri bir kez tasir", async () => {
  const { yuzey: g } = await iste("-2_-2"),
    alan = (k: Float32Array, s: Uint32Array) => {
      let t = 0;
      const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
      for (let i = 0; i < s.length; i += 3) {
        [a, b, c].forEach((v, j) => v.fromArray(k, s[i + j] * 3));
        t += b.sub(a).cross(c.sub(a)).length() / 2;
      }
      return t;
    };
  let n = 0,
    t = 0,
    en = 0;
  for (let i = 0; i < 9; i++) {
    const p = dilim(g.kose, g.sira, -2 * PARCA, -2 * PARCA, i);
    if (!p) continue;
    n += p[1].length;
    t += alan(...p);
    en = Math.max(en, p[1].length);
  }
  expect(n).toBe(g.sira.length);
  expect(en).toBeLessThan(n / 2);
  expect(t).toBeCloseTo(alan(g.kose, g.sira), 0);
});

test("yuklerken vazgecilirse isci kapanir: parca beklerken de uzak sehir inerken de", async () => {
  for (const takilan of ["parca", "silusya"]) {
    let acik = 0;
    const v = new AbortController(),
      ilk = temel.parcalar[0].split("_").map((q) => (Number(q) + 0.5) * PARCA);
    vi.stubGlobal(
      "Worker",
      class {
        onmessage?: (e: { data: { ad: string; veri: ParcaVerisi } }) => void;
        constructor() {
          acik++;
        }
        postMessage({ ad }: { ad?: string }) {
          if (ad && takilan === "silusya") void iste(ad).then((veri) => this.onmessage?.({ data: { ad, veri } }));
        }
        terminate() {
          acik--;
        }
      },
    );
    vi.stubGlobal("fetch", (yol: string, s: { signal: AbortSignal }) =>
      yol.endsWith("temel.json")
        ? Promise.resolve({ ok: true, json: () => Promise.resolve(structuredClone(temel)) })
        : new Promise((_, bozul) => {
            s.signal.addEventListener("abort", () => bozul(new Error("vazgecildi")));
            if (takilan === "silusya") setTimeout(() => v.abort(), 5);
          }),
    );
    const f = new FizikDunya(),
      is = Cevre.kur("/", m, v.signal, () => {}, f, 200, { x: ilk[0], z: ilk[1] });
    if (takilan === "parca") setTimeout(() => v.abort(), 40);
    await expect(is).rejects.toThrow();
    expect(acik, takilan).toBe(0);
    vi.unstubAllGlobals();
  }
}, 60_000);
test("savrulan konteynerin eski yeri yayalara acilir, yol duzelir", async () => {
  let n = 0,
    kivrik = 0,
    kalan = 0;
  for (const ad of temel.parcalar.filter((_, i) => i % 12 === 0)) {
    const v = await iste(ad);
    if (!v.esya.konteyner.length) continue;
    // Konteynerin dibindeki kedi yerinde kalir, yayalar onun icin dolanmayi surdurur: burada sayilmaz
    v.esya.engeller = v.esya.engeller.filter((e) => e.h !== 0.3);
    const c = new Cevre(temel, m, { iste: () => Promise.resolve(structuredClone(v)), kapat() {} }, null, 1),
      [x, z] = ad.split("_").map((q) => (Number(q) + 0.5) * PARCA);
    await dur(c, x, z);
    for (const [kx, kz, aci] of v.esya.konteyner) {
      /** Konteynerin yanindan gecen yolun orada yaptigi kivrim. */
      const kivrim = () =>
        Math.max(
          0,
          ...c.ag.dugum.flatMap((d) => {
            if (!d || d.k.length !== 2 || Math.hypot(d.x - kx, d.z - kz) > 2) return [];
            const [a, b] = d.k.map((k) => c.ag.dugum[k]),
              ux = b.x - a.x,
              uz = b.z - a.z,
              u = Math.hypot(ux, uz) || 1;
            // Yalniz konteynere dogru duzelebilecek kivrim
            const w = ((d.x - a.x) * uz - (d.z - a.z) * ux) / u,
              k = ((kx - a.x) * uz - (kz - a.z) * ux) / u;
            return u < 6 && w * (k - w) < 0 ? [Math.abs(w)] : [];
          }),
        );
      const once = kivrim();
      expect(c.dolu(kx, kz, 0.1)).toBe(true);
      c.esyaAl({ ad: "konteyner", x: kx, z: kz, aci });
      if (!v.esya.engeller.some((e) => e.h >= 1.6 && Math.hypot(e.x - kx, e.z - kz) < e.r + 0.2))
        expect(c.dolu(kx, kz, 0.1), `${kx},${kz}`).toBe(false);
      n++;
      if (once > 0.25) {
        kivrik++;
        if (kivrim() > 0.25) kalan++;
      }
    }
    c.kapat();
  }
  console.log("konteyner", n, "kivrik", kivrik, "kalan", kalan);
  expect(kivrik).toBeGreaterThan(5);
  expect(kalan / kivrik).toBeLessThan(0.1);
}, 180_000);
