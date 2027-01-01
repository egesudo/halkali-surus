# OSM paketi entegrasyon raporu

Verilen paket (entegrasyon istemi, Overpass sorgusu, iğne noktası) bugünkü oyuna bağlandı. Oyun zaten gerçek OpenStreetMap verisinden kurulan bir harita hattı kullanıyordu ve paketin kutusu bu haritanın tamamen içinde. Bu yüzden hiçbir sahne ya da sistem yeniden yazılmadı; paket ayrı bir kaynak olarak eklendi, oyunla karşılaştırıldı ve yalnız eksik çıkanlar tamamlandı.

![1. Karadut Sokağı'ndaki başlangıç ve Kent Meydanı](osm-paketi.webp)

## Sayılar

| | Adet |
| --- | --- |
| Ham OSM nesnesi | 3.325 |
| Dönüşen | 3.324 |
| Yol | 998 |
| Bina | 2.009 |
| İlgi noktası (POI) | 284 (164'ünün adı var) |
| Park, çim, su gibi alan | 128 |
| Atlanan | 1: geometrisi olmayan otobüs hattı ilişkisi 21672871 |

Yolların 368'inde ad, 328'inde tek yön, 55'inde şerit sayısı, 54'ünde yüzey, 11'inde hız sınırı yazılı; `access` etiketi bu kutuda hiçbir yolda yok. Bina yüksekliği yalnız 37 binada haritadan geliyor; 1.967 binanınki tahmin ve dosyada `generated_visual_estimate: true` ile işaretli. 5 yapı (yer altı ya da yolla çakışan) oyunda çizilmiyor, yükseklik de taşımıyor.

## Veri nereden geldi

**Overpass sunucusuna ulaşılamadı** (bağlantı düşüyor). Aynı veri OpenStreetMap'in kendi sunucusundan alındı, sorgudaki süzgeç uygulandı ve aynı biçimde kaydedildi. `npm run osm` önce yine Overpass'ı dener. Bu iki yolun sonucu yan yana karşılaştırılamadı.

| Dosya | İçinde |
| --- | --- |
| `veri/osm/osm_raw.json` | Ham cevap, dokunulmamış etiketler |
| `veri/osm/halkali_map.geojson` | Dönüştürülmüş harita, [boylam, enlem] |
| `veri/osm/ozet.json` | Sayılar, atlananlar, oyunla fark |

Etiketler `tags` altında olduğu gibi durur; oyunun verdiği genişlik (`game_width_m`) ve yükseklik (`game_height_m`) ayrı alanlardadır. Genişlikler yol sınıfından ya da şerit sayısından hesaplanır, ölçü değildir; `araclar/yollar.ts` içindeki tablodan ayarlanır.

## Oyunda ne değişti

- **Başlangıç:** oyun iğnenin olduğu yerde, 1. Karadut Sokağı'nda başlıyor. Önceden Yunus Emre Caddesi'ndeydi.
- **Kent Meydanı** ve alan olarak çizilmiş öteki yaya meydanları artık döşeli meydan; içlerindeki çim adaları çim. Önceden boş arsaydı.
- **Çok parçalı alanlar:** haritada birkaç çizgiyle çizilmiş mezarlık, çim, site ve bir bina artık geliyor.
- **86 yeni yer** aramada ve keşif defterinde: eczaneler, aile sağlığı merkezleri, kütüphane, kafeler, esnaf. Bir binaya bağlanamadıkları için görünmüyorlardı. 1.481 yerin 487'si OSM kimliğini taşıyor.
- Yer altındaki metro peronları yüzeye çizilmiyor. Meydandaki kule apartman gibi görünmüyor.
- Uzakta toprağa gömülü duran iki alçak çatı düzeldi.

## İstemin maddeleri

| İstenen | Durum |
| --- | --- |
| Sıfır noktası | Oyunun sabit sıfır noktası (41.0265, 28.7805) korundu. İstem, projenin kendi düzenindeki karşılığına izin veriyor; iğne bu düzende x = 1380,3, z = −999,8 m. Taşınsaydı kayıtlı bütün konumlar kayardı |
| Metre tabanlı yerel izdüşüm, içe aktarırken | Vardı, korunuyor |
| Kavşaklar düğümlerden, yol–bina çakışması | Vardı, korunuyor |
| 250–500 m parçalar | Vardı: 250 m |
| Harita kenarı | Vardı: görünmez duvar |
| Kimlik ve tekrar | `osm_type`, `osm_id`; yeniden çevirince aynı sonuç, yinelenen yok |
| Bozuk geometri | Düzeltilmez, nedeniyle birlikte atlanır ve yazılır |
| OSM ve ODbL künyesi | Ekranda her zaman görünür, GeoJSON'un içinde de yazar |
| Yeni paket | Kurulmadı |

## Nasıl sınandı

`test/osm-paket.test.ts`: dönüşüm, koordinat sırası, delik ve çok parçalı alan, bozuk geometri, tekrar, tahmin işareti, iğne, yer kimlikleri; ayrıca paketteki her yol ve binanın oyunda da bulunduğu. `e2e/baslangic.spec.ts`: oyun tarayıcıda iğnenin 6 metre içinde, 1. Karadut Sokağı'nda başlıyor ve künye görünüyor.

Birim sınamaları: 352 geçti. Tarayıcı sınamaları: 41 geçti, 25 telefon sınaması atlandı. İlk koşuda üç sınama düştü; üçü de sınamanın kendi kusuruydu: künye iki yerde bulunuyordu, resim sınaması da oyunun artık başlamadığı sokağı yüklenmeden çekiyordu. Düzeltilip yeniden koşuldu, eşikler değişmedi.

## Kalan belirsizlikler

- Zincir markaların adı önceki karara uyarak yazılmıyor; kimlikleri GeoJSON'da duruyor.
- Kent Meydanı'ndaki kulenin yüksekliği ve biçimi haritada yok; oyundaki görünüşü tahmin.
- Haritada adı olan bir yer kapanmış ya da taşınmış olabilir.
