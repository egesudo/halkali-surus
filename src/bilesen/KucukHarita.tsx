"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { SINIR } from "@/ortak/geo";
import { ok, RENK } from "@/oyun/kroki";
import { ara, DIZIN_TUR, kamuTur } from "@/ortak/dizin";
import type { HaritaBilgisi } from "@/oyun/oyun";
import s from "./KucukHarita.module.css";

/** Kucuk haritanin yaricapinda gorunen yer, metre. */
const YARICAP = 165;
export function boyutla(t: HTMLCanvasElement): [CanvasRenderingContext2D, number, number, number] {
  const d = Math.min(2, devicePixelRatio),
    w = t.clientWidth,
    h = t.clientHeight,
    W = Math.round(w * d),
    H = Math.round(h * d);
  if (t.width !== W || t.height !== H) {
    t.width = W;
    t.height = H;
  }
  return [t.getContext("2d")!, w, h, d];
}

/** Yol tarifinin cizgisi: gidilen parca cizilmez. X, Z: harita metresinden tuvale. */
function rotaCiz(
  c: CanvasRenderingContext2D,
  harita: HaritaBilgisi,
  X: (x: number) => number,
  Z: (z: number) => number,
  en: number,
) {
  const r = harita.rota();
  if (!r) return;
  const { p, u, varis } = r.rota;
  c.beginPath();
  p.forEach(([x, z], i) => {
    if (i + 1 < p.length && u[i + 1] < r.s) return;
    c.lineTo(X(x), Z(z));
  });
  c.lineTo(X(varis[0]), Z(varis[1]));
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = "#fff";
  c.lineWidth = en * 1.9;
  c.stroke();
  c.strokeStyle = "#2f6fe0";
  c.lineWidth = en;
  c.stroke();
  c.beginPath();
  c.arc(X(varis[0]), Z(varis[1]), en * 1.3, 0, Math.PI * 2);
  c.fillStyle = "#b8232c";
  c.fill();
  c.strokeStyle = "#fff";
  c.lineWidth = en * 0.5;
  c.stroke();
}

/** Gidilen yon hep yukaridadir. */
export function KucukHarita({ harita, saat, ac }: { harita: HaritaBilgisi; saat?: string; ac(): void }) {
  const t = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let no = 0,
      son = 0;
    const ciz = (z: number) => {
      no = requestAnimationFrame(ciz);
      if (z - son < 50 || !t.current) return;
      son = z;
      const [c, w, h, d] = boyutla(t.current),
        k = harita.konum(),
        { tuval, olcek } = harita.resim,
        b = (w / 2 / YARICAP) * d;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = RENK.zemin;
      c.fillRect(0, 0, w * d, h * d);
      c.translate((w * d) / 2, h * d * 0.62);
      c.rotate(-k.yon);
      c.scale(b, b);
      const R = YARICAP * 1.75,
        x0 = Math.max(SINIR.x0, k.x - R),
        z0 = Math.max(SINIR.z0, k.z - R),
        x1 = Math.min(SINIR.x1, k.x + R),
        z1 = Math.min(SINIR.z1, k.z + R);
      c.drawImage(
        tuval,
        (x0 - SINIR.x0) * olcek,
        (z0 - SINIR.z0) * olcek,
        (x1 - x0) * olcek,
        (z1 - z0) * olcek,
        x0 - k.x,
        z0 - k.z,
        x1 - x0,
        z1 - z0,
      );
      rotaCiz(
        c,
        harita,
        (x) => x - k.x,
        (z) => z - k.z,
        (4.5 * d) / b,
      );
      c.setTransform(d, 0, 0, d, w / 2, h * 0.62);
      ok(c, 9);
    };
    no = requestAnimationFrame(ciz);
    return () => cancelAnimationFrame(no);
  }, [harita]);
  return (
    <button
      type="button"
      className={s.kucuk}
      aria-label="Haritayı aç"
      onClick={(e) => {
        e.currentTarget.blur();
        ac();
      }}
    >
      <canvas ref={t} />
      {saat && <span>{saat}</span>}
    </button>
  );
}

export const uzaklikYaz = (u: number) =>
  u < 950 ? `${Math.max(10, Math.round(u / 10) * 10)} m` : `${(u / 1000).toFixed(1).replace(".", ",")} km`;
interface Secilen {
  x: number;
  z: number;
  ad: string;
}
const SOKAK = kamuTur("Sokak");
/** Butun Halkali: yer aranir ya da haritadan secilir; oraya yol tarifi alinir ya da dogrudan gidilir. */
export function BuyukHarita({
  harita,
  git,
  tarif,
  birak,
}: {
  harita: HaritaBilgisi;
  git(x: number, z: number): void;
  /** Yol bulunamazsa false. */ tarif(x: number, z: number, ad: string): boolean;
  birak(): void;
}) {
  const t = useRef<HTMLCanvasElement>(null),
    [yer, setYer] = useState<Secilen | null>(null),
    [metin, setMetin] = useState(""),
    [liste, setListe] = useState(false),
    [yolYok, setYolYok] = useState(false),
    sonuc = liste ? ara(harita.dizin(), metin, harita.konum().x, harita.konum().z) : [],
    al = (y: Secilen) => {
      setYer(y);
      setYolYok(false);
      setListe(false);
    };
  useEffect(() => {
    const ciz = () => {
      if (!t.current) return;
      const [c, w, h, d] = boyutla(t.current),
        { tuval, adlar, garlar } = harita.resim,
        k = harita.konum(),
        b = w / SINIR.en,
        X = (x: number) => (x - SINIR.x0) * b,
        Z = (z: number) => (z - SINIR.z0) * b;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.imageSmoothingQuality = "high";
      c.drawImage(tuval, 0, 0, w, h);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      const dolu: [number, number, number][] = [],
        yaz = (ad: string, x: number, z: number, aci: number, b2: number, renk: string, kalin = 600) => {
          c.font = `${kalin} ${b2}px "Arial Narrow","Roboto Condensed",Arial,sans-serif`;
          const r = c.measureText(ad).width / 2 + 5;
          if (dolu.some(([a, e, q]) => Math.hypot(a - x, e - z) < (q + r) * 0.8)) return;
          dolu.push([x, z, r]);
          c.save();
          c.translate(x, z);
          c.rotate(aci);
          c.strokeStyle = "rgba(255,255,255,.9)";
          c.lineWidth = 3;
          c.strokeText(ad, 0, 0);
          c.fillStyle = renk;
          c.fillText(ad, 0, 0);
          c.restore();
        };
      for (const [x, z, ad] of garlar) {
        c.fillStyle = "#1b3f8f";
        c.fillRect(X(x) - 5, Z(z) - 5, 10, 10);
        yaz(ad, X(x), Z(z) - 13, 0, 13, "#1b3f8f", 700);
      }
      for (const a of adlar) if (a.s <= 3 || w > 620) yaz(a.ad, X(a.x), Z(a.z), a.aci, a.s <= 1 ? 13 : 11, RENK.yazi);
      rotaCiz(c, harita, X, Z, 4);
      if (yer) {
        const [x, z] = [X(yer.x), Z(yer.z)];
        c.beginPath();
        c.arc(x, z - 16, 9, Math.PI * 0.85, Math.PI * 2.15);
        c.lineTo(x, z);
        c.closePath();
        c.fillStyle = "#1b3f8f";
        c.strokeStyle = "#fff";
        c.lineWidth = 2.5;
        c.stroke();
        c.fill();
      }
      c.setTransform(d, 0, 0, d, X(k.x) * d, Z(k.z) * d);
      c.rotate(k.yon);
      ok(c, 10);
    };
    ciz();
    const g = new ResizeObserver(ciz);
    g.observe(t.current!);
    return () => g.disconnect();
  }, [harita, yer]);
  const sec = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = SINIR.x0 + ((e.clientX - r.left) / r.width) * SINIR.en,
      z = SINIR.z0 + ((e.clientY - r.top) / r.height) * SINIR.boy,
      y = harita
        .dizin()
        .filter((k) => k[1] !== SOKAK && Math.hypot(k[2] - x, k[3] - z) < 18)
        .sort((a, b) => Math.hypot(a[2] - x, a[3] - z) - Math.hypot(b[2] - x, b[3] - z))[0];
    al(y ? { x: y[2], z: y[3], ad: y[0] } : { x, z, ad: "Seçilen yer" });
  };
  return (
    <div className={s.duzen}>
      <div className={s.arama}>
        <input
          type="search"
          value={metin}
          placeholder="Yer ya da sokak ara"
          aria-label="Yer ya da sokak ara"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setMetin(e.target.value);
            setListe(true);
          }}
          onKeyDown={(e) => {
            // Enter pencereyi kapatmasin: ilk sonucu secer
            if (e.key !== "Enter") return;
            e.preventDefault();
            const k = sonuc[0];
            if (k) al({ x: k[2], z: k[3], ad: k[0] });
          }}
        />
        {liste && metin.trim() && (
          <ul>
            {sonuc.map((k) => (
              <li key={`${k[0]}${k[2]}${k[3]}`}>
                <button type="button" onClick={() => al({ x: k[2], z: k[3], ad: k[0] })}>
                  <b>{k[0]}</b>
                  <span>
                    {DIZIN_TUR[k[1]]}, {uzaklikYaz(Math.hypot(k[2] - harita.konum().x, k[3] - harita.konum().z))}
                  </span>
                </button>
              </li>
            ))}
            {!sonuc.length && <li className={s.bos}>Bu adda bir yer yok. Türünü de yazabilirsin: eczane, okul, park</li>}
          </ul>
        )}
      </div>
      <canvas
        ref={t}
        className={s.buyuk}
        style={{ aspectRatio: `${SINIR.en} / ${SINIR.boy}` }}
        onClick={sec}
        aria-label="Halkalı haritası"
      />
      <p className={s.alt}>
        {yer ? (
          <>
            <b className={s.secilen}>{yolYok ? "Oraya giden yol bulunamadı" : yer.ad}</b>
            <button type="button" onClick={() => setYolYok(!tarif(yer.x, yer.z, yer.ad))}>
              Yol tarifi
            </button>
            <button type="button" onClick={() => git(yer.x, yer.z)}>
              Buraya git
            </button>
          </>
        ) : (
          <>
            <span className={s.secilen}>Bir yer ara ya da haritadan seç</span>
            {harita.rota() && (
              <button type="button" onClick={birak}>
                Tarifi bırak
              </button>
            )}
          </>
        )}
        <button type="submit">Kapat</button>
      </p>
    </div>
  );
}
