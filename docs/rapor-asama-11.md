# Aşama 11 – akıcılık ve özen raporu

İstek: donma ve düşük kare hızını gidermek; kod ve klasör yapısını incelemek; bina ve işletme giydirme, yol, tabela, nesne ve araç ayrıntılarına özen göstermek.

## 1. Neden 8 kare/sn idi

Ekran görüntüsündeki gösterge nedeni söylüyordu: oyun, bilgisayarın güçlü kartıyla değil işlemcinin içindeki kartla (Intel) çiziliyordu; kalite elle "Yüksek", çözünürlük %100 idi. Oyunda üç eksik vardı:

- Kalite başlangıçta kartın türüne bakmıyordu.
- Elle seçilen kalite çok yavaş kalsa da hiç uyarlanmıyor, oyun da uyarmıyordu.
- Otomatik kalite çözünürlüğü yavaş ve en çok %70'e kadar düşürüyordu.

## 2. Yapılanlar

| Değişiklik | Etkisi |
| --- | --- |
| Tümleşik kartta başlangıç "Orta", çözünürlük %80 | Ağır ayarla başlanmaz |
| Hedef çözünürlük ölçülen kare süresinden hesaplanır, %50'ye kadar iner | Saniyeler içinde oturur |
| Elle seçimde 25 kare/sn altında "Otomatiğe geç" uyarısı | Kullanıcı neden yavaş olduğunu görür |
| Gürültü hesabı tek dokudan; orta ve düşükte ucuz gölge; pürüzlü yüzeyde ikinci yansıma okuması yok | Piksel başına daha az iş |
| Lastik izi ve çatlak katmanı ışıksız malzemede | Yol ikinci kez aydınlatılmaz |
| Düşük çözünürlükte keskinleştirme | Görüntü bulanıklaşmaz |

Ölçüm, ekran görüntüsündeki yerde, canlı sürümle yan yana, aynı makinede, yazılımla çizerek (sunucuda ekran kartı yok; yalnız oranlar anlamlıdır):

| | Canlı sürüm | Aşama 11 |
| --- | --- | --- |
| Yüksek, %100 | 1193–1222 ms | 1239–1273 ms |
| Orta, %100 | 554–555 ms | 442–450 ms |

- "Orta" aynı çözünürlükte yaklaşık %20 hafif. "Yüksek" yeni ayrıntılar yüzünden %2–7 ağır: güçlü kart içindir.
- Kullanıcının gördüğü ayardan (Yüksek, %100) yeni başlangıç ayarına (Orta, %80) geçiş, ayrı bir ölçümde 1334 ms'ye karşı 360 ms: yaklaşık 3,5 kat hafif.
- Gerçek Intel kartta kare hızı **ölçülmedi**.
- Harita parçası üretimi yavaşlamadı (altı parçada eski ve yeni süreler eşit).

## 3. Kod düzeni

`src/oyun` kökündeki dosyalar işlerine göre gruplandı: `goruntu/`, `arac/`, `girdi/`. Levha ve tabela çizimi malzemelerden ayrıldı (`levha-ciz.ts`, `dukkan-yuzu.ts`, `bulvar.ts`, `uzak-cephe.ts`). Next.js sayfa kabuğu ile düz Three.js dünyanın ayrılığı doğruydu, korundu.

## 4. Görünüm

- **Bulvar:** gidilen yöndeki gerçek semtleri yazan baş üstü mavi levhalar, köprü lambaları, beton bariyer kesiti, boru korkuluk, köprüde lastik izi, daha tarafsız asfalt.
- **İşletmeler:** 24 türün simgesi, dört tabela biçimi, harf oranı korunan yazı; tabelaya uyan 16 iç mekân (kasapta et, emlakçıda ilan panosu, berberde koltuk); cam folyosu ve açılış saati; kaldırım tahtası. Tabelası hiç çizilmeyen tek vitrinler düzeldi.
- **Binalar:** uzaktaki kulelerde altı cephe çeşidi, balkon, zemin kat dükkânı, çatı kulesi; yakındaki apartmanların zemin katında afiş ve sayaç panosu. Bütün adlar uydurmadır.
- **DeVille:** bagajın altındaki yırtık görünen koyu boşluk boyalı yüzeyle kapandı; krom çıta, tampon burunları, plaka yuvası.

## 5. Yapılmayan ve açık kalan

- Yol butonları bu aşamada yapılmamıştı; sonradan eklendi (`src/oyun/dunya/buton.ts`).
- Gerçek ekran kartında kare hızı, ses ve oyun kolu denenmedi.
- Yön levhalarındaki yerler gidiş yönünden hesaplanır; gerçek levhaların birebir kopyası değildir.
