# Yaşayan Halkalı, Faz 6 raporu: trafik

Amaç: araçlar yalnız akıp gitmesin. Yolcu alsınlar, park etsinler, birbirlerine ve ambulansa yol versinler. Oyuncu da yolcu olabilsin.

## Önce ve sonra

| | Önce | Sonra |
| --- | --- | --- |
| Otobüs durakta | çoğu durakta durmadan geçiyordu | her durakta durur, bekleyenler ön kapıdan biner, inenler orta kapıdan iner |
| Oyuncu | yalnız sürücü ya da yaya | minibüse ve taksiye el kaldırır, duraktaki otobüse biner, istediği yerde iner |
| Taksi | sıradan araç | haritada seçilen yere götürür |
| Park | park etmiş araçlar hep yerinde | boş yer bulan geri geri park eder; sürücüsü binen araç yola çıkar |
| Dar sokak | karşılaşan araçlar için kural yoktu | yokuş çıkan, sonra büyük olan geçer; öteki sağa çekilip bekler |
| Ambulans | yok | arada bir sirenle hastaneye gider; öndekiler yol açar, karşıdan gelen sağa çekilir |
| Okul saati | yalnız kalabalık kaldırım | okul önünde trafik artar ve yavaşlar; minibüs kapıda öğrenci alır |

![El kaldıran yolcu, otobüsün içi, ambulans, park eden araç](faz-6.webp)

## Bulunan eski hata

Otobüs, kavşakta sıra beklerken durağı hiç hesaba katmıyordu. Bu yüzden durakların çoğunu geçiyor, durduğunda da üç saniyede kalkıyordu. Durak artık kavşaktan önce değerlendirilir.

## Nasıl sınandı

Hepsi `test/trafik-yasam.test.ts` ve `e2e/yolculuk.spec.ts` dosyalarında kalıcıdır.

| Sınama | Sonuç |
| --- | --- |
| Hastane çevresinde 30 dakika, 34 araç ve 34 yaya | 12 binen, 28 inen; en uzun bekleyiş 50 sn, kilit yok |
| 1. Karadut çevresinde 15 dakika park | 21 giren, 22 çıkan; park etmiş araca değen yok |
| Altı ambulans seferi | altısı da vardı, kimseye değmedi; ortalama hız aynı araçta sirensiz 6,0, sirenle 7,9 m/s |
| Durakta bekleyen üç kişi | üçü de bindi, otobüs 17 saniye durdu |
| Tarayıcıda taksi yolculuğu | el kaldırma, binme, gitme, inme çalışıyor |

Oyuncunun basamak ve eşik davranışı Faz 4'te cami ve dükkân girişleriyle sınanmıştı; bu aşamada değişmedi.

## Kalan belirsizlikler

- Otobüs ve minibüs **hatları gerçek değildir**; duraklar açık veriden, güzergâh oyunun kendisinden.
- Ambulansın sıklığı ve yolcu sayıları **tasarımdır**.
- Siren sesi ve gerçek ekran kartında kare hızı **dinlenip ölçülmedi**.
- Yeni paket kurulmadı, fizik motoru değişmedi.
