// Butun sesler WebAudio ile uretilir: motor, lastik, ruzgar, korna, carpma, adim ve sokak ugultusu. Ses dosyasi yoktur.
import type { TasitAdi } from "./arac/tasitlar";

export interface MotorSesi {
  /** Bir cevrimdeki (iki tur) ateslemeler. */ silindir: number;
  dizel: number;
  ton: number;
  guc: number;
  korna: [number, number];
}
export const MOTOR_SESI: Record<TasitAdi, MotorSesi> = {
  sedan: { silindir: 4, dizel: 0.25, ton: 1, guc: 0.8, korna: [415, 523] },
  taksi: { silindir: 4, dizel: 0.4, ton: 0.95, guc: 0.8, korna: [440, 554] },
  hatchback: { silindir: 4, dizel: 0.2, ton: 1.12, guc: 0.75, korna: [466, 587] },
  minibus: { silindir: 4, dizel: 0.85, ton: 0.78, guc: 1, korna: [349, 440] },
  kamyonet: { silindir: 4, dizel: 0.9, ton: 0.82, guc: 1, korna: [370, 466] },
  otobus: { silindir: 6, dizel: 1, ton: 0.55, guc: 1.15, korna: [262, 330] },
  motosiklet: { silindir: 1, dizel: 0.1, ton: 1.35, guc: 0.95, korna: [622, 0] },
  ambulans: { silindir: 4, dizel: 0.85, ton: 0.85, guc: 1, korna: [392, 494] },
  deville: { silindir: 8, dizel: 0.12, ton: 0.62, guc: 1.05, korna: [311, 392] },
};
export const SES_DEVRI = [1100, 3200] as const;
/** Atesleme darbelerinden motor dongusu. Bastan sona dikissizdir; `rpm` devrinde kaydedilmis gibidir. */
export function motorDongusu(m: MotorSesi, rpm: number, hz: number, r: () => number = Math.random): Float32Array {
  const cevrim = 120 / rpm,
    n = Math.round(cevrim * 8 * hz),
    o = new Float32Array(n),
    sayi = 8 * m.silindir;
  for (let i = 0; i < sayi; i++) {
    const bas = Math.floor(((i + (m.silindir === 1 ? 0 : (r() - 0.5) * 0.05)) / sayi) * n),
      g = 0.82 + 0.18 * Math.cos((i % m.silindir) * 2.1) + (r() - 0.5) * 0.1,
      sure = Math.min(n, Math.floor(hz * 0.055));
    let dus = 0;
    for (let k = 0; k < sure; k++) {
      const t = k / hz,
        z = Math.exp(-t * 62),
        f = 74 * m.ton;
      dus += (r() * 2 - 1 - dus) * 0.35;
      const v =
        z * (Math.sin(6.283 * f * t) * 0.95 + Math.sin(6.283 * f * 2.02 * t + 0.6) * 0.5 + Math.sin(6.283 * f * 3.9 * t) * 0.22) +
        dus * Math.exp(-t * 150) * (0.25 + m.dizel * 0.75) +
        (k < hz * 0.004 ? m.dizel * 0.35 * Math.sin(6.283 * 1900 * m.ton * t) * Math.exp(-t * 900) : 0);
      o[(bas + k + n) % n] += v * g;
    }
  }
  let ort = 0,
    en = 0;
  for (const v of o) ort += v / n;
  for (let i = 0; i < n; i++) {
    o[i] -= ort;
    en = Math.max(en, Math.abs(o[i]));
  }
  for (let i = 0; i < n; i++) o[i] = Math.tanh((o[i] / (en || 1)) * 1.6) * 0.8;
  return o;
}
/** Basi sonuna yumusak bagli gurultu; renk 0 beyaz, 1 kahverengi. */
export function gurultu(sn: number, hz: number, renk: number, r: () => number = Math.random): Float32Array {
  const n = Math.floor(sn * hz),
    g = Math.floor(hz * 0.2),
    t = new Float32Array(n + g);
  let b = 0;
  for (let i = 0; i < t.length; i++) {
    const w = r() * 2 - 1;
    b = (b + 0.02 * w) / 1.02;
    t[i] = w * (1 - renk) * 0.5 + b * 3.2 * renk;
  }
  const o = t.slice(0, n);
  for (let i = 0; i < g; i++) o[i] = t[i] * (i / g) + t[n + i] * (1 - i / g);
  return o;
}

interface MotorKanali {
  ad: TasitAdi;
  k: AudioBufferSourceNode[];
  g: GainNode[];
  filtre: BiquadFilterNode;
  cikis: GainNode;
}
export interface SesDurumu {
  yagmur: number;
  /** Kaporta duvara ya da araca surtuyor. */ surtme: boolean;
  islak: number;
  ad?: TasitAdi;
  devir: number;
  gaz: number;
  hiz: number;
  kayma: number;
  korna: boolean;
  yuruyus: number;
  konum: { x: number; y: number; z: number };
  bakis: number;
  yakin: { id: number; ad: TasitAdi; x: number; y: number; z: number; v: number }[];
  kalabalik: number;
}
const YAKIN_EN_COK = 4;

export class Ses {
  sessiz = false;
  private c?: AudioContext;
  private ana!: GainNode;
  private motor?: MotorKanali;
  private yol!: GainNode;
  private yolF!: BiquadFilterNode;
  private lastik!: GainNode;
  private lastikF!: BiquadFilterNode;
  private ruzgar!: GainNode;
  private sokak!: GainNode;
  private ugultu!: GainNode;
  private yagmur!: GainNode;
  private su!: GainNode;
  private surt!: GainNode;
  private korna?: { o: OscillatorNode[]; g: GainNode };
  private tampon = new Map<string, AudioBuffer>();
  private yakin = new Map<number, { m: MotorKanali; p: PannerNode }>();
  private adimYolu = 0;
  private kus = 2;
  private kapali = false;
  private gurlt!: AudioBuffer;
  /** Tarayici sesi ancak kullanicinin ilk dokunusunda acar. */
  baslat() {
    if (this.kapali || typeof AudioContext === "undefined") return;
    if (this.c) {
      if (this.c.state === "suspended" && !document.hidden) void this.c.resume();
      return;
    }
    const c = (this.c = new AudioContext()),
      s = c.createDynamicsCompressor();
    this.ana = c.createGain();
    this.ana.gain.value = this.sessiz ? 0 : this.duzey;
    this.ana.connect(s).connect(c.destination);
    this.gurlt = this.yap(gurultu(2, c.sampleRate, 0));
    const kahve = this.yap(gurultu(3.4, c.sampleRate, 1)),
      hat = (b: AudioBuffer, tur: BiquadFilterType, f: number, q: number, hiz = 1): [GainNode, BiquadFilterNode] => {
        const k = c.createBufferSource(),
          z = c.createBiquadFilter(),
          g = c.createGain();
        k.buffer = b;
        k.loop = true;
        k.playbackRate.value = hiz;
        z.type = tur;
        z.frequency.value = f;
        z.Q.value = q;
        g.gain.value = 0;
        k.connect(z).connect(g).connect(this.ana);
        k.start();
        return [g, z];
      };
    [this.yol, this.yolF] = hat(kahve, "lowpass", 300, 0.4);
    [this.lastik, this.lastikF] = hat(this.gurlt, "bandpass", 1150, 5);
    [this.ruzgar] = hat(this.gurlt, "bandpass", 620, 0.5, 0.6);
    [this.ugultu] = hat(kahve, "lowpass", 420, 0.3, 0.8);
    [this.yagmur] = hat(this.gurlt, "highpass", 1900, 0.2, 0.85);
    [this.su] = hat(this.gurlt, "bandpass", 3400, 0.5);
    [this.surt] = hat(this.gurlt, "bandpass", 2300, 2.2, 0.7);
    [this.sokak] = hat(this.gurlt, "bandpass", 820, 0.8, 0.45);
  }
  private yap(d: Float32Array): AudioBuffer {
    const b = this.c!.createBuffer(1, d.length, this.c!.sampleRate);
    b.copyToChannel(d as Float32Array<ArrayBuffer>, 0);
    return b;
  }
  private motorBuffer(ad: TasitAdi, i: number) {
    const k = `${MOTOR_SESI[ad].silindir}${MOTOR_SESI[ad].ton}${i}`;
    let b = this.tampon.get(k);
    if (!b) this.tampon.set(k, (b = this.yap(motorDongusu(MOTOR_SESI[ad], SES_DEVRI[i], this.c!.sampleRate))));
    return b;
  }
  private motorKur(ad: TasitAdi, cikis: AudioNode): MotorKanali {
    const c = this.c!,
      filtre = c.createBiquadFilter(),
      g0 = c.createGain();
    filtre.type = "lowpass";
    filtre.frequency.value = 700;
    g0.gain.value = 0;
    filtre.connect(g0).connect(cikis);
    const l = [0, 1].map((i) => {
      const k = c.createBufferSource(),
        g = c.createGain();
      k.buffer = this.motorBuffer(ad, i);
      k.loop = true;
      g.gain.value = i ? 0 : 1;
      k.connect(g).connect(filtre);
      k.start(0, Math.random() * 0.3);
      return [k, g] as const;
    });
    return { ad, k: l.map((q) => q[0]), g: l.map((q) => q[1]), filtre, cikis: g0 };
  }
  private motorAyarla(m: MotorKanali, devir: number, gaz: number, guc: number) {
    const t = this.c!.currentTime,
      h = Math.max(0, Math.min(1, (devir - 1500) / 1700));
    m.k.forEach((k, i) => k.playbackRate.setTargetAtTime(Math.max(0.3, devir / SES_DEVRI[i]), t, 0.03));
    m.g[0].gain.setTargetAtTime(Math.cos(h * 1.57), t, 0.04);
    m.g[1].gain.setTargetAtTime(Math.sin(h * 1.57) * 0.9, t, 0.04);
    m.filtre.frequency.setTargetAtTime(420 + gaz * 2300 + devir * 0.22, t, 0.06);
    m.cikis.gain.setTargetAtTime(guc * MOTOR_SESI[m.ad].guc, t, 0.05);
  }
  private motorSil(m?: MotorKanali) {
    if (!m) return;
    m.cikis.gain.setTargetAtTime(0, this.c!.currentTime, 0.08);
    setTimeout(() => {
      m.k.forEach((k) => {
        try {
          k.stop();
        } catch {}
        k.disconnect();
      });
      m.cikis.disconnect();
    }, 400);
  }
  guncelle(d: SesDurumu, dt: number) {
    const c = this.c;
    if (!c || c.state !== "running" || this.kapali) return;
    const t = c.currentTime,
      yum = (p: AudioParam, v: number, s = 0.08) => p.setTargetAtTime(v, t, s);
    if (this.motor?.ad !== d.ad) {
      this.motorSil(this.motor);
      this.motor = d.ad ? this.motorKur(d.ad, this.ana) : undefined;
    }
    if (this.motor) this.motorAyarla(this.motor, d.devir, d.gaz, 0.13 + d.gaz * 0.13);
    const v = d.ad ? Math.abs(d.hiz) : 0;
    yum(this.yol.gain, Math.min(0.5, (v / 26) ** 1.3 * 0.34));
    yum(this.yolF.frequency, 160 + v * 26);
    yum(this.ruzgar.gain, Math.min(0.22, (v / 38) ** 2.2 * (d.ad === "motosiklet" ? 0.45 : 0.2)));
    const kay = v > 1.5 ? Math.max(0, Math.min(1, (d.kayma - 1.05) / 1.4)) : 0;
    yum(this.lastik.gain, kay * 0.42, 0.05);
    yum(this.lastikF.frequency, 860 + v * 15 + kay * 220);
    yum(this.ugultu.gain, 0.16);
    yum(this.yagmur.gain, d.yagmur * (d.ad && d.ad !== "motosiklet" ? 0.05 : 0.035), 0.4);
    yum(this.surt.gain, d.surtme ? Math.min(0.28, v * 0.02) : 0, 0.03);
    // Islak yolda tekerlek tislamasi
    yum(this.su.gain, d.islak * Math.min(0.12, (v / 24) ** 1.4 * 0.1));
    yum(this.sokak.gain, 0.006 + Math.min(1, d.kalabalik / 8) * 0.012, 0.6);
    // Dinleyici kamera yonune bakar
    const L = c.listener;
    if (L.positionX) {
      L.positionX.value = d.konum.x;
      L.positionY.value = d.konum.y;
      L.positionZ.value = d.konum.z;
      L.forwardX.value = Math.sin(d.bakis);
      L.forwardY.value = 0;
      L.forwardZ.value = Math.cos(d.bakis);
      L.upX.value = 0;
      L.upY.value = 1;
      L.upZ.value = 0;
    } else {
      L.setPosition(d.konum.x, d.konum.y, d.konum.z);
      L.setOrientation(Math.sin(d.bakis), 0, Math.cos(d.bakis), 0, 1, 0);
    }
    const y = d.yakin.slice(0, YAKIN_EN_COK),
      var_ = new Set(y.map((a) => a.id));
    for (const [id, q] of this.yakin)
      if (!var_.has(id)) {
        this.motorSil(q.m);
        setTimeout(() => q.p.disconnect(), 450);
        this.yakin.delete(id);
      }
    for (const a of y) {
      let q = this.yakin.get(a.id);
      if (!q) {
        const p = this.panner(a);
        q = { p, m: this.motorKur(a.ad, p) };
        this.yakin.set(a.id, q);
      }
      this.yerlestir(q.p, a);
      const vites = a.v < 5 ? 0 : a.v < 9 ? 1 : 2;
      this.motorAyarla(
        q.m,
        850 + (a.v - [0, 5, 9][vites]) * [330, 260, 170][vites] + (vites ? 750 : 0),
        Math.min(0.5, a.v / 20),
        0.42 + Math.min(0.4, a.v / 24),
      );
    }
    if (d.korna !== !!this.korna) {
      if (d.korna) this.korna = this.kornaKur(d.ad ?? "sedan", this.ana, 0.12);
      else {
        const k = this.korna!;
        k.g.gain.setTargetAtTime(0, t, 0.02);
        k.o.forEach((o) => o.stop(t + 0.15));
        this.korna = undefined;
      }
    }
    if (d.yuruyus > 0.3) {
      this.adimYolu += d.yuruyus * dt;
      const boy = d.yuruyus > 2.6 ? 1.15 : 0.72;
      if (this.adimYolu > boy) {
        this.adimYolu = 0;
        this.vur(0.05, 850 + Math.random() * 500, 0.07 + Math.min(0.08, d.yuruyus * 0.015), this.ana);
      }
    }
    if ((this.kus -= dt) < 0) {
      this.kus = 3 + Math.random() * 9;
      if (v < 12) this.serce();
    }
  }
  private panner(a: { x: number; y: number; z: number }) {
    const p = this.c!.createPanner();
    p.panningModel = "equalpower";
    p.distanceModel = "inverse";
    p.refDistance = 4;
    p.rolloffFactor = 1.5;
    p.maxDistance = 200;
    this.yerlestir(p, a);
    p.connect(this.ana);
    return p;
  }
  private yerlestir(p: PannerNode, a: { x: number; y: number; z: number }) {
    if (p.positionX) {
      p.positionX.value = a.x;
      p.positionY.value = a.y + 0.6;
      p.positionZ.value = a.z;
    } else p.setPosition(a.x, a.y, a.z);
  }
  private kornaKur(ad: TasitAdi, cikis: AudioNode, guc: number) {
    const c = this.c!,
      g = c.createGain(),
      f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1300;
    f.Q.value = 0.45;
    g.gain.value = 0;
    g.gain.setTargetAtTime(guc, c.currentTime, 0.012);
    f.connect(g).connect(cikis);
    const o = MOTOR_SESI[ad].korna.filter(Boolean).map((h) => {
      const q = c.createOscillator();
      q.type = "sawtooth";
      q.frequency.value = h;
      q.connect(f);
      q.start();
      return q;
    });
    return { o, g };
  }
  /** Trafikteki sabirsiz surucu: bir iki kisa korna. */
  trafikKornasi(a: { ad: TasitAdi; x: number; y: number; z: number }) {
    const c = this.c;
    if (!c || c.state !== "running") return;
    const p = this.panner(a),
      t = c.currentTime,
      iki = Math.random() < 0.5;
    const k = this.kornaKur(a.ad, p, 0.55);
    k.g.gain.cancelScheduledValues(t);
    k.g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < (iki ? 2 : 1); i++) {
      k.g.gain.setTargetAtTime(0.55, t + i * 0.3, 0.012);
      k.g.gain.setTargetAtTime(0, t + i * 0.3 + (iki ? 0.14 : 0.42), 0.02);
    }
    k.o.forEach((o) => o.stop(t + 1));
    setTimeout(() => p.disconnect(), 1300);
  }
  private siren?: { o: OscillatorNode; g: GainNode; p: PannerNode; t: number };
  /** Ambulans sireni: yerinden gelen, inip cikan ses; yer yoksa susar. */
  sirenCal(a: { x: number; y: number; z: number } | undefined, dt: number) {
    const c = this.c;
    if (!c || c.state !== "running") return;
    if (!a) {
      const s = this.siren;
      if (s) {
        s.g.gain.setTargetAtTime(0, c.currentTime, 0.1);
        s.o.stop(c.currentTime + 0.6);
        setTimeout(() => s.p.disconnect(), 900);
        this.siren = undefined;
      }
      return;
    }
    if (!this.siren) {
      const o = c.createOscillator(),
        f = c.createBiquadFilter(),
        g = c.createGain(),
        p = this.panner(a);
      p.refDistance = 14;
      p.rolloffFactor = 1.1;
      o.type = "sawtooth";
      f.type = "bandpass";
      f.frequency.value = 1100;
      f.Q.value = 1.1;
      g.gain.value = 0.3;
      o.connect(f).connect(g).connect(p);
      o.start();
      this.siren = { o, g, p, t: 0 };
    }
    const s = this.siren;
    s.t += dt;
    // Uzun inilti, arada hizli yelpleme
    const hizli = s.t % 16 > 11,
      d = (s.t / (hizli ? 0.38 : 3.4)) % 1,
      k = d < 0.45 ? d / 0.45 : 1 - (d - 0.45) / 0.55;
    s.o.frequency.setTargetAtTime(560 + 820 * k, c.currentTime, 0.02);
    this.yerlestir(s.p, a);
  }
  private vur(sn: number, f: number, guc: number, cikis: AudioNode, tur: BiquadFilterType = "lowpass") {
    const c = this.c!,
      k = c.createBufferSource(),
      z = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime;
    k.buffer = this.gurlt;
    z.type = tur;
    z.frequency.value = f;
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sn * 3);
    k.connect(z).connect(g).connect(cikis);
    k.start(t, Math.random() * 1.5, sn * 3.2);
  }
  /** Carpma; siddet m/s. */
  carp(v: number) {
    const c = this.c;
    if (!c || c.state !== "running" || v < 0.8) return;
    const g = Math.min(1, v / 11);
    this.vur(0.06 + g * 0.09, 500 + g * 1700, 0.18 + g * 0.6, this.ana);
    const o = c.createOscillator(),
      q = c.createGain(),
      t = c.currentTime;
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    q.gain.setValueAtTime(0.35 * g, t);
    q.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(q).connect(this.ana);
    o.start();
    o.stop(t + 0.3);
    if (v > 5) this.vur(0.16, 3600, 0.12 * g, this.ana, "highpass");
  }
  /** Havalanan guvercinler. */
  kanat() {
    const c = this.c;
    if (!c || c.state !== "running") return;
    for (let i = 0; i < 9; i++)
      setTimeout(
        () => {
          if (!this.kapali) this.vur(0.02, 900 + Math.random() * 900, 0.09 * (1 - i / 10), this.ana, "bandpass");
        },
        i * 62 + Math.random() * 20,
      );
  }
  kapi() {
    const c = this.c;
    if (!c || c.state !== "running") return;
    this.vur(0.05, 480, 0.4, this.ana);
    this.vur(0.012, 2600, 0.08, this.ana, "bandpass");
  }
  private serce() {
    const c = this.c!,
      p = c.createStereoPanner(),
      n = 2 + Math.floor(Math.random() * 4),
      t = c.currentTime;
    p.pan.value = Math.random() * 1.6 - 0.8;
    p.connect(this.ana);
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator(),
        g = c.createGain(),
        b = t + i * (0.11 + Math.random() * 0.07),
        f = 3300 + Math.random() * 1500;
      o.frequency.setValueAtTime(f * 1.25, b);
      o.frequency.exponentialRampToValueAtTime(f * 0.86, b + 0.06);
      g.gain.setValueAtTime(0.0001, b);
      g.gain.exponentialRampToValueAtTime(0.013, b + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, b + 0.075);
      o.connect(g).connect(p);
      o.start(b);
      o.stop(b + 0.09);
    }
    setTimeout(() => p.disconnect(), 1500);
  }
  private duzey = 0.9;
  /** Genel ses, 0..1. */
  ayarla(d: number) {
    this.duzey = d * 1.12;
    this.sus(this.sessiz);
  }
  sus(a: boolean) {
    this.sessiz = a;
    if (this.c) this.ana.gain.setTargetAtTime(a ? 0 : this.duzey, this.c.currentTime, 0.05);
  }
  beklet(a: boolean) {
    if (!this.c || this.kapali) return;
    void (a ? this.c.suspend() : this.c.resume());
  }
  kapat() {
    this.kapali = true;
    void this.c?.close();
  }
}
