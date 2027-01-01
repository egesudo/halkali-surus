# Yaşayan Halkalı, Faz 6: trafik

**Amaç:** araçlar yalnız akmasın; durakta yolcu alıp indirsin, park edip çıksın, birbirine ve ambulansa yol versin. Oyuncu otobüse, minibüse ve taksiye yolcu olarak binebilsin.

**Tasarım:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md`, I ve K bölümleri. Fizik kütüphanesi ve sürücü modeli değişmez; yeni davranışlar ayrı dosyalarda durur, `trafik.ts` yalnız küçük kancalar alır.

**Sınırlar:** en ağır kare 700 çağrı ve 4 milyon üçgen; yeni paket yok; yol ağı gerçek veriden; 30 dakikalık benzetimde kilit yok.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `src/oyun/trafik/tur.ts`, `trafik.ts` | `dur` (istenen yerde durma), `man` (manevradaki duruş), `tut` (silinmez), `yolver`, `siren` |
| `src/oyun/trafik/park-manevra.ts` | iki yaylı park yolu, boş yer ve çarpışma denetimi, zamanlama |
| `src/oyun/trafik/yolver.ts` | dar geçişte sıra, ambulansa yol açma, hastaneye en kısa yol |
| `src/oyun/trafik/yolcu.ts` | durakta binen ve inen yayalar |
| `src/oyun/trafik/ambulans.ts` | ambulansın giydirmesi ve tepe lambası |
| `src/oyun/sistem/yolculuk.ts` | oyuncunun el kaldırması, binmesi, yolculuğu, inmesi |

## Adımlar

- [x] **1. İstenen yerde durma ve yolcular.** `yolcu.ts`; kapı yeri, binen ve inen yaya, kapıda bekleme (en çok 22 sn). Sınama: duraktaki yaya kapıya yürür, otobüsle gider, başka durakta iner; kimse gövdeden geçmez.
- [x] **2. Oyuncu yolcu.** El kaldırma, binme, kamera, "müsait yerde" inme, taksiyle haritada seçilen yere gitme. Sınama: bin, git, in; kaza ve ışınlanmada güvenli iniş.
- [x] **3. Park.** Çıkan ve giren araç. Sınama: gerçek parçada 10 dakikada çıkan ve giren var; hiçbir adımda park etmiş araca değilmez.
- [x] **4. Yol verme.** Dar sokakta yokuş çıkan, sonra büyük araç öncelikli. Sınama: iki araç karşılaşır, değmeden geçer.
- [x] **5. Ambulans.** Hastaneye en kısa yol, siren, sağa çekilen araçlar. Sınama: dolu caddede sireni açık araç ötekilerden belirgin hızlı gider, değmez.
- [x] **6. Okul saati.** Yakındaki trafik artar ve yavaşlar; minibüs kapıda öğrenci alır.
- [x] **7. Basamak ve eşik.** Oyuncunun yaya gövdesi dükkân eşiğini ve merdiveni takılmadan çıkar. Faz 4'teki cami ve iç mekân sınamaları geçerli; ek değişiklik gerekmedi.
- [x] **8. Otuz dakikalık benzetim, ölçüm, rapor.**
