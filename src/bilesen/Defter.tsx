"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SINIR } from "@/ortak/geo";
import { ANLAR, EN_COK_FOTO, type An, type Defter } from "@/oyun/defter";
import { ok } from "@/oyun/kroki";
import type { HaritaBilgisi } from "@/oyun/oyun";
import { boyutla, uzaklikYaz } from "./KucukHarita";
import s from "./Defter.module.css";

const gunYaz = (t: number) => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
  SAYFALAR = ["Yerler", "Anlar", "Fotoğraflar"] as const;
type Ozellik = {
  defter: Defter;
  harita?: HaritaBilgisi;
  /** Yol bulunamazsa false. */ tarif(x: number, z: number, ad: string): boolean;
};

/** Gorulen her yer haritada bir noktadir. */
function Iz({ defter, harita, secili }: Pick<Ozellik, "defter"> & { harita: HaritaBilgisi; secili: number }) {
  const t = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ciz = () => {
      if (!t.current) return;
      const [c, w, h, d] = boyutla(t.current),
        k = harita.konum(),
        b = w / SINIR.en,
        X = (x: number) => (x - SINIR.x0) * b,
        Z = (z: number) => (z - SINIR.z0) * b,
        one = new Set(defter.bolumler(k.x, k.z)[secili]?.gorulen.map((g) => g.k));
      c.setTransform(d, 0, 0, d, 0, 0);
      c.imageSmoothingQuality = "high";
      c.drawImage(harita.resim.tuval, 0, 0, w, h);
      c.fillStyle = "rgba(253,254,254,.45)";
      c.fillRect(0, 0, w, h);
      for (const q of defter.noktalar()) {
        c.beginPath();
        c.arc(X(q[2]), Z(q[3]), one.has(q) ? 6 : 4, 0, Math.PI * 2);
        c.fillStyle = one.has(q) ? "#b8232c" : "#1b3f8f";
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.setTransform(d, 0, 0, d, X(k.x) * d, Z(k.z) * d);
      c.rotate(k.yon);
      ok(c, 9);
    };
    ciz();
    const g = new ResizeObserver(ciz);
    g.observe(t.current!);
    return () => g.disconnect();
  }, [defter, harita, secili]);
  return (
    <canvas
      ref={t}
      className={s.iz}
      style={{ aspectRatio: `${SINIR.en} / ${SINIR.boy}` }}
      role="img"
      aria-label="Gördüğün yerlerin haritası"
    />
  );
}
function Yerler({ defter, harita, tarif }: Ozellik) {
  const k = harita?.konum() ?? { x: 0, z: 0 },
    l = defter.bolumler(k.x, k.z),
    [secili, sec] = useState(() =>
      Math.max(
        0,
        l.findIndex((b) => b.gorulen.length),
      ),
    ),
    [yolYok, setYolYok] = useState(false),
    b = l[secili];
  return (
    <div className={s.yerler}>
      <ul className={s.bolumler}>
        {l.map((q, i) => (
          <li key={q.ad}>
            <button
              type="button"
              aria-pressed={i === secili}
              onClick={() => {
                sec(i);
                setYolYok(false);
              }}
            >
              {q.ad}
              <span>
                {q.gorulen.length} / {q.toplam}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <section className={s.liste} aria-label={b.ad}>
        {b.yakin && (
          <p className={s.yakin}>
            <span>
              Yakında görmediğin: <b>{b.yakin.k[0]}</b>, {uzaklikYaz(b.yakin.u)}
            </span>
            <button type="button" onClick={() => setYolYok(!tarif(b.yakin!.k[2], b.yakin!.k[3], b.yakin!.k[0]))}>
              Yol tarifi
            </button>
            {yolYok && <em role="status">Oraya giden yol bulunamadı</em>}
          </p>
        )}
        {b.gorulen.length ? (
          <ol>
            {b.gorulen.map((g, i) => (
              <li key={`${g.ad}${i}`}>
                <b>{g.ad}</b>
                <span>{gunYaz(g.gun)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>
            {b.ad === "Sokaklar" ? "Bir sokaktan geçince adı buraya yazılır." : "Bir yerin önünden geçince adı buraya yazılır."}
          </p>
        )}
      </section>
      {harita && <Iz defter={defter} harita={harita} secili={secili} />}
    </div>
  );
}
function Anlar({ defter }: Pick<Ozellik, "defter">) {
  return (
    <ul className={s.anlar}>
      {(Object.keys(ANLAR) as An[]).map((a) => {
        const gun = defter.anGunu(a);
        return (
          <li key={a} className={gun ? s.oldu : undefined}>
            <b>{ANLAR[a][0]}</b>
            <span>{gun ? gunYaz(gun) : ANLAR[a][1]}</span>
          </li>
        );
      })}
    </ul>
  );
}
function Fotograflar({ defter }: Pick<Ozellik, "defter">) {
  const [l, setL] = useState(defter.fotograflar);
  if (!l.length) return <p>P tuşu o anki görüntüyü buraya yapıştırır.</p>;
  return (
    <>
      <p>
        {l.length} fotoğraf, en çok {EN_COK_FOTO} sığar
      </p>
      <ul className={s.fotolar}>
        {l.map((f) => (
          <li key={f.gun}>
            {/* Kucuk resim kayitta durur, sunucudan gelmez */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.resim} alt={`${f.yer}, ${f.an}`} width={512} height={288} />
            <b>{f.yer}</b>
            <span>
              {f.an}, {gunYaz(f.gun)}
            </span>
            <button
              type="button"
              aria-label={`${f.yer} fotoğrafını sil`}
              onClick={() => {
                defter.fotoSil(f);
                setL(defter.fotograflar);
              }}
            >
              Sil
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function DefterSayfasi(o: Ozellik) {
  const [sayfa, setSayfa] = useState(0),
    kenar = useRef<HTMLDivElement>(null),
    tus = (e: KeyboardEvent) => {
      const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!y) return;
      const i = (sayfa + y + SAYFALAR.length) % SAYFALAR.length;
      setSayfa(i);
      (kenar.current!.children[i] as HTMLElement).focus();
    };
  return (
    <>
      <div className={s.kenar} role="tablist" ref={kenar} onKeyDown={tus}>
        {SAYFALAR.map((ad, i) => (
          <button
            key={ad}
            type="button"
            role="tab"
            id={`defter-${i}`}
            aria-selected={i === sayfa}
            aria-controls="defter-sayfa"
            tabIndex={i === sayfa ? 0 : -1}
            onClick={() => setSayfa(i)}
          >
            {ad}
          </button>
        ))}
        <button type="submit" className={s.kapat}>
          Kapat
        </button>
      </div>
      <div className={s.sayfa} role="tabpanel" id="defter-sayfa" aria-labelledby={`defter-${sayfa}`}>
        {sayfa === 0 ? <Yerler {...o} /> : sayfa === 1 ? <Anlar defter={o.defter} /> : <Fotograflar defter={o.defter} />}
      </div>
    </>
  );
}
