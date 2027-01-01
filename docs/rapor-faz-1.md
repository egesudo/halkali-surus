# Yaşayan Halkalı, Faz 1 raporu: zemin

Amaç: sonraki fazların dayanacağı gerçek veriyi kurmak. Hangi bina ne, hangi dükkân nerede, neyi biliyoruz, neyi tahmin ediyoruz.

## Önce ve sonra

| | Önce | Sonra |
| --- | --- | --- |
| Türü gerçek veriden gelen dükkânlı bina | 169 | 507 |
| Öncelikli hatta türü bilinen / bütün dükkânlı bina | ölçülmedi | 79 / 124 |
| Fabrika görünen kütüphane, belediye, yurt | 8 | 0 |
| Türü düzelen bina (okul bahçesindeki derslikler dahil) | – | 180 |
| Harita kurma süresi (arazi değişmediyse) | 106 sn | 55 sn |

- Çavuşoğulları Pastanesi doğru binada (1. Karadut No: 14), cephenin ilk dükkânı ve pastane türünde.
- 801 açık işletme kaydı indirildi, 162'si zincir. OSM ve gözlemle birleşince 658 kayıt bir binaya bağlandı.
- Simge altı yapı, ham koordinatından en çok 15 m sapmayla yerinde (sınamayla denetleniyor).

![Öncelikli hat](kaynak-haritasi-hat.webp)

Mavi: kat sayısı OpenStreetMap'te yazıyor. Gri: tahmin. Turuncu çerçeve: dükkân türü gerçek veriden; kesikli çerçeve: dükkân var, türü tahmin. Bütün harita: `kaynak-haritasi.webp`.

## Hız ölçümü

Ayarlar'ın altında **Hız ölçümü yap** düğmesi var. Beş yerde altışar saniye ölçer, ekran kartının adıyla birlikte kopyalanabilir bir sonuç verir, sonra oyuncuyu, saati ve havayı eski hâline getirir.

Gerçek ekran kartında kare hızı **ölçülmedi**: sunucuda ekran kartı yok.

## Kalan belirsizlikler

- Kat sayısı 9.739 binanın 1.171'inde biliniyor, gerisi tahmin. Öncelikli hatta yalnız 16 bina biliniyor; fotoğraf en çok burada işe yarar.
- Açık veride türü yanlış yazılmış kayıtlar olabilir. Yanlış görülen yer `veri/gozlem.json` ile düzeltilir.
- Gerçek dükkân adları veride hazır ama tabelalarda henüz yok; Faz 3'te yazılacak.
