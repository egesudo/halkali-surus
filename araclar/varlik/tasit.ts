// Blender'dan cikan tasitlari oyun bicimine cevirir: tek opak ag (malzeme no = uv.x), cam ve teker; uc ayrinti.
import { existsSync, readFileSync } from "node:fs";
import { Accessor, Document, NodeIO, type Primitive } from "@gltf-transform/core";
import { dedup, meshopt, prune, simplifyPrimitive, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { MODEL_PARCALARI } from "../../src/oyun/arac/hasar";
import { io } from "./insan";
import { yaz } from "./ortak";

const KAYNAK = "veri/tasit",
  MODELLER = ["sedan", "hatchback", "minibus", "otobus", "kamyonet", "motosiklet", "deville"],
  IC = /^(ic|koltuk|sari|pantolon)$/;
type Seviye = "yuksek" | "dusuk" | "uzak";
/** Hedef ucgen: [yuksek, dusuk, uzak]; tekerler dort kez cizildigi icin ayri sayilir. */
const HEDEF: Record<Seviye, { opak: number; teker: number; hata: number }> = {
  yuksek: { opak: 38500, teker: 3200, hata: 0.0012 },
  dusuk: { opak: 7000, teker: 640, hata: 0.025 },
  uzak: { opak: 1200, teker: 72, hata: 0.3 },
};
/** Oyuncunun ana araci hep yakindan gorunur: daha cok ucgen alir. */
const BUTCE: Record<string, Partial<Record<Seviye, { opak: number; teker: number }>>> = {
  deville: { yuksek: { opak: 55000, teker: 6500 }, dusuk: { opak: 14450, teker: 1100 }, uzak: { opak: 1200, teker: 72 } },
};
interface Yigin {
  p: number[];
  n: number[];
  m: number[];
  /** Kopan parca numarasi, 0 govde. */ k: number[];
  s: number[];
}
const bos = (): Yigin => ({ p: [], n: [], m: [], k: [], s: [] });

function topla(d: Document, palet: string[]) {
  const parca = new Map<string, Yigin>(),
    teker = new Map<string, [number, number, number]>(),
    al = (a: string) => {
      let y = parca.get(a);
      if (!y) parca.set(a, (y = bos()));
      return y;
    };
  for (const n of d.getRoot().listNodes()) {
    const g = n.getMesh();
    if (!g) continue;
    const T = /^Wheel/.test(n.getName()),
      M = n.getWorldMatrix();
    if (T) teker.set(n.getName(), n.getWorldTranslation() as [number, number, number]);
    if (T && n.getName() !== "WheelFrontL") continue;
    const kopan = MODEL_PARCALARI.findIndex((a) => n.getName().startsWith(`parca-${a}`)) + 1;
    if (/^parca-/.test(n.getName()) && !kopan) throw new Error(`bilinmeyen parca: ${n.getName()}`);
    for (const pr of g.listPrimitives()) {
      const ad = pr.getMaterial()?.getName() ?? "plastik",
        no = palet.indexOf(ad);
      if (no < 0) throw new Error(`palette yok: ${ad}`);
      const y = al(T ? "teker" : ad === "cam" ? "cam" : `opak|${kopan}|${ad}`),
        P = pr.getAttribute("POSITION")!,
        N = pr.getAttribute("NORMAL")!,
        o = y.p.length / 3,
        a: number[] = [];
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, a);
        const [x, yy, z] = a;
        if (T) y.p.push(x, yy, z);
        else
          y.p.push(
            M[0] * x + M[4] * yy + M[8] * z + M[12],
            M[1] * x + M[5] * yy + M[9] * z + M[13],
            M[2] * x + M[6] * yy + M[10] * z + M[14],
          );
        N.getElement(i, a);
        y.n.push(a[0], a[1], a[2]);
        y.m.push(no);
        y.k.push(kopan);
      }
      const ix = pr.getIndices();
      for (let i = 0; i < (ix ? ix.getCount() : P.getCount()); i++) y.s.push((ix ? ix.getScalar(i) : i) + o);
    }
  }
  return { parca, teker };
}
function ilkel(d: Document, y: Yigin): Primitive {
  const b = d.getRoot().listBuffers()[0],
    a = (t: "VEC3" | "VEC2" | "SCALAR", v: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>): Accessor =>
      d.createAccessor().setType(t).setArray(v).setBuffer(b),
    uv = new Float32Array(y.m.length * 2);
  y.m.forEach((m, i) => {
    uv[i * 2] = (m + 0.5) / 64;
    uv[i * 2 + 1] = (y.k[i] + 0.5) / 16;
  });
  return d
    .createPrimitive()
    .setAttribute("POSITION", a("VEC3", new Float32Array(y.p)))
    .setAttribute("NORMAL", a("VEC3", new Float32Array(y.n)))
    .setAttribute("TEXCOORD_0", a("VEC2", uv))
    .setIndices(a("SCALAR", new Uint32Array(y.s)));
}
const say = (p: Primitive) => p.getIndices()!.getCount() / 3;
function ekle(h: Yigin, y: Yigin) {
  const o = h.p.length / 3;
  for (const k of ["p", "n", "m", "k"] as const) for (const v of y[k]) h[k].push(v);
  for (const i of y.s) h.s.push(i + o);
}
/** Sadelestirilmis ilkeli yeniden yigina cevirir. */
function ac(p: Primitive): Yigin {
  const y = bos(),
    a: number[] = [],
    P = p.getAttribute("POSITION")!,
    N = p.getAttribute("NORMAL")!,
    U = p.getAttribute("TEXCOORD_0")!;
  for (let i = 0; i < P.getCount(); i++) {
    y.p.push(...P.getElement(i, a).slice(0, 3));
    y.n.push(...N.getElement(i, a).slice(0, 3));
    y.m.push(Math.floor(U.getElement(i, a)[0] * 64));
    y.k.push(Math.floor(a[1] * 16));
  }
  y.s = [...p.getIndices()!.getArray()!];
  return y;
}

export async function tasitlar(): Promise<Record<string, number[]>> {
  for (const m of MODELLER)
    if (!existsSync(`${KAYNAK}/${m}.glb`))
      throw new Error(`${KAYNAK}/${m}.glb yok: once "python araclar/tasit/uret.py ${KAYNAK}" (bpy gerekir)`);
  await MeshoptSimplifier.ready;
  const oku = new NodeIO(),
    bilgi: { palet: { ad: string; renk: number[]; puruz: number; metal: number }[]; modeller: Record<string, unknown> } = {
      palet: [],
      modeller: {},
    },
    cikti = {} as Record<Seviye, Document>,
    sayi: Record<string, number[]> = {};
  for (const s of ["yuksek", "dusuk", "uzak"] as const) {
    cikti[s] = new Document();
    cikti[s].createBuffer();
    cikti[s].createScene();
  }
  for (const ad of MODELLER) {
    const j = JSON.parse(readFileSync(`${KAYNAK}/${ad}.json`, "utf8"));
    bilgi.palet = j.palet;
    const palet = j.palet.map((q: { ad: string }) => q.ad) as string[],
      { parca, teker } = topla(await oku.read(`${KAYNAK}/${ad}.glb`), palet);
    bilgi.modeller[ad] = { teker: Object.fromEntries(teker), levhalar: j.levhalar };
    for (const s of ["yuksek", "dusuk", "uzak"] as const) {
      const d = cikti[s],
        h = { ...HEDEF[s], ...BUTCE[ad]?.[s] },
        kur = (y: Yigin, hedef: number, hata = h.hata) => {
          const p = ilkel(d, y);
          weldPrimitive(p);
          if (say(p) > hedef)
            simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: hedef / say(p), error: hata, lockBorder: false });
          return p;
        };
      // Her malzeme kendi payi kadar sadelesir: ince cizgiler buyuk yuzeyleri yemez
      const opak = bos(),
        l = [...parca].filter(([a]) => a.startsWith("opak|") && !(s === "uzak" && IC.test(a.split("|")[2]))),
        pay = l.map(
          ([a, y]) => (y.s.length / 3) * (/\|(ic|koltuk)$/.test(a) ? 0.4 : /\|(boya|levha|taksi_yazi)$/.test(a) ? 1.8 : 1),
        ),
        T = pay.reduce((a, b) => a + b, 0);
      l.forEach(([a, y], i) => ekle(opak, /levha|yazi/.test(a) ? y : ac(kur(y, Math.max(12, (h.opak * pay[i]) / T)))));
      if (s === "uzak") ekle(opak, ac(kur(parca.get("cam") ?? bos(), 160)));
      const o: Record<string, Primitive> = { opak: ilkel(d, opak), teker: kur(parca.get("teker")!, h.teker, h.hata * 3) };
      if (s !== "uzak" && parca.has("cam")) o.cam = kur(parca.get("cam")!, s === "yuksek" ? 3000 : 700);
      for (const [k, p] of Object.entries(o))
        d.getRoot()
          .listScenes()[0]
          .addChild(d.createNode(`${ad}-${k}`).setMesh(d.createMesh(`${ad}-${k}`).addPrimitive(p)));
      (sayi[ad] ??= []).push(Math.round(say(o.opak) + say(o.teker) * teker.size + (o.cam ? say(o.cam) : 0)));
    }
  }
  console.log("tasit ucgen (yuksek/dusuk/uzak)", JSON.stringify(sayi));
  for (const s of ["yuksek", "dusuk", "uzak"] as const) {
    await cikti[s].transform(
      dedup(),
      prune({ keepAttributes: true }),
      meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 9 }),
    );
    yaz(`model/tasit-${s}.glb`, await (await io()).writeBinary(cikti[s]));
  }
  yaz("model/tasit.json", JSON.stringify(bilgi));
  return sayi;
}
