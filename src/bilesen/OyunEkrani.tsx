"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ayarOku, ayarYaz, havaMevsim, ILK_AYAR, type Ayar } from "@/oyun/ayarlar";
import type { Devam, Durum, Oyun } from "@/oyun/oyun";
import { metin } from "@/oyun/olcum";
import Ayarlar from "./Ayarlar";
import Dokunma from "./Dokunma";
import DefterSayfasi from "./Defter";
import { BuyukHarita, KucukHarita } from "./KucukHarita";
import YolTarifi from "./YolTarifi";
import s from "./OyunEkrani.module.css";

const EMEK = [
  ["Harita", "© OpenStreetMap katkıcıları (ODbL)", "https://www.openstreetmap.org/copyright"],
  ["Eksik binaların izleri", "Overture Maps Foundation, Microsoft (ODbL)", "https://docs.overturemaps.org/attribution/"],
  [
    "İşletme türleri ve yerleri",
    "Overture Maps Foundation: Meta, Microsoft, Uberall (CDLA-Permissive 2.0), Foursquare (Apache 2.0), AllThePlaces (CC0)",
    "https://docs.overturemaps.org/attribution/",
  ],
  [
    "Arazi yüksekliği",
    "Copernicus DEM: © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018; AB ve ESA, COPERNICUS programı",
    "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM",
  ],
  ["İnsanlar", "Microsoft Rocketbox (MIT)", "https://github.com/microsoft/Microsoft-Rocketbox"],
  ["Yüzeyler, gökyüzü, ağaç", "Poly Haven (CC0)", "https://polyhaven.com"],
];

export default function OyunEkrani() {
  const tuval = useRef<HTMLCanvasElement>(null),
    pencere = useRef<HTMLDialogElement>(null),
    oyunPenceresi = useRef<HTMLDialogElement>(null),
    oyun = useRef<Oyun>(null),
    [d, setD] = useState<Durum>({ yukleme: 0, hiz: 0, sokak: "" }),
    [acik, setAcik] = useState<Oyun>(),
    [a, setA] = useState<Ayar>(ILK_AYAR),
    [saat, setSaat] = useState(0),
    [kurulum, setKurulum] = useState(0),
    [olcum, setOlcum] = useState<{ durak: number; toplam: number } | { metin: string; kopya?: string }>(),
    olcumIptal = useRef<AbortController>(null),
    sonAyar = useRef<Ayar>(null),
    devam = useRef<Devam>(undefined),
    kopus = useRef(0);
  /** Ayni yerde, ayni tasitla yeniden kurar. Baglam arka planda koptuysa sayfa gorunene kadar bekler. */
  const yeniden = () => {
    devam.current = oyun.current?.yer() ?? devam.current;
    sonAyar.current = { ...(sonAyar.current ?? a), saat: oyun.current?.saat() ?? sonAyar.current?.saat ?? a.saat };
    oyunPenceresi.current?.close();
    setAcik(undefined);
    setD({ yukleme: 0, hiz: 0, sokak: "" });
    setKurulum((k) => k + 1);
  };
  const yenidenRef = useRef(() => {});
  useEffect(() => {
    yenidenRef.current = () => {
      if (++kopus.current > 3) {
        setD((e) => ({ ...e, hata: "Görüntü birkaç kez koptu. Açık sekmeleri kapatıp sayfayı yenile." }));
        return;
      }
      if (!document.hidden) yeniden();
      else document.addEventListener("visibilitychange", () => yeniden(), { once: true });
    };
  });
  useEffect(() => {
    // Her kurulum kendi tuvalini alir: kapanan baglam yeniden kullanilmaz.
    const kap = tuval.current!.parentElement!,
      t = tuval.current!.cloneNode() as HTMLCanvasElement,
      iptal = new AbortController();
    kap.insertBefore(t, tuval.current!);
    t.hidden = false;
    const secim = sonAyar.current ?? ayarOku();
    import("@/oyun/oyun")
      .then(({ oyunBaslat }) => {
        if (iptal.signal.aborted) return;
        setA(secim);
        return oyunBaslat(
          t,
          (y) => {
            if (!iptal.signal.aborted) {
              if (y.koptu) return yenidenRef.current();
              if (y.pencere) setSaat(oyun.current?.saat() ?? 0);
              setD((e) => ({ ...e, ...y }));
            }
          },
          iptal.signal,
          secim,
          devam.current,
        ).then((o) => {
          if (!iptal.signal.aborted) {
            oyun.current = o;
            setAcik(o);
          }
        });
      })
      .catch((e: unknown) => {
        if (!iptal.signal.aborted) {
          console.error(e);
          setD((q) => ({ ...q, hata: q.hata ?? "Oyun açılamadı. Tarayıcını güncelleyip sayfayı yenile." }));
        }
      });
    return () => {
      iptal.abort();
      oyun.current = null;
      t.remove();
    };
  }, [kurulum]);
  // Pencere acilirken saat okunur; kapaninca kayit tazelenir.
  const kapat = useCallback(() => {
      oyunPenceresi.current?.close();
    }, []),
    degis = (istek: Partial<Ayar>) => {
      const y = havaMevsim(a, istek),
        n = { ...a, ...y };
      setA(n);
      if (y.saat !== undefined) setSaat(y.saat);
      oyun.current?.ayarla(y);
      sonAyar.current = { ...n, saat: y.saat ?? oyun.current?.saat() };
      ayarYaz(sonAyar.current);
      if (y.kalite && y.kalite !== a.kalite) yeniden();
    };
  const olc = () => {
    const o = oyun.current,
      c = (olcumIptal.current = new AbortController());
    if (!o) return;
    kapat();
    setOlcum({ durak: 1, toplam: 5 });
    void o
      .olc((durak, toplam) => setOlcum({ durak, toplam }), c.signal)
      .then((r) => setOlcum(r ? { metin: metin(r) } : undefined));
  };
  useEffect(() => {
    if (d.pencere && !oyunPenceresi.current?.open) oyunPenceresi.current?.showModal();
  }, [d.pencere]);
  const hazir = d.yukleme >= 1 && !d.hata,
    yaya = d.mod === "yaya";
  return (
    <main className={s.ekran}>
      <canvas ref={tuval} className={s.tuval} hidden aria-label="Halkalı sokakları" />
      {!hazir && (
        <div className={s.acilis} role="status">
          <h1 className={s.ad}>Halkalı</h1>
          {d.hata ? (
            <p className={s.hata}>{d.hata}</p>
          ) : (
            <>
              <div className={s.serit} aria-hidden>
                <i style={{ transform: `scaleX(${d.yukleme})` }} />
              </div>
              <p>Sokaklar kuruluyor, %{Math.round(d.yukleme * 100)}</p>
            </>
          )}
        </div>
      )}
      {hazir && (
        <>
          <div className={s.ust}>
            {d.sokak && (
              <p className={s.sokak}>
                <b>{d.sokak}</b>
                <span>Halkalı</span>
              </p>
            )}
            <YolTarifi yol={d.yol} yer={d.yer} birak={() => oyun.current?.tarifBirak()} />
          </div>
          {!yaya && (
            <p className={s.hiz}>
              <b>{Math.round(d.hiz)}</b> km/s{" "}
              <span className={s.vites} aria-label="Vites">
                {d.vites || "1"}
              </span>
            </p>
          )}
          <p key={d.mod} className={s.tuslar}>
            {yaya
              ? "W A S D yürü, Shift koş, sürükleyerek bak, E bin, otur ya da al, P fotoğraf, K defter, N harita, O ayarlar"
              : "W A S D sür, boşluk el freni, E in, H korna, L far, C kamera, R yola dön, P fotoğraf, K defter, N harita, O ayarlar"}
          </p>
          {d.uyari ? (
            <p className={s.oneri} role="status">
              {d.uyari}
            </p>
          ) : (
            d.oneri && (
              <button
                type="button"
                className={s.oneri}
                onClick={(e) => {
                  e.currentTarget.blur();
                  oyun.current?.girdi.olay("bin");
                }}
              >
                <kbd>E</kbd>
                {d.oneri}
              </button>
            )
          )}
          <Dokunma
            yaya={yaya}
            elle={a.vites === "elle"}
            dokun={(g) => oyun.current?.girdi.dokun(g)}
            korna={(a) => oyun.current?.girdi.kornaBas(a)}
            olay={(o) => oyun.current?.girdi.olay(o)}
          />
          {acik?.harita && <KucukHarita harita={acik.harita} saat={d.saat} ac={() => acik.girdi.olay("harita")} />}
          {d.sessiz && <p className={s.sessiz}>Ses kapalı, M açar</p>}
          {d.bilgi && <p className={s.bilgi}>{d.bilgi}</p>}
          {olcum ? (
            <div className={`${s.kart} ${"metin" in olcum ? s.sonuc : ""}`} role="status">
              {"metin" in olcum ? (
                <>
                  <pre>{olcum.metin}</pre>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(olcum.metin).then(
                        () => setOlcum({ ...olcum, kopya: "Kopyalandı" }),
                        () => setOlcum({ ...olcum, kopya: "Kopyalanamadı, yazıyı seçip kopyala" }),
                      )
                    }
                  >
                    {olcum.kopya ?? "Kopyala"}
                  </button>{" "}
                  <button type="button" className={s.ikinci} onClick={() => setOlcum(undefined)}>
                    Kapat
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Hız ölçülüyor, {olcum.durak} / {olcum.toplam}
                  </p>
                  <button type="button" onClick={() => olcumIptal.current?.abort()}>
                    İptal
                  </button>
                </>
              )}
            </div>
          ) : d.agir ? (
            <div className={s.kart} role="alert">
              <p>Seçtiğin görüntü kalitesi bu bilgisayara ağır geliyor. Otomatik, akıcı çalışan en iyi görüntüyü kendi bulur.</p>
              <button
                type="button"
                onClick={() => {
                  setD((e) => ({ ...e, agir: undefined }));
                  degis({ kalite: "oto" });
                }}
              >
                Otomatiğe geç
              </button>{" "}
              <button type="button" className={s.ikinci} onClick={() => setD((e) => ({ ...e, agir: undefined }))}>
                Böyle kalsın
              </button>
            </div>
          ) : (
            d.kart && (
              <div className={s.kart} role="note">
                <p>{d.kart}</p>
                <button type="button" onClick={() => setD((e) => ({ ...e, kart: undefined }))}>
                  Anladım
                </button>
              </div>
            )
          )}
          <p className={s.cevir}>Telefonu yan çevir</p>
        </>
      )}
      <p className={s.kaynak}>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap katkıcıları
        </a>{" "}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            oyun.current?.girdi.birak();
            pencere.current?.showModal();
          }}
        >
          Emeği geçenler
        </button>{" "}
        {hazir && (
          <button
            type="button"
            className={s.ayarDugme}
            onClick={(e) => {
              e.currentTarget.blur();
              oyun.current?.girdi.olay("ayar");
            }}
          >
            Ayarlar
          </button>
        )}
        {hazir && (
          <button
            type="button"
            className={s.ayarDugme}
            onClick={(e) => {
              e.currentTarget.blur();
              oyun.current?.girdi.olay("defter");
            }}
          >
            Defter
          </button>
        )}
      </p>
      <dialog
        ref={oyunPenceresi}
        className={`${s.pencere} ${d.pencere === "harita" ? s.genis : d.pencere === "defter" ? s.defter : ""}`}
        onClose={() => setD((e) => ({ ...e, pencere: undefined }))}
      >
        <h2>{d.pencere === "harita" ? "Halkalı haritası" : d.pencere === "defter" ? "Keşif defteri" : "Ayarlar"}</h2>
        <form method="dialog">
          {d.pencere === "harita" && acik?.harita ? (
            <BuyukHarita
              harita={acik.harita}
              git={(x, z) => {
                acik.git(x, z);
                kapat();
              }}
              tarif={(x, z, ad) => {
                const oldu = acik.tarifVer(x, z, ad);
                if (oldu) kapat();
                return oldu;
              }}
              birak={() => {
                acik.tarifBirak();
                kapat();
              }}
            />
          ) : d.pencere === "defter" && acik ? (
            <DefterSayfasi
              defter={acik.defter}
              harita={acik.harita}
              tarif={(x, z, ad) => {
                const oldu = acik.tarifVer(x, z, ad);
                if (oldu) kapat();
                return oldu;
              }}
            />
          ) : (
            <>
              <Ayarlar a={a} saat={saat} cizen={d.cizen} degis={degis} olc={olc} />
              <button>Kapat</button>
            </>
          )}
        </form>
      </dialog>
      <dialog ref={pencere} className={s.pencere}>
        <h2>Emeği geçenler</h2>
        <ul>
          {EMEK.map(([a, b, u]) => (
            <li key={a}>
              <b>{a}</b>{" "}
              <a href={u} target="_blank" rel="noreferrer">
                {b}
              </a>
            </li>
          ))}
        </ul>
        <form method="dialog">
          <button>Kapat</button>
        </form>
      </dialog>
    </main>
  );
}
