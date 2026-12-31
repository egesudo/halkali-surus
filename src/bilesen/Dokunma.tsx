"use client";
import { useRef, type PointerEvent } from "react";
import type { Girdi } from "@/oyun/fizik/arac";
import type { Olay } from "@/oyun/girdi";
import s from "./Dokunma.module.css";

const YARICAP = 70;
/** Telefon kumandasi: solda direksiyon, sagda pedallar. */
export default function Dokunma({ dokun, olay }: { dokun(g: Partial<Girdi>): void; olay(o: Olay): void }) {
  const cark = useRef<HTMLDivElement>(null), bas = useRef<number | null>(null);
  const cevir = (e: PointerEvent) => { if (bas.current === null) return; const x = Math.max(-1, Math.min(1, (e.clientX - bas.current) / YARICAP)); dokun({ direksiyon: -Math.sign(x) * Math.abs(x) ** 1.3 }); if (cark.current) cark.current.style.rotate = `${x * 95}deg`; };
  const birak = () => { bas.current = null; dokun({ direksiyon: 0 }); if (cark.current) cark.current.style.rotate = "0deg"; };
  const pedal = (ad: string, ac: Partial<Girdi>, kapa: Partial<Girdi>, sinif: string) => <button type="button" className={`${s.pedal} ${sinif}`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dokun(ac); }} onPointerUp={() => dokun(kapa)} onPointerCancel={() => dokun(kapa)} onLostPointerCapture={() => dokun(kapa)} onContextMenu={(e) => e.preventDefault()}>{ad}</button>;
  return (
    <div className={s.kumanda}>
      <div className={s.alan} role="slider" aria-label="Direksiyon" aria-valuemin={-1} aria-valuemax={1} aria-valuenow={0} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); bas.current = e.clientX; }} onPointerMove={cevir} onPointerUp={birak} onPointerCancel={birak}>
        <div ref={cark} className={s.cark}><i /><i /><i /></div>
      </div>
      <div className={s.sag}>{pedal("El freni", { elFreni: true }, { elFreni: false }, s.el)}{pedal("Fren", { fren: 1 }, { fren: 0 }, s.fren)}{pedal("Gaz", { gaz: 1 }, { gaz: 0 }, s.gaz)}</div>
      <div className={s.ust}><button type="button" onClick={() => olay("kamera")}>Kamera</button><button type="button" onClick={() => olay("duzelt")}>Yola dön</button></div>
    </div>
  );
}
