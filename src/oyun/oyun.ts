import * as THREE from "three";
import { SINIR } from "./dunya/bolum";
import { Cevre } from "./dunya/cevre";
import { malzemeleriKur } from "./dunya/malzeme";
import { Arac, OTOMOBIL } from "./fizik/arac";
import { ADIM, FizikDunya, SabitAdim } from "./fizik/dunya";
import { GirdiOkuyucu } from "./girdi";
import { Isik } from "./isik";
import { TakipKamera } from "./kamera";
import { TasitGorseli } from "./tasit";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "./kalite";
import { Insanlar } from "./yaya/insanlar";
import { aracDurumu, yayaKoru } from "./yaya/yuruyus";
import { dene, model } from "./yukle";

export interface Durum { yukleme: number; hiz: number; sokak: string; vites?: string; hata?: string; bilgi?: string }
/** Baslangic: Yunus Emre Caddesi, kuzeye bakar. */
export const BASLANGIC = { x: -447.4, z: -452, yon: Math.PI };
export interface Oyun { kapat(): void; girdi: GirdiOkuyucu }
let acikDongu = 0;

export async function oyunBaslat(tuval: HTMLCanvasElement, bildir: (d: Partial<Durum>) => void, sinyal: AbortSignal): Promise<Oyun> {
  const kok = new URL("./", document.baseURI).href, [ilk, tavan] = ilkBasamak(), secici = new KaliteSecici(ilk, tavan), hata = new URLSearchParams(location.search).has("debug");
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }), s = new THREE.Scene(), k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[ilk].oran)); r.info.autoReset = false;
  const isik = new Isik(r, s, k), m = malzemeleriKur({ kalite: AYARLAR[ilk].doku, kok: `${kok}varlik/`, keskinlik: Math.min(AYARLAR[ilk].keskinlik, r.capabilities.getMaxAnisotropy()) }), kapatilacak: (() => void)[] = [() => m.kapat(), () => isik.kapat(), () => r.dispose()];
  let kapali = false; const kapat = () => { if (kapali) return; kapali = true; kapatilacak.reverse().forEach((f) => f()); }; sinyal.addEventListener("abort", kapat, { once: true });
  const girdi = new GirdiOkuyucu(); kapatilacak.push(girdi.bagla());
  let cevre: Cevre;
  try { [cevre] = await Promise.all([Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 })), FizikDunya.hazirla()]); } catch (e) { if (!sinyal.aborted) bildir({ hata: "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." }); kapat(); throw e; }
  s.add(cevre.grup); kapatilacak.push(() => cevre.kapat());
  const boyutla = () => { const w = tuval.clientWidth || 1, h = tuval.clientHeight || 1; k.aspect = w / h; k.updateProjectionMatrix(); r.setSize(w, h, false); isik.boyutla(w, h); };
  const uygula = (b: Basamak) => { r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[b].oran)); boyutla(); isik.kur(AYARLAR[b]); }; uygula(ilk); const goz = new ResizeObserver(boyutla); goz.observe(tuval); kapatilacak.push(() => goz.disconnect());

  const f = new FizikDunya(), saat = new SabitAdim(), yy = cevre.yol; kapatilacak.push(() => f.kapat()); f.yuzey(yy.carpisma.kose, yy.carpisma.sira); f.yuzey(cevre.binaDuvar.kose, cevre.binaDuvar.sira); for (const e of cevre.esyaPlan.engeller) f.silindir(e.x, yy.yukseklik(e.x, e.z) - 0.2, e.z, e.r, e.h);
  const [x0, x1] = SINIR.x, [z0, z1] = SINIR.z, gx = x1 - x0, gz = z1 - z0; for (const [x, z, w, d] of [[x0, (z0 + z1) / 2, 2, gz], [x1, (z0 + z1) / 2, 2, gz], [(x0 + x1) / 2, z0, gx, 2], [(x0 + x1) / 2, z1, gx, 2]]) f.kutu(x, 10, z, w, 40, d);
  const yer = (x: number, z: number, yon: number) => { const q = cevre.seritYeri(x, z, yon); return { k: new THREE.Vector3(q.x, yy.yukseklik(q.x, q.z), q.z), yon: q.yon }; }, ilkYer = yer(BASLANGIC.x, BASLANGIC.z, BASLANGIC.yon), arac = new Arac(f, OTOMOBIL, ilkYer.k, ilkYer.yon); f.adim();
  const takip = new TakipKamera(k, (a, b, c) => f.isin(a, b, c)?.u ?? null), hedef = () => ({ konum: arac.araKonum(saat.oran), donus: arac.araDonus(saat.oran), hiz: arac.ileriHiz });
  const duzelt = () => { const i = new THREE.Vector3(0, 0, 1).applyQuaternion(arac.donus), y = yer(arac.konum.x, arac.konum.z, Math.atan2(i.x, i.z)); arac.yerlestir(y.k, y.yon); takip.sifirla(hedef()); };
  girdi.olay = (o) => (o === "kamera" ? takip.degistir() : duzelt()); takip.sifirla(hedef()); let insanlar: Insanlar | undefined; kapatilacak.push(() => insanlar?.kapat()); let gorsel: TasitGorseli | undefined; kapatilacak.push(() => gorsel?.kapat());
  const d = AYARLAR[ilk].doku, yedek = Promise.allSettled([dene(() => isik.yukle(`${kok}varlik/`, d), sinyal), Promise.all([model(`${kok}varlik/model/agac-${d}.glb`, sinyal), model(`${kok}varlik/model/agac-${d === "yuksek" ? "dusuk" : "uzak"}.glb`, sinyal)]).then(([a, b]) => { if (!kapali) cevre.esya.agacKur(a.scene, b.scene, r); }), m.hazir, Insanlar.yukle(kok, d, sinyal, cevre.yayaAgi(), yy.yukseklik, arac.konum).then((y) => { if (kapali) y.kapat(); else { insanlar = y; s.add(y.grup); } }), model(`${kok}varlik/model/otomobil-${d}.glb`, sinyal).then((g) => { if (!kapali) { gorsel = new TasitGorseli(g.scene, d === "dusuk"); gorsel.guncelle(arac, 0); s.add(gorsel.grup); } })]);
  cevre.guncelle(k, AYARLAR[ilk].yakin, true); bildir({ yukleme: 0.8 });
  await Promise.race([yedek, new Promise((c) => setTimeout(c, 12000))]); if (kapali) return { kapat, girdi };

  let disKamera = false, once = performance.now(), sayac = 0, kareler = 0, sure = 0, sonHiz = "";
  const adim = (t: number) => {
    const ms = t - once; once = t; const dt = Math.min(0.1, ms / 1000), y = secici.kare(ms); if (y) uygula(y);
    if (!disKamera) { const g = girdi.oku(); saat.ilerle(dt, () => { arac.adim(g, ADIM); if (insanlar) yayaKoru(arac, insanlar.yuruyus.liste, ADIM); f.adim(); }); if (arac.konum.y < -12 || (arac.yukari.y < 0.3 && arac.hizKmh < 2)) duzelt(); takip.guncelle(hedef(), dt); }
    insanlar?.guncelle(dt, [aracDurumu(arac)], arac.konum, k, AYARLAR[secici.basamak].yaya); gorsel?.guncelle(arac, saat.oran); const hz = `${Math.round(arac.hizKmh)} ${arac.vites}`; if (hz !== sonHiz && sayac % 4 === 0) { sonHiz = hz; bildir({ hiz: arac.hizKmh, vites: arac.vites }); }
    if (sayac++ % 6 === 0) cevre.guncelle(k, AYARLAR[secici.basamak].yakin);
    r.info.reset(); isik.ciz(dt); if (sayac > 5) { kareler++; sure += ms; }
    if (sayac % 30 === 1) { bildir({ sokak: cevre.sokakAdi(arac.konum.x, arac.konum.z), ...(hata && { bilgi: `${sure ? Math.round((kareler * 1000) / sure) : "–"} kare/sn • ${secici.basamak} • ${r.info.render.calls} çağrı • ${Math.round(r.info.render.triangles / 1000)} bin üçgen` }) }); kareler = sure = 0; }
  };
  r.setAnimationLoop(adim); acikDongu++; kapatilacak.push(() => { r.setAnimationLoop(null); acikDongu--; });
  if (hata) Object.assign(window, { __oyun: { dongu: () => acikDongu, k, r, s, cevre, arac, girdi, fizik: f, insanlar: () => insanlar, serbest: (a: boolean) => { disKamera = a; }, ilerlet: (sn: number) => { for (let t = 0; t < sn; t += ADIM) { arac.adim(girdi.oku(), ADIM); if (insanlar) yayaKoru(arac, insanlar.yuruyus.liste, ADIM); f.adim(); if (t % (1 / 60) < ADIM) { takip.guncelle(hedef(), 1 / 60); insanlar?.guncelle(1 / 60, [aracDurumu(arac)], arac.konum, k, AYARLAR[secici.basamak].yaya); } } gorsel?.guncelle(arac, 0); bildir({ hiz: arac.hizKmh, vites: arac.vites }); }, kare: () => adim(performance.now()), ciz: () => { cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true); isik.ciz(0.016); } } });
  bildir({ yukleme: 1 }); return { kapat, girdi };
}
