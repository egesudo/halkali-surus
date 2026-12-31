import * as THREE from "three";
import { Cevre } from "./dunya/cevre";
import { malzemeleriKur } from "./dunya/malzeme";
import { Isik } from "./isik";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "./kalite";
import { dene, model } from "./yukle";

export interface Durum { yukleme: number; hiz: number; sokak: string; vites?: string; hata?: string; bilgi?: string }
/** Baslangic: Yunus Emre Caddesi, kuzeye bakar. */
export const BASLANGIC = { x: -447.4, z: -452, yon: Math.PI };
let acikDongu = 0;

export async function oyunBaslat(tuval: HTMLCanvasElement, bildir: (d: Partial<Durum>) => void, sinyal: AbortSignal): Promise<{ kapat(): void }> {
  const kok = new URL("./", document.baseURI).href, [ilk, tavan] = ilkBasamak(), secici = new KaliteSecici(ilk, tavan), hata = new URLSearchParams(location.search).has("debug");
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }), s = new THREE.Scene(), k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[ilk].oran)); r.info.autoReset = false;
  const isik = new Isik(r, s, k), m = malzemeleriKur({ kalite: AYARLAR[ilk].doku, kok: `${kok}varlik/`, keskinlik: Math.min(AYARLAR[ilk].keskinlik, r.capabilities.getMaxAnisotropy()) }), kapatilacak: (() => void)[] = [() => m.kapat(), () => isik.kapat(), () => r.dispose()];
  let kapali = false; const kapat = () => { if (kapali) return; kapali = true; kapatilacak.reverse().forEach((f) => f()); }; sinyal.addEventListener("abort", kapat, { once: true });
  let cevre: Cevre;
  try { cevre = await Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 })); } catch (e) { if (!sinyal.aborted) bildir({ hata: "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." }); kapat(); throw e; }
  s.add(cevre.grup); kapatilacak.push(() => cevre.kapat());
  const boyutla = () => { const w = tuval.clientWidth || 1, h = tuval.clientHeight || 1; k.aspect = w / h; k.updateProjectionMatrix(); r.setSize(w, h, false); isik.boyutla(w, h); };
  const uygula = (b: Basamak) => { r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[b].oran)); boyutla(); isik.kur(AYARLAR[b]); }; uygula(ilk); const goz = new ResizeObserver(boyutla); goz.observe(tuval); kapatilacak.push(() => goz.disconnect());

  k.position.set(BASLANGIC.x, 1.9, BASLANGIC.z + 6); k.lookAt(BASLANGIC.x - 1.5, 2.6, BASLANGIC.z - 30);
  const d = AYARLAR[ilk].doku, yedek = Promise.allSettled([dene(() => isik.yukle(`${kok}varlik/`, d), sinyal), Promise.all([model(`${kok}varlik/model/agac-${d}.glb`, sinyal), model(`${kok}varlik/model/agac-${d === "yuksek" ? "dusuk" : "uzak"}.glb`, sinyal)]).then(([a, b]) => { if (!kapali) cevre.esya.agacKur(a.scene, b.scene, r); }), m.hazir]);
  cevre.guncelle(k, AYARLAR[ilk].yakin, true); bildir({ yukleme: 0.8 });
  await Promise.race([yedek, new Promise((c) => setTimeout(c, 12000))]); if (kapali) return { kapat };

  let once = performance.now(), sayac = 0, kareler = 0, sure = 0;
  const adim = (t: number) => {
    const ms = t - once; once = t; const dt = Math.min(0.1, ms / 1000), y = secici.kare(ms); if (y) uygula(y);
    if (sayac++ % 6 === 0) cevre.guncelle(k, AYARLAR[secici.basamak].yakin);
    r.info.reset(); isik.ciz(dt); if (sayac > 5) { kareler++; sure += ms; }
    if (sayac % 30 === 1) { bildir({ sokak: cevre.sokakAdi(k.position.x, k.position.z), ...(hata && { bilgi: `${sure ? Math.round((kareler * 1000) / sure) : "–"} kare/sn • ${secici.basamak} • ${r.info.render.calls} çağrı • ${Math.round(r.info.render.triangles / 1000)} bin üçgen` }) }); kareler = sure = 0; }
  };
  r.setAnimationLoop(adim); acikDongu++; kapatilacak.push(() => { r.setAnimationLoop(null); acikDongu--; });
  if (hata) Object.assign(window, { __oyun: { dongu: () => acikDongu, k, r, s, cevre, serbest: false, ciz: () => { cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true); isik.ciz(0.016); } } });
  bildir({ yukleme: 1 }); return { kapat };
}
