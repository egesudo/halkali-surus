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

Aşama sonunda oyunu süren bir denetim programıyla yapılan turlarda şunlar da çıktı:

- 711 bina asfaltın üstüne taşıyordu; bazı sokaklar yarı yarıya duvarla kapalıydı.
- Yan sokağın eğimli bir caddeye bağlandığı bazı köşelerde aracın çıkamadığı dik basamaklar vardı.
- Apartman giriş basamağı dar sokakta asfalta çıkıyordu; bazı direk ve ağaçlar üstlerinden geçen köprüyü deliyordu.
- Bir dükkân tezgâhı yaya geçidinin ağzını kapatmıştı; duvar dibindeki yaya üstüne gelen araçtan kaçamıyordu.

## 3. Yapılanlar

Yukarıdaki sorunlar giderildi (dik köşelerin bir bölümü duruyor, bkz. 12. başlık). Ek olarak hız ve park levhaları, ilan panoları, şantiyelerde beton iskelet ve vinç, apartman levhaları, fıstık çamları ve ayarlara **Trafik ve kalabalık** seçimi (Sakin, Normal, Yoğun) geldi.

## 4. Yeni ve değişen dosyalar

- Yeni oyun dosyaları: `src/ortak/dukkan.ts`, `src/oyun/dunya/levhalar.ts`, `santiye.ts`, `tac.ts`, `depo.ts`, `src/oyun/yaya/ugrak.ts`, `semsiye.ts`
- Yeni araçlar: `araclar/geri.ts` (yola taşan binaları geri çeker), `araclar/dalga.ts` (yeşil dalga), `araclar/yaprak.py` (yaprak dokusu); yeni doku `public/varlik/doku/yaprak.webp`
- Çok değişenler: `araclar/arazi.ts`, `araclar/trafik.ts`, `src/oyun/trafik/trafik.ts`, `src/oyun/yaya/yuruyus.ts`, `insanlar.ts`, `src/oyun/dunya/esya.ts`, `malzeme.ts`, `simge.ts`, `src/oyun/ayarlar.ts`, `src/bilesen/Ayarlar.tsx`
- Yeni sınamalar: `test/dukkan.test.ts`, `levhalar.test.ts`, `depo.test.ts`, `geri.test.ts`; trafik, yaya, zaman ve bütçe sınamaları genişledi
- Yeni paket eklenmedi.

## 5. OSM kapsamı ve işlenişi

- Kutu 41,0145–41,0465 K, 28,7625–28,8118 D: 4,1 × 3,55 km, 284 parça. **Halkalı Merkez Mahallesi sınırının tamamı** içeridedir ve sınanır.
- 9.739 bina (1.171'inin gerçek yüksekliği var, kalanı kat sayısı ya da türden tahmin), 345,2 km yol, 490 yaya geçidi, 5.266 şerit, 1.876 kavşak, 58 ışıklı kavşak, türü OSM'den gelen 169 dükkân.
- Halk arasında Halkalı sayılan komşu mahallelerin tamamı **iddia edilmiyor**; yalnız kutunun içinde kalan bölümleri var.
- Kaynaklar: OpenStreetMap (ODbL), OSM'de eksik bina izleri için Overture/Microsoft (ODbL), yükseklik için Copernicus DEM. Künye oyunda hep görünür.
- Yola taşan 1.816 binanın yola bakan kenarı geri çekildi (toplam 11.667 m², bir binada en çok %37). OSM'de yol genişliği çoğunlukla yazmadığı için genişlik tahmindir; bina izi bu tahmine uyduruldu.
- Harita üretimi yaklaşık 7 dakikadan 1 dakika 20 saniyeye indi.

## 6. Üç boyutlu çevre

Yeni yaprak tacı ışığı hacim olarak alır ve rüzgârda hafif sallanır; her ağacın yeşili biraz farklıdır. Kaldırım yolun kotunda gider: %35'ten fazla yana yatan ölçüm noktası 881'den 340'a indi (104.938 noktada).

## 7. Türkiye'ye özgü ayrıntılar

24 dükkân türü (bakkal, fırın, kasap, eczane, berber, kuaför, çay ocağı, lokanta, dönerci, pastane, oto yıkama, oto tamir, kırtasiye, telefoncu, tekel bayii, pet shop ve diğerleri), Türkçe harfleri doğru uydurma adlar, yana çıkan tabelalar, "... APT." levhaları. Gerçek marka yoktur.

## 8. Trafik ve yayalar

- Trafik: 30 km'lik yan yana şeritte güvenli şerit değiştirme ve sinyal; 14 cadde grubunda yeşil dalga (yeşilde varan pay %36'dan %82'ye, boş yol hesabı); yoğunluk ayara, saate ve yolun sınıfına göre değişir.
- Yayalar: çiftler, durakta bekleyenler, dükkâna girip çıkanlar, boy farkı, yağmurda şemsiye, kapıların çok olduğu yerde daha kalabalık.
- Bunlar kurala dayalı davranışlardır; yapay zekâ değildir.

## 9. Çarpışma ve fizik

Araç fiziği gözden geçirildi, değiştirilmedi. Şerit üstünde duran bina ölçüm noktası 8.187'den 0'a indi (1.024.212 noktada). Dik basamaklı kavşak 19'dan 11'e indi (3.213 kavşakta). Direk ve ağaçlar dönen otobüsün süpürdüğü alandan da çekildi. Şantiye yapıları, levha ve pano direkleri çarpışmaya katıldı. Sınamada trafik araçları birbirine girmedi ve kırmızıda geçmedi (dört bölge, Basın Ekspres'te 5 dakika dahil).

## 10. Başarım

| | Önce | Şimdi | Sınır |
|---|---|---|---|
| En ağır görünüm, üçgen | 3,88 milyon | 2,92 milyon | 4 milyon |
| En çok çizim çağrısı | 421 | 564 | 700 |
| İlk yükleme | 20,5 MB | 20,9 MB | 30 MB |

- Çizim çağrısı ve ilk yükleme **arttı**: yeni levha, şantiye ve ağaç türlerinin karşılığıdır, sınırın içindedir.
- Şehir turunda doku sayısı 187'den 332'ye çıkıyordu. Düzeltmeden sonra aynı türden turda 191'den 231'e, bir tur daha atınca 242'ye geldi; artış yavaşladı, tam sıfırlanmadı.
- "Yoğun" ayarıyla iş çıkışında ölçülen iki ağır yer de sınırın içinde.

## 11. Yapım ve sınama

- Harita üretimi, tür denetimi, eslint ve Next.js statik derlemesi hatasız.
- Birim ve bütünleşme sınamaları: 230 geçti, 0 kaldı.
- Tarayıcı sınamaları: 32 geçti, 0 kaldı, 16 atlandı (yalnız masaüstüne ya da yalnız telefona ait olanlar).
- Son otomatik sürüşler (üçer dakika, normal trafik): otobüs çarpmadan bitirdi; sedan bir duvara hafifçe sürttü, minibüs duran bir taksiye dokundu. Sürücü programı bir insan kadar iyi kaçınmaz; bu sürüşler oynanışın yerini tutmaz.

## 12. Kalan sınırlar

- Gerçek ekran kartında kare hızı, ses ve oyun kolu burada denenemedi.
- Kıyafetler mevsime göre değişmez; insan modelleri sabit giysilidir.
- Bina yüksekliklerinin çoğu, levha yerleri, şantiye yapıları ve dükkân adları tahmin ya da uydurmadır; haritada yoktur.
- ~~11 kavşak köşesinde %35'ten dik bir yer kaldı.~~ Sonradan bakıldı: ölçüm, rampanın altında kalan toprağı ve yolun dışındaki şevi de sayıyordu; aracın bastığı yüzeyde böyle bir köşe yok. Aynı yerlerde asıl sorun, rampaların birleştiği köşelerde korkuluğun eksik olmasıydı; giderildi (bkz. `docs/superpowers/kararlar.md`, "Dik köşeler").
- Dar ve dik bazı ara sokaklarda kaldırım hâlâ yana yatıktır.
- Dükkânların içi gezilemez; yaya kapıdan girince görünmez olur, sonra geri çıkar.
