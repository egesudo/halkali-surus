import * as THREE from "three";
import { YARIM_X, YARIM_Z } from "../ortak/geo";
import { Cevre } from "./dunya/cevre";
import { malzemeleriKur } from "./dunya/malzeme";
import { Arac, type Girdi } from "./fizik/arac";
import { ADIM, FizikDunya, SabitAdim } from "./fizik/dunya";
import { GirdiOkuyucu } from "./girdi";
import { Isik } from "./isik";
import { TakipKamera } from "./kamera";
import { aracCizimi, TasitCizer, TasitModelleri, type TasitCizimi } from "./tasit";
import { TASITLAR, type TasitAdi } from "./tasitlar";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "./kalite";
import { Insanlar } from "./yaya/insanlar";
import { aracDurumu, yayaKoru } from "./yaya/yuruyus";
import { IsikDirekleri, TrafikAraclari } from "./trafik/gorsel";
import type { TrafikAgi } from "./trafik/serit";
import { Trafik, type Engel } from "./trafik/trafik";
import { dene, json, model, secenek } from "./yukle";

export interface Durum { yukleme: number; hiz: number; sokak: string; vites?: string; hata?: string; bilgi?: string }
/** Baslangic: Yunus Emre Caddesi, kuzeye bakar. */
export const BASLANGIC = { x: -447.4, z: -452, yon: Math.PI };
export interface Oyun { kapat(): void; girdi: GirdiOkuyucu }
let acikDongu = 0;

export async function oyunBaslat(tuval: HTMLCanvasElement, bildir: (d: Partial<Durum>) => void, sinyal: AbortSignal): Promise<Oyun> {
  const kok = new URL("./", document.baseURI).href, [ilk, tavan] = ilkBasamak(), secici = new KaliteSecici(ilk, tavan), hata = secenek("debug");
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }), s = new THREE.Scene(), k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[ilk].oran)); r.info.autoReset = false;
  const isik = new Isik(r, s, k), m = malzemeleriKur({ kalite: AYARLAR[ilk].doku, kok: `${kok}varlik/`, keskinlik: Math.min(AYARLAR[ilk].keskinlik, r.capabilities.getMaxAnisotropy()) }), kapatilacak: (() => void)[] = [() => m.kapat(), () => isik.kapat(), () => r.dispose()];
  let kapali = false; const kapat = () => { if (kapali) return; kapali = true; kapatilacak.reverse().forEach((f) => f()); }; sinyal.addEventListener("abort", kapat, { once: true });
  const girdi = new GirdiOkuyucu(); kapatilacak.push(girdi.bagla());
  let cevre: Cevre;
  let f: FizikDunya; try { await FizikDunya.hazirla(); f = new FizikDunya(); kapatilacak.push(() => f.kapat()); cevre = await Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 }), f, AYARLAR[ilk].yaricap, BASLANGIC); } catch (e) { if (!sinyal.aborted) bildir({ hata: "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." }); kapat(); throw e; }
  s.add(cevre.grup); kapatilacak.push(() => cevre.kapat());
  const boyutla = () => { const w = tuval.clientWidth || 1, h = tuval.clientHeight || 1; k.aspect = w / h; k.updateProjectionMatrix(); r.setSize(w, h, false); isik.boyutla(w, h); };
  const uygula = (b: Basamak) => { r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[b].oran)); boyutla(); isik.kur(AYARLAR[b]); }; uygula(ilk); const goz = new ResizeObserver(boyutla); goz.observe(tuval); kapatilacak.push(() => goz.disconnect());

  const saat = new SabitAdim(), x0 = -YARIM_X, x1 = YARIM_X, z0 = -YARIM_Z, z1 = YARIM_Z, gx = x1 - x0, gz = z1 - z0;
  for (const [x, z, w, d] of [[x0, (z0 + z1) / 2, 2, gz], [x1, (z0 + z1) / 2, 2, gz], [(x0 + x1) / 2, z0, gx, 2], [(x0 + x1) / 2, z1, gx, 2]]) f.kutu(x, 10, z, w, 40, d);
  const yer = (x: number, z: number, yon: number) => { const q = cevre.seritYeri(x, z, yon); return { k: new THREE.Vector3(q.x, cevre.yukseklik(q.x, q.z), q.z), yon: q.yon }; }, ilkYer = yer(BASLANGIC.x, BASLANGIC.z, BASLANGIC.yon), oyuncu = { ad: ((hata && new URLSearchParams(location.search).get("tasit")) || "sedan") as TasitAdi, renk: new THREE.Color(0x7d1a1d), no: 7 }, arac = new Arac(f, TASITLAR[oyuncu.ad].ayar, ilkYer.k, ilkYer.yon); if (oyuncu.ad !== "sedan") oyuncu.renk.set(TASITLAR[oyuncu.ad].renkler[0][0]); f.adim();
  const takip = new TakipKamera(k, (a, b, c) => f.isin(a, b, c)?.u ?? null, TASITLAR[oyuncu.ad].kamera), hedef = () => ({ konum: arac.araKonum(saat.oran), donus: arac.araDonus(saat.oran), hiz: arac.ileriHiz });
  const duzelt = () => { const i = new THREE.Vector3(0, 0, 1).applyQuaternion(arac.donus), y = yer(arac.konum.x, arac.konum.z, Math.atan2(i.x, i.z)); arac.yerlestir(y.k, y.yon); takip.sifirla(hedef()); };
  girdi.olay = (o) => (o === "kamera" ? takip.degistir() : duzelt()); takip.sifirla(hedef()); let insanlar: Insanlar | undefined; kapatilacak.push(() => insanlar?.kapat()); let cizer: TasitCizer | undefined; kapatilacak.push(() => cizer?.kapat());
  const tasitlariCiz = (o: number) => { if (!cizer) return; cizer.basla(k); cizer.ekle(aracCizimi(arac, oyuncu, o)); trafik?.ciz(cizer, 0); for (const q of ek) cizer.ekle(q); cizer.bitir(); }, ek: TasitCizimi[] = []; let trafik: TrafikAraclari | undefined, direkler: IsikDirekleri | undefined; kapatilacak.push(() => direkler?.kapat());
  const trafikKur = (ag: TrafikAgi) => { if (kapali || secenek("trafiksiz")) return; const t = new Trafik(ag, AYARLAR[ilk].trafik, Math.floor(Math.random() * 1e9)), kesit = new THREE.Frustum(), mt = new THREE.Matrix4(), kure = new THREE.Sphere(new THREE.Vector3(), 6); t.gizli = (x, z, u) => { if (u > 260) return true; kesit.setFromProjectionMatrix(mt.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse)); kure.center.set(x, 1, z); return !kesit.intersectsSphere(kure); }; trafik = new TrafikAraclari(t, f, cevre); direkler = new IsikDirekleri(t, cevre, f); s.add(direkler.grup); };
  const d = AYARLAR[ilk].doku, yedek = Promise.allSettled([dene(() => isik.yukle(`${kok}varlik/`, d), sinyal), Promise.all([model(`${kok}varlik/model/agac-${d}.glb`, sinyal), model(`${kok}varlik/model/agac-${d === "yuksek" ? "dusuk" : "uzak"}.glb`, sinyal)]).then(([a, b]) => { if (!kapali) cevre.esya.agacKur(a.scene, b.scene, r); }), m.hazir, Insanlar.yukle(kok, d, sinyal, cevre.ag, cevre.yukseklik, arac.konum).then((y) => { if (kapali) y.kapat(); else { insanlar = y; s.add(y.grup); } }), dene(() => json<TrafikAgi>(`${kok}harita/trafik.json`, sinyal), sinyal).then((ag) => trafikKur(ag)), TasitModelleri.yukle(kok, d, sinyal).then((g) => { if (!kapali) { cizer = new TasitCizer(g); s.add(cizer.grup); tasitlariCiz(0); } else g.kapat(); })]);
  cevre.guncelle(k, AYARLAR[ilk].yakin, true); bildir({ yukleme: 0.8 });
  await Promise.race([yedek, new Promise((c) => setTimeout(c, 12000))]); if (kapali) return { kapat, girdi };

  /** Yolu henuz yuklenmemis araci bekletir: bosluga dusmez. */
  const fizikAdimi = (g: Girdi) => {
    const h = arac.hizVektoru(gecici), { x, z } = arac.konum, burada = cevre.hazir(x, z), onde = cevre.hazir(x + h.x * 1.2, z + h.z * 1.2);
    if (!burada) { arac.govde.setLinvel({ x: 0, y: 0, z: 0 }, true); arac.govde.setAngvel({ x: 0, y: 0, z: 0 }, true); return; }
    if (!onde) arac.govde.setLinvel({ x: h.x * 0.97, y: h.y, z: h.z * 0.97 }, true);
    arac.adim(g, ADIM); if (insanlar) yayaKoru(arac, insanlar.yuruyus.liste, ADIM); trafik?.fizik(arac, ADIM); f.adim();
  }, gecici = new THREE.Vector3();
  /** Trafik oyuncuyu ve asfalttaki yayalari gorur. */
  const trafikAdimi = (dt: number) => {
    if (!trafik) return; const o = aracDurumu(arac), { ag } = cevre, e: Engel = { x: o.x, z: o.z, y: arac.konum.y, yon: o.yon, boy: o.boy, en: o.en, vx: o.hiz[0], vz: o.hiz[1] }; trafik.t.sayi = AYARLAR[secici.basamak].trafik;
    if (insanlar && !insanlar.yuruyus.isikli) { const y = insanlar.yuruyus, t = trafik.t, yer = new Map<object, number>(); y.isikli = true; y.isik = (g) => { let i = yer.get(g); if (i === undefined) yer.set(g, (i = t.ag.c.findIndex((c) => Math.hypot(c.p[0] / 100 - g.p[0], c.p[1] / 100 - g.p[1]) < 0.6))); return i < 0 ? undefined : t.yayaIsigi(i); }; }
    trafik.adim(dt, arac.konum, [e], insanlar?.yuruyus.liste.map((y) => ({ x: y.x, z: y.z, yolda: ag.asfaltta(y.x, y.z), bekliyor: y.bekliyor })) ?? []);
  };
  let disKamera = false, once = performance.now(), sayac = 0, kareler = 0, sure = 0, sonHiz = "";
  const adim = (t: number) => {
    const ms = t - once; once = t; const dt = Math.min(0.1, ms / 1000), y = secici.kare(ms); if (y) uygula(y);
    if (!disKamera) { const g = girdi.oku(); saat.ilerle(dt, () => { fizikAdimi(g); }); if (arac.konum.y < -12 || (arac.yukari.y < 0.3 && arac.hizKmh < 2)) duzelt(); takip.guncelle(hedef(), dt); }
    trafikAdimi(dt); direkler?.guncelle(k.position); insanlar?.guncelle(dt, [aracDurumu(arac), ...(trafik?.durumlar(arac.konum) ?? [])], arac.konum, k, AYARLAR[secici.basamak].yaya); tasitlariCiz(saat.oran); const hz = `${Math.round(arac.hizKmh)} ${arac.vites}`; if (hz !== sonHiz && sayac % 4 === 0) { sonHiz = hz; bildir({ hiz: arac.hizKmh, vites: arac.vites }); }
    { const q = disKamera ? k.position : arac.konum; cevre.akit(q.x, q.z); } if (sayac++ % 6 === 0) cevre.guncelle(k, AYARLAR[secici.basamak].yakin);
    r.info.reset(); isik.ciz(dt); if (sayac > 5) { kareler++; sure += ms; }
    if (sayac % 30 === 1) { bildir({ sokak: cevre.sokakAdi(arac.konum.x, arac.konum.z), ...(hata && { bilgi: `${sure ? Math.round((kareler * 1000) / sure) : "–"} kare/sn • ${secici.basamak} • ${r.info.render.calls} çağrı • ${Math.round(r.info.render.triangles / 1000)} bin üçgen` }) }); kareler = sure = 0; }
  };
  r.setAnimationLoop(adim); acikDongu++; kapatilacak.push(() => { r.setAnimationLoop(null); acikDongu--; });
  if (hata) Object.assign(window, { __oyun: { ek, THREE, trafik: () => trafik, trafikAdimi, cizer: () => cizer, dongu: () => acikDongu, k, r, s, cevre, arac, girdi, fizik: f, insanlar: () => insanlar, serbest: (a: boolean) => { disKamera = a; }, ilerlet: (sn: number) => { for (let t = 0; t < sn; t += ADIM) { fizikAdimi(girdi.oku()); cevre.akit(arac.konum.x, arac.konum.z); if (t % (1 / 60) < ADIM) { takip.guncelle(hedef(), 1 / 60); trafikAdimi(1 / 60); insanlar?.guncelle(1 / 60, [aracDurumu(arac), ...(trafik?.durumlar(arac.konum) ?? [])], arac.konum, k, AYARLAR[secici.basamak].yaya); } } tasitlariCiz(1); bildir({ hiz: arac.hizKmh, vites: arac.vites }); }, kare: () => adim(performance.now()), ciz: () => { tasitlariCiz(1); cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true); isik.ciz(0.016); } } });
  bildir({ yukleme: 1 }); return { kapat, girdi };
}
