// Rocketbox FBX -> kemikli GLB. Olcu santimetre; kok dugum 0,01 ile metreye cevirir.
import { Document, NodeIO, type Node as Dugum } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, resample, simplify, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import * as T from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { TGALoader } from "three/addons/loaders/TGALoader.js";
import { HAREKETLER, INSANLAR, type Varlik } from "./liste";
import { indir, sirala, yaz } from "./ortak";

const KOK = "https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/";
const ortam = globalThis as Record<string, unknown>;
ortam.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) };
ortam.window ??= globalThis;
ortam.self ??= globalThis;

export const io = async () => {
  await MeshoptEncoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
};
const fbx = async (url: string) => {
  const b = await indir(url);
  return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, "");
};

async function doku(url: string, boy: number, saydam: boolean): Promise<Buffer> {
  const b = await indir(url),
    t = new TGALoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer) as unknown as {
      data: Uint8Array;
      width: number;
      height: number;
    };
  let s = sharp(Buffer.from(t.data), { raw: { width: t.width, height: t.height, channels: 4 } }).resize(boy, boy);
  if (!saydam) s = s.removeAlpha();
  return s.webp({ quality: 80 }).toBuffer();
}

function iskelet(d: Document, kok: T.Bone): Map<string, Dugum> {
  const m = new Map<string, Dugum>();
  const gez = (b: T.Object3D): Dugum => {
    // Cocuk iskeletleri Bip02 ile baslar; hareketler Bip01 adini arar.
    const n = d
      .createNode(b.name.replace(/^Bip02/, "Bip01"))
      .setTranslation(b.position.toArray())
      .setRotation(b.quaternion.toArray() as [number, number, number, number])
      .setScale(b.scale.toArray());
    m.set(b.name, n);
    for (const c of b.children) if ((c as T.Bone).isBone) n.addChild(gez(c));
    return n;
  };
  gez(kok);
  return m;
}

async function insan(i: (typeof INSANLAR)[number]): Promise<Varlik> {
  const klasor = `${KOK}Avatars/${i.yol}/`,
    ad = i.yol.split("/")[1],
    g = await fbx(`${klasor}Export/${ad}.fbx`);
  g.updateMatrixWorld(true);
  const mesh = g.getObjectByProperty("isSkinnedMesh", true) as T.SkinnedMesh,
    kok = g.children.find((c) => (c as T.Bone).isBone) as T.Bone;
  const geo = mesh.geometry,
    ml = ([] as T.Material[]).concat(mesh.material);
  let ucgen = 0;
  const uret = async (k: "yuksek" | "dusuk") => {
    const d = new Document(),
      buf = d.createBuffer();
    d.createExtension(EXTTextureWebP).setRequired(true);
    const kd = iskelet(d, kok),
      acc = (
        a: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
        t: "VEC2" | "VEC3" | "VEC4" | "MAT4" | "SCALAR",
      ) => d.createAccessor().setType(t).setArray(a).setBuffer(buf);
    const uv = Float32Array.from(geo.attributes.uv.array);
    for (let j = 1; j < uv.length; j += 2) uv[j] = 1 - uv[j];
    // Agirliklari 1'e tamamla
    const w = Float32Array.from(geo.attributes.skinWeight.array);
    for (let j = 0; j < w.length; j += 4) {
      const s = w[j] + w[j + 1] + w[j + 2] + w[j + 3] || 1;
      for (let q = 0; q < 4; q++) w[j + q] /= s;
    }
    const ort = {
      POSITION: acc(Float32Array.from(geo.attributes.position.array), "VEC3"),
      NORMAL: acc(Float32Array.from(geo.attributes.normal.array), "VEC3"),
      TEXCOORD_0: acc(uv, "VEC2"),
      JOINTS_0: acc(Uint16Array.from(geo.attributes.skinIndex.array), "VEC4"),
      WEIGHTS_0: acc(w, "VEC4"),
    };
    const me = d.createMesh(i.ad);
    for (let mi = 0; mi < ml.length; mi++) {
      const sira: number[] = [];
      for (const q of geo.groups.length ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }])
        if (q.materialIndex === mi)
          for (let j = 0; j < q.count; j++) sira.push(geo.index ? geo.index.getX(q.start + j) : q.start + j);
      if (!sira.length) continue;
      const mad = ml[mi].name,
        tur = mad.split("_").at(-1)!,
        op = tur === "opacity";
      const boy = tur === "body" ? 1024 : 512;
      const mt = d
        .createMaterial(mad)
        .setRoughnessFactor(tur === "head" ? 0.62 : 0.88)
        .setMetallicFactor(0)
        .setDoubleSided(op);
      mt.setBaseColorTexture(
        d
          .createTexture(mad)
          .setMimeType("image/webp")
          .setImage(await doku(`${klasor}Textures/${mad}_color.tga`, k === "yuksek" ? boy : boy / 2, op)),
      );
      if (op) mt.setAlphaMode("MASK").setAlphaCutoff(0.4);
      const p = d
        .createPrimitive()
        .setIndices(acc(Uint32Array.from(sira), "SCALAR"))
        .setMaterial(mt);
      for (const [s, a] of Object.entries(ort)) p.setAttribute(s, a);
      me.addPrimitive(p);
    }
    const ters = new Float32Array(mesh.skeleton.bones.length * 16);
    mesh.skeleton.boneInverses.forEach((m, j) => new T.Matrix4().multiplyMatrices(m, mesh.bindMatrix).toArray(ters, j * 16));
    const skin = d.createSkin(i.ad).setInverseBindMatrices(acc(ters, "MAT4")).setSkeleton(kd.get(kok.name)!);
    for (const b of mesh.skeleton.bones) skin.addJoint(kd.get(b.name)!);
    const kd0 = d
      .createNode(i.ad)
      .setScale([0.01, 0.01, 0.01])
      .addChild(kd.get(kok.name)!)
      .addChild(d.createNode("govde").setMesh(me).setSkin(skin));
    d.getRoot().setDefaultScene(d.createScene().addChild(kd0));
    await MeshoptSimplifier.ready;
    const adet = geo.groups.reduce((t, q) => t + q.count / 3, 0) || geo.attributes.position.count / 3;
    if (k === "yuksek" && adet > 8900)
      await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 8900 / adet, error: 0.002 }));
    await d.transform(
      weld(),
      ...(k === "dusuk" ? [simplify({ simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.004 })] : []),
      dedup(),
      prune({ keepLeaves: true }),
      meshopt({ encoder: MeshoptEncoder, level: "medium" }),
    );
    if (k === "yuksek") ucgen = me.listPrimitives().reduce((t, p) => t + p.getIndices()!.getCount() / 3, 0);
    return yaz(`model/${i.ad}-${k}.glb`, await (await io()).writeBinary(d));
  };
  return {
    ad: i.ad,
    tur: "insan",
    kaynak: "https://github.com/microsoft/Microsoft-Rocketbox",
    lisans: "MIT",
    yazar: "Microsoft",
    dosyalar: { yuksek: [await uret("yuksek")], dusuk: [await uret("dusuk")] },
    ucgen,
  };
}

export async function hareket(): Promise<Varlik> {
  const d = new Document(),
    buf = d.createBuffer(),
    bilgi: Record<string, { hiz: number; sure: number }> = {};
  let kd: Map<string, Dugum> | undefined;
  const Q = new T.Quaternion(),
    P = new T.Quaternion();
  for (const [ad, yol] of Object.entries(HAREKETLER)) {
    const g = await fbx(`${KOK}Animations/all_animations_max_motextr_${yol}.max.fbx`),
      k = g.animations[0];
    kd ??= iskelet(d, g.getObjectByName("Bip01") as T.Bone);
    const an = d.createAnimation(ad),
      // Yerinde duran hareketler saniyede 15 kare ve en cok 7 saniye saklanir
      yerinde = !/walk|run/.test(yol),
      sure = Math.min(k.duration, yerinde ? 7 : 8);
    for (const t of k.tracks) {
      const [kemik, oz] = t.name.split("."),
        kok = kemik === "Bip01" && oz === "position",
        n = kd.get(kemik);
      if (!n || !(oz === "quaternion" || kok) || /Footsteps/.test(kemik)) continue;
      const ara = yerinde ? 2 : 1,
        N = kok ? 3 : 4,
        zaman = t.times.filter((s, i) => s <= sure + 1e-6 && i % ara === 0),
        adet = zaman.length,
        v = new Float32Array(adet * N);
      for (let j = 0; j < adet; j++) for (let b = 0; b < N; b++) v[j * N + b] = t.values[j * ara * N + b];
      if (kok) {
        // Kokun ileri gidisini cikar: yuruyus yerinde kalir, hizi ayrica yazilir.
        const son = (adet - 1) * 3,
          dx = v[son] - v[0],
          dz = v[son + 2] - v[2],
          x0 = v[0],
          z0 = v[2];
        bilgi[ad] = {
          hiz: Math.round((Math.hypot(dx, dz) / 100 / zaman[adet - 1]) * 1000) / 1000,
          sure: Math.round(zaman[adet - 1] * 1e4) / 1e4,
        };
        for (let j = 0; j < adet; j++) {
          const o = zaman[j] / zaman[adet - 1];
          v[j * 3] -= x0 + dx * o;
          v[j * 3 + 2] -= z0 + dz * o;
        }
      }
      // Kesilen hareket dongude sicramasin: son yarim saniye ilk kareye akar
      if (yerinde)
        for (let j = 0; j < adet; j++) {
          const o = Math.max(0, 1 - (zaman[adet - 1] - zaman[j]) / 0.5),
            w = o * o * (3 - 2 * o);
          if (kok) for (let b = 0; b < 3; b++) v[j * 3 + b] += (v[b] - v[j * 3 + b]) * w;
          else
            Q.fromArray(v, j * 4)
              .slerp(P.fromArray(v, 0), w)
              .toArray(v, j * 4);
        }
      const s = d
        .createAnimationSampler()
        .setInput(d.createAccessor().setType("SCALAR").setArray(Float32Array.from(zaman)).setBuffer(buf))
        .setOutput(
          d
            .createAccessor()
            .setType(kok ? "VEC3" : "VEC4")
            .setArray(v)
            .setBuffer(buf),
        )
        .setInterpolation("LINEAR");
      an.addSampler(s).addChannel(
        d
          .createAnimationChannel()
          .setTargetNode(n)
          .setTargetPath(kok ? "translation" : "rotation")
          .setSampler(s),
      );
    }
  }
  d.getRoot().setDefaultScene(d.createScene().addChild(kd!.get("Bip01")!));
  await d.transform(resample({ tolerance: 2e-4 }), dedup(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const f = [yaz("model/hareket.glb", await (await io()).writeBinary(d)), yaz("model/hareket.json", JSON.stringify(bilgi))];
  return {
    ad: "hareketler",
    kaynak: "https://github.com/microsoft/Microsoft-Rocketbox",
    lisans: "MIT",
    yazar: "Microsoft",
    dosyalar: { yuksek: f, dusuk: f },
  };
}

export const insanlar = async (): Promise<Varlik[]> => [...(await sirala(INSANLAR, 3, insan)), await hareket()];
