"use client";
import { useRef, type PointerEvent } from "react";
import type { Girdi } from "@/oyun/fizik/arac";
import type { Olay } from "@/oyun/girdi/girdi";
import s from "./Dokunma.module.css";

const YARICAP = 70;
/** Telefon kumandasi: surerken direksiyon ve pedallar, yururken tek cubuk (sonuna itince kosar). */
export default function Dokunma({
  dokun,
  olay,
  korna,
  yaya,
  elle,
}: {
  dokun(g: Partial<Girdi>): void;
  olay(o: Olay): void;
  korna(a: boolean): void;
  yaya: boolean;
  elle: boolean;
}) {
  const cark = useRef<HTMLDivElement>(null),
    bas = useRef<[number, number] | null>(null);
  const cevir = (e: PointerEvent) => {
    if (!bas.current) return;
    const x = Math.max(-1, Math.min(1, (e.clientX - bas.current[0]) / YARICAP)),
      y = Math.max(-1, Math.min(1, (e.clientY - bas.current[1]) / YARICAP));
    if (!yaya) {
      dokun({ direksiyon: -Math.sign(x) * Math.abs(x) ** 1.3 });
      if (cark.current) cark.current.style.rotate = `${x * 95}deg`;
      return;
    }
    dokun({ direksiyon: -x, gaz: Math.max(0, -y), fren: Math.max(0, y), kos: Math.hypot(x, y) > 0.92 });
    if (cark.current) cark.current.style.translate = `${x * 34}px ${y * 34}px`;
  };
  const birak = () => {
    bas.current = null;
    dokun({ direksiyon: 0, ...(yaya && { gaz: 0, fren: 0, kos: false }) });
    if (cark.current) {
      cark.current.style.rotate = "0deg";
      cark.current.style.translate = "0 0";
    }
  };
  const pedal = (ad: string, ac: () => void, kapa: () => void, sinif: string) => (
    <button
      type="button"
      className={`${s.pedal} ${sinif}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        ac();
      }}
      onPointerUp={kapa}
      onPointerCancel={kapa}
      onLostPointerCapture={kapa}
      onContextMenu={(e) => e.preventDefault()}
    >
      {ad}
    </button>
  );
  return (
    <div className={s.kumanda}>
      <div
        key={yaya ? "yaya" : "arac"}
        className={s.alan}
        role="group"
        aria-label={yaya ? "Yürüme çubuğu" : "Direksiyon"}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          bas.current = [e.clientX, e.clientY];
        }}
        onPointerMove={cevir}
        onPointerUp={birak}
        onPointerCancel={birak}
      >
        {yaya ? (
          <div className={s.cubuk}>
            <div ref={cark} />
          </div>
        ) : (
          <div ref={cark} className={s.cark}>
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      {!yaya && (
        <div className={s.sag}>
          {elle && (
            <div className={s.sutun}>
              {pedal(
                "Vites +",
                () => olay("vitesArti"),
                () => {},
                s.el,
              )}
              {pedal(
                "Vites −",
                () => olay("vitesEksi"),
                () => {},
                s.el,
              )}
            </div>
          )}
          <div className={s.sutun}>
            {pedal(
              "Korna",
              () => korna(true),
              () => korna(false),
              s.el,
            )}
            {pedal(
              "El freni",
              () => dokun({ elFreni: true }),
              () => dokun({ elFreni: false }),
              s.el,
            )}
          </div>
          {pedal(
            "Fren",
            () => dokun({ fren: 1 }),
            () => dokun({ fren: 0 }),
            s.fren,
          )}
          {pedal(
            "Gaz",
            () => dokun({ gaz: 1 }),
            () => dokun({ gaz: 0 }),
            s.gaz,
          )}
        </div>
      )}
      <div className={s.ust}>
        <button type="button" onClick={() => olay("kamera")}>
          Kamera
        </button>
        <button type="button" onClick={() => olay("duzelt")}>
          Yola dön
        </button>
        <button type="button" onClick={() => olay("ayar")}>
          Ayarlar
        </button>
      </div>
    </div>
  );
}
