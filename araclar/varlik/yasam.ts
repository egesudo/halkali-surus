// Blender'dan cikan sokak yasami modellerini tek dosyada toplar: kose renkli, uv = hareket turu ve miktari; iki ayrinti.
import { existsSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import { dedup, joinPrimitives, meshopt, prune, simplifyPrimitive, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { io } from "./insan";
import { yaz } from "./ortak";

const KAYNAK = "veri/yasam"; /** Hedef ucgen: [yuksek, dusuk]. */
const MODELLER: Record<string, [number, number]> = {
  kedi_dur: [1900, 700],
  kedi_otur: [1700, 650],
  kedi_yat: [1500, 600],
  kopek_dur: [2400, 900],
  kopek_otur: [2300, 850],
  kopek_yat: [2300, 850],
  guvercin_yer: [800, 260],
  guvercin_uc: [600, 220],
  simit_arabasi: [15000, 6800],
  tezgah_meyve: [7600, 2600],
  tezgah_sebze: [8000, 2600],
  tezgah_giysi: [3700, 1800],
  semaver: [1700, 700],
  elektrik: [300, 300],
};
/** Cok uzaktan yalniz lekesi secilen buyuk esya; iki dosyada da bulunur. */
const IZ: Record<string, number> = { tezgah_meyve: 520, tezgah_sebze: 520, tezgah_giysi: 600, simit_arabasi: 900 };
export async function yasam(): Promise<void> {
  await MeshoptSimplifier.ready;
  const oku = new NodeIO(),
    ozet: Record<string, number[]> = {};
  for (const [i, s] of (["yuksek", "dusuk"] as const).entries()) {
    const d = new Document(),
      b = d.createBuffer(),
      sahne = d.createScene();
    for (const [ad, hedef, cikti] of [
      ...Object.entries(MODELLER).map(([k, h]) => [k, h[i], k] as const),
      ...(i ? Object.entries(IZ).map(([k, h]) => [k, h, `${k}-iz`] as const) : []),
    ]) {
      if (!existsSync(`${KAYNAK}/${ad}.glb`))
        throw new Error(`${KAYNAK}/${ad}.glb yok: once "python araclar/yasam/uret.py ${KAYNAK}" (bpy gerekir)`);
      const g = (await oku.read(`${KAYNAK}/${ad}.glb`)).getRoot().listMeshes()[0].listPrimitives()[0],
        p = d.createPrimitive(),
        n = g.getAttribute("POSITION")!.getCount();
      for (const [k, b2] of [
        ["POSITION", 3],
        ["NORMAL", 3],
        ["TEXCOORD_0", 2],
      ] as const) {
        const a = g.getAttribute(k)!,
          v = new Float32Array(n * b2),
          e: number[] = [];
        for (let j = 0; j < n; j++) {
          a.getElement(j, e);
          for (let m = 0; m < b2; m++) v[j * b2 + m] = e[m];
        }
        p.setAttribute(
          k,
          d
            .createAccessor()
            .setType(b2 === 3 ? "VEC3" : "VEC2")
            .setArray(v)
            .setBuffer(b),
        );
      }
      {
        const a = g.getAttribute("COLOR_0")!,
          v = new Uint8Array(n * 4),
          e: number[] = [];
        for (let j = 0; j < n; j++) {
          a.getElement(j, e);
          for (let m = 0; m < 3; m++) v[j * 4 + m] = Math.round(Math.min(1, Math.sqrt(Math.max(0, e[m]) / 2)) * 255);
          v[j * 4 + 3] = 255;
        }
        p.setAttribute("COLOR_0", d.createAccessor().setType("VEC4").setArray(v).setNormalized(true).setBuffer(b));
      }
      // "SİMİT" yazisi sadelestirilirse okunmaz: ayrilir, oldugu gibi geri eklenir
      const S = g.getIndices()!.getArray()!,
        P = p.getAttribute("POSITION")!.getArray()!,
        govde: number[] = [],
        yazi: number[] = [];
      for (let t = 0; t < S.length; t += 3) {
        const m = (k: number) => (P[S[t] * 3 + k] + P[S[t + 1] * 3 + k] + P[S[t + 2] * 3 + k]) / 3;
        (ad === "simit_arabasi" &&
        !cikti.endsWith("-iz") &&
        Math.abs(m(2)) > 0.317 &&
        m(1) > 1.565 &&
        m(1) < 1.735 &&
        Math.abs(m(0)) < 0.4
          ? yazi
          : govde
        ).push(S[t], S[t + 1], S[t + 2]);
      }
      const y = yazi.length ? p.clone() : undefined;
      for (const [q, l] of [
        [p, govde],
        [y, yazi],
      ] as const)
        if (q) {
          if (q === y) for (const k of q.listSemantics()) q.setAttribute(k, q.getAttribute(k)!.clone());
          q.setIndices(d.createAccessor().setType("SCALAR").setArray(new Uint32Array(l)).setBuffer(b));
          weldPrimitive(q);
        }
      const say = () => p.getIndices()!.getCount() / 3;
      const uz = cikti.endsWith("-iz");
      if (say() > hedef)
        simplifyPrimitive(p, {
          simplifier: MeshoptSimplifier,
          ratio: hedef / say(),
          error: uz ? 0.12 : i ? 0.03 : 0.006,
          lockBorder: false,
        });
      let son = p;
      if (y) son = joinPrimitives([p, y]);
      (ozet[cikti] ??= []).push(son.getIndices()!.getCount() / 3);
      sahne.addChild(d.createNode(cikti).setMesh(d.createMesh(cikti).addPrimitive(son)));
    }
    await d.transform(
      dedup(),
      prune({ keepAttributes: true }),
      meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 9 }),
    );
    yaz(`model/yasam-${s}.glb`, await (await io()).writeBinary(d));
  }
  console.log("yasam ucgen", JSON.stringify(ozet));
}
