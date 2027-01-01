# Aşama 10 – motor yükseltmesi raporu

İstek: takılma, düşük kare hızı ve görüntü hatalarını gidermek; araç, bina/dükkân, yol/çimen/ağaç, ışık/hava sırasıyla gerçekçiliği artırmak; en son 1964 Cadillac DeVille'i ana araç yapmak.

## 1. Denetim: ne vardı, neye dokunuldu

Next.js yalnız uygulama kabuğudur (sayfa, menü, ayar, gösterge); 3B dünya düz Three.js ile React'in dışında çizilir. Bu ayrım doğruydu, korundu. Zaten olanlar: örnekli ve toplu çizim, üç ayrıntı düzeyi, arka iş parçacığında harita parçası üretimi, iki katlı gölge, uyarlanan çözünürlük, bağlam kaybından dönüş.

## 2. Takılma ve kare hızı

| Bulunan neden | Düzeltme | Ölçüm |
| --- | --- | --- |
| Yolunu yitiren yaya bütün mahallenin düğümlerini tarıyordu | Yalnız 60 m içindeki en yakın 24 düğüm | En uzun benzetim adımı 330 ms → 16–24 ms |
| Sürüş sırasında ilk kez görünen malzeme o anda derleniyordu | Açılışta ısınma, yeni harita parçası derlenince görünür | Sonradan derlenen program, ölçüm başına: 1–4 → 0–2 |
| Köşe karartması sahneyi her karede yeniden dolaşıyor, saydam nesneleri iki kez daha çiziyordu | Kapatıldı | Çizim hazırlığı (CPU, ortanca) 11,5 → 7,0 ms |
| Gölge haritası aynı karede birden çok kez çiziliyordu; görünmeyen yayaların iskeleti güncelleniyordu | Karede bir kez; yalnız görünenler | aynı ölçümün içinde |
| Çözünürlük yalnız büyük adımla düşüyordu | 30–48 karede bir basamak iner, işe yaramazsa geri döner | birim testi |

Ayarlar'da "Kare hızını ve ekran kartını göster" seçeneği var. Tarayıcı oyunu güçlü kart yerine işlemcinin içindeki kartla çiziyorsa oyun bunu söyler ve ne yapılacağını yazar.

## 3. Görüntü hataları

Uzak pencere, tel ve korkuluklar bir pikselden ince kalınca kamera kımıldadıkça yanıp sönüyordu. Çoklu örnekleme (yüksek 4×, orta 2×) ile aynı karede titreyen piksel 1.650 → 501. Yakın düzlemi büyütmek denendi, etkisi ölçülmedi, bırakıldı. Kaldırımdaki sarı hissedilir yüzeyin taşın altına batan parçaları da giderildi.

## 4. Görünüm

- **Araçlar:** metalik boya, yol tozu, çizgili lamba camı, bakış açısına göre yansıtan cam.
- **Bina ve dükkân:** derzli sıva, BTB mozaik, taş kaplama, dökülen boya; vitrinlerin arkasında bakkal, giyim, fırın ve büro içleri.
- **Yol ve yeşil:** sokağa göre gri ya da kırmızı kilit parke, parke avlu, nötr asfalt, 3B ot kümeleri, çimle aynı renk; yaprakların kenarındaki beyaz parlama kalktı.
- **Işık ve hava:** kayan bulut gölgeleri, güneşe doğru parlayan pus, daha az doygun renk.

## 5. 1964 Cadillac DeVille

Fotoğraf örnek alınarak bu proje için modellendi (`araclar/tasit/klasik.py`, yakında yaklaşık 70.000 üçgen). Üstü açık; beyaz yanaklı lastik, telli jant, ikiz far, V ızgara, iki parçalı tampon, boydan çıta, katlanmış tente. Arma ve yazı logosu konmadı. Fizik: 2.100 kg, arkadan çekiş, üç ileri otomatik, yumuşak yay. Oyun motorunda 0–50 km/sa 3,3 sn, 50'den duruş 12 m, dönüş çapı 12,2 m. Geri vites oranı gerçeğinden kısadır; yoksa geri geri 100 km/sa'yı geçiyordu. Trafikte ve park yerlerinde görünmez; yalnız oyuncunundur.

## 6. Paketler

Yeni paket eklenmedi.

| Paket | Karar |
| --- | --- |
| three, Rapier, postprocessing, n8ao, meshoptimizer, gltf-transform | Kullanılıyor |
| React Three Fiber, drei | Eklenmedi: döngü zaten React'in dışında, geçiş yalnız risk getirir |
| turf, proj4 | Eklenmedi: gereken birkaç işlem `src/ortak/geo.ts` içinde, koordinat çevirisi harita üretiminde |
| Draco | Eklenmedi: aynı işi meshopt yapıyor, daha hızlı açılıyor |
| KTX2/Basis | Eklenmedi: dokular yaklaşık 460 MB, ekran kartlı PC'de sorun değil; açmak için ek çözücü iner |

## 7. Düzen

`yaya/yuruyus.ts` üçe (`ag`, `carpma`, `yuruyus`), `trafik/trafik.ts` üçe (`tur`, `kutu`, `trafik`) ayrıldı; davranış değişmedi.

## 8. Son ölçüm ve doğrulama

- Bütün görsel eklemelerden sonra, yüksek kalitede başlangıç noktasında çizim hazırlığı 7,6 ms (ortanca; %95'i 13,7 ms altında). Aşamadan önce 11,5 ms idi.
- Robot sürücüyle 50–60 saniyelik turlarda (çizim hariç) bir karenin işlemci süresi ortanca 1,8–3,2 ms; binde birden azı 40 ms'yi geçti, en uzunu 29–63 ms. Ölçümlerin bir kısmı aynı anda koştuğu için bu en uzun süreler olduğundan kötü görünür.
- Bakılan yerlerde çizim çağrısı 291–529, üçgen 1,7–3,3 milyon (sınır 700 ve 4 milyon).
- Robot turlarının ortaya çıkardığı iki eski yaya hatası düzeltildi: kapı içinde kurulan çiftler duvarın içinde kalıyordu; geldiği yeri olmayan yaya kapalı bir hedefte sonsuza dek bekliyordu. İkisinin de testi var.
- "Ekran kartı kullanılmıyor" uyarısı dar pencerede "Haritayı aç" düğmesini örtüyordu; yeri değişti.

## 9. Sınırlar

- Ölçümler ekran kartı olmayan bir sunucuda yapıldı: işlemci süreleri geçerli, gerçek kare hızı yalnız oyuncunun bilgisayarında görülür.
- Çoklu örnekleme ve otlar ekran kartına ek yük getirir; "Otomatik" kalite gerekirse çözünürlüğü kısar.
- Dükkân içi görseller tabeladaki türle birebir eşleşmez.
