// Yayalarin yuruyusu: hedef secme, gecit, gruplar, aractan kacis. Goruntuden bagimsiz, iki boyutlu.
import type { Nokta } from "../../ortak/geo";
import { ayniKat, egimHizi, type AracDurumu, type Gecit, type Ugrak, type Yaya, type YayaAgi, type YayaTuru } from "./ag";
import { itme } from "./carpma";

export * from "./ag";
export * from "./carpma";

const aci = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  ARA = 0.56,
  UZAK = 95,
  KACIS = 3.1,
  /** Arac cok yakinken sicrayip cekilme hizi. */ SICRAMA = 4.6;
export class Yayalar {
  readonly liste: Yaya[] = [];
  private tohum: number;
  private gecitUcu = new Map<number, Gecit>();
  private dolu: number[] = [];
  private ugrakta = new Map<number, Ugrak[]>();
  isikli = false;
  /** Gecidin yaya isigi; isiksizsa undefined. */ isik: (g: Gecit) => boolean | undefined = () => undefined;
  constructor(
    readonly ag: YayaAgi,
    sayi: number,
    turler: YayaTuru[],
    merkez: { x: number; z: number },
    tohum = 1,
    /** Birlikte yuruyenler: lider ve onu izleyen. */ esler: [number, number][] = [],
  ) {
    this.tohum = tohum;
    this.yenile();
    for (let i = 0; i < sayi; i++) {
      const tur = turler[i % turler.length],
        r = this.r(),
        y: Yaya = {
          x: 0,
          z: 0,
          yon: 0,
          hiz: 0,
          dogal: tur === "yasli" ? 0.83 + r * 0.14 : tur === "cocuk" ? 1.12 + r * 0.16 : 1.13 + r * 0.27,
          tur,
          hal: "yuru",
          faz: (i * 0.618 + this.r() * 0.01) % 1,
          gercek: 0,
          son: -1,
          hedef: 0,
          yan: 0,
          sure: 0,
          takili: 0,
          yanYon: 0,
          yanSure: 0,
          yanYol: false,
          yanDon: 0,
        };
      this.liste.push(y);
      this.yerlestir(y, merkez, 8, 62);
    }
    for (const [a, b] of esler) {
      const l = this.liste[a],
        y = this.liste[b];
      if (!l || !y) continue;
      l.es = b;
      y.lider = a;
      l.dogal = y.dogal = Math.min(l.dogal, y.dogal);
      // Kapi icinde kurulan artik ikilidir, kapiya ugramaz: disarida bir yere alinir
      if (l.ugrak) this.yerlestir(l, merkez, 8, 62);
      if (!this.yanina(y, l) && y.ugrak) this.yerlestir(y, merkez, 8, 62);
      this.ugrakBirak(y);
    }
  }
  /** Ag degisti: yuklenen ve silinen parcalar. Yolu silinen yaya yeniden yerlestirilir. */
  yenile() {
    const { ag } = this;
    this.gecitUcu.clear();
    for (const g of ag.gecit) {
      this.gecitUcu.set(g.uc[0], g);
      this.gecitUcu.set(g.uc[1], g);
    }
    this.ugrakta.clear();
    for (const u of ag.ugrak ?? []) this.ugrakta.set(u.n, [...(this.ugrakta.get(u.n) ?? []), u]);
    this.dolu = Object.keys(ag.dugum)
      .map(Number)
      .filter((i) => ag.dugum[i].k.length && !this.gecitUcu.has(i));
    for (const y of this.liste)
      if (!ag.dugum[y.hedef] || (y.son >= 0 && !ag.dugum[y.son]) || (y.ugrak && !ag.dugum[y.ugrak.n])) {
        this.ugrakBirak(y);
        y.x = 1e6;
        y.son = -1;
        y.hedef = this.dolu[0] ?? 0;
      }
  }
  private r() {
    this.tohum = (this.tohum * 1664525 + 1013904223) >>> 0;
    return this.tohum / 4294967296;
  }
  /** Cevredeki dukkan ve apartman kapisi yogunlugu, 0..1: carsida kalabalik, sanayide tenha. */
  canlilik(m: { x: number; z: number }) {
    let n = 0;
    for (const u of this.ag.ugrak ?? []) if (Math.hypot(u.x - m.x, u.z - m.z) < 80) n++;
    return Math.min(1, n / 16);
  }
  private ugrakBirak(y: Yaya) {
    y.ugrak = y.asama = undefined;
    y.iceride = false;
  }
  /** Izleyen, liderinin yanina ya da arkasina konur. */
  private yanina(y: Yaya, l: Yaya) {
    const s = Math.sin(l.yon),
      c = Math.cos(l.yon);
    for (const [yan, geri] of [
      [0.72, 0],
      [-0.72, 0],
      [0, 0.95],
      [0, 1.6],
    ]) {
      const x = l.x + c * yan - s * geri,
        z = l.z - s * yan - c * geri;
      if (
        this.ag.asfaltta(x, z) ||
        this.ag.dolu(x, z, 0.25) ||
        this.liste.some((o) => o !== y && Math.hypot(o.x - x, o.z - z) < ARA)
      )
        continue;
      Object.assign(y, { x, z, yon: l.yon, son: l.son, hedef: l.hedef, hiz: l.hiz, hal: "yuru", takili: 0 });
      return true;
    }
    return false;
  }
  private yerlestir(y: Yaya, m: { x: number; z: number }, az: number, cok: number) {
    this.ugrakBirak(y);
    const kapilar =
      y.es === undefined && y.lider === undefined
        ? (this.ag.ugrak ?? []).filter((u) => {
            const r = Math.hypot(u.x - m.x, u.z - m.z);
            return u.tur === "kapi" && r >= Math.min(az, 14) && r <= cok && !this.liste.some((o) => o.ugrak === u);
          })
        : [];
    // Kapidan cikan yaya yakinda da belirebilir: iceriden gelir
    if (kapilar.length && this.r() < 0.4) {
      const u = kapilar[Math.floor(this.r() * kapilar.length)];
      Object.assign(y, { ugrak: u, asama: 2, sure: 0.5 + this.r() * 9, son: -1, hedef: u.n, hiz: 0, hal: "yuru", takili: 0 });
      this.iceriAl(y, u);
      return;
    }
    const aday = this.dolu.filter((i) => {
      const d = this.ag.dugum[i],
        u = Math.hypot(d.x - m.x, d.z - m.z);
      return u >= az && u <= cok;
    });
    if (!aday.length) return;
    // Ucte biri bir gecide dogru yola cikar: karsiya gecenler seyrek kalmasin
    if (this.r() < 0.34) {
      const uc = [...this.gecitUcu.keys()].filter((i) => {
        const d = this.ag.dugum[i],
          u = Math.hypot(d.x - m.x, d.z - m.z);
        return u >= az && u <= cok;
      });
      if (uc.length) {
        const h = uc[Math.floor(this.r() * uc.length)],
          g = this.gecitUcu.get(h)!;
        let son = h,
          i = this.ag.dugum[h].k.filter((k) => !g.uc.includes(k))[0];
        for (let n = Math.floor(this.r() * 9); n > 0; n--) {
          const s = this.ag.dugum[i].k.filter((k) => k !== son && !this.gecitUcu.has(k))[0];
          if (s === undefined) break;
          son = i;
          i = s;
        }
        const d = this.ag.dugum[i],
          q = this.ag.dugum[son];
        if (!this.liste.some((o) => o !== y && Math.hypot(o.x - d.x, o.z - d.z) < 1.4)) {
          Object.assign(y, {
            x: d.x,
            z: d.z,
            son: i,
            hedef: son,
            yan: (this.r() - 0.5) * 0.5,
            yon: Math.atan2(q.x - d.x, q.z - d.z),
            hiz: y.dogal,
            hal: "yuru",
            takili: 0,
          });
          return;
        }
      }
    }
    for (let k = 0; k < 40; k++) {
      const i = aday[Math.floor(this.r() * aday.length)],
        d = this.ag.dugum[i];
      if (this.liste.some((o) => o !== y && Math.hypot(o.x - d.x, o.z - d.z) < 1.4)) continue;
      y.x = d.x;
      y.z = d.z;
      y.son = i;
      y.hedef = d.k[Math.floor(this.r() * d.k.length)];
      y.yan = (this.r() - 0.5) * 0.5;
      const h = this.ag.dugum[y.hedef];
      y.yon = Math.atan2(h.x - d.x, h.z - d.z);
      y.hiz = y.dogal;
      y.hal = "yuru";
      y.takili = 0;
      return;
    }
  }
  private iceriAl(y: Yaya, u: Ugrak) {
    const L = Math.hypot(u.ix - u.x, u.iz - u.z) || 1;
    y.iceride = true;
    y.gercek = 0;
    y.x = u.ix + ((u.ix - u.x) / L) * 3;
    y.z = u.iz + ((u.iz - u.z) / L) * 3;
    y.yon = Math.atan2(u.x - u.ix, u.z - u.iz);
  }
  /** Kapiya ya da duraga ugrayan yaya: onune gelir, girer (ya da bekler), cikar, yola doner. */
  private ugrakAdimi(y: Yaya, u: Ugrak, dt: number, araclar: AracDurumu[]) {
    const kapi = u.tur === "kapi";
    y.bekliyor = false;
    if (y.asama === 2) {
      y.sure -= dt;
      y.gercek = 0;
      if (!kapi) {
        const f = aci(u.yon - y.yon);
        y.yon = aci(y.yon + Math.max(-2.4 * dt, Math.min(2.4 * dt, f)));
        if (araclar.some((a) => itme(a, y.x, y.z, 0.9) && Math.hypot(...a.hiz) > 1.5)) y.sure = 0;
      }
      if (y.sure > 0) return;
      // Esikte biri varsa bekler
      if (kapi && this.liste.some((o) => o !== y && Math.hypot(o.x - u.x, o.z - u.z) < 0.9)) return;
      y.asama = 3;
      if (kapi) {
        y.iceride = false;
        y.x = u.ix;
        y.z = u.iz;
      }
      return;
    }
    const d = this.ag.dugum[u.n],
      [hx, hz] = y.asama === 1 ? [u.ix, u.iz] : y.asama === 4 ? [d.x, d.z] : [u.x, u.z],
      m = Math.hypot(hx - y.x, hz - y.z),
      // Kapidan gecerken durulmaz
      esikte = kapi && (y.asama === 1 || y.asama === 3),
      tehlike = !esikte && araclar.some((a) => Math.hypot(...a.hiz) > 1.5 && Math.hypot(a.x - y.x, a.z - y.z) < 9);
    if (tehlike || y.takili > 4) {
      this.ugrakBirak(y);
      y.takili = 0;
      this.don(y);
      return;
    }
    if (m < 0.16 || (y.asama === 4 && m < 0.5)) {
      if (y.asama === 4) {
        y.son = -1;
        y.hedef = u.n;
        this.ugrakBirak(y);
        this.sonraki(y, false);
        return;
      }
      y.asama = (y.asama! + 1) as Yaya["asama"];
      if (y.asama === 2) {
        y.hiz = 0;
        y.sure = kapi ? 6 + this.r() * 22 : 18 + this.r() * 45;
        if (kapi) this.iceriAl(y, u);
      }
      return;
    }
    const f = aci(Math.atan2(hx - y.x, hz - y.z) - y.yon);
    y.yon = aci(y.yon + Math.max(-4.2 * dt, Math.min(4.2 * dt, f)));
    const v = Math.abs(f) > 0.8 ? 0.2 : Math.min(y.dogal * 0.85, 0.35 + m * 1.4);
    y.hiz += Math.max(-4 * dt, Math.min(1.8 * dt, v - y.hiz));
    // Son santimlerde dogrudan hedefe: donerken cevresinde dolanmaz
    const yon = m < 0.6 ? Math.atan2(hx - y.x, hz - y.z) : y.yon,
      a = Math.min(m, y.hiz * dt),
      x = y.x + Math.sin(yon) * a,
      z = y.z + Math.cos(yon) * a,
      kapali =
        this.liste.some((o) => {
          const r = Math.hypot(o.x - x, o.z - z);
          return o !== y && r < ARA && r < Math.hypot(o.x - y.x, o.z - y.z);
        }) ||
        (!esikte && araclar.some((k) => itme(k, x, z, 0.3)));
    if (kapali && !esikte) {
      y.takili += dt;
      y.gercek = 0;
      y.hiz *= 0.7;
      return;
    }
    y.takili = Math.max(0, y.takili - dt * 0.5);
    y.gercek = a / dt;
    y.x = x;
    y.z = z;
  }
  /** Uyuyan yaya haritadan cikar; uyaninca adim() onu goz onunden uzaga yerlestirir. */
  uyut(i: number, a: boolean) {
    const y = this.liste[i];
    if (!!y.uyku === a) return;
    y.uyku = a;
    y.x = 1e6;
    y.z = 0;
    y.gercek = 0;
    y.bekliyor = false;
    this.ugrakBirak(y);
  }
  /** Sinama icin: yayayi gecidin uzerine koyar; o 0 bir yaka, 1 karsi yaka. */
  gecide(i: number, g: number, o: number) {
    const y = this.liste[i],
      q = this.ag.gecit[g],
      [a, b] = q.uc.map((k) => this.ag.dugum[k]);
    y.x = a.x + (b.x - a.x) * o;
    y.z = a.z + (b.z - a.z) * o;
    y.yon = Math.atan2(b.x - a.x, b.z - a.z);
    y.son = o < 0 ? a.k.find((k) => k !== q.uc[1])! : q.uc[0];
    y.hedef = o < 0 ? q.uc[0] : q.uc[1];
    y.hal = "yuru";
    y.hiz = y.dogal;
    y.yan = 0;
  }
  private sonraki(y: Yaya, ugrar = true) {
    if (ugrar && y.tur !== "cocuk" && y.lider === undefined && (y.es === undefined || this.liste[y.es].uyku))
      for (const u of this.ugrakta.get(y.hedef) ?? []) {
        if (this.liste.some((o) => o.ugrak === u) || this.r() > (u.tur === "durak" ? 0.35 : 0.11)) continue;
        y.ugrak = u;
        y.asama = 0;
        y.takili = 0;
        return;
      }
    const d = this.ag.dugum[y.hedef],
      g = this.gecitUcu.get(y.hedef),
      l = d.k.filter((k) => k !== y.son);
    if (!l.length) {
      const t = y.son;
      y.son = y.hedef;
      y.hedef = t;
      return;
    }
    const kars = g && g.uc[g.uc[0] === y.hedef ? 1 : 0],
      a = l.map((k) => {
        const q = this.ag.dugum[k];
        return (
          (k === kars ? (y.tur === "cocuk" ? 0.5 : 2.2) : this.gecitUcu.has(k) ? 0.9 : 0.12) +
          Math.max(0, Math.cos(aci(Math.atan2(q.x - d.x, q.z - d.z) - y.yon))) ** 2
        );
      });
    let t = this.r() * a.reduce((p, q) => p + q, 0),
      i = 0;
    while (i < l.length - 1 && (t -= a[i]) > 0) i++;
    y.son = y.hedef;
    y.hedef = l[i];
    if (this.r() < 0.012 && l[i] !== kars) {
      y.hal = "dur";
      y.sure = 5 + this.r() * 9;
    }
  }
  private gecitte(y: Yaya) {
    const g = this.gecitUcu.get(y.hedef);
    return g && g === this.gecitUcu.get(y.son) && (g.uc[0] === y.hedef ? g.uc[1] : g.uc[0]) === y.son ? g : undefined;
  }
  /** Gozden cikan yaya yeniden yerlestirilir; esi de uzaktaysa birlikte. */
  private uzaktan(y: Yaya, m: { x: number; z: number }) {
    const u = (o: Yaya) => Math.hypot(o.x - m.x, o.z - m.z),
      l = y.lider === undefined ? undefined : this.liste[y.lider];
    if (l && !l.uyku && l.hal === "yuru" && u(l) > 48 && u(l) <= UZAK && this.yanina(y, l)) return;
    this.yerlestir(y, m, 48, 88);
    const e = y.es === undefined ? undefined : this.liste[y.es];
    if (e && !e.uyku && e.hal === "yuru" && u(e) > 80) this.yanina(e, y);
  }
  adim(dt: number, hepsi: AracDurumu[], merkez?: { x: number; z: number }) {
    const { ag } = this;
    if (!this.dolu.length) return;
    for (const y of this.liste) {
      if (y.uyku || y.hal === "dustu") continue;
      const araclar = hepsi.filter((a) => ayniKat(a.y, y.y));
      if (merkez && Math.hypot(y.x - merkez.x, y.z - merkez.z) > UZAK) this.uzaktan(y, merkez);
      if (y.ugrak) {
        this.ugrakAdimi(y, y.ugrak, dt, araclar);
        continue;
      }
      const l = y.lider === undefined ? undefined : this.liste[y.lider],
        lu = l ? Math.hypot(l.x - y.x, l.z - y.z) : 0;
      // Liderinden ayri bir gecitte kaldiysa once karsiya gecer
      const ayri = l && this.gecitte(y) && !(l.son === y.son && l.hedef === y.hedef),
        birlikte = !!l && !l.uyku && l.hal !== "dustu" && l.hal !== "kac" && y.hal !== "kac" && lu < 14;
      if (birlikte && !ayri) [y.son, y.hedef] = [l.son, l.hedef];
      const h = ag.dugum[y.hedef],
        s = ag.dugum[y.son] ?? h,
        L = Math.hypot(h.x - s.x, h.z - s.z) || 1,
        karsi = this.gecitte(y),
        yolda = ag.asfaltta(y.x, y.z),
        yan = karsi ? y.yan * 2 : y.yan;
      let hx = h.x - ((h.z - s.z) / L) * yan,
        hz = h.z + ((h.x - s.x) / L) * yan,
        hedefHiz = y.dogal;
      if (birlikte && !ayri) {
        // Yaninda yer varsa yan yana, darda arkasindan
        const s = Math.sin(l.yon),
          c = Math.cos(l.yon),
          yer = (o: number): Nokta => [l.x + c * o + s * 0.5, l.z - s * o + c * 0.5],
          yanda = (y.yan < 0 ? [-0.72, 0.72] : [0.72, -0.72]).find((o) => {
            const q = yer(o);
            return !ag.dolu(q[0], q[1], 0.3) && (yolda || !ag.asfaltta(q[0], q[1]));
          }),
          geri = (l.x - y.x) * s + (l.z - y.z) * c - (yanda === undefined ? 1 : 0);
        if (yanda !== undefined) y.yan = Math.sign(yanda) * Math.max(0.05, Math.abs(y.yan));
        [hx, hz] = yanda === undefined ? [l.x, l.z] : yer(yanda);
        // Lider durunca yaninda durur; geride kalinca adimini acar
        hedefHiz = Math.max(0, Math.min(y.dogal * 1.45, l.hiz + geri * 1.1));
        if (l.hiz < 0.1 && lu < 1.1) hedefHiz = 0;
      } else if (Math.hypot(hx - y.x, hz - y.z) < 0.55 && y.hal === "yuru" && birlikte) [y.son, y.hedef] = [l.son, l.hedef];
      else if (Math.hypot(hx - y.x, hz - y.z) < 0.55 && y.hal === "yuru") {
        this.sonraki(y);
        if (y.ugrak) continue;
        const q = ag.dugum[y.hedef];
        hx = q.x;
        hz = q.z;
      }
      if (y.hal === "dur") {
        y.sure -= dt;
        hedefHiz = 0;
        if (y.sure <= 0) y.hal = "yuru";
      }
      const e = y.es === undefined ? undefined : this.liste[y.es];
      if (e && !e.uyku && !yolda && e.hal !== "dustu") {
        // Geride kalani bekler
        const u = Math.hypot(e.x - y.x, e.z - y.z);
        if (u > 2.6 && u < 14) hedefHiz = Math.min(hedefHiz, y.dogal * 0.4);
      }
      // Gecide inmeden gelen araca bakar
      const g = this.gecitte(y);
      y.bekliyor = !!g && !yolda;
      if (y.hal !== "kac") {
        if (g && !yolda) {
          const gelen =
            this.isik(g) === false ||
            araclar.some((a) => {
              if (a.esya) return false;
              const v = Math.hypot(...a.hiz);
              if (v < 0.8) return Math.hypot(a.x - g.p[0], a.z - g.p[1]) < 3.4;
              const u = ((g.p[0] - a.x) * a.hiz[0] + (g.p[1] - a.z) * a.hiz[1]) / v;
              return (
                u > -2 && u < v * 5.5 + 3 && Math.abs((g.p[0] - a.x) * a.hiz[1] - (g.p[1] - a.z) * a.hiz[0]) / v < g.g / 2 + 2
              );
            });
          if (gelen) {
            y.hal = "bekle";
            hedefHiz = 0;
          } else if (y.hal === "bekle") y.hal = "yuru";
        } else if (y.hal === "bekle") y.hal = "yuru";
      }
      // Engelin cevresinden dolasirken kenari boyunca bakar
      const [Hx, Hz] = [hx, hz];
      if (y.yanSure > 1.7) {
        hx = y.x + Math.sin(y.yanDon) * 2;
        hz = y.z + Math.cos(y.yanDon) * 2;
      }
      // Uzerine gelen arac
      let tehlike = false,
        kala = 9;
      for (const a of araclar) {
        const v = Math.hypot(...a.hiz);
        if (v < 1.5) continue;
        const c = a.hiz[0] / v,
          n = a.hiz[1] / v,
          dx = y.x - a.x,
          dz = y.z - a.z,
          u = dx * c + dz * n,
          w = dx * n - dz * c;
        if (u < -a.boy / 2 || u > v * 2.05 + a.boy / 2 + 0.6 || Math.abs(w) > a.en / 2 + 0.65) continue;
        tehlike = true;
        kala = Math.max(0, u - a.boy / 2) / v;
        const t = Math.sign(w) || 1,
          yol = [t, -t].flatMap((q) => [0, 0.7, -0.7].map((b) => Math.atan2(n * q, -c * q) + b));
        // Kac adim bos: once kaldirimda 1,8 m; yoksa en cok yer olan yan, gerekirse yola
        const bos = (q: number, yolaDa: boolean) => {
          let k = 0;
          for (; k < 3; k++) {
            const x = y.x + Math.sin(q) * (k + 1) * 0.6,
              z = y.z + Math.cos(q) * (k + 1) * 0.6;
            if (ag.dolu(x, z, 0.3) || (!yolaDa && ag.asfaltta(x, z))) break;
          }
          return k;
        };
        const e = yol.find((q) => bos(q, yolda) === 3) ?? yol.reduce((i, q) => (bos(q, true) > bos(i, true) ? q : i), yol[0]);
        hx = y.x + Math.sin(e) * 3;
        hz = y.z + Math.cos(e) * 3;
        break;
      }
      if (tehlike) {
        y.hal = "kac";
        y.sure = 0.7;
        hedefHiz = kala < 1.1 ? SICRAMA : KACIS;
      } else if (y.hal === "kac") {
        y.sure -= dt;
        if (y.sure <= 0) {
          y.hal = "yuru";
          this.don(y);
        }
        hx = y.x + Math.sin(y.yon) * 3;
        hz = y.z + Math.cos(y.yon) * 3;
        hedefHiz = yolda ? KACIS : y.dogal;
        if (yolda) y.sure = 0.3;
        if (
          ag.dolu(y.x + Math.sin(y.yon) * 0.7, y.z + Math.cos(y.yon) * 0.7, 0.3) ||
          (!yolda && ag.asfaltta(y.x + Math.sin(y.yon) * 0.7, y.z + Math.cos(y.yon) * 0.7))
        ) {
          y.hal = "yuru";
          this.don(y);
        }
      }
      // Karsilasan sagdan gecer
      let ix = hx - y.x,
        iz = hz - y.z;
      const il = Math.hypot(ix, iz) || 1;
      ix /= il;
      iz /= il;
      const ox = ix,
        oz = iz;
      if (hedefHiz > 0)
        for (const o of this.liste) {
          if (o === y || (birlikte && o === l) || (e && o === e)) continue;
          const dx = y.x - o.x,
            dz = y.z - o.z,
            u = Math.hypot(dx, dz);
          if (u > 2.4 || u < 1e-3) continue;
          const on = -(dx * ox + dz * oz) / u;
          if (on < 0.1) continue;
          const w = ((2.4 - u) / 1.6) * on;
          ix += (dx / u) * w * 0.35 - oz * w * 0.8;
          iz += (dz / u) * w * 0.35 + ox * w * 0.8;
          if (y.hal !== "kac" && o.hal !== "kac" && Math.cos(o.yon - y.yon) > 0.6 && u < 1.2)
            hedefHiz = Math.min(hedefHiz, Math.max(0.35, o.hiz * 0.95));
        }
      const f = aci(Math.atan2(ix, iz) - y.yon),
        don = (y.hal === "kac" ? 11 : 3.4) * dt;
      if (hedefHiz > 0) y.yon = aci(y.yon + Math.max(-don, Math.min(don, f)));
      if (Math.abs(f) > 1.1 && y.hal !== "kac") hedefHiz = Math.min(hedefHiz, 0.35);
      if (hedefHiz > 0 && y.hal !== "kac" && ag.egim) {
        const [ex, ez] = ag.egim(y.x, y.z);
        hedefHiz *= egimHizi(ex * Math.sin(y.yon) + ez * Math.cos(y.yon));
      }
      y.yanSure -= dt;
      y.hiz += Math.max(-4 * dt, Math.min((y.hal === "kac" ? 14 : 1.8) * dt, hedefHiz - y.hiz));
      if (hedefHiz === 0 && y.hiz < 0.05) y.hiz = 0;
      let nx = y.x + Math.sin(y.yon) * y.hiz * dt,
        nz = y.z + Math.cos(y.yon) * y.hiz * dt;
      const kac = y.hal === "kac";
      const olmaz = (x: number, z: number) =>
        ag.dolu(x, z, 0.16) ||
        (!kac && !yolda && !g && !(y.yanYol && y.yanSure > 0) && ag.asfaltta(x, z)) ||
        this.liste.some((o) => {
          if (o === y) return false;
          const u = Math.hypot(o.x - x, o.z - z);
          return u < ARA && u < Math.hypot(o.x - y.x, o.z - y.z);
        });
      for (const a of araclar) {
        const t = itme(a, nx, nz, 0.32);
        if (t) {
          const m = Math.min(1, (KACIS * 1.5 * dt) / (Math.hypot(...t) || 1));
          nx += t[0] * m;
          nz += t[1] * m;
          // Duran engelin dibinde kalmaz, kenari boyunca dolasir
          if (hedefHiz > 0 && Math.hypot(...a.hiz) < 0.3 && (Hx - y.x) * t[0] + (Hz - y.z) * t[1] < 0) {
            const T = Math.hypot(...t) || 1,
              k: Nokta = [t[1] / T, -t[0] / T],
              [bx, bz] = [y.x + t[0] * m, y.z + t[1] * m],
              ilerle = (q: number, u: number): Nokta => [bx + k[0] * q * u, bz + k[1] * q * u];
            if (y.yanSure <= 0) {
              // Kosesine yakin yandan; o yan kapaliysa otekinden, ikisi de kapaliysa yola inerek
              const w = (y.x - a.x) * k[0] + (y.z - a.z) * k[1],
                yakin = Math.sign(w) || 1,
                U = Math.abs(k[0] * Math.sin(a.yon) + k[1] * Math.cos(a.yon)) > 0.7 ? a.boy / 2 : a.en / 2,
                derin = a.boy + a.en - 2 * U + 0.4,
                acik = (q: number) => {
                  // Once kose, sonra engelin yani
                  const son = U + 0.45 - w * q,
                    kose = ilerle(q, son);
                  for (let u = 0.25; u < son; u += 0.25) if (olmaz(...ilerle(q, u))) return false;
                  for (let u = 0; u < derin; u += 0.25)
                    if (olmaz(kose[0] - (t[0] / T) * u, kose[1] - (t[1] / T) * u)) return false;
                  return true;
                },
                sec = () => [yakin, -yakin].find(acik);
              y.yanYol = false;
              let q = sec();
              if (!q && a.esya) {
                y.yanYol = true;
                y.yanSure = 2;
                q = sec();
              }
              // Gecit yok: geldigi yere doner
              if (!q && y.son >= 0 && !yolda) [y.son, y.hedef] = [y.hedef, y.son];
              y.yanYon = q ?? yakin;
            }
            y.yanSure = 2;
            // Varacagi yer engelin altinda kaldiysa sonrakine gider
            if (itme(a, Hx, Hz, 0.5)) this.sonraki(y);
            y.yanDon = Math.atan2(k[0] * y.yanYon, k[1] * y.yanYon);
            [nx, nz] = ilerle(y.yanYon, Math.max(0.5, y.dogal * 0.8) * dt);
          }
        }
      }
      if (y.hiz > 0 && olmaz(nx, nz)) {
        const yanal = [0.9, -0.9, 1.5, -1.5]
          .map((q) => [y.x + Math.sin(y.yon + q) * y.hiz * dt * 0.6, y.z + Math.cos(y.yon + q) * y.hiz * dt * 0.6])
          .find((q) => !olmaz(q[0], q[1]) && !araclar.some((a) => itme(a, q[0], q[1], 0.25)));
        if (yanal) [nx, nz] = yanal;
        else {
          nx = y.x;
          nz = y.z;
          y.hiz *= 0.6;
        }
        y.takili += dt;
        if (y.takili > 1.6) {
          y.takili = 0;
          const t = y.son;
          if (t >= 0 && !yolda) {
            y.son = y.hedef;
            y.hedef = t;
          } else if (!yolda) this.don(y, y.hedef);
        }
      } else y.takili = Math.max(0, y.takili - dt * 0.5);
      y.gercek = Math.hypot(nx - y.x, nz - y.z) / dt;
      y.x = nx;
      y.z = nz;
    }
  }
  /** Dusen yaya kalkti: bulundugu yerden yoluna doner. */
  kaldir(i: number, yon: number) {
    const y = this.liste[i];
    y.hal = "yuru";
    y.yon = yon;
    y.hiz = y.gercek = y.takili = 0;
    this.don(y);
  }
  /** Kacistan sonra en yakin ulasilabilir dugume doner. */
  /** En yakin acik dugume yonelir; `haric` az once onu kapali cikan hedeftir. */
  private don(y: Yaya, haric = -1) {
    // Yakindan uzaga ilk acik yol; aday sayisi sinirli: butun semti yoklamak kareyi 300 ms durduruyordu
    const aday: [u: number, i: number][] = [];
    for (const i of this.dolu) {
      const d = this.ag.dugum[i],
        u = Math.hypot(d.x - y.x, d.z - y.z);
      if (i !== haric && u > 0.6 && u < DON_UZAK) aday.push([u, i]);
    }
    aday.sort((a, b) => a[0] - b[0]);
    const acik = ([u, i]: [number, number]) => {
      const d = this.ag.dugum[i];
      for (let t = 0.4; t < u; t += 0.5) {
        const x = y.x + ((d.x - y.x) * t) / u,
          z = y.z + ((d.z - y.z) * t) / u;
        // Takildiktan sonra duvara da bakilir; yoksa ayni engelin arkasindaki komsu dugum secilir
        if (this.ag.asfaltta(x, z) || (haric >= 0 && this.ag.dolu(x, z, 0.16))) return false;
      }
      return true;
    };
    const no = aday.slice(0, DON_ADAY).find(acik)?.[1] ?? y.hedef;
    y.son = -1;
    y.hedef = no;
  }
}
/** Yolunu yitiren yaya bu uzakliktaki en yakin dugumlere bakar. */
const DON_UZAK = 60,
  DON_ADAY = 24;
