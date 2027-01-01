# Yaşayan Halkalı, Faz 7 raporu: mevsim ve hava

Amaç: oyunda hep nisan sonuydu. Artık dört mevsim var; otomatikte bugünün tarihini izler, ayarlardan da seçilir.

## Önce ve sonra

| | Önce | Sonra |
| --- | --- | --- |
| Güneş | bütün yıl nisan yolu | yılın gününe göre: haziranda 15 saat, aralıkta 9 saat 15 dakika gündüz |
| Ağaç | hep yeşil | ilkbaharda açık yeşil ve yer yer erguvan, sonbaharda sarı ve kızıl, kışın çıplak dal; fıstık çamı hep yeşil |
| Ot | tek renk | ilkbaharda uzun ve taze, yazın sararmış, kışın kısa |
| Yağış | yağmur | kışın kar da yağar; çatıda, kaldırımda, çimde, park etmiş arabada birikir, güneşle erir |
| Yol tutuşu | kuru 1, ıslak 0,72 | karda 0,47, gece buzda 0,28'e iner |
| Trafik | yağmurda yavaşlar | karda ve buzda da yavaşlar |
| Kıyafet | hep aynı | kışın bere ve atkı, yazın şapka; ince giyimliler kışın azalır |
| Yağmurdan sonra | hemen açılır | ılık havada yerden ince bir buğu kalkar |

![Aynı yer: ilkbahar, yaz, sonbahar, karlı kış](faz-7.webp)

## Nasıl kullanılır

O tuşuyla ayarlar açılır, **Mevsim** satırından seçilir. Kar yalnız kışın yağar; **Hava** satırından Karlı seçilince mevsim kendiliğinden kışa geçer.

## Nasıl sınandı

- Gündüz süresi 21 Haziran, 21 Aralık ve 20 Mart'ta İstanbul'un gerçek değerinden en çok 10 dakika ayrılır.
- Otomatik hava kışın kar getirir, yazın hiç getirmez; kar birikir, erir, gece donar.
- Tarayıcıda Meydan ve 1. Karadut karlıyken çizim bütçesine sığar; ayardan mevsim değiştirmek oyunu yeniden kurmaz.
- Mevsimler yeni model indirmez, hepsi aynı modellerin renginden ve şeklinden çıkar.

Su birikintileri ve saatine göre kapanan dükkân ışıkları önceki sürümlerde vardı, korundu.

## Kalan belirsizlikler

- Hangi ağacın hangi tür olduğu veride yok; erguvanlar ve yaprak renkleri **görsel tahmindir**.
- Aylık sıcaklıklar İstanbul ortalamasına yakın yuvarlak değerlerdir. Karın sıklığı ve birikme hızı oyunun kısa gününe göre **tasarımdır**.
- Oturan, satış yapan duran insanların kıyafeti mevsimle değişmez.
- Gerçek ekran kartında kare hızı **ölçülmedi**.
- Yeni paket kurulmadı.
