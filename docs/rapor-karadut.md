# 1. Karadut Sokağı – Arifbey Caddesi kavşağı: gerçek görünüm

## Ne değişti

Kavşak dört sokak görüntüsüne göre baştan kuruldu. Önce bina yerleri ve yol ayrımı düzeltildi, sonra binalar 3B modellendi, en son giydirildi.

- **Yol ayrımı.** 1. Karadut 6,7 m, Arifbey Caddesi 8 m genişliğinde. Köşe kaldırımları, su ızgarası, rögar kapakları ve babalar görüntüdeki yerinde.
- **Can Apartmanı** (kuzeydoğu köşe): krem pano cephe, kiremit dikmeler, kavisli balkonlar, köşeyi saran gri balkon, "CAN İNŞ" yazısı. Altında Çavuşoğulları Pastanesi, döner tezgâhı, hediyelik çikolata vitrini, kepenkli dükkânlar. Pastanenin içine girilebiliyor.
- **Asgün Yapı binası** (güneydoğu köşe): bej cephe, altında ŞOK market; sarı tabela, kırmızı çerçeveli vitrinler.
- **12 katlı kule** (güneybatı köşe): bordo ve beyaz şeritli cephe, zemin katta dekorasyon mağazası.
- **Beyaz bina ve sarı apartman** (batı kaldırımı): aralarında molozlu boş arsa, paslı çit, çam ve çınarlar.
- **Sokak eşyası.** Girilmez, sağa dönülmez ve tek yön levhaları, iki sokak adı levhası, mor şemsiye, masalar, saksılar, şişe kumbarası, bilgi panosu, konteynerler.
- **Park.** Araçlar 1. Karadut'ta yalnız batı kaldırımına yanaşıyor.
- **Arazi.** Arifbey Caddesi'nin eğimi korundu; binaların bodrumu alçak tarafta açığa çıkıyor.

## Gerçek marka adı

ŞOK adı yalnız bu kavşakta gerçek hâliyle duruyor; bir sınama bunu denetliyor. Haritanın başka yerindeki zincirler eskisi gibi uydurma adla sürüyor.

## Birebir olmayan yerler

- Ölçüler görüntülerden hesaplandı, sahada ölçülmedi. Hata payı aşağı yukarı yarım metre.
- Binaların görüntüde görünmeyen arka yüzleri tahmin.
- Okul servisi, mobilya kamyonu ve yoldan geçenler yok: o gün orada duran geçici araçlar.
- Kaldırım taşı oyundaki genel taş; görüntüde kuzeye doğru kırmızımsı.
- Park etmiş araçlar doğru yerde, ama oyunun kendi modelleri.
- Tabela resimleri baştan çizildi; görüntüler depoya konmadı.

## Nasıl sınandı

- Yeni sınama `test/elle.test.ts`: beş binanın yeri, yönü ve katı; yol genişliği; çizim yükü; park yönü; tabela resimlerinin çakışmaması; kapıların kaldırıma açılması.
- Birim sınamaları: ilk koşuda üç sınama yeni kavşağa takıldı. İkisi "zincir marka yok" kuralıydı, biri üretilen binaların zemin kuralıydı; üçüne yalnız bu kavşak için istisna yazıldı, sonra geçtiler.
- Tarayıcı sınamaları: bu satır yazılırken koşuyordu, sonuç buraya eklenecek.
