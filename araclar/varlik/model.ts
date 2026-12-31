// Otomobil, agac ve sokak esyasi.
import { Document, NodeIO, type Primitive } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, flatten, join, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { sabitRastgele } from "../../src/ortak/geo";
import { io } from "./insan";
import { ESYALAR, type Varlik } from "./liste";
import { indir, phDosya, yaz } from "./ortak";

const KH = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/";
const say = (d: Document) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((t, p) => t + p.getIndices()!.getCount() / 3, 0);

async function otomobil(): Promise<Varlik> {
  let ucgen = 0;
  const uret = async (k: "yuksek" | "dusuk") => {
    const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(new Uint8Array(await indir(`${KH}glTF-Binary/CarConcept.glb`)));
    const r = d.getRoot();
    for (const e of r.listExtensionsUsed()) if (["KHR_materials_variants", "KHR_materials_iridescence"].includes(e.extensionName)) e.dispose();
    // Lisans logolari kapsamaz; gorunmeyen agir parcalar da cikar.
    for (const n of r.listNodes()) if (/Emblem|License Plate|BrakePad|SeatsFrame|Pedal|SteeringDash|WipersBase|HoodInterior|Mirror(Color1)?$/.test(n.getName()) && !/BodyDoor.Mirror/.test(n.getName())) n.setMesh(null);
    for (const m of r.listMaterials()) if (/License/.test(m.getName())) m.setBaseColorTexture(null).setEmissiveTexture(null);
    // Bes dugum kalir: govde ve dort teker; her biri malzemeye gore birlesir.
    await MeshoptSimplifier.ready;
    await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: k === "yuksek" ? 0.35 : 0.1, error: k === "yuksek" ? 0.0012 : 0.006 }), dedup(), join({ keepNamed: false, filter: () => true }), prune({ keepLeaves: true }), textureCompress({ encoder: sharp, targetFormat: "webp", resize: k === "yuksek" ? [512, 512] : [256, 256] }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    if (k === "yuksek") ucgen = say(d);
    return yaz(`model/otomobil-${k}.glb`, await (await io()).writeBinary(d));
  };
  return { ad: "otomobil", tur: "arac", kaynak: "https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept", lisans: "CC-BY", yazar: "Unity Fan, Eric Chadwick, Darmstadt Graphics Group", not: "CC BY 4.0; logolar cikarildi, sadelestirildi", dosyalar: { yuksek: [await uret("yuksek")], dusuk: [await uret("dusuk")] }, ucgen };
}

async function phModel(id: string): Promise<Document> {
  const g = (await phDosya(id)).gltf["1k"].gltf, json = JSON.parse((await indir(g.url)).toString()), resources: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const [ad, v] of Object.entries(g.include!)) if (!/arm|nor_gl/.test(ad) || ad.endsWith(".bin")) resources[ad] = new Uint8Array(await indir(v.url));
  json.images = json.images.map((i: { uri: string }) => (resources[i.uri] ? i : { ...i, uri: Object.keys(resources).find((r) => r.endsWith(".jpg")) }));
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).readJSON({ json, resources });
}

/** Her yapragi alti koseli, dort ucgenli bir yuze indirir; gerekirse bir kismini atip kalanlari buyutur. */
function seyrelt(p: Primitive, hedef: number) {
  const ix = p.getIndices()!.getArray()!, k = p.getAttribute("POSITION")!, n = k.getCount(), ata = new Uint32Array(n).map((_, i) => i);
  const bul = (i: number) => { while (ata[i] !== i) { ata[i] = ata[ata[i]]; i = ata[i]; } return i; };
  for (let i = 0; i < ix.length; i += 3) { const a = bul(ix[i]); ata[bul(ix[i + 1])] = a; ata[bul(ix[i + 2])] = a; }
  const grup = new Map<number, Set<number>>();
  for (let i = 0; i < ix.length; i++) { const a = bul(ix[i]); let g = grup.get(a); if (!g) grup.set(a, (g = new Set())); g.add(ix[i]); }
  const l = [...grup.values()].filter((g) => g.size > 5), oran = Math.min(1, hedef / 4 / l.length), buyume = Math.min(hedef < 5000 ? 3 : 2.2, Math.sqrt(1 / oran) * 0.8), sira: number[] = [], kn = k.getArray()!;
  l.forEach((g, i) => {
    if (sabitRastgele(i, 3) > oran) return;
    const v = [...g], m = [0, 0, 0];
    for (const q of v) for (let e = 0; e < 3; e++) m[e] += kn[q * 3 + e] / v.length;
    const kon = (q: number) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]], uz = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const enUzak = (o: number[]) => v.reduce((a, b) => (uz(kon(b), o) > uz(kon(a), o) ? b : a));
    const u0 = enUzak(m), u1 = enUzak(kon(u0)), A = kon(u0), B = kon(u1), boy = uz(A, B) || 1, eks = [0, 1, 2].map((e) => (B[e] - A[e]) / boy);
    const bilgi = v.map((q) => { const c = kon(q).map((x, e) => x - A[e]), t = c[0] * eks[0] + c[1] * eks[1] + c[2] * eks[2]; return { q, t: t / boy, d: c.map((x, e) => x - eks[e] * t) }; });
    const gen = bilgi.reduce((a, b) => (Math.hypot(...b.d) > Math.hypot(...a.d) ? b : a)).d, gb = Math.hypot(...gen) || 1;
    const kose = (h: number, y: number) => bilgi.reduce((a, b) => { const s = (o: typeof a) => (y * (o.d[0] * gen[0] + o.d[1] * gen[1] + o.d[2] * gen[2])) / gb / gb - Math.abs(o.t - h) * 1.5; return s(b) > s(a) ? b : a; }).q;
    const [a, b, c, d] = [kose(0.33, 1), kose(0.67, 1), kose(0.67, -1), kose(0.33, -1)];
    for (const q of new Set([u0, a, b, u1, c, d])) for (let e = 0; e < 3; e++) kn[q * 3 + e] = m[e] + (kn[q * 3 + e] - m[e]) * buyume;
    for (const u of [[u0, a, d], [a, b, d], [b, c, d], [b, u1, c]]) if (new Set(u).size === 3) sira.push(...u);
  });
  p.getIndices()!.setArray(Uint32Array.from(sira));
  return `${l.length} yaprak, ${sira.length / 3} ucgen, buyume ${buyume.toFixed(2)}`;
}

async function agac(): Promise<Varlik> {
  let ucgen = 0;
  const uret = async (k: "yuksek" | "dusuk" | "uzak") => {
    const d = await phModel("tree_small_02"); d.createExtension(EXTTextureWebP).setRequired(true);
    await MeshoptSimplifier.ready;
    for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
      const yaprak = /lea/i.test(p.getMaterial()!.getName());
      p.getMaterial()!.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setRoughnessFactor(0.85).setMetallicFactor(0);
      for (const s of p.listSemantics()) if (!["POSITION", "NORMAL", "TEXCOORD_0"].includes(s)) p.setAttribute(s, null);
      const once = p.getIndices()!.getCount() / 3;
      if (yaprak) { const h = k === "yuksek" ? 26000 : k === "dusuk" ? 9000 : 3200; console.log("yaprak", once, seyrelt(p, h)); }
      else { const h = k === "yuksek" ? 3000 : k === "dusuk" ? 1000 : 350, s = seyreltDal(p, h); p.getIndices()!.setArray(Uint32Array.from(s)); console.log("dal", p.getMaterial()!.getName(), once, s.length / 3); }
    }
    await d.transform(prune({ keepLeaves: true }), flatten(), join(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: k === "yuksek" ? [1024, 1024] : [512, 512] }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    if (k === "yuksek") ucgen = say(d);
    return yaz(`model/agac-${k}.glb`, await (await io()).writeBinary(d));
  };
  return { ad: "agac", tur: "agac", kaynak: "https://polyhaven.com/a/tree_small_02", lisans: "CC0", yazar: "Poly Haven", dosyalar: { yuksek: [await uret("yuksek"), "model/agac-dusuk.glb"], dusuk: [await uret("dusuk"), await uret("uzak")] }, ucgen };
}
const seyreltDal = (p: Primitive, h: number) => {
  const ix = Uint32Array.from(p.getIndices()!.getArray()!), k = Float32Array.from(p.getAttribute("POSITION")!.getArray()!);
  return ix.length / 3 <= h ? ix : MeshoptSimplifier.simplifySloppy(ix, k, 3, null, h * 3, 1)[0];
};

async function esya(e: (typeof ESYALAR)[number]): Promise<Varlik> {
  const uret = async (k: "yuksek" | "dusuk") => {
    const d = await phModel(e.id); await MeshoptSimplifier.ready;
    for (const m of d.getRoot().listMaterials()) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setRoughnessFactor(0.9).setMetallicFactor(0);
    await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: e.oran[k === "yuksek" ? 0 : 1], error: 0.02 }), prune(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512] }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    return yaz(`model/${e.ad}-${k}.glb`, await (await io()).writeBinary(d));
  };
  return { ad: e.ad, tur: "esya", kaynak: `https://polyhaven.com/a/${e.id}`, lisans: "CC0", yazar: "Poly Haven", dosyalar: { yuksek: [await uret("yuksek")], dusuk: [await uret("dusuk")] } };
}

export const modeller = async (): Promise<Varlik[]> => { const [a, b, ...c] = await Promise.all([otomobil(), agac(), ...ESYALAR.map(esya)]); return [a, b, ...c]; };
