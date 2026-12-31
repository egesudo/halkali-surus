# Halkalı Serbest Sürüş

Gerçek Halkalı haritasında tarayıcıda oynanan serbest sürüş oyunu. Next.js, Three.js, Rapier.

- Tasarım: `docs/superpowers/specs/`
- Yapım planı: `docs/superpowers/plans/`
- Alınan kararlar: `docs/superpowers/kararlar.md`
- Yeni kopyada önce `npm install`, `npm run harita` (harita dosyaları git dışında, `veri/` içinden üretilir). Doku ve modeller `public/varlik` içinde hazırdır; yeniden üretmek için `npm run varlik`, `npm run tasit`, `npm run yasam`
- Vercel, `vercel.json` ile her yayında haritayı da üretir
- `npm run dev` geliştirme, `npm run build` sunucusuz çıktı (`out/`), `npm run yayin` tek klasörlük paket (`yayin/`)
- Adres seçenekleri: `?kalite=yuksek|orta|dusuk`, `&saat=21.5`, `&hava=acik|bulutlu|yagmurlu|sisli`, `&debug`
- `npx vitest run` ve `npx playwright test --trace off` sınamalar

## Neler var

- Harita: 3 km'lik gerçek Halkalı; Halkalı Meydan ve 1. Karadut Sokak giydirilmiş binalarla ayrıntılı
- Araç: 7 taşıt, lastik gerilmesi, zemine ve ıslaklığa göre tutuş, elle vites, ABS/çekiş/savrulma önleyici, oyun kolu
- Çarpışma: ezilen ve çizilen kaporta, kıvılcım, lastik izi ve dumanı, savrulan konteyner ve kasalar
- İnsan: kaçan, çarpılınca düşüp kalkan yayalar
- Işık: gerçek güneş ve ay yolu, hava durumu, ıslak yolda yansıma, iki katlı gölge, sokak lambaları

## Kod düzeni

- `src/oyun/oyun.ts` kare döngüsü; `src/oyun/sistem/` kurulum, yükleme, denetim, fizik, sokak, görünüm, etki, duyum
- `src/oyun/fizik/` araç ve dünya; `src/oyun/dunya/` harita parçaları; `src/oyun/trafik/`, `src/oyun/yaya/`; `src/oyun/yansima/`
- `src/isci/` parça işçisi; `araclar/` haritayı ve varlıkları üreten araçlar; `src/bilesen/` arayüz

Harita verisi © OpenStreetMap katkıcıları (ODbL). OSM'de eksik olan 2.262 bina izi: Overture Maps Foundation, Microsoft (ODbL), `veri/ek-binalar.json` (`araclar/ek-bina.py` ile yenilenir).

Arazi yüksekliği: Copernicus DEM GLO-30, `veri/arazi.json` (`araclar/dem.py` ile yenilenir). © DLR e.V. 2010–2014 ve © Airbus Defence and Space GmbH 2014–2018, Avrupa Birliği ve ESA'nın COPERNICUS programı kapsamında sağlanmıştır; bütün hakları saklıdır.
