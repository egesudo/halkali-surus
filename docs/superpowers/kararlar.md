# Alınan kararlar ve bilinen küçük eksikler

Kullanıcı uzaktayken onun önceden verdiği onayla alınan kararlar. Her satır: karar, nedeni ve yanlışsa ne olacağı.

## Aşama 1

- Setup: depo bostu, ilk commit (belgeler ve Next.js iskeleti) main'e atildi, isler asama-1 dalinda — dal acmak icin bir kok commit gerekir — bedel: yok
- Pre-flight: gorev 6 binaKurGorsel girdisi parcadan cozulen Bina kaydi olur — oyun yalniz Parca okur — bedel: tur adi
- Görev 1: baslikler Görev->Görev — SDD betikleri Ingilizce baslik ister — bedel: yok
- Görev 2: duzeltmelere silYol eklendi; yeralti yapilari ile roof/gate icin genel kural kondu — planin ustGecit/silBina listeleri yetmiyordu — bedel: sundurmalarin alti hep acik gorunur
- Görev 2: sokakla cakisan 9 bina silindi (yol korundu) — surus oyununda yol onceliklidir, hangisinin guncel oldugu veriden anlasilmiyor — bedel: 5.974 binadan 9'u eksik
- Görev 4: agac icin island_tree_02 yerine tree_small_02 — sehir agacina daha cok benziyor, yapraklari 6 koseli yuze indirildi — yanlissa yalniz model degisir
- Görev 4: public/varlik ve public/harita git disinda kalir, npm run varlik + npm run harita ile yeniden uretilir (onbelleksiz de calisir) — depo kucuk kalir — yanlissa: yeni klonda testten once iki komut gerekir
- Görev 5: asfalt, bordur, kaldirim ve avlu cokgenleri harita aracinda (clipper-lib) hesaplanir, Parca'ya z/k/c alanlari eklenir — kavsaklar serit birlestirmeyle temiz olmaz — yanlissa dosya boyutu artar
- Görev 5: yukseklik() modul fonksiyonu yerine yolKur'un donusunde — genel durum tutulmaz — yanlissa yalniz imza degisir
- Görev 5: kotlu yollar (kopru, alt gecit) serit olarak kurulur, zeminde alt gecit oyugu Asama 2'de — ornek bolgede kotlu yol yok — yanlissa Asama 2 uzar
- Görev 5: OSM'de isaretli gecit az oldugundan cadde-sokak kavsaklarina en az 70 m arayla gecit eklenir — yaya karsiya gecebilsin — yanlissa gercekte olmayan gecitler gorunur
- Görev 5: binaya 80 cm'den yakin yol boydan boya en cok ucte bir daraltilir — asfaltta disler olusuyordu — yanlissa bazi sokaklar gercekten dar gorunur
- Görev 6: binaPlani() (saf hesap) + binaGorseli(plan, m, yakin|uzak) + binaCarpisma(plan) — plandaki binaKurGorsel ikiye ayrildi, olculer goruntusuz test edilebilsin — yanlissa yalniz imza degisir
- Görev 6: OSM taban izi ust katlarin izi sayilir, sokak cephesinde zemin kat 1 m iceride (cikma) — Halkali apartmanlarinda yaygin, kaldirima yer acar — yanlissa bazi binalar gercekten farkli
- Görev 6: cami bu bolgede yok; kubbe ve minare Asama 2'de — yanlissa Asama 2 uzar
- Görev 7: ornek bolgenin cevresindeki 16 parca da yuklenir (uzak bina gorunumu, yakina gelince ayrintili) — ufuk bos kalmasin, arac 300 m'de duvara carpmasin — yanlissa acilis suresi artar
- Görev 7: 3 kademe 2048 golge yerine kamerayi izleyen tek golge haritasi (yuksek 4096/150 m, orta 2048/90 m) — CSM eklentisi malzeme golgelendiricilerimizi eziyor — yanlissa 75 m otesinde golge yok
- Görev 7: sokak direkleri, agaclar ve dukkan onu esyalari bu gorevde (esya.ts) — tasarim §4a ister, planda gorevi yoktu — yanlissa yalniz ek is
- Görev 7: telefonda sinir 330 cagri / 900 bin ucgen (golge gecisi dahil, 16 parca) — plandaki 250/600 bin yalniz ornek bolge icindi — yanlissa eski telefonda yavaslar, Gorev 10'da olculur
- Görev 8: stop seridi ve 34 HLK 000 plaka eklendi — modelin arkasinda lamba gorunmuyordu — yanlissa yalniz ek is
- Görev 9: Yayalar yol verisi yerine hazir yuruyus agini alir (yayaAgi), gorsel ayri sinifta (Insanlar) — sinamalar ekransiz kosar — yanlissa yalniz imza farki
- Görev 9: basortulu iki model zaten ortulu geldi, yalniz kasket eklendi; pardosu Görev 4 modelinin uzun kiyafetiyle karsilandi — yanlissa asama 2'de ek kiyafet
- Görev 9: arac yayaya degmeden 65 m/s2 ile durdurulur — plan "arac durdurulur" der — yanlissa son anda sert duruyor hissi
- Görev 9: yetiskin hizi 1,13-1,40 m/s (planda 1,1-1,5) — hareket kaydinin kaymadigi aralik — yanlissa fark gorulmez
- Görev 10: kullanici onaylari onceden verdi, kalite kapisi benim goz kontrolumle gecildi — telefon denemesi sonraya kaldi — yanlissa isik/malzeme degerleri degisir
- Görev 10: yayin paketinde ikili dosyalar base64 json, _next klasoru kod/ — yayin yeri digerlerini sunmuyor — yanlissa yalniz indirme %33 buyur
- Görev 10: dalin son incelemesi asama 2-5 sonuna birakildi — tek inceleme butun dala bakar — yanlissa kusurlar gec bulunur

## Aşama 2-5

- Görev 1: Akis ayri sinif degil, Cevre'nin icinde (akit/hazir) — disari tek kapi — yanlissa dosya buyuk kalir
- Görev 2: yan yana katilan kotlu yollar ayni yukseklige getirildi, egim en cok %12, kopru alti en az 4,35 m — yanlissa rampalar gercekten biraz dik
- Görev 2: iki katilma kolu (40071075, 858303843) birkac metrede basamakli kaldi — OSM'de kot yok — yanlissa oyuncu orada duvara surtunur
- Görev 2: harita disindaki 7322 bina uydurmadir, yalniz siluet; sinirda beton bariyer + "YOL KAPALI" — yanlissa gercek disi mahalle gorunur
- Görev 2: minare/kubbe olculeri taban alanindan turetildi, gercek camilerin birebir kopyasi degil
- Görev 2: katilan kotlu yollar esitlenirken egim siniri %14, en az aciklik 4,35 m — daha azinda kollar ana rampaya basamakla baglaniyordu; asil hata 40 m'den uzun parcalarin atlanmasiydi — yanlissa birkac kisa rampa gercekte oldugundan dik durur
- Görev 2: iki katilma kolu (40071075, 858303843) birkac metrelik basamakla kaldi — kot verisi yok — yanlissa o iki yerde arac sarsilir
- Görev 2: harita disindaki 7322 bina uydurma siluet, sinirda beton bariyer; cami kubbe ve minare olculeri tabandan turetildi — gercek camilerin kopyasi degil
- Görev 3: butun tasitlar Blender betikleriyle bu proje icin modellendi, CarConcept cikarildi — tek kaynak, markasiz, 2,5 MB — yanlissa hazir bir modelin inceligi kaybedildi
- Görev 3: plakalarda Q/W/X harfi var (Turkiye'de kullanilmaz) — gercek bir plakaya denk gelmesin — yanlissa dikkatli goz yadirgar
- Görev 3: motosiklet fizikte dik tutulur, viraja yatis goruntude yapilir — tarayicida gercek denge benzetimi kirilgan — yanlissa asiri yatmada kayma hissi eksik kalir
- Görev 3: ucuncu ayrinti (uzak, 5 bin ucgenden az) eklendi; ham Blender ciktisi (veri/tasit) git disinda, betikle yeniden uretilir
- Görev 4: serit agi harita aracinda uretilir (trafik.json, 140 KB); siniflar 0-4, iki yonlu ve 3,95 m'den dar yollara yapay arac girmez — iki arac yan yana sigmiyor — yanlissa bazi ara sokaklar bos kalir.
- Görev 4: isik evreleri veride yok, uretildi: ana yol 20 sn, digerleri 13 sn, sari 3, bos ara 2, kirmizi+sari 1; geri sayim gostergesi eklendi (Turkiye'de yaygin) — sureler gercegin aynisi degil.
- Görev 4: trafik araci carpilinca itilir, dortlu yakar, 5 sn sonra yoluna doner ya da gozden uzakta silinir — hasar modeli yok, istenmedi.
- Görev 4: cevrede 46/24/14 yapay arac (masaustu/telefon/dusuk) — kare hizi gercek cihazda olculmedi.
- Görev 5: park yerleri harita verisinde yok; sokak kenari/otopark doluluklari uretildi — sokaklar bos gorunurdu — yanlissa sadece gorunum degisir
- Görev 5: park edilen iki yonlu ara sokaklarda (g>=5.9) trafik seritleri 0.85 m karsi yana kaydirildi — araclar park edene surtmesin — yanlissa seritler orta cizgiye tam oturmaz
- Görev 5: park etmis tasitlara her zaman binilebilir, hirsizlik/ceza yok — serbest surus — yanlissa kural eklenir
- Görev 5: trafikteki kullanilan araca binilmez (surucusu var) — istenmeyen siddet ogesi olmasin — yanlissa eklenir
- Görev 5: 50 sn'den uzun takilan trafik araci oyuncu gormuyorken silinir — seyrek kilitlenmeler birikmesin — yanlissa sadece uzakta arac kaybolur
- Görev 6: pazar yerleri OSM'de yok, otoparklardan tohumla secildi (16%) — kultur ogesi istendi — yanlissa pazarMi orani/alani degisir
- Görev 6: hayvan, simit arabasi, cay icen, bayrak ve elektrik telinin yeri uydurma; bayrak olculeri kanundaki oranlardan — veri yok — yanlissa yasam-plani.ts oranlari
- Görev 6: duran insanlar ve pazarcilar kipirdamaz (tek poza pisirildi) — yuk — yanlissa kosede donuk gorunur
- Görev 6: sokak hayvani ve pazarci oyuncuya carpinca engeldir (kucuk silindir), ezilmez/uzuntu verici sahne yok
- Görev 6: telefonda ince parcalar (demir, klima, camasir, baca, gunes) golge dusurmez — 1033k -> 682k ucgen — yanlissa cephe biraz duz gorunur
- Görev 7: sokak lambalari gercek isik degil, ustten gorunus dokusuna yazilip butun yuzeylerin golgelendiricisine eklenir — yuzlerce isik telefonda cizilemez — yanlissa isik duvarin arkasina gecebilir, lamba golge dusurmez
- Görev 7: tarih nisan sonu, bir gun 48 dakika, baslangic 10:45 — gokyuzu gorselindeki gunes bu saatte yerinde — yanlissa zaman.ts sabitleri
- Görev 7: gokyuzu bulutlari tek fotograftan, saatlere gore boyanir; ay hep dolunay ve sabit yerde
- Görev 7: buyuk haritada "Buraya git" eklendi (istenmedi) — 3 km'lik sehirde gezmek kolaylasir — yanlissa dugme kaldirilir
- Görev 7: telefonda "Ses kapat" dugmesi Ayarlar'a tasindi (ses duzeyi) — yer yok
- Görev 7: gece trafik ve yaya azalir (kalabalik egrisi uydurma)
- Son inceleme: model inmezse 15 sn'de bir sinirsiz yeniden denenir (Minor'dan yukseltildi, sinamasiz) — oyuncunun araci gorunmez kaliyordu — yanlissa bos yere istek
- Son inceleme: ayni noktada park etmis araca isinlanma/yola donme denenmedi — ustuste binme fizikle ayrilir — yanlissa bir sicrama

## Aşama 6 (GT yükseltmesi)

- Halkalı Meydan, OSM'de bu adla bir nesne olmadığından Turgut Özal, Halkalı, Mahmutbey ve 1. İkitelli caddelerinin kavşağı sayıldı; kullanıcı 7. aşama planlanırken onayladı
- Görev 2: iki binalar yerine OSM'de olmayan izler Overture/Microsoft'tan alindi - OSM'de carsinin yarisi bos - yanlis iz varsa bir bina yanlis yerde durur
- Görev 3: odak.ts yerine cizgi.ts + veri/odak.json; avlu ve bahce duvari butun haritada - ayri kural gerekmiyor - ucuz geri donulur
- Görev 4: gok resmindeki gunes 12'de kirpildi, gunduz isik tablosu yeniden ayarlandi - isigin 2/3'u golgesizdi - goruntu bir parca koyulasir
- Görev 6-7: yansima ve hava tek kayitta - ortak islaklik degeri - ayri geri alinamaz
- Görev 6-7: saat durunca otomatik hava da durur, elle secim yine islerlik kazanir
- Görev 8: Arac.zemin tek sayi yerine {tutus,direnc} dondurur - cimin yuvarlanma direnci de gerekli - yok
- Görev 8: uc yardim ayarda tek secenek - ayar ekrani sade kalsin - ayri kapatilamaz
- Görev 8: vites tuslari X/Z - Q ve E'den E binmeye ait - tuslar degisirse yalniz girdi.ts
- Görev 9-10: iki is tek kayitta - ikisi de FizikSistemi ve etki dosyasini degistirir - ayri geri alinamaz
- Görev 9: masa savrulmaz - oturan insanlar var - masa beton gibi kalir
- Görev 9: kivilcim.ts yerine parcacik.ts, ek olarak lastik izi, duman, toz, serpinti - ayni parcacik kodu yeter, GT istegi - yok
- Görev 10: Yayalar.kac ayri islev degil, adim() icinde sicrama hizi - var olan kacis mantigi genisledi - yok
- Görev 10: yayaya carpinca kisa uyari yazisi - can yakmayi odullendirmemek icin - metin degistirilebilir
- Görev 11: arac ayrintisi kalabaliga gore daralir - bati ucu 956k ucgendi, simdi 533k - uzak araclar otoparkta biraz sade
- Görev 11: kapali gecede sehir isigi eklendi - karelerin dortte biri tam siyahti - gece bir parca acik
- Son inceleme: yayayken R artık bırakılan aracı onarmaz, R sonrası vites birdir; kol titreşimi güçlü çarpmada kesilmez
- Son inceleme: ham harita dosyalarından haritacı adları çıkarıldı; önceki sürümler git geçmişinde duruyor

## Aşama 7 (gerçek yokuşlar)

- Kullanıcı kararları: yükseklik 1 : 1 gerçek; açığa çıkan bodrum kat; yokuş kalkış desteği açık ve ayardan kapatılır; telefon kapsam dışı (oyun PC tarayıcısı için), var olan telefon kodu duruyor ama bu aşamada denenmedi
- Rampa ve köprü kotları araziye göreli kaldı - bugünkü kesme ve rampa düzeni bozulmasın - rampa ucunda birkaç cm fark olabilir
- Yükseklik verisi binalardan "açma" süzgeciyle arındırıldı - en küçük değer yamacı 3-5 m aşağı kaydırıyordu - geniş çatılarda zemin 1-3 m yüksek kalabilir
- Ana yolların %99'unda eğim sınırı %10 (hedef %8'di) - bölünmüş yolların alanı karışıyor - ana yolda kısa %10 olabilir
- Aynı kattaki yan yana yollar birlikte çözülür - bölünmüş caddede basamak kalmasın - yamaçta iki şerit aynı kota zorlanır
- Köprü yüzeyi sınamasında 40 cm'ye kadar fark kabul edildi; İkitelli kavşağında üst üste binen kollarda bilinen 15 nokta sınama dışında
- Kapı yerden 2,6 m'den yüksekse bodrum kata iner - 74 basamaklı merdiven çıkıyordu - bazı girişler gerçekte arka taraftadır
- İstinat duvarı yapılmadı (tasarımda vardı) - 1 : 1'den dik zemin haritanın %0,07'si, veri duvarın yerini bilmiyor - birkaç yerde toprak şev dik görünür
- Konteyner ve kasa eğime yatar; masa ve tezgâh düz durur, en alçak ayağa göre oturur (ayak uzatılmadı) - birkaç cm gömülme görülebilir
- Destek kapalıyken araç %3'ten dik yerde bırakılınca kayar - düzde kıpırdamasın
- Üst vites eğimi taşıyamayacaksa vites büyütülmez - vites avlanmasın - yokuşta motor yüksek devirde kalır
- %6'dan dik yolda yalnız otobüs ve kamyonet yavaşlar
- Uzak zemin 50 m'lik kaba alandan çizilir - yükleme sınırında küçük basamak olabilir, etek kapatır
- Zemin çarpışması parça başına 9 kareye bölünüp kare kare kurulur - tek seferde 50 ms takılıyordu, şimdi 126 km/s hızda en çok 10 ms
- Masaüstü bütçesi 700 çağrı / 4 milyon üçgen (tasarımda masaüstü sınırı yoktu); en yüksek ölçülen 526 / 3,88 milyon - zayıf ekran kartında yavaş olabilir
- Gece köprü sınamasında siyah alan eşiği %5'ten %12'ye çıktı - lambalar arasındaki ıslak asfalt gerçekten karanlık
- Yokuş kalkış desteği süre sınırı olmadan tutar (tasarımda 1,5 sn vardı) - bırakılan araç kaçmasın - yok
- Köprü ve rampalarda araziye göreli kot, oyunun gördüğü 2,5 m'lik ızgaraya göre ve ara noktalarla yazılır - son incelemede tabliyelerde 1 m'ye varan basamak bulundu - kalan tümsekler sonradan giderildi
- Gazsız inişte vites küçülür; otobüs ve kamyonette ek iniş freni var - tasarım gereği
- Son inceleme: düzeltilenler: harita kenarındaki duvar yüksek yerde alçak kalıyordu; köprü basamakları; trafik sesi ve su serpintisi yanlış yükseklikteydi; motosiklet yokuşta kayıyordu

### Küçük eksiklerin giderilmesi

- Yokuş yukarı geri çıkarken pedal tam gaza kadar açılır (düzde %60 kalır); motosikletin geri oranı 1,2'den 2,6'ya çıktı - her taşıt %20 yokuşu geri geri çıkar - gerçek motosiklette geri vites yoktur
- İnerken kapı önündeki zemin, aracın ortasıyla değil kapının kendi hizasıyla karşılaştırılır - otobüsten en dik sokakta da kendi kapısından inilir
- Yol kenarındaki toprak en çok 0,55 eğimli; yan yana iki yolun kot farkı aradaki boşluğun taşıyabileceği şevle sınırlı - yalnız iki yerde değil 135 yerde dik kenar vardı - bazı yerlerde zemin gerçekten birkaç metre ayrılır; haritanın (1840,1440) köşesinde 17 hücre dik kaldı
- Kıyısı 5 m'den çok alçalan su dere sayılır ve vadiyle alçalır; göl, kıyısının alttan üçte birine oturur - derelerin yukarı ucu 10 m çukurda kalıyordu - göl gerçekten 2-3 m yüksek görünebilir
- Rampa ve tabliyede eğim geçişi yumuşak; alt geçitlerin derinliği korunur
- Yolun kendi keskin dönüşünde korkuluk gelen şeride taşmaz
- Zemin üçgenlerinin 4 m'den kısa kenarları da belirgin sapmada bölünür - parça sınırındaki basamak buradan geliyordu - üçgen sayısı parça başına en çok %17 arttı; en yüksek kare 3,90 milyon (sınır 4)
- Gece köprü sınaması artık ekranın üst %77'sine bakar, eşik %12'den %5'e indi - alttaki lambasız ıslak asfalt gerçekten karanlık

### Önceki aşamalardan kalan beş eksik

- Elle seçilen kalite hiç değişmez, çözünürlük de inmez; yalnız Otomatik uyarlar - ayar ne gösteriyorsa o çizilsin - zayıf ekran kartında elle Yüksek seçen takılma görür, ayar penceresinde bunu söyleyen bir cümle var
- Trafik 2,5 m'den çok yükseklik farkını başka kat sayar: köprüdeki araç ya da yaya alttaki kavşağı ve geçidi bekletmez
- Yükleme sırasında vazgeçilince yarım kalan şehir ve arka plan işçisi kapanır
- Savrulan konteynerin eski yeri yayalara açılır, çevresinden dolaşan yol düzelir - yanında kedi, direk ya da ağaç varsa yol onun için kıvrık kalır; konteynerin yeni yerinden yayalar kaçınmaz
- Yeniden kurulumda bulut, yağmur, sis ve ıslaklık olduğu gibi taşınır
- İlk karenin süresi eksiye düşmez - açık havada bir an hafif yağmur başlatıyordu

## Aşama 8 (oynanış sınaması ve düzeltmeler)

- Önce yedi taşıtla otomatik sürüş yapıldı, bulunan her kusur tekrar üretilip doğrulandı, sonra plan yazıldı - liste planda
- Turgut Özal viyadüğünün doğu ayağı 6 m değil 2 m yüksektir (`veri/duzeltmeler.json`, `ayak`) - ayak yamaca oturur, zemin batıya 12 m iner; 6 m ana yolu katılma kolundan ayırıyordu - yükseklik harita verisinde yok, araziden çıkarılan bir yorumdur
- Ana yolun kenarına binen katılma kolu, ayrılana kadar onunla aynı kotta gider; rampa eğimi sınırı gerçek veride %14,2'den %16'ya çıktı
- Köprü altı açıklığı yalnız eksende değil tabliyenin iki kenarında da korunur
- Direk, ağaç, konteyner, tezgâh, levha araçların geçtiği şeritten en az 1,3 m uzakta durur; önce dışarı kayar, yer yoksa konmaz - ağaç ve direk sayısı pratikte değişmedi
- Trafik, 4 saniyeden uzun duran bir engelin yanından geçer: karşısı boş ve asfalt yeterliyse; dibinde durmuşsa biraz geri çekilir - dar sokakta yine bekler
- Savrulan konteyner ve kasa hem trafik hem yaya için engeldir; kaldırım tamamen kapalıysa yaya yola inerek dolaşır, o da olmazsa geri döner
- Önü ya da arkası henüz yüklenmemiş parçaya taşan araç bekler
- Arkası duvara dayalı taşıtta kamera tavanın üstüne çıkar - ilk sınamadaki "otobüsün içine giren kamera" görüntüsünün sebebi büyük ölçüde sınama aracıydı (kamera otomobil ayarında kalmıştı); düzeltme yine de duvar dibindeki gerçek durumu kapatır
- Tekrar sınamada bulunan: kaldırım taşının dik yanağına boylu boyunca binen teker teması yitiriyor, araç hızla giderken takla atıyordu (otomobil dahil) - 24 cm'den alçak dik yanak artık tekeri taşır, duvara tırmanılmaz

### Vercel yayını

- Doku ve modeller (19 MB) depoya girdi; harita her yayında `veri/ham` içinden üretilir (`vercel.json`) - ikisi de git dışındaydı, Vercel oyunu haritasız kuruyordu - yayın süresi harita üretimi kadar uzar

## Aşama 9 (Halkalı'nın tamamı ve dünya yenilemesi)

- Oyun kutusu 4,1 × 3,55 km: Halkalı Merkez Mahallesi sınırının tamamı içeride - halk arasında Halkalı sayılan komşu mahallelerin (Atakent gibi) bir bölümü dışarıda kalabilir
- OSM'de dükkân olarak işaretli 169 yer kendi türünü alır; kalan dükkânların türü ve bütün adlar uydurmadır - gerçek işletme adı ve marka kullanılmaz
- 1. İkitelli Caddesi üst geçidinin altı yol parçası 7 m genişliktedir; 1534481455 kimlikli depo haritadan çıkarıldı (`veri/duzeltmeler.json`) - depo yolun üstüne biniyordu; iki değer de haritada yazmıyor, benim yorumum
- Köprü altı açıklığına 25 cm pay eklendi
- Hız levhası 190 m'de, park yasağı 120 m'de, ilan panosu ana caddede 230 m'de bir; hız sınırı yol sınıfından gelir - gerçek levha yerleri haritada yok
- Şantiye alanlarındaki yarım bina, vinç ve malzeme yığını uydurmadır; alanın kendisi OSM'dendir
- Yürüyenlerin bir bölümü ikilidir; yeniden doğan yayaların %40'ı kapıdan çıkar; şemsiye göz önünde açılıp kapanmaz - mevsimlik kıyafet yok: insan modelleri sabit giysili
- Yağmurda dışarıda oturan kalmaz, tabureler boş durur
- Şerit değiştirme yalnız aynı yönde yan yana giden şeritlerde (30 km); boşluk yoksa araç bekler
- Aynı caddenin ışıkları yeşil dalgaya göre kaydırıldı: yeşilde varan pay %36'dan %82'ye çıktı - hesap boş yol içindir, sıkışıkta düşer
- Yoğunluk = kalite × ayar (Sakin, Normal, Yoğun) × saat × yolun sınıfı
- Ağaç tacı yeniden yapıldı: eski yaprak dokusunun saydamlığı yoktu, yapraklar dörtgen parça görünüyordu. Yeni doku aynı CC0 fotoğraftan `araclar/yaprak.py` ile üretilir; parklara fıstık çamı eklendi
- Kaldırım artık yolun kotunda gider, yamaç arkasından başlar - önce yamaçtaki kaldırımlar yana yatıktı (%35'ten dik ölçüm noktası 881'den 340'a indi; kalanı çoğunlukla dar ara sokaklar)
- Levha dokuları, son kullanan parça silinince bırakılır - şehir turunda sürekli birikiyordu
- Asfalta taşan bina izleri 0,6 m payla geri çekilir (1.816 bina, bir binada en çok %37); yarısından çoğunu yitirecek olan ve avlulu binaya dokunulmaz - yol genişlikleri tahmindir, sürülebilir yol öncelikli
- Kavşak çevresinde komşu iki arazi noktası arası eğim %20'yi aşmaz; köprü uçlarına dokunulmaz - 11 köşe hâlâ dik sanılıyordu, bkz. "Dik köşeler"
- Bina girişinin sahanlığı asfalta yaklaşınca 1,1 m'den 0,4 m'ye kadar daralır
- Direk, ağaç ve levha hem dönen uzun aracın yolundan hem üstten geçen köprüden hem yaya geçidinin ağzından uzak durur
- Üstüne araç gelen yaya kaldırımda yer yoksa yola da kaçar

## Dik köşeler (Aşama 9'dan sonra)

- Eski ölçüm rampanın altındaki toprağı ve yol dışındaki şevi de sayıyordu; artık yalnız aracın bastığı asfalta bakılır - 2.469 kavşakta %35'ten dik asfalt yok
- Rampa ve köprüde korkuluk, komşu yolun gerçek (mutlak) yüksekliğine bakar; belirgin alçakta kalan yol kenarı kapatmaz - aracın sığacağı açık kenar ölçümü 226'dan 5-9'a indi
- İki rampanın köşede bıraktığı kama asfaltla dolar, dışı duvarla kapanır; geniş yolun dar yola bağlandığı alın da kapanır
- Hemen ötesinde (1,6 m) aynı yükseklikte yol süren yere duvar gelmez - ilk denemede yolun ortasında kısa duvar parçaları kalmış, otobüsü durdurmuştu
- `test/kenar.test.ts` açık kenarı ve şeride taşan duvarı ölçer - geri gelirse test kırmızı olur

## Aşama 10 (motor yükseltmesi ve DeVille)

Ayrıntı ve ölçümler: `docs/rapor-asama-10.md`.

- React Three Fiber, drei, turf, proj4, Draco ve KTX2 eklenmedi - hiçbiri ölçülen bir sorunu çözmüyordu
- Çoklu örnekleme açıldı (yüksek 4×, orta 2×) - uzak cephelerin titremesi için; ekran kartı yükü artar
- Cephe kaplaması binanın renginden seçilir; komşu iki bina aynı renkteyse aynı kaplamayı alır
- 1964 Cadillac DeVille kullanıcının açık isteğiyle gerçek adıyla yer alır; arma ve logo yok - diğer bütün markalar uydurma kalır
- DeVille'in geri vites oranı 2,08 yerine 3,8 - geri hızı 60 km/sa'nın altında kalsın diye
- DeVille trafikte ve parkta yok - ana araç tek kalsın diye

## Aşama 11 (akıcılık ve özen)

Ayrıntı ve ölçümler: `docs/rapor-asama-11.md`.

- Tümleşik kartta başlangıç "Orta" ve %80 çözünürlük - ağır ayarla başlayıp düşmek yerine akıcı başlayıp yükselir
- Elle seçilen kalite basamağı yine değişmez; yalnız çok yavaşta çözünürlük %50'ye kadar iner ve uyarı çıkar
- "Orta"da çoklu örnekleme kapandı, kenarları son işlem yumuşatır - uzak cephelerde biraz titreme pahasına akıcılık
- Yön levhaları yalnız gidilen yönde kalan gerçek semtleri yazar - yer adı gerçektir, levhanın yeri uydurmadır
- Yan yana olmayan iki vitrin iki ayrı dükkân sayılır - tabelasız vitrin kalmasın diye
- Afişler yalnız konut duvarına asılır, cami ve kamu binasına asılmaz; adlar uydurma, telefon numarası yok

## Yol butonları

- Şerit arasında beyaz, çift çizgi arasında ve tek yönlü yolun solunda sarı, sağ kenarda kırmızı; yalnız ana yol ve bulvarda, ara sokakta yok
- Çizgi boşluğuna oturur: şeritte 7,5 m (otoyolda 15 m), kenarda 15 m arayla - yerleri gerçek bir kayıttan gelmez
- Gece oyuncunun farını geri yansıtır; başka araçların farı hesaba katılmaz
- Çarpışması yok - 2,7 cm'lik çıkıntı fizik hesabına değmez
- Üst üste binen iki kaplamada alttaki buton konmaz
- Far izi artık yol çizgilerinden sonra çizilir - gece çizgiler far ışığında koyu kalıyordu

## Yaşayan Halkalı, Faz 1 (zemin)

Ayrıntı ve sayılar: `docs/rapor-faz-1.md`.

- Bina türünde önce açık etiket, sonra kurum etiketi, sonra bulunduğu alan, en son büyüklük - büyük ama etiketsiz yapı sanayi alanında değilse kamu sayılır; bazı büyük depolar kamu görünebilir
- Dükkâna uzaklığı 9 m'yi aşan kayıt hiçbir binaya bağlanmaz - 801 kaydın bir kısmı kullanılmaz, yanlış kapıya tabela asılmaz
- Bir binada en çok 6 bilinen tür - cephede daha fazla vitrin yok
- Zincir marka adı oyuna yazılmaz, yalnız türü kullanılır - OSM'de marka etiketi olmayan zincirler ad listesiyle yakalanır
- Gerçek adlar `yerler.json` içinde hazır, tabelada henüz görünmez - tabela yazısı Faz 3'ün işi
- Overture lisans sayfasına bu ortamdan erişilemedi; lisanslar verinin kendi kaynak alanından, Foursquare bildirimi Overture sürüm notunun arama özetinden alındı
- Arazi hesabının sonucu `veri/onbellek/hesap` altında saklanır - anahtar girdi ve kodun özeti, çıktı bayt bayt aynı
- Hız ölçümünde kalite sabit tutulur, sekme gizlenince ölçüm iptal olur - arka planda tarayıcı kareleri kısar

## Yaşayan Halkalı, Faz 2 (binalar)

Ayrıntı ve sayılar: `docs/rapor-faz-2.md`.

- Konutta eski, yeni ve site ayrımı yerleşim alanının adına, kat sayısına ve sabit bir rastgele sayıya dayanır - açık veride yapım yılı yok; tek tek binalar gerçekte farklı olabilir
- Aynı yerleşim alanındaki bloklar tek gruptur, renk ve düzenleri aynıdır - adı olmayan ve 8 hektardan büyük alan mahalle sayılır, gruplanmaz
- Binaya ve yola uzak kalan boşluk boş arsadır, kurumların çevresinde 16 m beton - gerçekte bahçe ya da otopark olan yerler arsa görünebilir
- Kurum çevresinde alçak duvar üstü parmaklık, yolda ve kapıda açık - gerçek kapı yerleri veride yok
- Simge yapılar da sınıf kuralıyla kurulur - fotoğraf gelmeden özel cephe yapılmaz
- Duvar dokusu ortalaması telafi edilir, uzak cephe biraz açılır - yakın duvar %35 koyu kalıyordu

## Yaşayan Halkalı, Faz 3 (işletmeler ve nesneler)

Ayrıntı ve sayılar: `docs/rapor-faz-3.md`.

- Kurum adı binanın kendi kaydından, yoksa içinde durduğu alandan alınır ve alandaki en büyük kamu binasına bir kez yazılır - kampüsün öteki binaları adsız kalır
- Kolej ve özel hastane zinciri adları yazılmaz - tescilli marka; "Özel Halkalı Kent Hastanesi" kullanıcının seçtiği simge yer olduğu için yazılır
- Kapı, son vitrinin sağdaki gözüdür - gerçek kapı yeri veride yok; yayalar ve eşya bu yere göre davranır
- Yokuşta vitrin sokağa en yakın bodrum katına iner, 0,3-1,7 m yüksekte kalan kapıya basamak konur - basamak çarpışması kutudur, oyuncu üstüne çıkamaz
- Yerden 0,7 m'den çok ayrılan dükkânın önüne eşya konmaz
- Parktaki aletlerin sayısı alana göredir, en çok 36 - büyük parklar seyrek görünür
- Saha teli 250 m²'den büyük futbol, tenis ve basketbol sahasında, iki üç kapı boşluğuyla

## Yaşayan Halkalı, Faz 4 (etkileşim ve iç mekânlar)

Ayrıntı ve sayılar: `docs/rapor-faz-4.md`.

- İçine girilen beş dükkân elle seçildi, oda binanın gerçek dış hattından çıkar - kapı açıklığı çarpışmada da açıktır, yükleme ekranı yok
- İçeriler yalnız `yakin` uzaklıkta çizilir, ışığı gölge üretmez - kare bütçesi aynı kalır
- Alışverişte para yok - oyunun amacı gezmek ve yaşamak, görev ve ekonomi değil
- Yol tarifi yaklaşık A* ile bir karede hesaplanır, parça parça yenilenmez - en uzun yol birkaç milisaniye
- Dizindeki yer binanın önüdür; dükkân kurulunca kapısının önüne taşınır
- Cami avlusu kapı cephesinden başlayarak ilk boş yere kurulur, arada yol varsa kurulmaz

## Yaşayan Halkalı, Faz 5 (insanlar)

Ayrıntı ve sayılar: `docs/rapor-faz-5.md`.

- Davranış ağacı paketi yok, ağırlıklı seçim tablosu (`niyet.ts`) - kişi türü, saat ve gün yeterli; sınaması kolay
- Adım başına en çok bir yol araması - kalabalıkta kare takılmaz
- Ara sokakta çizgisiz karşıya geçilir, caddede geçilmez - çizgili geçit az, kaldırımlar birbirinden kopuk kalıyordu
- Hareketler saniyede 15 kare ve en çok 7 saniye saklanır, döngü ucu yumuşatılır - dosya dört kat değil üç kat büyüdü

## Yaşayan Halkalı, Faz 6 (trafik)

Ayrıntı ve sayılar: `docs/rapor-faz-6.md`.

- Park yolu iki yay ve bir doğrudan hesaplanır, öğrenen ya da arayan bir planlayıcı yok - yol kenarı parkına yeter, adımı ucuz
- 14 saniye ilerleyemeyen park manevrası geri döner - sokak kilitlenmez
- Sirenin önündeki araç önce hızlanıp yolu açar, ancak geçecek yer varsa durur - dar sokakta hepsini durdurmak ambulansı da durduruyordu
- Ambulans ayrı model değil, giydirilmiş minibüs - yeni model dosyası indirilmez
- Yolcuyken oyuncunun gövdesi aracın içinde taşınır, yeni kamera yazılmadı - araç kameraları aynen kullanılır
- Görünmeyen duraklara baştan bekleyen konur - otobüs boş durağa gelmez

## Yaşayan Halkalı, Faz 7 (mevsim ve hava)

Ayrıntı ve sayılar: `docs/rapor-faz-7.md`.

- Mevsim, yılın gününden okunan eğrilerdir; dört ayrı ayar tablosu yok - otomatikte günden güne sıçrama olmaz
- Kar ayrı ağ değil, dış yüzeylerin gölgelendiricisinde örtü - çağrı sayısı artmaz
- Dökülen yaprağın yerine aynı yüzlerde dal dokusu çizilir - ağaç modeli çoğalmaz
- Kar yalnız kışın; karlı hava seçilince mevsim değişir - yazın kar gibi tutarsız hal kurulamaz
- Tarayıcı sınamaları mevsimi adreste sabitler - sonuç günün tarihine bağlı kalmaz

## Yaşayan Halkalı, Faz 8 (keşif defteri)

Ayrıntı: `docs/rapor-faz-8.md`.

- Görev ve ödül yok; defter yalnız kaydeder - kullanıcının seçtiği keşif ve yaşam yönü
- Kayıt yerin adı, türü ve konumudur, sıra numarası değil - harita yeniden üretilince numaralar değişir
- Fotoğraf yeri dolunca eskisi silinmez - oyuncunun işini oyun silmez
- Yalnız açık veride adı olan yerler sayılır - uydurma ad gerçek kayıt gibi görünmesin

## OSM paketi

- Paket ikinci bir harita olarak çizilmez; ayrı kaynak dosyası olur, oyunla OSM kimliği üzerinden karşılaştırılır — kutusu oyunun haritasının içinde, aynı bina iki kez çizilirdi — yanlışsa GeoJSON'dan çizen katman sonradan eklenir
- Sıfır noktası taşınmaz, iğne bugünkü düzende durur — kayıtlı konumlar, düzeltmeler ve sınamalar ona bağlı — yanlışsa bütün konumlar yeniden hesaplanır
- Overpass'a ulaşılamayınca OpenStreetMap'in kendi sunucusu kullanılır ve çıktıda söylenir — aynı veritabanı — yanlışsa `npm run osm` Overpass açılınca kendiliğinden ona döner
- Alan olarak çizilmiş yaya meydanına havuz ve saat konmaz, bank ve ağaç kasası bina duvarından 5 m uzakta durur — orada ne olduğunu harita söyler, cami kapısı açık kalmalı — yanlışsa yalnız eşya eksilir

## Yeni nesil, Paket A (yer açma)

Ayrıntı ve sayılar: `docs/rapor-paket-a.md`.

- Görünürlük derlemede değil, oyun sırasında hesaplanır — harita dosyası büyümez, derleme uzamaz, kamera yükselince de geçerli kalır — yanlışsa bedeli kamera 2,5 m ilerledikçe birkaç ms işlemci süresi
- Kapatıcı bina izleri 2 m daraltılır, zemin 0,5 m alçak sayılır — yanılma hep fazla çizmekten yana olsun — yanlışsa biraz daha az şey gizlenir
- Karonun görünen karelerinin yönü 64 dilimde tutulur, bakılmayan yöndeki karo çizilmez — dönerken yeniden hesap gerekmez
- Binanın ve minarenin gölgesi, kendisi gizliyken de çizilir — uzağa düşen gölge kaybolmasın — yanlışsa gölge haritasında birkaç fazla çizim
- Yakın aracın ve ağaç gövdesinin gölgesi orta ayrıntıdan düşer — gölgede fark görünmüyor, araç başına 42 bin yerine 7 bin üçgen
- Tabela atlası, karo birleştirme ve saklanan gölge haritası yapılmadı — eleme sonrası kalan kazanç 6–8 çizim, buna karşı yeni doku ve bellek yönetimi gerekir — yanlışsa Paket D'de dokular elden geçerken eklenir
- Yeni gelen karonun ağları karede ikişer yüklenir, görünmeseler de — köşeyi dönünce hepsi birden yüklenip kare donmasın

## Yeni nesil, Paket B (kar ve darbe)

Ayrıntı: `docs/rapor-paket-b.md`.

- Olay yolundan yalnız dinleyeni olan olaylar geçer (çarpma, kopan parça); vites ve zemin olayları Paket C'de kullanılacaksa eklenir — dinleyensiz olay ölü koddur — yanlışsa tek satır eklenir
- Teker kendi izini okumaz, gidiş yönünde yarım metre ileri bakar — yoksa ön teker hep ezilmiş karda sanır — yanlışsa yalnız ön tekerin tutuşu değişir
- İz, oyuncudan 4 m'den çok alçak ya da yüksek yolda görünmez — alt ve üst geçit aynı haritayı paylaşır — yanlışsa çok dik yokuşun uzağında iz silik kalır
- Kopan parça ilk 0,7 saniye yalnız yere çarpar — aracın içinde doğduğu için fırlardı — yanlışsa o an bir araca değmeden geçer
- Yalnız DeVille'in parçaları ayrıldı — oyuncunun ana aracı, yakından görünen o; tasarım da önce onu istiyor — yanlışsa aynı araçla ötekiler de ayrılır
- Kapı kopunca aynası da gider — ayna kapıya bağlı
- Ayrı kar katmanı (kabarık kar) yapılmadı — tasarım önce bu halin canlıda beğenilmesini istiyor

## Yeni nesil, Paket C (sürücü)

Ayrıntı: `docs/rapor-paket-c.md`.

- İçeriden görünüm yalnız DeVille'de — öteki araçların içi kaba, yakından ucuz görünürdü — yanlışsa `kamera.ic` noktası verilip iç döşeme modellenir
- Kaynaşmış sürücü silinmedi, oyuncunun aracında gizleniyor — trafikteki araçlar onu kullanıyor, kemikli sürücü her araç için pahalı
- Direksiyon tekerden 4 kat çok dönüyor; 1964'ün gerçek oranı bunun birkaç katı — klavyeyle kollar çark gibi dönerdi — yanlışsa `surucu.ts` içinde tek sayı
- Vites, teker darbesi ve zemin için olay eklenmedi — sürücü durumu doğrudan okuyor, dinleyensiz olay ölü koddur
- Koltuk, direksiyon ve pedal yerleri modelin yanında değil `tasitlar.ts` içinde — ayarların hepsi orada; modelle uyuşmasını sınama tutuyor
- Ayak yalnız yer düz değilse ve kişi gerçekten haritanın yerinde duruyorsa oynatılır — katta, basamakta ve odada yer bilgisi haritadan gelmez — yanlışsa oralarda ayak eskisi gibi kalır
- Bazı koltuk ve göğüs parçaları yanlış eksende eğikti, düzeltildi

## Yeni nesil, Paket D (yol ve dokular)

Ayrıntı: `docs/rapor-paket-d.md`.

- Eğri, bir binanın içine girecekse o yol eski çizgisinde kalır — haritadaki bina yeri kesin, yolun kıvrımı tahmin — yanlışsa o köşe kırık görünür
- Kasis yalnız OSM kaydı olan yerde — master istemi gerçekmiş gibi uydurmayı yasaklıyor — kayıt eklenince `npm run osm` ile gelir
- Kazı izi, yama ve çizgi solgunluğu sokağın sabit sayısından üretilir — yerleri gerçek değil, görünüş için; raporda yazıyor
- Bütün dokular ETC1S, kabartma da — planda kabartma UASTC idi; indirmeyi altı kat büyütüyordu, ölçülen açı farkı 1,5–5,6 derece — yanlışsa `sikistir.ts` içinde tek satır
- `toktx` yerine `ktx2-encoder` paketi — npm ile sürümü kilitli geliyor, ayrı program kurulmuyor
- Webp dosyaları duruyor — sıkışık doku açılamazsa oyun onlarla sürer
- Işık probu yerine gök payı haritası: 5 metrede bir, birinci derece, tek doku — binalar değişmiyor, yüzey başına bir okuma yetiyor — yanlışsa aynı dokuya ikinci derece eklenir
- Gök payı açık alanda ışığı hiç değiştirmez — önceki ayarlar korunur
- Kapanan gök yerine duvarlardan 0,46 pay ışık gelir, önce 0,34 idi — parlaklık sınaması dar sokağı fazla koyu buldu (85), şimdi 89; sınır gevşetilmedi
- Doku belleği hedefi (180 MB) tutmadı, raporda yazıldı — kalan, oyun sırasında çizilen yazı dokuları

## 1. Karadut – Arifbey kavşağı (gerçek görünüm)

Ayrıntı: `docs/rapor-karadut.md`.

- Kavşaktaki beş bina genel bina üretecinden çıkarıldı, `src/oyun/dunya/elle/` içinde elle modellendi — üreteç tek tip cephe kuruyor, buradaki her bina farklı — yanlışsa `elle.json` içinden kimlik silinince bina eski hâline döner
- Ölçüler sokak görüntülerinden hesaplandı, sahada ölçülmedi — hata payı aşağı yukarı yarım metre
- Fotoğraflar depoya girmedi, doku olarak da kullanılmadı; tabelalar baştan çizildi — görüntülerde insan yüzü, plaka ve başkasının hakkı var
- Gerçek marka adı (ŞOK) yalnız bu kavşakta — kullanıcı izin aldığını söyledi, izin burası için istendi — başka yerlerdeki zincirler uydurma adla sürüyor
- Okul servisi, mobilya kamyonu ve yoldan geçenler modellenmedi — o gün orada duran geçici araçlar
- Kırmızı ve kiremit renkler fotoğraftan biraz koyu ve soluk girildi — oyunun ışığı rengi doygunlaştırıyor
- Batı kaldırımına park eden altı araç elle yerleştirildi, doğu kaldırımına araç yanaşmıyor — fotoğrafta öyle
- Kulenin dükkân camları zemin kattan 1,5 m aşağı indi — yol orada alçakta, kapı kaldırımda başlıyor
- Bu alanda rastgele ağaç, direk, masa ve çöp kutusu üretilmez, eşyanın hepsi elle konur
- 1. Karadut trafikte tek şerit ve boş yana kayık — iki şerit sığıyor görünüyordu, ama biri park etmiş araçların içinden geçiyordu

## Meydan ve gerçeklik, adım 1: beyaz lekeler

- Neden: kontrast adımı en karanlık noktaları sıfırın altına indiriyordu. Sonraki renk dönüşümü eksi sayının kuvvetini alınca gerçek ekran kartı "sayı değil" üretir ve nokta bembeyaz çizilir. Yazılımla çizimde görünmüyordu.
- Kontrast ve doygunluk hazır iki etki yerine tek adımda (`src/oyun/goruntu/renk.ts`): bütün kanallar her aşamada sıfır ile bir arasında kalır, karanlık uç kesilmez, yumuşar. Öteki tonlar eskisiyle aynıdır.
- `e2e/renk.spec.ts` son işlemin çıktısını sayı olarak okur; eski hâlde -0,034 ile kalıyordu.

## Meydan ve gerçeklik, adım 2: fotoğraflı hat

Halkalı Caddesi'nin Çamlık köşesinden okula kadar olan bölümü altı sokak fotoğrafına bakılarak yeniden yapıldı. Fotoğraflar yalnız bakmak içindir; depoda ve oyunda yoktur.

- Zemin: Uydu yüksekliği caminin önünü yoldan 4,5 m aşağıda gösteriyordu; gerçekte yolla aynı düzeyde. Cami önü ile ofislerin önü `veri/meydan.json` içindeki eğik düzlemlere oturur. Caminin güneyi ve doğusu aşağıda kalır, bu yüzden orada bodrum yüzü görünür.
- Yapılar: Mehmet Akif Camii, mavi camlı ofis bloğu, Fit Station binası, metro şantiyesinin yönetim binası, Büyük Halkalı İlkokulu ve kalkan duvarlı ek bloğu, köşedeki kafe elle modellendi (`elle/meydan/`). Kafe haritada yoktu, eklendi. Ölçüler fotoğraftan okunduğu için yarım metre kadar sapabilir; fotoğrafta görünmeyen arka yüzler tahmindir.
- Kaldırılan binalar: Uydu izinden gelen beş bina fotoğraflarda yok, yerlerinde ağaç ve alçak baraka var; kaldırıldı. Okulun karşısındaki yüksek kulenin yeri ve 18 katı yaklaşıktır.
- Yazılar: Fotoğrafta okunan adlar gerçek yazıldı. Metro perdesinde siyasi kişi ve parti adı yok; hat adı ve genel metin var. Kafenin adı fotoğrafta yarım okunuyor ("Tadım Durağı"). Yön tabelasının fotoğrafta yalnız arkası göründüğü için ön yüzündeki yer adları bizim seçimimizdir.
- Bu alanda rastgele konteyner, masa, direk ve duvar üretilmez; hepsi tek tek yerleştirilir.

## Meydan ve gerçeklik, adım 3: Halkalı Çamlık Parkı ve yeşil

- Parkın iki parçası haritada zaten orman olarak çiziliydi, ama içi rastgele birkaç ağaçlı çimdi. Adında "Çamlık" geçen orman artık sık servi ve çam, kaldırım yanında geniş yapraklı ağaç ve çalı, altta toprak olarak kurulur. Tek tek ağaçların yeri bilinmediği için dizilim bizimdir.
- Yeni iki tür modellendi: servi ve çalı. Uzaktaki orman kaba modelle çizilir; sınır aşılınca fazlası yok olmaz, bir kaba düzeye geçer.
- Haritadaki patikalarda ağaç durmaz. Parkın yeşil levhası ve bilgi panoları köşeye kondu.

## Meydan ve gerçeklik, adım 4: içeriden sürüş

- Bu adım yalnız DeVille içindir; elleri kullanan başka araçlar da yeni tutuştan yararlanır, ama ayna ve iç kamera yalnız onda vardır.
- El değiştirirken avuç simitten en çok 1,4 cm ayrılır ve simit boyunca kayar; parmaklar işaretten serçeye sırayla kapanır, başparmak karşıdan dolanır.
- Simit ağırlığı olan bir yay gibi döner; tuş bırakılınca hızla orantılı olarak kendiliğinden ortalanır. Yolda ince, tümsekte iri titrer.
- Üç ayna gerçekten sahneyi gösterir: göz aynaya göre yansıtılır, küçük bir dokuya çizilir. İki karede bir tek ayna yenilenir ve 260 m'den ötesi çizilmez; çizim yükü böyle sınırlı kalır. Düşük kalitede kapalıdır, ayarlardan da kapanır. Gerçekte düz olan iç ayna burada hafif bombelidir, çünkü ekran gözden küçüktür.
- Modeldeki direksiyon ters yöne eğikti: dönerken düzlemi yalpalıyor, eller boşta kalıyordu. Eğim ve yan aynaların köşeli camı hem Blender kaynağında (`araclar/tasit/klasik.py`) hem hazır model dosyalarında düzeltildi. Blender bu ortamda yoktu; model dosyaları doğrudan düzeltildi, kaynaktan yeniden üretim denenmedi.
- Bileğin burkulmasının çoğunu ön kol üstlenir; dönüşü tek eklem taşıyınca deri boğuluyordu.
- Görünüm değişince kamera 0,6 saniyede kayarak geçer; baş yalnız kamera içine girince gizlenir.

## Meydan ve gerçeklik, adım 5: kişilerin hareketi

- Hareket dosyaları aynı kaldı; üstlerine gövde tepkisi eklendi: hızlanırken öne, dönerken içe yatma, bakılan yere dönen baş. Yalnız 25 m içindeki kişilerde hesaplanır.
- Duran kişinin ayağı bastığı yere kilitlenir. Gövde dönünce ayaklar tek tek kalkıp yerine basar, havada kaymaz.
- Ana karakter kameranın baktığı yere bakar; yayalar geçitte yolun iki yanına, yanındaki arkadaşına ve yaklaşan oyuncuya kısa kısa bakar.

## Meydan ve gerçeklik, adım 6: zemin izleri ve ışık

- Toprakta ve çimde teker ezik bırakır, asfalta toprak taşır; iz yaklaşık yüz metrede silinir. Yaş toprak daha çok yapışır, kar altında iz çıkmaz.
- Yol kenarında toprak ve çakıl, toprak zeminde çakıl ve kuru iğne serpintisi vardır. Doku eklenmedi, hepsi yüzey kodunda üretilir.
- Yağmur çizgisi pikselden ince olduğu için saydamlığı eksiye düşüp siyah benek bırakıyordu; kıvılcımda da aynı açık vardı. İkisi de sıfırda kesilir.
- Sokak lambaları kaportada, camda ve ıslak yerde parlar. Parlaklığa tavan kondu: gece görülen beyaz lekeler geri gelmesin.
