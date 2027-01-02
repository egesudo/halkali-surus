# Yeni nesil, Paket C raporu: sürücü ve içeriden sürüş

## Ne değişti

- **Arabayı içeriden sürebiliyorsun.** DeVille'de C tuşunun dördüncü basışı seni koltuğa oturtuyor: direksiyon, iki el, kaput, cam çerçevesi ve çalışan hız göstergesi görünüyor. Ardından yeniden dış görünüme dönüyor.
- **Arabayı oynadığın kişi kullanıyor.** Eskiden modelin içine dökülmüş kıpırtısız bir sürücü vardı. Şimdi kendi kişin oturuyor; direksiyonu iki eliyle tutuyor, dönerken el değiştiriyor, gaza ve frene basıyor, elle viteste vites kolunu çekiyor. Çarpınca gövdesi savruluyor.
- **Direksiyon dönüyor.** Ön tekerle birlikte, gerçek oranına yakın.
- **Ayaklar yere basıyor.** 25 metre içindeki yayalar ve sen yokuşta, kaldırım kenarında ayağınızı yere uyduruyorsunuz; taban eğime yatıyor, ayak havada kalmıyor.

## Ölçümler

| Ne | Sonuç |
| --- | --- |
| İçeriden görünümde çizim | 412 (sınır 700); dış görünümden az, çünkü kamera alçakta |
| DeVille, yüksek ayrıntı | 71.763 üçgen (sınır 72.000) |
| Sedan ve hatchback'in dış çizgisi, yüksek ayrıntı | eskisiyle aynı (0 nokta fark) |
| Yokuşta duran kişinin parmak ucu ile yer arası | 3–12 mm (%25 eğimde) |
| Düz yerde iskelet | eskisiyle birebir aynı |

## Nasıl sınandı

- Birim sınamaları: 344 sınamanın 342'si ilk koşuda geçti. Kalan ikisi (`akis`, `yer-bagla`) makine doluyken süreye takıldı; tek başına koşunca dosyalarındaki 14 sınamanın hepsi geçti.
- Tarayıcı sınamaları: 80 sınamanın 50'si geçti, hiçbiri kalmadı; 30'u o ekran boyu için zaten atlananlar.
- Yeni sınamalar: `e2e/surucu.spec.ts` (eller simitte, içeriden sürüş, inince ayağa kalkma), `test/surucu.test.ts`, `test/insan.test.ts` (ayakların eğime uyması).

- Resimlerle bakılan haller: kar, gece yağmur, kaputu ve kapısı kopmuş araç, yan yatmış araç, tam kırık direksiyon, %25 yokuşta ayaklar.
- Böyle bulunup düzeltilenler: görüşü kapatan güneşlik, simidi tutmayan açık eller, göğsün arkasındaki boşluk, yanlış yöne yatmış koltuk sırtları.

## Kalan belirsizlikler

- İçeriden görünüm yalnız DeVille'de var. Ötekilerin iç döşemesi yakından bakmaya yetecek ayrıntıda değil.
- Dolmuş, otobüs, kamyonet ve motosiklette eski duran sürücü kaldı.
- Arabanın aynaları gerçek yansıma göstermiyor, yalnız göğü yansıtıyor; gerçek ayna sahneyi bir kez daha çizmek demek.
- Hız göstergesinin dışındaki göstergeler durağan.
- Parmaklar tek tek hareket etmiyor; el, simide kapanmış bir duruşla geliyor.
- Gerçek ekran kartında kare hızı ölçülmedi.
- Oyuna yeni paket girmedi.
