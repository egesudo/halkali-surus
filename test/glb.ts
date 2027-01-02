import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
/** Dokular Node'da acilmaz; yalniz iskelet ve yuzey okunur. */
export async function glbOku(ad: string): Promise<GLTF> {
  await MeshoptDecoder.ready;
  io.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const d = await io.read(`public/varlik/model/${ad}.glb`);
  d.getRoot()
    .listTextures()
    .forEach((t) => t.dispose());
  d.getRoot()
    .listExtensionsUsed()
    .forEach((e) => {
      if (/meshopt|webp|basisu/i.test(e.extensionName)) e.dispose();
    });
  const b = await io.writeBinary(d);
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, "");
}
