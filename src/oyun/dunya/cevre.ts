// Haritadan kurulan dunya: zemin, binalar (yakin ve uzak gorunum), sokak esyalari.
import * as THREE from "three";
import { noktalar, type Parca, type Temel } from "../../ortak/bicim";
import { icinde, uzaklik, type Nokta } from "../../ortak/geo";
import { json } from "../yukle";
import { binaCarpisma } from "./bina";
import { BinaKatmani } from "./katman";
import { Esyalar, esyaPlani, type EsyaPlani } from "./esya";
import type { Malzemeler } from "./malzeme";
import { binaPlani, type BinaPlani } from "./plan";
import { doluluk, yayaAgi, type YayaAgi } from "../yaya/yuruyus";
import { yolKur, type AdliParca, type YolSonucu } from "./yol";

/** Ornek bolge ortadadir; cevresindeki parcalar ufku doldurur. */
export const PARCALAR = { u: [-3, 0], v: [-4, -1] }, SINIR = { x: [-748, 248], z: [-998, -2] };
const ara = () => new Promise<void>((r) => setTimeout(r, 0));

/** Serit, haritadaki genislikten degil gercek asfalt kenarindan olculur: bina yaninda yol daralir. */
export function seritYeri(sokaklar: { p: Nokta[] }[], kot: (x: number, z: number) => number, x: number, z: number, yon: number): { x: number; z: number; yon: number } {
  let e = Infinity, r = { x, z, yon };
  for (const s of sokaklar) for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1) continue; const t = Math.max(0.02, Math.min(0.98, ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L))), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z); if (d >= e) continue; e = d; const y = Math.atan2(dx, dz); r = { x: px, z: pz, yon: Math.cos(y - yon) < 0 ? y + Math.PI : y }; }
  const c = -Math.cos(r.yon), n = Math.sin(r.yon), acik = (i: 1 | -1) => { let w = 0; while (w < 6.4 && [-2.2, 0, 2.2].every((b) => kot(r.x + c * (w + 0.1) * i + Math.sin(r.yon) * b, r.z + n * (w + 0.1) * i + Math.cos(r.yon) * b) < 0.115)) w += 0.1; return w; };
  const sag = acik(1), sol = acik(-1), o = sag > 2.5 ? Math.min(3.2, sag / 2) : Math.max((sag - sol) / 2, sag - 1.25); return { x: r.x + c * o, z: r.z + n * o, yon: r.yon };
}

export class Cevre {
  readonly grup = new THREE.Group(); readonly binalar: BinaKatmani; private sokaklar: { ad: string; p: Nokta[] }[] = [];
  private constructor(readonly parcalar: AdliParca[], readonly planlar: BinaPlani[], readonly yol: YolSonucu, readonly esya: Esyalar, readonly esyaPlan: EsyaPlani, readonly binaDuvar: ReturnType<typeof binaCarpisma>, m: Malzemeler, adlar: string[]) {
    this.binalar = new BinaKatmani(planlar, m); this.grup.add(yol.gorsel, esya.grup, this.binalar.grup);
    for (const p of parcalar) for (const y of p.y) if (y.ad !== undefined && y.s <= 5) this.sokaklar.push({ ad: adlar[y.ad], p: noktalar(y.p) });
  }
  static async kur(kok: string, m: Malzemeler, s: AbortSignal, ilerle: (o: number) => void): Promise<Cevre> {
    const temel = await json<Temel>(`${kok}harita/temel.json`, s), adlar: string[] = []; for (let u = PARCALAR.u[0]; u <= PARCALAR.u[1]; u++) for (let v = PARCALAR.v[0]; v <= PARCALAR.v[1]; v++) if (temel.parcalar.includes(`${u}_${v}`)) adlar.push(`${u}_${v}`);
    let n = 0; const ps = await Promise.all(adlar.map(async (ad): Promise<AdliParca> => { const p = await json<Parca>(`${kok}harita/${ad}.json`, s); ilerle((++n / adlar.length) * 0.5); return { ad, ...p }; }));
    await ara(); const yol = yolKur(ps, m, temel.adlar); ilerle(0.65); await ara(); s.throwIfAborted();
    const planlar = binaPlani(ps.flatMap((p) => p.b), yol.yukseklik); ilerle(0.75); await ara(); s.throwIfAborted();
    const iz = new Map<string, Nokta[][]>(); for (const p of planlar) for (let u = Math.floor((p.orta[0] - 40) / 20); u <= Math.floor((p.orta[0] + 40) / 20); u++) for (let v = Math.floor((p.orta[1] - 40) / 20); v <= Math.floor((p.orta[1] + 40) / 20); v++) { if (p.ust.every((q) => q[0] < u * 20 || q[0] > u * 20 + 20) && p.ust.every((q) => q[1] < v * 20 || q[1] > v * 20 + 20) && !icinde([u * 20 + 10, v * 20 + 10], p.ust)) continue; const k = `${u},${v}`, l = iz.get(k); if (l) l.push(p.ust); else iz.set(k, [p.ust]); }
    const icerde = (q: Nokta) => (iz.get(`${Math.floor(q[0] / 20)},${Math.floor(q[1] / 20)}`) ?? []).some((h) => icinde(q, h)), ep = esyaPlani(ps, planlar, yol.yukseklik, icerde), es = new Esyalar(ep, m, yol.yukseklik); ilerle(0.85); await ara(); s.throwIfAborted();
    const c = new Cevre(ps, planlar, yol, es, ep, binaCarpisma(planlar), m, temel.adlar); ilerle(1); return c;
  }
  /** Yakin binalarin ayrintisini kurar ve acar; hepsi: tek cagrida eksik kalmasin. */
  guncelle(k: THREE.PerspectiveCamera, yakin: number, hepsi = false) { this.binalar.guncelle(k, yakin, hepsi); // Uzaktaki yol cizgisi ve yama gozle secilmez
    for (const o of this.yol.gorsel.children) if (!o.userData.zemin) { const b = (o as THREE.Mesh).geometry?.boundingSphere; if (b) o.visible = b.center.distanceTo(k.position) - b.radius < yakin * 3; }
    this.esya.guncelle(k.position, yakin); }
  private birak(g: THREE.Object3D) { g.traverse((o) => { const n = o as THREE.InstancedMesh; if (n.isInstancedMesh) n.dispose(); else if ((n as THREE.Mesh).isMesh) (n as THREE.Mesh).geometry.dispose(); }); g.removeFromParent(); }
  sokakAdi(x: number, z: number): string {
    let e = 14, ad = ""; for (const s of this.sokaklar) for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i]; if (Math.min(a[0], b[0]) - 14 > x || Math.max(a[0], b[0]) + 14 < x || Math.min(a[1], b[1]) - 14 > z || Math.max(a[1], b[1]) + 14 < z) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = uzaklik([a[0] + dx * t, a[1] + dz * t], [x, z]); if (d < e) { e = d; ad = s.ad; } }
    return ad;
  }
  /** En yakin sokakta sag serit: yer ve yon (yone en yakin gidis). */
  seritYeri(x: number, z: number, yon: number) { return seritYeri(this.sokaklar, this.yol.yukseklik, x, z, yon); }
  /** Yuruyus agi; ilk istekte kurulur. */
  yayaAgi(): YayaAgi { return (this.ag ??= yayaAgi(this.parcalar, { asfaltta: this.yol.asfaltta, dolu: doluluk(this.planlar, this.esyaPlan.engeller) })); }
  private ag?: YayaAgi;
  kapat() { this.esya.kapat(); this.binalar.kapat(); this.birak(this.grup); }
}
