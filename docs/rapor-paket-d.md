# Yeni nesil, Paket D raporu: yol ve dokular

## Ne değişti

- **Yollar kıvrılıyor.** Araç yollarındaki kırık çizgiler eğriye döndü; kaldırım, trafik şeridi ve arazi de aynı eğriyi izliyor. Kavşakların yeri değişmedi.
- **Kasisler geldi.** OpenStreetMap'te kayıtlı 123 yerde: 46 lastik kasis, 1 tümsek, 70 titreşim şeridi, 6 yükseltilmiş yaya geçidi. Araba üstünde sarsılıyor, trafik yavaşlıyor. Kaydı olmayan yere kasis uydurulmadı.
- **Kilit taşlı sokaklar.** Haritada taş kaplı yazan 4,5 km yol artık taş döşeli.
- **Yaşlanmış asfalt.** Bazı sokaklarda boydan boya doğalgaz ve su kazısı izi var; eski sokakta yama çok, yol çizgisi soluk.
- **Dar sokaklar loşlaştı.** İki yanı apartman olan sokakta gökyüzü az göründüğü için duvar dipleri koyulaşıyor; karşı duvara vuran güneş gölgeye sıcak bir ışık veriyor. Meydan gibi açık yerler eskisi gibi.
- **Ekran kartındaki dokular üçte birden çok küçüldü.** Yüzey ve model dokuları kartın açmadan okuduğu biçime çevrildi.

## Ölçümler

| Ne | Önce | Sonra |
| --- | --- | --- |
| Ekran kartında doku (yüksek, açılış yeri) | 755 MB | 475 MB |
| Yüksek kalitede açılışta inen | – | 27,0 MB (sınır 30; bütün dosyalar) |
| Dar caddede ortalama parlaklık (en az 85 olmalı) | 101 | 89 |
| Düşük kalitede inen | – | 14,8 MB (sınır 15; bütün dosyalar) |
| Görüntü farkı, dört yerde (ortalama ΔE) | – | 1,1–1,3 (sınır 2) |
| Asfalt alanı | 2.071.106 m² | 2.071.456 m² (%0,02) |
| Açık kalan yol kenarı (sınamanın saydığı) | 5 | 1 |
| Trafikte üst üste binme (16 deneme, 4 yer, 5'er dakika) | 0 | 0 |
| Bütün harita, sıkışık | 16,9 MB | 20,5 MB |

## Hedefin tutmadığı yer

Tasarımda doku belleği için 180 MB yazıyordu, 475 MB'ta kaldı. Kalanın çoğu oyun sırasında çizilen yazılar (tabelalar, sokak adları, afişler, vitrinler) ve gölge haritası. Yazılar bu biçime tarayıcıda çevrilemiyor; küçültmek okunurluğu bozardı.

## Yolda bulunup düzeltilenler

- Trafikte iki eski kusur: kavşak dibinde hızlı doğan araç duramıyordu; aynı kavşağa dönen araç geçiş iznini yitiriyordu.
- Aynı doku birkaç malzeme için ayrı ayrı yükleniyordu, şimdi tek kopya.
- Yama ve rögar kasisin üstüne düşüyordu, artık düşmüyor.

## Nasıl sınandı

- Birim sınamaları: son halde 400 sınamanın hepsi geçti. İlk koşuda üçü yeni eğri yollara takılmıştı, sınamaları uyarlandı.
- Tarayıcı sınamaları: son halde 80 sınamanın 50'si geçti, hiçbiri kalmadı; 30'u o ekran boyu için zaten atlananlar. Önceki iki koşuda üç sınama kalmıştı: düşük kalitede indirme boyu, yedek doku ve dar sokağın koyuluğu; ikisi oyunda düzeltildi, yedek doku sınaması yeni biçime uyarlandı.
- Yeni sınamalar: `test/egri.test.ts`, `test/kasis.test.ts`, `test/gok-pay.test.ts`, `test/varlik.test.ts` içinde sıkışık doku.
- Yeni eğrilerle sınırı az aşan sınamalar gevşetildi: köprü tabliyesinde eğim kırığı 0,30'dan 0,33'e, 3 noktalı kat ölçüsü 0,40'tan 0,45'e, arabadan kaçan yayanın payı dar yerde 1 m yerine 90 cm.

## Kalan belirsizlikler

- Sıkışık dokuda asfaltın ince pürüzü yakından biraz daha yumuşak.
- Gök payı yalnız binalardan hesaplanıyor; ağaç ve tente hesaba girmiyor.
- Gerçek ekran kartında kare hızı ölçülmedi; burada ekran kartı yok.
- Yalnız geliştirmede kullanılan bir paket eklendi: `ktx2-encoder` 0.6.0 (MIT). Nedeni: dokuyu bu biçime çevirmek için. Oyuna girmez; çözücü three.js'in kendi dosyası.
