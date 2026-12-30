# Halkalı Serbest Sürüş: Tasarım

Durum: ilk hâli onaylandı (2026-12-30). Gerçekçilik ve Next.js değişikliği (§4a, §6, §7) onay bekliyor. İşaretler: **[K]** kullanıcının kararı, **[Ö]** benim önerim (itiraz edilebilir).

## 1. Amaç

Gerçek Halkalı (Küçükçekmece, İstanbul) haritasını OpenStreetMap verisinden 3D'ye çevirmek ve içinde farklı taşıtlarla serbestçe dolaşılan bir açık dünya oyunu yapmak. **[K]**

Oyunu iki şey taşır **[Ö]**: her taşıtta farklı ve keyifli bir sürüş hissi; semti bilen birinin "burası bizim cadde" diyebilmesi.

**Hedefler**
- Tarayıcıda açılır. **[K]** Telefon ve bilgisayarda kurulumsuz çalışır. **[Ö]**
- Yollar, kavşaklar, raylar ve binaların taban şekli gerçek yerindedir.
- Oyuncu araçtan inip başka araca binebilir. **[Ö]**

**Kapsam dışı**
- Görev, puan, yarış, para. **[K]** (yalnızca serbest sürüş seçildi)
- Hasar modeli, çok oyunculu mod, bina içleri. **[Ö]**
- Gerçek bina cepheleri, gerçek marka ve logolar. **[Ö]**

**Olursa başarısız sayılırız:** telefonda takılan sürüş; kapalı kalan veya havada biten yollar; araçların birbirinden yalnızca görüntüsüyle ayrılması.

## 2. Veri: eldekiler ve eksikler

Alan **[Ö]**: enlem 41.0145–41.0385, boylam 28.7625–28.7985 (3,0 × 2,7 km). İlk önerilen 2 × 2 km çerçeve, resmî sınıra göre Halkalı Merkez Mahallesi'nin çoğunu dışarıda bıraktığı için büyütüldü. İki mahallenin (Halkalı Merkez, İstasyon) kuzey ve doğu uçları yine de dışarıda kalır.

| Konu | Ölçüm | Sonuç |
|---|---|---|
| Sürülebilir yol | 196 km | Serbest sürüş için yeterli |
| Yol genişliği | haritada yok | Yol türü ve şerit sayısından türetilir |
| Bina | 5.974; 1.091'inde gerçek kat ya da yükseklik | Kalanı tahmin edilir |
| Yol ekseni binaya giren nokta | 41.038 noktanın 69'u (16 bina) | 1. aşamada tek tek düzeltilir |
| En dik rampa | %8 | Sürüşe uygun |
| Cami / durak / ışık / ağaç | 22 / 112 / 90 / 305 | Gerçek yerlerine konur |

Lisans ODbL: oyun içinde görünür "© OpenStreetMap katkıcıları" yazısı ve bağlantısı zorunludur.

## 3. Yaklaşımlar

- **A. Tarayıcı oyunu, seçilen [K]:** Three.js ve hazır fizik motoru. Her aşama telefonda bağlantıyla denenir. Bedeli: gerçekçilik telefonun gücüyle sınırlıdır, bkz. §4a.
- **B. Godot:** araç fiziği ve sahne düzenleyicisi hazır, grafik payı geniş. Bedeli: her telefon denemesi paket ister, kurulum gerekir.
- **C. Hazır 3D harita servisi:** şehir hemen görünür. Bedeli: sürüşe uygun değil, sürekli internet ister, ücretli olabilir.

## 4. Dünya

**Harita işleme.** Bilgisayarda bir kez çalışan bir araç ham OSM verisini alır, metreye çevirir, 250 × 250 m'lik parçalara böler ve oyunun okuyacağı dosyaları üretir. Oyun oynanırken OSM'ye bağlanmaz. Aynı girdi her zaman aynı çıktıyı verir. Sınırı aşan yollar ve binalar bütün olarak alınır, kesilmez.

**Yollar [Ö].** Varsayılan toplam genişlik: ana cadde 10,5 m (tek yön), ikincil 9 m, üçüncül 8 m, sokak 6 m, servis 4 m, bağlantı yolu 5 m. Şerit sayısı varsa şerit × 3,25 m kullanılır. Kavşaklar boşluksuz birleşir. Caddelerde şerit çizgisi, binalı sokaklarda kaldırım olur. Kaldırıma araçla çıkılabilir.

**Köprü ve alt geçit.** Arazi ilk sürümde düzdür, ama katman bilgisi olan yollar gerçekten ayrılır: köprü katman başına 6 m yükselir, alt geçit 6 m alçalır. Rampa, bağlanan yol üzerinde en çok %8 eğimle kurulur; yer yetmezse eğim %12'ye çıkar, o da yetmezse yükseklik farkı en az 4,5 m açıklığa indirilir. Bu 13 parça tek tek gözle kontrol edilir.

**Binalar [Ö].** Yükseklik sırası: `height`; yoksa `building:levels` × 3 m; yoksa çevredeki bilinen kat sayıları, bina türü ve taban alanından tahmin. Tahmin bina kimliğine bağlıdır, her açılışta aynı kalır. Cepheler birkaç ortak pencere deseni ve sıcak, soluk İstanbul apartmanı renkleridir. Camilere kubbe ve minare, istasyona peron ve ray eklenir. Tabela yazıları genel ve uydurmadır.

**Sınır.** Haritanın kenarında yol, inşaat bariyeriyle kapanır. Araç bir yere sıkışır veya düşerse "Yola dön" düğmesi en yakın yola koyar.

**Görsel dil ve Türkiye'ye özgü ayrıntılar.** İstek kullanıcının **[K]**, seçilenler benim **[Ö]**. Örneği `onizleme/` sayfasındaki "Örnek sokak"ta görülür ve şehrin tümüne bu dil uygulanır.
- Bina: açık ve camla kapatılmış balkon, asılı çamaşır, klima, saksı; kiremit çatı, çanak anten, güneş enerjisi; altta tenteli dükkân. Dükkânlar OSM'de kayıtlı yerlere ve cadde boylarına konur.
- Yol: sarı siyah bordür, parke kaldırım, sarı kılavuz şerit, DUR ve yaya geçidi levhaları, mavi sokak adı levhası.
- Yaya: eşarplı ve eşarpsız kadınlar, pardösülü teyze, kasketli ve bıyıklı dedeler, öğrenciler, esnaf, kurye. Kimse karikatürleştirilmez.
- Sokak yaşamı: çay ocağı, simitçi, manav tezgâhı, kediler ve küpeli köpek, top oynayan çocuklar, bayraklar.
- Taşıt: sarı taksi, açık mavi minibüs, 34 plakalar.
- Oyunda aynı ayrıntılar parçalar hâlinde çoğaltılır; uzakta sade cephe dokusuna döner.

## 4a. Gerçekçilik ölçütü

Kullanıcı kararı **[K]**: 2D ya da ucuz görünen 3D olmaz; yol, yaya ve taşıtlar gerçekçi görünür, fizikleri gerçeğe uygun davranır. §4'teki yerel ayrıntı listesi geçerlidir, ama önizlemedeki sade çizim artık hedef değildir. Aşağıdakiler benim önerimdir **[Ö]**.

- **Malzeme:** taranmış gerçek yüzeyler (renk, kabartma, parlaklık). Asfalt, parke, sıva, kiremit, beton: Poly Haven ve ambientCG, CC0.
- **Işık:** gerçek gökyüzü fotoğrafından (HDR) aydınlatma, güneş gölgeleri, temas gölgesi, film tonu. Araç boyasında ve camlarda yansıma.
- **Yol:** bozulmuş kenar, yama, çatlak, rögar, aşınmış şerit boyası, bordür yüksekliği, hafif bombe.
- **Bina:** pencere ve balkon girintisi gerçek geometridir; sıva kiri, denizlik, tente, tabela. Uzakta sadeleşir.
- **Yaya:** Microsoft Rocketbox insan modelleri (MIT; ölçülen örnekler 6.660–8.732 üçgen, 80 kemik) ve hareket kayıtları. Kasket, eşarp ve pardösü eklenir. Ayak kaymaz.
- **Taşıt fiziği:** kütle, süspansiyon, motor torku ve vites, lastik tutunması, ağırlık aktarımı, hava direnci. Ölçülebilir hedefleri planda.

**Sınırlar.** Sonuç iyi bir mobil/tarayıcı sürüş oyunu düzeyidir; bilgisayar için yapılmış büyük bütçeli oyunların düzeyi değildir. Telefonda gölge, kabartma ve kalabalık azaltılır. Gerçekçi, ücretsiz ve lisansı temiz otomobil, minibüs, otobüs ve motosiklet takımı bulunamadı; örnek bölgede Khronos CarConcept (CC-BY 4.0, konsept otomobil) ile başlanır, Aşama 3'ten önce taşıt modellerinin kaynağına kullanıcı karar verir.

## 5. Oynanış

- **Başlangıç:** Halkalı istasyonu yakınında, otomobilin içinde. **[Ö]**
- **Taşıtlar [Ö]:** otomobil (dengeli), motosiklet (çevik, hızlı kalkış, virajda yatar), minibüs (yüksek, yana yatan), otobüs (ağır, geniş dönüş, uzun fren). Marka taşımazlar.
- **İnip binme:** yalnızca neredeyse durunca. Yaya yürür, yakındaki boş araçta "Bin" düğmesi çıkar. Bırakılan araç o oturum boyunca yerinde kalır. Taşıtlar yol kenarlarında ve istasyonda park hâlinde bulunur.
- **Çarpma:** araç durur veya seker, hasar olmaz. Devrilirse birkaç saniyede düzelir. Ağaç ve direkler sabittir.
- **Kamera:** arkadan takip; ikinci seçenek kaput görünümü. Binanın içine girmez.
- **Kontroller:** bilgisayarda WASD/oklar, boşluk el freni, E in/bin, C kamera, R yola dön. Telefonda yatay ekran; solda direksiyon, sağda gaz ve fren.
- **Ekran:** hız, küçük harita, sokak adı, ayarlar. Dil Türkçe.

```
+--------------------------------------------------+
| Turgut Özal Bulvarı                    [ayarlar] |
|                                                  |
|                 (yol ve araç)                    |
|                                                  |
| [harita]                                  52     |
|  (<  >)                       [in]  [fren] [gaz] |
| © OpenStreetMap katkıcıları                      |
+--------------------------------------------------+
```

## 6. Teknik kararlar [Ö]

- Next.js 16 **[K]**, sunucusuz çıktı (`output: "export"`); TypeScript, Three.js, Rapier fizik motoru. Oyun tek bir istemci bileşenidir, 3D kod React dışında çalışır.
- Sunucu ve kullanıcı takibi yok; ayarlar cihazda saklanır.
- Dört bağımsız bölüm: harita işleme aracı, dünya yükleyici, sürüş, arayüz. Taşıtların tüm farkları tek bir ayar tablosundadır; yeni taşıt eklemek kod değiştirmez.
- Fizik sabit adımla çalışır (60/s), görüntü hızından etkilenmez.
- Yakındaki parçalar ayrıntılı, uzaktakiler sade çizilir; en uzak kısım sisle kapanır. Fizik yalnızca yakındaki parçalarda kurulur.
- Hedefler: orta sınıf telefonda en az 30, bilgisayarda 60 kare/s; ilk açılışta telefonda en çok 15 MB, bilgisayarda 30 MB indirme (gerçekçi dokular için 10 MB'den yükseltildi).
- Parça yüklenemezse yeniden denenir. Araç yüklenmemiş zemine girecek olursa yavaşlatılır, boşluğa düşmez.

**Kontrol:** harita aracı için birim testleri (bağlantı, genişlik, rampa eğimi, tekrar üretilebilirlik); sürüş için hızlanma, fren ve dönüş ölçümleri; tarayıcıda gerçek açılış testi; her aşama sonunda telefon denemesi.

## 7. Aşamalar

Her aşama ayrı planlanır ve oynanabilir bir şeyle biter.

1. **Gerçekçi örnek bölge:** harita verisi; gerçek bir caddenin 300 × 300 m'lik kısmı hedef kalitede; sürülebilen bir otomobil ve yürüyen yayalar. Kalite onayı burada alınır.
2. **Bütün şehir:** aynı kalite 3,0 × 2,7 km'ye yayılır, parça parça yüklenir.
3. **Taşıtlar:** otomobil çeşitleri, motosiklet, minibüs, otobüs; inip binme; ses.
4. **Sokak yaşamı:** kalabalık, esnaf, çay ocağı, simitçi, hayvanlar.
5. **Trafik, gece ve gündüz, küçük harita.**
6. **Genişleme ve gerçek yokuşlar.**

Aşama 1'in içinde de sıra kullanıcının istediği gibidir: harita, 3D, sonra bina, yol ve yaya. **[K]** Önizleme sayfası tasarım örneğidir, oyun kodu sayılmaz; 1. aşama ondan yararlanır.

İlk uygulama planı yalnızca 1. aşamayı kapsar.

## 8. Yapana bırakılanlar

Dosya biçimi, renk değerleri, sis mesafesi, süspansiyon ve lastik ayarlarının ilk değerleri, düğmelerin tam boyu. Sürüş değerleri telefon denemesine göre değişir.
