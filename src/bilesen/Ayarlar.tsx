"use client";
import { YOGUNLUK, type Ayar, type Yogunluk } from "@/oyun/ayarlar";
import { HAVA_ADLARI, type HavaSecimi } from "@/oyun/hava";
import { kartUyarisi, type EkranKarti } from "@/oyun/goruntu/ekran-karti";
import { MEVSIM_ADLARI, type MevsimSecimi } from "@/oyun/mevsim";
import { saatYaz } from "@/oyun/zaman";
import s from "./Ayarlar.module.css";

const GORUNTU: [Ayar["kalite"], string][] = [
    ["oto", "Otomatik"],
    ["yuksek", "Yüksek"],
    ["orta", "Orta"],
    ["dusuk", "Düşük"],
  ],
  SAAT: [number, string][] = [
    [7, "Sabah"],
    [13, "Öğle"],
    [19.2, "Gün batımı"],
    [22, "Gece"],
  ];
export default function Ayarlar({
  a,
  saat,
  cizen,
  degis,
  olc,
}: {
  a: Ayar;
  saat: number;
  cizen?: EkranKarti;
  degis(a: Partial<Ayar>): void;
  /** Hiz olcumunu baslatir. */ olc(): void;
}) {
  const oneri = cizen && kartUyarisi(cizen);
  return (
    <div className={s.liste}>
      <div className={s.satir}>
        <label htmlFor="ayar-saat">Saat</label>
        <b aria-hidden>{saatYaz(saat)}</b>
        <input
          id="ayar-saat"
          type="range"
          min={0}
          max={23.75}
          step={0.25}
          value={Math.min(23.75, saat)}
          aria-valuetext={saatYaz(saat)}
          onChange={(e) => degis({ saat: Number(e.target.value) })}
        />
      </div>
      <div className={s.sec} role="group" aria-label="Hazır saatler">
        {SAAT.map(([v, ad]) => (
          <button key={ad} type="button" onClick={() => degis({ saat: v })}>
            {ad}
          </button>
        ))}
      </div>
      <label className={s.onay}>
        <input type="checkbox" checked={a.akis} onChange={(e) => degis({ akis: e.target.checked })} />
        Zaman ilerlesin
      </label>
      <fieldset className={s.goruntu}>
        <legend>Mevsim</legend>
        <div className={s.sec}>
          {(Object.entries(MEVSIM_ADLARI) as [MevsimSecimi, string][]).map(([v, ad]) => (
            <label key={v}>
              <input type="radio" name="mevsim" checked={a.mevsim === v} onChange={() => degis({ mevsim: v })} />
              <span>{ad}</span>
            </label>
          ))}
        </div>
        <p>Otomatik, bugünün tarihini izler. Kar yalnız kışın yağar; hemen görmek için havadan Karlı seç.</p>
      </fieldset>
      <fieldset className={s.goruntu}>
        <legend>Hava</legend>
        <div className={s.sec}>
          {(Object.entries(HAVA_ADLARI) as [HavaSecimi, string][]).map(([v, ad]) => (
            <label key={v}>
              <input type="radio" name="hava" checked={a.hava === v} onChange={() => degis({ hava: v })} />
              <span>{ad}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={s.goruntu}>
        <legend>Trafik ve kalabalık</legend>
        <div className={s.sec}>
          {(Object.entries(YOGUNLUK) as [Yogunluk, { ad: string }][]).map(([v, { ad }]) => (
            <label key={v}>
              <input type="radio" name="yogunluk" checked={a.yogunluk === v} onChange={() => degis({ yogunluk: v })} />
              <span>{ad}</span>
            </label>
          ))}
        </div>
        <p>Saate ve sokağa göre de değişir: caddeler iş çıkışında dolar, ara sokaklar gece boşalır.</p>
      </fieldset>
      <div className={s.satir}>
        <label htmlFor="ayar-ses">Ses düzeyi</label>
        <b aria-hidden>%{Math.round(a.ses * 100)}</b>
        <input
          id="ayar-ses"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(a.ses * 100)}
          onChange={(e) => degis({ ses: Number(e.target.value) / 100 })}
        />
      </div>
      <fieldset className={s.goruntu}>
        <legend>Vites</legend>
        <div className={s.sec}>
          {(["oto", "elle"] as const).map((v) => (
            <label key={v}>
              <input type="radio" name="vites" checked={a.vites === v} onChange={() => degis({ vites: v })} />
              <span>{v === "oto" ? "Otomatik" : "Elle"}</span>
            </label>
          ))}
        </div>
        {a.vites === "elle" && <p className={s.tus}>X vitesi büyütür, Z küçültür.</p>}
      </fieldset>
      <label className={s.onay}>
        <input type="checkbox" checked={a.yardim} onChange={(e) => degis({ yardim: e.target.checked })} />
        Sürüş yardımları (ABS, çekiş, savrulma önleyici, yokuş kalkış desteği)
      </label>
      <fieldset className={s.goruntu}>
        <legend>Görüntü kalitesi</legend>
        <div className={s.sec}>
          {GORUNTU.map(([v, ad]) => (
            <label key={v}>
              <input type="radio" name="kalite" checked={a.kalite === v} onChange={() => degis({ kalite: v })} />
              <span>{ad}</span>
            </label>
          ))}
        </div>
        <p>
          Otomatik, bilgisayarına uygun görüntüyü kendi bulur. Öbürlerinde seçtiğin kalite kalır, oyun çok yavaşlarsa yalnız
          çözünürlük iner. Kalite değişince sokaklar yeniden kurulur.
        </p>
        {oneri && <p className={s.cizen}>{oneri}</p>}
      </fieldset>
      <label className={s.onay}>
        <input type="checkbox" checked={a.gosterge} onChange={(e) => degis({ gosterge: e.target.checked })} />
        Kare hızını ve ekran kartını göster
      </label>
      <label className={s.onay}>
        <input type="checkbox" checked={a.ayna} onChange={(e) => degis({ ayna: e.target.checked })} />
        Araç içinde dikiz aynaları çalışsın (kare hızı düşükse kapat)
      </label>
      <fieldset className={s.goruntu}>
        <legend>Hız ölçümü</legend>
        <div className={s.sec}>
          <button type="button" onClick={olc}>
            Hız ölçümü yap
          </button>
        </div>
        <p>Beş yerde kare hızını ölçer, yaklaşık bir dakika sürer. Bitince olduğun yere dönersin.</p>
      </fieldset>
    </div>
  );
}
