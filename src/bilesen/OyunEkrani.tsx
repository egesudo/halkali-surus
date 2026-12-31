"use client";
import { useEffect, useRef, useState } from "react";
import type { Durum, Oyun } from "@/oyun/oyun";
import Dokunma from "./Dokunma";
import s from "./OyunEkrani.module.css";

const EMEK = [
  ["Harita", "© OpenStreetMap katkıcıları (ODbL)", "https://www.openstreetmap.org/copyright"],
  ["İnsanlar", "Microsoft Rocketbox (MIT)", "https://github.com/microsoft/Microsoft-Rocketbox"],
  ["Yüzeyler, gökyüzü, ağaç", "Poly Haven (CC0)", "https://polyhaven.com"],
];

export default function OyunEkrani() {
  const tuval = useRef<HTMLCanvasElement>(null), pencere = useRef<HTMLDialogElement>(null), oyun = useRef<Oyun>(null), [d, setD] = useState<Durum>({ yukleme: 0, hiz: 0, sokak: "" });
  useEffect(() => {
    // Her kurulum kendi tuvalini alir: kapanan baglam yeniden kullanilmaz.
    const kap = tuval.current!.parentElement!, t = tuval.current!.cloneNode() as HTMLCanvasElement, iptal = new AbortController(); kap.insertBefore(t, tuval.current!); t.hidden = false;
    import("@/oyun/oyun").then(({ oyunBaslat }) => { if (!iptal.signal.aborted) return oyunBaslat(t, (y) => { if (!iptal.signal.aborted) setD((e) => ({ ...e, ...y })); }, iptal.signal).then((o) => { if (!iptal.signal.aborted) oyun.current = o; }); }).catch((e: unknown) => { if (!iptal.signal.aborted) { console.error(e); setD((q) => ({ ...q, hata: q.hata ?? "Oyun açılamadı. Tarayıcını güncelleyip sayfayı yenile." })); } });
    return () => { iptal.abort(); oyun.current = null; t.remove(); };
  }, []);
  const hazir = d.yukleme >= 1 && !d.hata, yaya = d.mod === "yaya";
  return (
    <main className={s.ekran}>
      <canvas ref={tuval} className={s.tuval} hidden aria-label="Halkalı sokakları" />
      {!hazir && <div className={s.acilis} role="status">
        <h1 className={s.ad}>Halkalı</h1>
        {d.hata ? <p className={s.hata}>{d.hata}</p> : <><div className={s.serit} aria-hidden><i style={{ transform: `scaleX(${d.yukleme})` }} /></div><p>Sokaklar kuruluyor, %{Math.round(d.yukleme * 100)}</p></>}
      </div>}
      {hazir && <>
        {d.sokak && <p className={s.sokak}><b>{d.sokak}</b><span>Halkalı</span></p>}
        {!yaya && <p className={s.hiz}><b>{Math.round(d.hiz)}</b> km/s <span className={s.vites} aria-label="Vites">{d.vites || "1"}</span></p>}
        <p key={d.mod} className={s.tuslar}>{yaya ? "W A S D yürü, Shift koş, sürükleyerek bak, E taşıta bin, M ses" : "W A S D sür, boşluk el freni, E in, H korna, C kamera, R yola dön, M ses"}</p>
        {d.uyari ? <p className={s.oneri} role="status">{d.uyari}</p> : d.oneri && <button type="button" className={s.oneri} onClick={(e) => { e.currentTarget.blur(); oyun.current?.girdi.olay("bin"); }}><kbd>E</kbd>{d.oneri}</button>}
        <Dokunma yaya={yaya} sessiz={!!d.sessiz} dokun={(g) => oyun.current?.girdi.dokun(g)} korna={(a) => oyun.current?.girdi.kornaBas(a)} olay={(o) => oyun.current?.girdi.olay(o)} />
        {d.bilgi && <p className={s.bilgi}>{d.bilgi}</p>}
        <p className={s.cevir}>Telefonu yan çevir</p>
      </>}
      <p className={s.kaynak}><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap katkıcıları</a> <button type="button" onClick={(e) => { e.currentTarget.blur(); oyun.current?.girdi.birak(); pencere.current?.showModal(); }}>Emeği geçenler</button></p>
      <dialog ref={pencere} className={s.pencere}>
        <h2>Emeği geçenler</h2>
        <ul>{EMEK.map(([a, b, u]) => <li key={a}><b>{a}</b> <a href={u} target="_blank" rel="noreferrer">{b}</a></li>)}</ul>
        <form method="dialog"><button>Kapat</button></form>
      </dialog>
    </main>
  );
}
