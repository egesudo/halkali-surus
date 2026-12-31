import { paketAdi } from "../ortak/paket";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Isi birkac kez dener; sinyal kesilirse birakir. */
export async function dene<T>(f: () => Promise<T>, s: AbortSignal, kez = 6): Promise<T> {
  for (let i = 0; ; i++) {
    s.throwIfAborted();
    try {
      return await f();
    } catch (e) {
      if (i >= kez - 1 || s.aborted) throw e;
      await bekle(Math.min(15000, 700 * 2 ** i));
    }
  }
}
export async function json<T>(yol: string, s: AbortSignal): Promise<T> {
  if (PAKET && paketAdi(kisa(yol))) return JSON.parse(await paketten(yol)) as T;
  const y = await fetch(yol, { signal: s });
  if (!y.ok) throw new Error(`${y.status} ${yol}`);
  return y.json() as Promise<T>;
}
// Yayin yeri .glb ve .hdr sunmaz, dosya sayisini da sinirlar: orada dosyalar konu konu .json paketlerinde durur.
const PAKET = process.env.NEXT_PUBLIC_PAKET === "1",
  paketler = new Map<string, Promise<Record<string, string>>>(),
  kisa = (yol: string) => yol.replace(/^.*?\/(?=(harita|varlik)\/)/, "");
async function paketten(yol: string): Promise<string> {
  const ad = kisa(yol),
    p = paketAdi(ad)!,
    kok = yol.slice(0, yol.length - ad.length);
  if (!paketler.has(p))
    paketler.set(
      p,
      fetch(`${kok}paket/${p}.json`)
        .then((y) => {
          if (!y.ok) throw new Error(`${y.status} ${p}`);
          return y.json();
        })
        .catch((e) => {
          paketler.delete(p);
          throw e;
        }),
    );
  const v = (await paketler.get(p)!)[ad];
  if (v === undefined) throw new Error(`pakette yok: ${ad}`);
  return v;
}
const gl = new GLTFLoader();
gl.setMeshoptDecoder(MeshoptDecoder);
/** Ikili dosyayi acar; pakette ise bellekteki kopyasinin adresiyle. */
export async function ikili<T>(yol: string, ac: (adres: string) => Promise<T>): Promise<T> {
  if (!PAKET || !paketAdi(kisa(yol))) return ac(yol);
  const d = atob(await paketten(yol)),
    b = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i++) b[i] = d.charCodeAt(i);
  const adres = URL.createObjectURL(new Blob([b], { type: yol.endsWith(".webp") ? "image/webp" : "application/octet-stream" }));
  try {
    return await ac(adres);
  } finally {
    URL.revokeObjectURL(adres);
  }
}
export const model = (yol: string, s: AbortSignal): Promise<GLTF> => dene(() => ikili(yol, (a) => gl.loadAsync(a)), s, Infinity);
/** Adresteki ayar: ?debug&kalite=orta veya #debug-orta (paylasilan sayfada yalniz # gecer). */
export const secenek = (ad: string): boolean =>
  new URLSearchParams(location.search).has(ad) ||
  new URLSearchParams(location.search).get("kalite") === ad ||
  location.hash.slice(1).split("-").includes(ad);
