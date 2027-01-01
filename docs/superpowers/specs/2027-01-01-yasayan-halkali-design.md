# Yaşayan Halkalı: keşif raporu ve mimari öneri

**Durum: onaylandı; Faz 1 planı `docs/superpowers/plans/2027-01-01-yasayan-halkali-faz-1-zemin.md`, uygulandı; kalan fazlar kullanıcının onayıyla sırayla yürüyor.** Bu belge yazılırken oyuna tek satır kod eklenmedi, hiçbir paket, eklenti ya da araç kurulmadı.

Hedef: genel bir araba sürme denemesi değil; coğrafi olarak doğru, gerçekçi, gezilebilen ve etkileşimli bir Halkalı.

**Sonuç:** Mevcut altyapı (Next.js, Three.js, Rapier) bu hedefi taşır, değiştirilmesi için teknik bir neden yok. Eksik olan motor değil, üç şey: **yere özgü bilgi** (hangi bina, hangi dükkân), **bina ve insan çeşitliliği**, **etkileşim**. Zorunlu yeni paket yok.

---

## A. Mevcut mimarinin değerlendirmesi

İlk bakılan sürüm: aşama 11, yaklaşık 22.000 satır TypeScript, 251 birim sınaması, 52 tarayıcı sınaması.

| Alan | Bugünkü hâli | Durum |
| --- | --- | --- |
| Next.js | 16.5, durağan çıktı; sunucu kodu yok. React yalnız arayüzü çizer | Çalışıyor |
| Three.js | 0.180, React dışında kendi döngüsü (`src/oyun/oyun.ts`) | Çalışıyor |
| Görüntü hattı | postprocessing + n8ao: gölge (iki kat), köşe karartması, ışıma, ıslak yerde yansıma, 3 kalite basamağı, uyarlanan çözünürlük | Çalışıyor |
| Sahne düzeni | 250 m'lik parçalar; her parça iş parçacığında (Web Worker) hesaplanır, uzaklaşınca silinir | Çalışıyor |
| Koordinat | Metre; x doğu, z güney; başlangıç 41,0265 K / 28,7805 D (`src/ortak/geo.ts`) | Çalışıyor |
| Arazi | Copernicus yükseklik verisi, 1:1; köprü, rampa, istinat duvarı | Çalışıyor |
| Yollar | 345 km, 5.266 şerit, 1.876 kavşak; şerit çizgisi, yaya geçidi, levha, rögar | Çalışıyor; genişlikler çoğunlukla tahmin |
| Binalar | 9.739 bina, ölçüden üretilen cephe: pencere, balkon, klima, kepenk, tabela | **İyileştirilmeli:** yalnız 4 tür var (konut, cami, sanayi, kamu) |
| Dükkânlar | 24 tabela türü; 902 bina dükkânlı, 169'unun türü gerçek veriden | **İyileştirilmeli:** gerçek adlar kullanılmıyor, içleri derinlikli resim |
| Nesneler | Direk, çöp, bank, durak, pano, tel, simitçi, pazar, çay ocağı, hayvanlar | Çalışıyor; yerleri çoğunlukla kural gereği |
| Araçlar, fizik | Rapier gövde + kendi lastik/motor modelimiz, saniyede 120 adım, 8 taşıt türü, ezik | Çalışıyor |
| Oyuncu, kamera | Araçta ya da yaya; inip binme; takip, kaput ve serbest bakış | Çalışıyor |
| Yayalar | Yürüyüş ağı, geçit ve ışık bilgisi, çiftler, kaçma, düşüp kalkma, dükkâna girip çıkma | **İyileştirilmeli:** 7 hareket var (yürü, yavaş, koş, dur); oturan ve konuşanlar donuk |
| Trafik | Şerit ağı, 58 ışıklı kavşak, öncelik, şerit değiştirme, duran aracı geçme, dörtlü | Çalışıyor; park manevrası, durakta duran otobüs seferi yok |
| Çarpışma | Zemin, bina, araç, direk, devrilen konteyner, yaya | Çalışıyor |
| Hava, zaman | 48 dakikalık gün, ay evreleri, yağmur, sis, bulut gölgesi, ıslak yolda düşük tutunma | Çalışıyor; **mevsim yok** (hep nisan sonu) |
| Arayüz | Gösterge, küçük harita, büyük harita + "Buraya git", ayarlar, oyun kolu | Çalışıyor |
| Oynanış | Serbest sürüş | **Eksik:** hedef, keşif, etkileşimli yer |

### Bu incelemede bulunan hatalar

1. **Üniversite kütüphanesi fabrika görünüyor.** Türü yazmayan ve tabanı 2.500 m²'yi aşan her bina "sanayi" sayılıyor (`araclar/binalar.ts`).
2. Üç anaokulu, bir hastane binası ve bir kütüphane "konut" sayılıyor.
3. Hastane, okul ve üniversite aynı "kamu" cephesini paylaşıyor; birbirinden ayırt edilemiyor.
4. **Yapılar arası boş çim.** Haritada türü yazmayan her zemin çim çiziliyor. Üniversite, hastane ve Merkez Camii çevresindeki görüntülerde bahçe duvarı, avlu, otopark ya da boş arsa yerine geniş ve düz bir yeşillik görünüyor; şehir duygusunu en çok bu bozuyor.

## B. Yapılabilenler ve sınırlar

- **Bütçe:** en ağır karede 4 milyon üçgenin ve 700 çizim çağrısının altında kalıyoruz; ilk indirme 30 MB'ın altında. Yeni ayrıntı bu sınırların içinde eklenecek.
- **Ölçülmemiş şey:** gerçek ekran kartında kare hızı. Geliştirme sunucusunda ekran kartı yok. Görsel yoğunluğu artırmadan önce bu sayı gerekir.
- **Tarayıcı sınırı:** yazılı olmayan gerçek görünüm üretilemez. Bir binanın rengi, tabelası, balkonu veride yoksa ya fotoğraf gerekir ya da tahmin edilir.

## C. Eksik sistemler

Yer veri tabanı (ad, tür, kaynak, güven) · bina sınıfları ve simge yapılar · girilebilen iç mekân · canlı oturma, konuşma, bekleme hareketleri · günün saatine bağlı yaya davranışı · açılıp kapanan dükkân · otobüs seferi ve park manevrası · mevsim ve mevsimlik kıyafet · yer tanıma, keşif defteri, yol tarifi.

## D. Klasör düzeni

Mevcut düzen korunur, üstüne eklenir:

```
veri/        yerler.json (yeni)      açık işletme verisi, süzülmüş
             gozlem.json (yeni)      fotoğraf ve sözle doğrulanan bilgiler
araclar/     yerler.py (yeni)        veriyi indirir, süzer, binaya bağlar
             simge/ (yeni)           simge yapıların Blender betikleri
src/ortak/   yer.ts (yeni)           yer kaydı, tür, kaynak ve güven
src/oyun/    dunya/cephe/ (yeni)     bina sınıfı başına cephe kuralı; bina.ts ve plan.ts'ten ayrılır
             yaya/niyet.ts (yeni)    saat, yer ve kişiye göre hedef seçimi
             trafik/sefer.ts (yeni)  otobüs seferi, durak, park
             etkilesim/ (yeni)       kapı, oturma, yer bilgisi, iç mekân
             mevsim.ts (yeni)        yaprak, ot, kıyafet, ışık
```

## E. Coğrafi veri

### Verilen yerler: bulundu mu?

| Yer | Konum | Kaynak | Oyunda |
| --- | --- | --- | --- |
| Halkalı Meydan kavşağı | 41,0357 / 28,7885 | Daha önce doğrulandı | Özel düzenlendi |
| Sabahattin Zaim Üniversitesi | 41,0311 / 28,7844 | OSM; rektörlük, kütüphane, cami ayrı ayrı var | Genel "kamu" bina; kütüphane yanlış tür |
| Halkalı Çamlık Parkı | 41,0336 / 28,7896 ve 41,0312 / 28,7907 | OSM: iki ayrı park alanı | Park ve ağaçlar var; yürüyüş yolu, piknik alanı özel değil |
| Özel Halkalı Kent Hastanesi | 41,0353 / 28,7942 | OSM ve Overture | Genel "kamu" bina |
| Halkalı Merkez Camii | 41,0362 / 28,7873 | OSM | Kubbe ve minare taban ölçüsünden türetilmiş |
| Diğer camiler | Yaklaşık 30 kayıt (birkaçı aynı yapının ikinci kaydı) | OSM | Aynı yöntem |
| 1. Karadut Sokağı | 41,0357 / 28,7969 | OSM | Özel düzenlendi |
| Çavuşoğlu Pastanesi | 1. Karadut Sokağı No: 14; 41,0351 / 28,7968 | Adres bildirimi; Overture'da "Çavuşoğulları Pastahanesi" olarak var | Binası var (OSM 1177566516), türü bilinmeyen dükkân |

### Gerçek veri ne kadar dolu?

| Bilgi | Gerçek veri | Gerisi |
| --- | --- | --- |
| Bina tabanı | 8.737 OSM + 1.756 Microsoft (açık veri) | – |
| Kat sayısı ya da yükseklik | yaklaşık %13 (1.177 bina) | Komşulara ve türe göre tahmin |
| Dış cephe rengi, malzemesi | 109 bina | Kural + sabit rastgele |
| İşletme | OSM'de 251 adlı; **Overture'da 4.472 kayıt, 2.501'i güven puanı 0,7 üstü** | Kural |
| Yol adı | 3.695 yolun 1.111'i | Adsız |
| Şerit sayısı | 193 yol | Yol sınıfından |
| Hız sınırı | 66 yol | Yol sınıfından |
| Kaldırım | 12 yol | Yol sınıfından |
| Ağaç, geçit, durak, ışık | 327, 318, 189, 129 nokta | Kural |

En büyük kazanç **Overture işletme verisidir**: bugün oyunda kullanılan 169 işletme yerine 200 metre yarıçapta Meydan'da 116, Karadut'ta 58, hastane çevresinde 103 kayıt veriyor. Sayıya ofis, ATM ve üst kattaki işyerleri de girer; hepsi sokakta dükkân değildir. Veri ayda bir yenilenir, kapanmış yerler bulunabilir.

### Kaynaklar

| Kaynak | Ne verir | Lisans | Durum |
| --- | --- | --- | --- |
| OpenStreetMap | Yol, bina, yer, nokta | ODbL; künye zorunlu | Kullanılıyor |
| Overture, binalar | Eksik bina tabanı | ODbL | Kullanılıyor; **ek yükseklik vermediği ölçüldü** |
| Overture, yerler | İşletme adı, türü, konumu | CDLA-Permissive 2.0, Apache 2.0, CC0 | Erişim denendi, çalışıyor |
| Copernicus DEM | Arazi | Künyeyle serbest | Kullanılıyor |
| Wikimedia Commons | Fotoğraf | Dosyaya göre, çoğunlukla CC BY-SA | Erişim var ama istek sınırına takıldı; 2,5 km içinde kayıt var, görülenler metro istasyonu panoları, sokak kapsamı bilinmiyor |
| Mapillary | Sokak fotoğrafı | CC BY-SA | Ağ izni var; ücretsiz hesap anahtarı gerekiyor, kapsamı bilinmiyor |
| KartaView | Sokak fotoğrafı | CC BY-SA | Ağ izni var; denemede yanıt vermedi |
| Google, Yandex sokak görünümü | Fotoğraf | Kopyalama ve türetme izni yok | **Kullanılmayacak** |
| Sahada çekilmiş fotoğraf | En doğru cephe bilgisi | Çekenin izni | İstenecek |

Overpass bu ortamdan bağlantıyı düşürüyor; aynı veri OSM'nin kendi adresinden geliyor. Nominatim yalnız tek tek yer doğrulamak için kullanıldı.

**Künye:** OSM adı oyunda her zaman görünür kalır. Yer verisi eklenirse "Overture Maps Foundation" da künyeye girer. Telefon, e-posta ve kişi adı taşıyan alanlar hiç alınmaz.

### Gerçek mi, tahmin mi?

Her yer ve bina kaydı bir kaynak damgası taşır: `gozlem` (fotoğraf ya da bölgeyi bilen biri) > `osm` > `acik-veri` > `tahmin`. Üstteki alttakini ezer. Binalar bu damgaya göre renklendirilmiş bir haritada gösterilir; oyunda kurmaca bir işletme gerçekmiş gibi sunulmaz.

## F. Haritadan üç boyuta

| # | Adım | Bugün | Eklenecek |
| --- | --- | --- | --- |
| 1 | Veri alma | `indir.ts`, `ek-bina.py`, `dem.py` | `yerler.py` |
| 2 | Doğrulama | Sınır, kopuk yol, çakışma sınamaları | Yer doğruluğu: tablodaki yerler yerinde mi |
| 3 | Koordinat | `geo.ts` | – |
| 4 | Yol, kavşak | `yollar.ts` | Gözlemle düzeltilen genişlik ve kaldırım |
| 5 | Bina tabanı | `binalar.ts` | Tür ayrımı (bulunan hataların çözümü) |
| 6 | Yükseklik | Komşu ortancası | Gözlem önceliği |
| 7 | Mimari çeşitlilik | `plan.ts` | Bina sınıfı ve yapım dönemi |
| 8 | Cephe, malzeme | `bina.ts`, `parcalar.ts` | Sınıf başına cephe kuralı |
| 9 | Nesne yerleşimi, zemin | `esya.ts`, `yasam-plani.ts` | Yere bağlı kurallar (okul önü, hastane önü); binalar arasında avlu, bahçe duvarı, beton, otopark, boş arsa |
| 10 | Çarpışma | `parca-kur.ts` | İç mekân, yeni nesneler |
| 11 | Parçalama | 250 m | – |
| 12 | Akıtma | İş parçacığı, kademeli ekleme | İç mekânın yaklaşınca yüklenmesi |

## G. Bina ve cephe mimarisi

Bina sınıfları: eski apartman (sıvalı, çıkmalı), yeni apartman (mantolamalı, cam balkonlu), toplu konut bloğu, site, çarşı binası, iş merkezi, okul, üniversite, hastane, cami, sanayi, gecekondu/tek kat.

- **Her sınıf bir kural dosyası:** kat yüksekliği, pencere düzeni, balkon biçimi, korkuluk, kaplama, renk ailesi, zemin kat, çatı. Aynı parça kütüphanesini kullanır; yeni üçgen yükü azdır.
- **Eskime ve onarım izi:** yarım mantolama, farklı renk balkon kapatması, yama sıva, kablo, dış tesisat.
- **Simge yapılar:** üniversite, hastane, Merkez Camii ve meydan binaları Blender'da elle modellenir; taban ve konum haritadan, görünüm fotoğraftan gelir. Fotoğraf yoksa bina sınıfının kuralı kullanılır.
- **İşletmeler:** yer verisi binanın yola bakan cephesine bağlanır. Tür gerçek veriden; ad gerçek kayıttan, logo yok.
- **Nesneler:** mevcut yerleşim kuralları tek tabloya toplanır (nesne, nereye, ne sıklıkta, neyle çakışmaz).

## H. Yaya ve davranış

Karar: **hedef seçici + durum makinesi.** Davranış ağacı kütüphanesi önerilmiyor; mevcut durum makinesi yeterli, eksik olan hedef çeşitliliği.

- `niyet.ts`: kişi türü (öğrenci, çalışan, yaşlı, esnaf, çocuklu) + saat + yer → hedef. Sabah okula ve durağa, akşam pastaneye ve eve; cuma öğle camiye.
- Yeni durumlar: otur, konuş, telefona bak, durakta bekle, otobüse bin, yük taşı, vitrine bak.
- Yeni hareket gerekir. Önce bugün kullanılan insan kaynağında (Microsoft Rocketbox, MIT) uygun hareket aranır; yoksa Blender'da yapılır.
- Yol bulma mevcut kaldırım ağı üzerinde kalır. İç mekâna az sayıda elle konmuş durak noktası yeter.
- Uzaklık basamakları: yakın tam hareket, orta seyrek güncelleme, uzak yalnız konum. Yoğunluk saate ve yere bağlanır.

## I. Trafik ve araç fiziği

**Fizik kütüphanesi yeterli, değiştirilmesi önerilmiyor.** Rapier gövde ve çarpışmayı, kendi lastik modelimiz zemini, eğimi ve ıslaklığı çözüyor; süspansiyon ve tekerlek teması var.

Eklenecekler: durakta duran ve yolcu alan otobüs, minibüsün el kaldırana durması, park etme ve parktan çıkma, sıkışan sokakta karşılıklı yol verme, ambulansa yol açma, okul çıkışında yoğunluk. Oyuncunun yaya gövdesine merdiven ve kapı eşiği davranışı.

## J. Çevre

Gün, yağmur, sis, bulut ve rüzgâr hazır. Eklenecekler: dört mevsim (yaprak rengi ve seyrelmesi, ot, güneş yolu, kıyafet), kar ve buz (tutunma değeriyle), su birikintisi, yağmur sonrası buğu, açılıp kapanan dükkân ışıkları. Mevsim bir ayar satırıdır, otomatikte gerçek takvimi izler.

## K. Etkileşim

- **Yer tanıma:** yaklaşınca adı ve türü; büyük haritada aranabilir yerler.
- **Yol tarifi:** şerit ağından hesaplanan rota, haritada ve yolda ok.
- **Kapılar ve iç mekân:** seçilen işletmelerde gerçek iç mekân; içerisi yalnız yaklaşınca yüklenir. Diğerleri bugünkü derinlikli vitrinle kalır.
- **Küçük etkileşimler:** banka oturma, çay içme, simit alma, otobüse binme.
- **Oynanış katmanı:** keşif defteri; görev yok.

## L. Başarım

Kullanılanlar: örnekli çizim, üç ayrıntı basamağı, görüş dışını atma, dokuları tek atlasta toplama, mesh sıkıştırma (meshopt), parça akıtma, nesne havuzu, bırakılan belleğin temizlenmesi, uyarlanan çözünürlük.

| Yöntem | Karar | Neden |
| --- | --- | --- |
| KTX2 doku sıkıştırma | **Ölçüm sonrası** | Dokular ekran kartında yaklaşık 460 MB; bina sınıfları bunu artırırsa gerekir |
| Görünmeyeni atma (binaların arkası) | **Ölçüm sonrası** | Dar sokakta kazandırabilir; önce gerçek kartta ölçülmeli |
| Draco | Hayır | meshopt aynı işi görüyor, açması daha hızlı |
| WebGPU'ya geçiş | Şimdilik hayır | Son işleme hattının baştan yazılmasını gerektirir |

Her aşamanın kapısı: 4 milyon üçgen, 700 çağrı, 30 MB ilk indirme ve kare hızı hedefi (karar bekliyor).

## M. Paket ve araç onay listesi

**Zorunlu: hiçbiri.** Aşağıdakiler isteğe bağlı; hiçbiri kurulmadı.

| Ad | Ne | Neye bağlanır, yararı | Kurulum | Risk | Öneri |
| --- | --- | --- | --- | --- | --- |
| KTX-Software (`toktx`) | Doku sıkıştırma aracı; yalnız geliştirmede | `araclar/varlik`; ekran kartı belleğini düşürür | Tek ikili dosya | Yazı ve tabelalarda bozulma; çözücü dosyası indirmeye eklenir | Faz 1 ölçümüne göre |
| `recast-navigation` | Yürünebilir alan ağı | Yayalar; büyük iç mekânda serbest dolaşma | npm | Yaklaşık 1 MB ek indirme, ikinci bir yol sistemi | Hayır; yalnız büyük AVM içi istenirse |
| React Three Fiber, drei | Three.js'i React'le yazma | – | npm | Çalışan döngünün baştan yazılması | Hayır |
| Yuka | Oyun yapay zekâsı | – | npm | Mevcut trafik ve yaya koduyla çakışır | Hayır |
| cannon-es, Ammo, Jolt | Başka fizik motoru | – | npm | Ayarlanmış sürüşün kaybı | Hayır |

Claude tarafında:

| Ad | Durum | Ne işe yarar | Öneri |
| --- | --- | --- | --- |
| superpowers | Kurulu | Plan, sınama ve hata ayıklama düzeni | Kullanılacak |
| "Three.js Games and 3D Sites by Mint" | Kurulu değil; dizinde var, topluluk eklentisi | Tanımına göre 700 serbest (CC0) model arama | İsteğe bağlı; denenmedi |
| "parallax-threejs" | Kurulu değil; dizinde var, topluluk eklentisi | Tanımına göre gölgelendirici hatası bulma, görüntü karşılaştırma | İsteğe bağlı; bugünkü sınamalar çoğunu yapıyor |
| Mapillary anahtarı | Yok | Lisanslı sokak fotoğrafı arama | İsteğe bağlı; yerinde çekilmiş fotoğraf gelirse gerekmez |

## N. Aşamalar

Her aşama ayrı plan, ayrı onay ve ayrı birleştirmedir.

| Faz | İçerik | Bağlı olduğu |
| --- | --- | --- |
| 1. Zemin | Gerçek kartta ölçüm; yer verisi; kaynak damgası; bina türü hataları | Kararlar |
| 2. Binalar ve çevresi | 12 sınıf, eskime izleri, simge yapılar, binalar arası zemin | 1 + fotoğraf |
| 3. İşletmeler ve nesneler | Gerçek yerlere bağlı tabela, vitrin, yere özgü eşya | 1, 2 |
| 4. Etkileşim | Yer tanıma, yol tarifi, ilk iç mekânlar | 3 |
| 5. İnsanlar | Niyet, yeni hareketler, saatlik akış | 3 (4 ile birlikte yürüyebilir) |
| 6. Trafik | Otobüs seferi, park, acil durum aracı | 5 (durakta bekleyen yolcu) |
| 7. Mevsim ve hava | Dört mevsim, kar, su birikintisi, kıyafet | 2, 5 |
| 8. Oynanış | Keşif defteri | 4, 5, 6 |

Öneri: fazlar önce **Meydan – Merkez Camii – hastane – 1. Karadut** hattında tam kalitede yapılır, onaylanınca kurallar bütün haritaya yayılır. Üniversite ve Çamlık ikinci hattır.

## O. Kabul ölçütleri

| Konu | Ölçüt | Nasıl sınanır |
| --- | --- | --- |
| Konum | Tablodaki her yer, gerçek koordinatının en çok 15 m uzağında | Birim sınaması |
| Tür | Adı okul, hastane, kütüphane olan hiçbir bina konut ya da fabrika değil | Birim sınaması |
| Gerçeklik | Her işletmenin kaynağı yazılı; kurmaca ad gerçek kayda bağlanmaz | Birim sınaması |
| Yerleşim | Hiçbir nesne yolda, kapı önünde ya da duvarın içinde değil | Birim sınaması (bugün var, genişler) |
| Görünüm | Aynı açıdan gerçek fotoğraf ve oyun yan yana | Gözle onay |
| Yaya | Bir oyun gününde takılan ya da duvardan geçen yaya yok | Hızlandırılmış benzetim |
| Trafik | 30 dakikalık benzetimde kilitlenen kavşak yok | Birim sınaması (bugün var, genişler) |
| Başarım | Üçgen, çağrı, indirme sınırı; hedef kare hızı | Tarayıcı sınaması + gerçek kartta ölçüm |
| Lisans | Künye görünür; her varlığın kaynağı listede | Birim sınaması (bugün var) |

## Verilen kararlar (1 Ocak 2027)

1. **Oynanış: keşif ve yaşam.** Serbest dolaşma, yer tanıma, içeri girme, oturma, çay içme, keşif defteri. Görev ve kazanç yok; Faz 8 yalnız keşif defterini kapsar.
2. **İşletme adları: ad gerçek, logo yok.** Mahalle esnafının adı, kendi tasarladığımız tabelada yazar. Zincir markalar benzetme adla kalır, logo kopyalanmaz. Yalnız güven puanı 0,7 üstü kayıtlar ya da gözlemle doğrulananlar adını alır; emin olunmayan yer yalnız türüyle gösterilir.
3. **İç mekân: 5–6 seçilmiş yer.** Aday: pastane, çay ocağı, bakkal, berber, cami avlusu ve girişi. Diğer dükkânlar derinlikli vitrinle kalır.
4. **Öncelik: Meydan – Merkez Camii – hastane – 1. Karadut hattı.** Onaylanınca kurallar bütün haritaya yayılır.

## Karar bekleyenler

1. ~~Çavuşoğlu Pastanesi'nin yeri~~: 1. Karadut Sokağı No: 14; tabelada "Çavuşoğulları Pastanesi" yazar.
2. **Fotoğraflar:** öncelikli hattaki simge yapıların ve cephelerin görünüşü. Yoksa bina sınıfının kuralı kullanılır.
3. **Kare hızı:** gerçek ekran kartında ölçüm, ardından hedef (60 ya da 30).
4. **Doğruluk:** kat sayısı ve cephe rengi hangi sokaklarda birebir olmalı? Öneri: yalnız öncelikli hat.
5. **Sınır:** bugünkü 4,1 × 3,55 km yeter mi? Öneri: evet, önce içi dolsun.
6. **İnsanlar:** kalabalık mı, tek tek inandırıcı davranış mı? Faz 5'ten önce.
7. ~~Mevsim~~: dört mevsim, kar ve buz dahil; otomatikte gerçek takvim.

**Yürütme yetkisi (1 Ocak 2027):** sınamaları geçen her faz sorulmadan ana dala birleşir. Ölçülen bir gerek varsa ücretsiz ve açık lisanslı paket kurulabilir, raporda yazılır. Fizik motoru ve temel yapı değişmez.
