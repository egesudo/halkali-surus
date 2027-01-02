# Yeni nesil, Paket B raporu: kar ve darbe

## Kar

- Yerde kar varken oyuncunun tekerleri ve ayakları, trafik ve yayalar iz bırakıyor. Kar yağdıkça iz iki buçuk dakikada kapanıyor.
- Trafiğin kullandığı şeritler, sen oraya varmadan önce geçilmiş gibi izli geliyor.
- Yoğun karda yol artık neredeyse tam örtülüyor; hafif karda eskisi gibi yer yer asfalt görünüyor.
- İz sürüşü değiştiriyor: el değmemiş kar tutuşu azaltıp tekeri yavaşlatıyor, izde araba daha iyi tutuyor. Gece donunca tersi oluyor, buz en çok izde. Her teker kendi bastığı yere göre tutuyor.
- Teker karda toz yerine kar savuruyor.

## Darbe

- Sert çarpmada yakındaki teker yamuluyor: araba bir yana çekiyor, o köşe daha yumuşak yaylanıyor. En ağır hasarda bile sürülüyor; R onarıyor.
- DeVille'in ön ve arka tamponu, kaputu, kapıları ve aynaları kopabiliyor. Kaputun altında motor, kapının ardında kabin görünüyor. Kopan parça ezik haliyle yere düşüyor; en çok altı parça duruyor, 20 saniye sonra kalkıyor.
- Öteki araçlar eskisi gibi eziliyor ama parça düşürmüyor; modelleri henüz ayrılmadı.

## Ölçümler

| Ne | Sonuç |
| --- | --- |
| Kar izinin ek çizimi | karede en çok 2 küçük çizim; kar yokken 0 |
| İşlemci süresi (bu sunucuda) | 4 metrede bir ortalama 0,3–0,6 ms, en çok 7 ms; kar ilk tuttuğunda bir kez 10–20 ms |
| DeVille, yüksek ayrıntı | 71.525 üçgen (sınır 72.000) |
| Yeni modelin dış çizgisi | yüksek ayrıntıda 1 cm'lik ölçümde eskisiyle aynı (115.452 noktanın 9'u farklı) |
| İndirme | model dosyaları toplam 18 KB büyüdü |

## Nasıl sınandı

- 49 masaüstü tarayıcı sınamasının hepsi geçti. Yeni ikisi: karda sürüp izin ve tutuşun ölçülmesi; duvara üst üste vurup parçanın kopması ve R ile onarım. Arkada kalanı çizmeme sınamasının ikisi tam koşuda, aynı anda derleme yapıldığı için süreyi aştı; tek başına koşunca dördü de geçti, resim farkı 0.
- Birim sınamaları geçti. Yeni gelenler: olay yolu, bozulan tekerle sürüş, iz haritası, modelin üç ayrıntısındaki parçalar. İlk tam koşuda model üçgen sınırı aşılmıştı; model inceltildi, o dosya yeniden koşuldu.
- Karda ve çarpmada oyunun resimleri çekilip bakıldı. Böyle bulunup düzeltilenler: tampon kopunca havada kalan lambalar, alt yol sanılıp çizilmeyen şerit izleri, sürerken kesik kesik gelen şerit izleri.
- Telefon sınamaları kapsam dışı olduğu için atlandı.

## Kalan belirsizlikler

- Gerçek ekran kartında kare hızı ölçülmedi. Karlı zemin her noktada üç doku okuması daha yapıyor.
- İz yalnız oyuncunun çevresindeki 48 metrede tutuluyor; uzaklaşıp dönünce kendi izin silinmiş oluyor, şerit izleri yeniden geliyor.
- Kar kabarık bir katman değil; iz renk ve ışıkla görünüyor. Gerçek kalınlık, bu hali beğenilirse eklenecek.
- Oyuna yeni paket girmedi. Modeli yeniden üretmek için geliştirme ortamında Blender'ın Python modülü (bpy 5.3.1, ücretsiz) kullanıldı.
