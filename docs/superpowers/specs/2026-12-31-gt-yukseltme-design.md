# GT yükseltmesi: inceleme ve tasarım

Kullanıcının isteği (2026-12-31): Halkalı Meydan ve 1. Karadut Sokak'ın harita verisini doğrulayıp binaları giydirilmiş 3D modelini tamamlamak; bütün oyunun mimarisini, kodunu, grafiğini ve fiziğini inceleyip artı ve eksileri yazmak; GT oyunları tarzında gerçekçi bir açık dünya için eksikleri planlayıp uygulamak. Harita genel Halkalı olarak kalır, yavaş yavaş büyür.

## 1. Harita incelemesi

- Oyundaki OSM verisi günceldir: üç yeni çekimde 21.210 öğenin hiçbirinin sürümü değişmemiştir.
- **1. Karadut Sokağı** (way 87725551, 1026441981; 41,0341–41,0371 K, 28,7960–28,7973 D) haritadadır, fakat doğu sınırı (28,7985) yalnız 100–200 m ötededir.
- **Halkalı Meydan** adıyla bir OSM öğesi yoktur. Turgut Özal Bulvarı, Halkalı, Mahmutbey ve 1. İkitelli caddelerinin kavşağı (41,0355 K, 28,7885 D) meydan kabul edildi: iki "Meydan Eczanesi", Halkalı Merkez Camii, Merkez Parkı, polis karakolu, Halkalı Çamlık Parkı, M1B Halkalı-Üniversite metro şantiyesi buradadır. *Kullanıcı doğrulamadı.*
- **OSM'de eksik binalar:** Overture Maps'in açık verisinde (ODbL; Microsoft'un uydu görüntüsünden çıkardığı izler) bölgede OSM'de bulunmayan 2.262 bina vardır. Karadut'un iki yanındaki boşlukların çoğu bunlardır.
- **Yükseklik:** gerçek zemin istasyonda 2 m, Meydan'da 121 m, Karadut'ta 97 m'dir (Copernicus DEM, 30 m). Oyun düzdür. En büyük gerçeklik farkı budur; yol, bina, fizik, trafik ve yayaya birden dokunduğu için kendi aşaması olmalıdır (bölüm 6).

## 2. Artılar

| Alan | Artı |
|---|---|
| Hiyerarşi | Harita araçları (`araclar`), ortak biçim (`src/ortak`), oyun (`src/oyun`) ve arayüz (`src/bilesen`) ayrıdır; arayüz oyuna yalnız `Oyun` ve `Durum` ile bağlanır |
| Akış | 250 m'lik parçalar işçi iş parçacığında kurulur, ana iş dilimlenir, uzak şehir tek siluettir |
| Fizik | 120 Hz sabit adım, sürtünme çemberli Pacejka lastiği, viraj denge çubuğu, ABS, çekiş kontrolü, otomatik vites; görüntü hızından bağımsız |
| Trafik | Işık, geçit, öncelik, durak ve takip mesafesi olan, görüntüden bağımsız sınanan sürücüler |
| Görüntü | PBR malzeme, doku tekrarını bozan gürültü, arkasında oda olan camlar, gerçek güneş konumu |
| Güvence | 115 birim, 22 tarayıcı sınaması; bütçeler ölçülür; üçüncü taraf varlıkların izni kayıtlıdır |

## 3. Eksiler

| Alan | Eksi | Bu planda |
|---|---|---|
| Kod | `oyun.ts` tek işlevde 126 uzun satır: kurulum, girdi, fizik, ışık, ses, hata ayıklama iç içe | Görev 1 |
| Kod | Satırlar yer yer 1.500 karakter; değişiklik ve inceleme zor | Görev 1 |
| Harita | Eksik binalar; sık dokuda binaların arası çim; Karadut sınırda | Görev 2–3 |
| Gölge | Tek harita 150 m'yi kaplar; ötesindeki binalar gölgesizdir, sınır görünür; gölge kenarı her uzaklıkta aynı sertlikte | Görev 4 |
| Aydınlatma | Lamba ışığı duvardan geçer; oyuncu farı gölge düşürmez; pozlama sabit | Görev 5 |
| Yansıma | Araç boyası çevredeki binaları değil hep aynı gök resmini yansıtır; yol hiç yansıtmaz | Görev 6 |
| Gün | Hava değişmez; ay sabit ve hep dolun; bulut durur | Görev 7 |
| Araç | Kayma anında oluşur (lastik gevşeme boyu yok); her zemin aynı tutar; motor freni ve vites yalnız otomatik; oyun kolu yok | Görev 8 |
| Çarpışma | Hasar, kıvılcım, savrulan eşya yok; çöp kutusu beton gibidir | Görev 9 |
| İnsan | Yayanın önünde araç görünmez duvara çarpar gibi durur; yaya hiç tepki vermez, düşmez | Görev 10 |
| Kalite | Kare hızı düşünce bütün basamak birden iner; ara çözünürlük yok | Görev 11 |

## 4. Tasarım

**Sınır.** Başlangıç noktası (izdüşüm ortası) sabit kalır; `KUTU` doğuya 28,8030'a, kuzeye 41,0400'a uzar. Kodda simetrik `YARIM_X/Z` yerine `SINIR {x0,x1,z0,z1}`.

**Ek binalar.** `araclar/ek-bina.py` Overture'dan OSM dışı izleri çeker, `veri/ek-binalar.json`'a yazar. `binaKur` bunlardan 30 m² altını, OSM binasıyla ya da sürülen yolla çakışanı eler. Emeği geçenlere "Overture Maps Foundation, Microsoft (ODbL)" eklenir.

**Giydirme.** Sık konut dokusunda bina aralığı çim değil beton avludur. İki odak alanı `veri/odak.json` tanımlar: Meydan'da taş döşeli meydan, metro şantiyesi çiti, park; iki alanda bütün cadde cepheleri dükkânlıdır. Gerçek işletme adı kullanılmaz.

**Gölge.** Yakın gölge haritası her karede, uzak gölge haritası (700 m) yalnız güneş ya da kamera belirgin oynayınca çizilir; ikisi tek ışık hesabında birleşir. Yüksek kalitede gölge kenarı, gölgeyi düşürenden uzaklaştıkça yumuşar.

**Işık.** Lamba dokusu bina izleriyle kesilir. Oyuncu farı yüksekte gölge düşürür. Pozlama sahnenin ortalama parlaklığına yavaşça uyar.

**Yansıma.** Oyuncunun çevresinden, karede bir yüzü çizilen küp resim araç boyasına ve camına girer (yüksek). Yerde ekran uzayı yansıması: kuru asfaltta yalnız yatık bakışta hafif, ıslakta belirgin (yüksek). Orta ve düşük, gök yansımasını ve ıslak pürüzü alır.

**Hava.** Açık, bulutlu, yağmurlu, sisli; otomatikte yavaşça değişir, ayarlardan seçilir. Güneş gücünü, göğü, sisi, yol ıslaklığını (yavaş ıslanır, yavaş kurur), yağmur damlasını, sesi, lastik tutuşunu ve trafiğin hızını etkiler. Ay gökte ilerler, evresi vardır.

**Araç.** Yan kuvvet lastiğin gevşeme boyuyla gecikir. Tutuş zemine (asfalt, parke, çim) ve ıslaklığa bağlıdır. Elle vites ve oyun kolu (titreşimli) eklenir. Sürüş yardımları (ABS, çekiş, savrulma) ayarlardan kapanır.

**Çarpışma.** Çarpan araçların kaportası çarpma yerinde ve şiddetinde çöker, boya sıyrılır; kıvılcım ve kırıntı çıkar. "Yola dön" onarır. Hafif eşya (çöp konteyneri, masa, kasa) çarpınca fiziğe geçip savrulur.

**İnsan.** Yaya yaklaşan aracı görünce sıçrayıp çekilir. Yine de değen araç yayayı iter, yaya bez bebek gibi düşer, birkaç saniye sonra kalkıp yürür. Kan, yara, ölüm yoktur. Aracı durduran görünmez duvar kalkar.

**Kalite.** Basamak inmeden önce çözünürlük %100'den %70'e kademeli iner, düzelince çıkar.

## 5. Değişmeyen sınırlar

Önceki tasarımın bütün sınırları: çalışırken dış istek ve izleme yok; OSM bağlantısı hep görünür; varlıklar CC0/MIT/CC-BY; ilk yükleme telefonda ≤ 15 MB, bilgisayarda ≤ 30 MB; telefon ≤ 330 çağrı, ≤ 900 bin üçgen; arayüz Türkçe; gerçek marka, plaka ve işletme adı yok; kimse karikatürleştirilmez.

## 6. Kapsam dışı, sonraki aşama

Gerçek arazi yüksekliği. Veri hazırdır (Copernicus DEM). Yol boyuna eğimi, bina subasmanı, istinat duvarı, trafik ve yaya yüksekliği birlikte değişir.
