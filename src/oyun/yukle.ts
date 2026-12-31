import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Isi birkac kez dener; sinyal kesilirse birakir. */
export async function dene<T>(f: () => Promise<T>, s: AbortSignal, kez = 6): Promise<T> {
  for (let i = 0; ; i++) { s.throwIfAborted(); try { return await f(); } catch (e) { if (i >= kez - 1 || s.aborted) throw e; await bekle(700 * 2 ** i); } }
}
export async function json<T>(yol: string, s: AbortSignal): Promise<T> {
  const y = await fetch(yol, { signal: s }); if (!y.ok) throw new Error(`${y.status} ${yol}`); return y.json() as Promise<T>;
}
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
export const model = (yol: string, s: AbortSignal): Promise<GLTF> => dene(() => gl.loadAsync(yol), s);
