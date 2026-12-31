"use client";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { YARIM_X, YARIM_Z } from "@/ortak/geo";
import { ok, RENK } from "@/oyun/kroki";
import type { HaritaBilgisi } from "@/oyun/oyun";
import s from "./KucukHarita.module.css";

/** Kucuk haritanin yaricapinda gorunen yer, metre. */
const YARICAP = 165;
function boyutla(t: HTMLCanvasElement): [CanvasRenderingContext2D, number, number, number] {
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
        x0 = Math.max(-YARIM_X, k.x - R),
        z0 = Math.max(-YARIM_Z, k.z - R),
        x1 = Math.min(YARIM_X, k.x + R),
        z1 = Math.min(YARIM_Z, k.z + R);
      c.drawImage(
        tuval,
        (x0 + YARIM_X) * olcek,
        (z0 + YARIM_Z) * olcek,
        (x1 - x0) * olcek,
        (z1 - z0) * olcek,
        x0 - k.x,
        z0 - k.z,
        x1 - x0,
        z1 - z0,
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

/** Butun Halkali; bir yere dokununca oraya gidilebilir. */
export function BuyukHarita({ harita, git }: { harita: HaritaBilgisi; git(x: number, z: number): void }) {
  const t = useRef<HTMLCanvasElement>(null),
    [yer, setYer] = useState<[number, number] | null>(null);
  useEffect(() => {
    const ciz = () => {
      if (!t.current) return;
      const [c, w, h, d] = boyutla(t.current),
        { tuval, adlar, garlar } = harita.resim,
        k = harita.konum(),
        b = w / (YARIM_X * 2),
        X = (x: number) => (x + YARIM_X) * b,
        Z = (z: number) => (z + YARIM_Z) * b;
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
      if (yer) {
        const [x, z] = [X(yer[0]), Z(yer[1])];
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
    setYer([((e.clientX - r.left) / r.width - 0.5) * YARIM_X * 2, ((e.clientY - r.top) / r.height - 0.5) * YARIM_Z * 2]);
  };
  return (
    <>
      <canvas
        ref={t}
        className={s.buyuk}
        style={{ aspectRatio: `${YARIM_X} / ${YARIM_Z}` }}
        onClick={sec}
        aria-label="Halkalı haritası"
      />
      <p className={s.alt}>
        {yer ? (
          <button type="button" onClick={() => git(...yer)}>
            Buraya git
          </button>
        ) : (
          <span>Gitmek istediğin yere dokun</span>
        )}
        <button type="submit">Kapat</button>
      </p>
    </>
  );
}
