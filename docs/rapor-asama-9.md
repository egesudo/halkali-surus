# Aşama 9 raporu: Halkalı dünya yenilemesi

Tarih: 31 Aralık 2026. Dal: `asama-9-yenileme`. Ayrıntılı kararlar: `docs/superpowers/kararlar.md`, plan: `docs/superpowers/plans/2026-12-31-asama-9-yenileme.md`.

Ölçümlerin hepsi ekran kartı olmayan bir sunucuda yapıldı. Çağrı, üçgen, bellek ve indirme sayıları gerçektir; **kare hızı (fps) ölçülmedi**, çünkü burada gerçek bir ekran kartı yok.

## 1. Başlangıçtaki yapı

Oyun çalışıyordu ve korunmaya değerdi: Next.js statik çıktı, Three.js çizim, Rapier fizik, OSM'den üretilen 250 m'lik parçalar, uzaklığa göre ayrıntı, iki katlı gölge, süspansiyonlu araçlar, hasar, trafik ışıkları, yayalar, hava ve gece. Sıfırdan yazılmadı, sistem sökülmedi.

## 2. Bulunan sorunlar

- Harita, Halkalı Merkez Mahallesi'nin kuzeyini ve doğusunu kesiyordu.
- Bütün şehirde 12 tabela vardı; OSM'deki dükkân türleri kullanılmıyordu.
- Yayalar hep tek yürüyordu; durak, dükkân ve şemsiye yoktu.
- Trafik şerit değiştirmiyordu, ışıklar birbirinden habersizdi, yoğunluk yalnız saate bağlıydı.
- Ağaç yaprakları saydam değildi, dörtgen parçalar gibi duruyordu.
- Yamaçlardaki kaldırımlar yola doğru yana yatıktı, geçit başlarında dalgalıydı.
- Gezdikçe levha dokuları bellekte birikiyordu.
- Yağmurda insanlar dışarıda oturmaya devam ediyordu.

## 3. Yapılanlar

Yukarıdaki sekiz sorunun hepsi giderildi. Ek olarak hız ve park levhaları, ilan panoları, şantiyelerde beton iskelet ve vinç, apartman levhaları, fıstık çamları ve ayarlara **Trafik ve kalabalık** seçimi (Sakin, Normal, Yoğun) geldi.

## 4. Yeni ve değişen dosyalar

- Yeni oyun dosyaları: `src/ortak/dukkan.ts`, `src/oyun/dunya/levhalar.ts`, `santiye.ts`, `tac.ts`, `depo.ts`, `src/oyun/yaya/ugrak.ts`, `semsiye.ts`
- Yeni araçlar: `araclar/dalga.ts` (yeşil dalga), `araclar/yaprak.py` (yaprak dokusu); yeni doku `public/varlik/doku/yaprak.webp`
- Çok değişenler: `araclar/arazi.ts`, `araclar/trafik.ts`, `src/oyun/trafik/trafik.ts`, `src/oyun/yaya/yuruyus.ts`, `insanlar.ts`, `src/oyun/dunya/esya.ts`, `malzeme.ts`, `simge.ts`, `src/oyun/ayarlar.ts`, `src/bilesen/Ayarlar.tsx`
- Yeni sınamalar: `test/dukkan.test.ts`, `levhalar.test.ts`, `depo.test.ts`; trafik, yaya, zaman ve bütçe sınamaları genişledi
- Yeni paket eklenmedi.

## 5. OSM kapsamı ve işlenişi

- Kutu 41,0145–41,0465 K, 28,7625–28,8118 D: 4,1 × 3,55 km, 284 parça. **Halkalı Merkez Mahallesi sınırının tamamı** içeridedir ve sınanır.
- 9.739 bina (1.171'inin gerçek yüksekliği var, kalanı kat sayısı ya da türden tahmin), 345,2 km yol, 490 yaya geçidi, 5.266 şerit, 1.876 kavşak, 58 ışıklı kavşak, türü OSM'den gelen 169 dükkân.
- Halk arasında Halkalı sayılan komşu mahallelerin tamamı **iddia edilmiyor**; yalnız kutunun içinde kalan bölümleri var.
- Kaynaklar: OpenStreetMap (ODbL), OSM'de eksik bina izleri için Overture/Microsoft (ODbL), yükseklik için Copernicus DEM. Künye oyunda hep görünür.
- Harita üretimi yaklaşık 7 dakikadan 1 dakika 20 saniyeye indi.

## 6. Üç boyutlu çevre

Yeni yaprak tacı ışığı hacim olarak alır ve rüzgârda hafif sallanır; her ağacın yeşili biraz farklıdır. Kaldırım yolun kotunda gider: %35'ten fazla yana yatan ölçüm noktası 881'den 354'e indi (104.938 noktada).

## 7. Türkiye'ye özgü ayrıntılar

24 dükkân türü (bakkal, fırın, kasap, eczane, berber, kuaför, çay ocağı, lokanta, dönerci, pastane, oto yıkama, oto tamir, kırtasiye, telefoncu, tekel bayii, pet shop ve diğerleri), Türkçe harfleri doğru uydurma adlar, yana çıkan tabelalar, "... APT." levhaları. Gerçek marka yoktur.

## 8. Trafik ve yayalar

- Trafik: 30 km'lik yan yana şeritte güvenli şerit değiştirme ve sinyal; 14 cadde grubunda yeşil dalga (yeşilde varan pay %36'dan %82'ye, boş yol hesabı); yoğunluk ayara, saate ve yolun sınıfına göre değişir.
- Yayalar: çiftler, durakta bekleyenler, dükkâna girip çıkanlar, boy farkı, yağmurda şemsiye, kapıların çok olduğu yerde daha kalabalık.
- Bunlar kurala dayalı davranışlardır; yapay zekâ değildir.

## 9. Çarpışma ve fizik

Araç fiziği gözden geçirildi, değiştirilmedi. Şantiye yapıları, levha ve pano direkleri çarpışmaya katıldı. Sınamada trafik araçları birbirine girmedi ve kırmızıda geçmedi (dört bölge, Basın Ekspres'te 5 dakika dahil).

## 10. Başarım

| | Önce | Şimdi | Sınır |
|---|---|---|---|
| En ağır görünüm, üçgen | 3,88 milyon | 2,97 milyon | 4 milyon |
| En çok çizim çağrısı | 421 | 549 | 700 |
| İlk yükleme | 20,5 MB | 21,1 MB | 30 MB |

- Çizim çağrısı ve ilk yükleme **arttı**: yeni levha, şantiye ve ağaç türlerinin karşılığıdır, sınırın içindedir.
- Şehir turunda doku sayısı 187'den 332'ye çıkıyordu. Düzeltmeden sonra aynı türden turda 191'den 231'e, bir tur daha atınca 242'ye geldi; artış yavaşladı, tam sıfırlanmadı.
- "Yoğun" ayarıyla iş çıkışında ölçülen iki ağır yer de sınırın içinde.

## 11. Yapım ve sınama

@@SINAMA@@

## 12. Kalan sınırlar

- Gerçek ekran kartında kare hızı, ses ve oyun kolu burada denenemedi.
- Kıyafetler mevsime göre değişmez; insan modelleri sabit giysilidir.
- Bina yüksekliklerinin çoğu, levha yerleri, şantiye yapıları ve dükkân adları tahmin ya da uydurmadır; haritada yoktur.
- Dar ve dik bazı ara sokaklarda kaldırım hâlâ yana yatıktır.
- Dükkânların içi gezilemez; yaya kapıdan girince görünmez olur, sonra geri çıkar.
