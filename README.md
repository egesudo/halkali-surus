# Halkalı Serbest Sürüş

Gerçek Halkalı haritasında tarayıcıda oynanan serbest sürüş oyunu. Next.js, Three.js, Rapier.

- Tasarım: `docs/superpowers/specs/`
- Yapım planı: `docs/superpowers/plans/`
- Alınan kararlar: `docs/superpowers/kararlar.md`
- 1. Karadut – Arifbey kavşağı gerçek görünümüyle elle modellendi: `docs/rapor-karadut.md`
- Yeni kopyada önce `npm install`, `npm run harita` (harita dosyaları git dışında, `veri/` içinden üretilir). Doku ve modeller `public/varlik` içinde hazırdır; yeniden üretmek için `npm run varlik`, `npm run tasit`, `npm run yasam`, ardından `npm run sikistir` (ekran kartı biçimi KTX2)
- Vercel, `vercel.json` ile her yayında haritayı da üretir
- `npm run osm` verilen kutunun OSM verisini `veri/osm/` altına indirir ve GeoJSON'a çevirir (`docs/rapor-osm-paketi.md`)
- `npm run dev` geliştirme, `npm run build` sunucusuz çıktı (`out/`), `npm run yayin` tek klasörlük paket (`yayin/`)
- Adres seçenekleri: `?kalite=yuksek|orta|dusuk`, `&saat=21.5`, `&hava=acik|bulutlu|yagmurlu|sisli|karli`, `&mevsim=ilkbahar|yaz|sonbahar|kis`, `&orten=0` (binaların ardını da çizer; karşılaştırma için), `&debug`
- `npx vitest run` ve `npx playwright test --trace off` sınamalar

## Neler var

- Harita: 4,1 × 3,55 km, Halkalı Merkez Mahallesi'nin tamamı ve çevresi; Halkalı Meydan ve 1. Karadut Sokak giydirilmiş binalarla ayrıntılı
- Araç: 8 taşıt (ana araç 1964 Cadillac DeVille), lastik gerilmesi, zemine ve ıslaklığa göre tutuş, elle vites, ABS/çekiş/savrulma önleyici, oyun kolu
- Çarpışma: ezilen ve çizilen kaporta, kıvılcım, lastik izi ve dumanı, savrulan konteyner ve kasalar
- Sokak: 24 tür dükkân, tabela ve apartman levhaları, hız ve park levhaları, ilan panoları, şantiyeler (adlar uydurma)
- İnsan: ikili yürüyen, durakta bekleyen, dükkâna giren, yağmurda şemsiye açan; kaçan, çarpılınca düşüp kalkan yayalar
- Mevsim: dört mevsim, kar ve buz; otomatikte gerçek takvimi izler. Karda teker ve ayak izi kalır, iz tutuşu değiştirir
- Hasar: ezik, yamulan teker, kopan parça; R onarır
- Sürücü: direksiyonu tutan, el değiştiren kişi; DeVille'de içeriden görünüm (C) ve çalışan hız göstergesi
- Yol: kıvrılan sokaklar, OSM'de kayıtlı kasisler, kilit taşlı sokaklar, kazı izi; dar sokakta gök payına göre ışık
- Keşif defteri (K): görülen yerler, yaşanan anlar, fotoğraflar (P)
- Trafik: şerit değiştirme, yeşil dalga, saate ve sokağa göre yoğunluk; ayarlarda Sakin, Normal, Yoğun
- Işık: gerçek güneş ve ay yolu, hava durumu, ıslak yolda yansıma, iki katlı gölge, sokak lambaları

## Kod düzeni

- `src/oyun/oyun.ts` kare döngüsü; `src/oyun/sistem/` kurulum, yükleme, denetim, fizik, sokak, görünüm, etki, duyum
- `src/oyun/fizik/` araç ve dünya; `src/oyun/dunya/` harita parçaları; `src/oyun/trafik/`, `src/oyun/yaya/`; `src/oyun/goruntu/` ışık, gölge, kalite; `src/oyun/arac/` taşıt modelleri; `src/oyun/girdi/`
- `src/isci/` parça işçisi; `araclar/` haritayı ve varlıkları üreten araçlar; `src/bilesen/` arayüz

Harita verisi © OpenStreetMap katkıcıları (ODbL). OSM'de eksik olan 2.262 bina izi: Overture Maps Foundation, Microsoft (ODbL), `veri/ek-binalar.json` (`araclar/ek-bina.py` ile yenilenir).

İşletme türleri, adları ve yerleri: OSM ve `veri/yerler.json` (`araclar/yerler.py` ile yenilenir; Overture Maps Foundation, sürüm 2026-12-16.0). Kayıtların lisansı kaynağına göre değişir: Meta, Microsoft, Uberall CDLA-Permissive 2.0; Foursquare Apache 2.0; AllThePlaces CC0. Foursquare bildirimi ve yapılan değişiklikler `public/lisans/yerler.txt` dosyasında. Telefon, adres ve kişi bilgisi alınmaz. Yerinde doğrulanan bilgiler `veri/gozlem.json` dosyasına yazılır ve her kaynağın önüne geçer. `npm run kaynak` hangi bilginin gerçek, hangisinin tahmin olduğunu gösteren haritayı çizer (`docs/kaynak-haritasi.webp`).

Arazi yüksekliği: Copernicus DEM GLO-30, `veri/arazi.json` (`araclar/dem.py` ile yenilenir). © DLR e.V. 2010–2014 ve © Airbus Defence and Space GmbH 2014–2018, Avrupa Birliği ve ESA'nın COPERNICUS programı kapsamında sağlanmıştır; bütün hakları saklıdır.
