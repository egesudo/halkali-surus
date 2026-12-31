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
/** Yayin paketinde ikili dosyalar base64 tasiyan .json olarak durur: yayin yeri .glb ve .hdr sunmaz. */
export async function ikili<T>(yol: string, ac: (adres: string) => Promise<T>): Promise<T> {
  if (process.env.NEXT_PUBLIC_PAKET !== "1") return ac(yol);
  const y = await fetch(`${yol}.json`); if (!y.ok) throw new Error(`${y.status} ${yol}`); const { veri } = (await y.json()) as { veri: string }, d = atob(veri), b = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) b[i] = d.charCodeAt(i);
  const adres = URL.createObjectURL(new Blob([b])); try { return await ac(adres); } finally { URL.revokeObjectURL(adres); }
}
export const model = (yol: string, s: AbortSignal): Promise<GLTF> => dene(() => ikili(yol, (a) => gl.loadAsync(a)), s);
/** Adresteki ayar: ?debug&kalite=orta veya #debug-orta (paylasilan sayfada yalniz # gecer). */
export const secenek = (ad: string): boolean => new URLSearchParams(location.search).has(ad) || new URLSearchParams(location.search).get("kalite") === ad || location.hash.slice(1).split("-").includes(ad);
