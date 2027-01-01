# Yaşayan Halkalı, Faz 3 raporu: işletmeler ve nesneler

Amaç: tabelada gerçek yerel ad, kapıda gerçek kurum adı, dükkânın önünde o dükkâna yakışan eşya, parkta gerçek park donatımı.

## Önce ve sonra

| | Önce | Sonra |
| --- | --- | --- |
| Gerçek adı yazan dükkân tabelası | 0 | 519 |
| Adı yazan okul, hastane, cami, kütüphane, karakol | 0 | 100'den fazla |
| Kapı önü eşyası | rastgele kasa, masa ya da tahta | 24 dükkân türüne özgü 16 eşya |
| Oyun parkı, spor sahası | düz zemin | kaydırak, salıncak, tahterevalli, pota, kale, file, saha çizgisi, tel örgü |
| Yokuşta dükkân | vitrin sokaktan bir kat yukarıda kalabiliyordu | sokak hizasındaki katta |
| Yüksekte kalan dükkân kapısı | basamaksız | basamaklı, demir korkuluklu |

![Sokak, kıraathane, oyun parkı, hastane](faz-3.webp)

Sol üst: basamaklı dükkânlar. Sağ üst: gece kıraathane. Sol alt: oyun parkı. Sağ alt: Kent Hastanesi'nin ad ve ACİL levhası, altındaki dükkânlar.

## Neler değişti

- Çavuşoğulları Pastanesi kendi adıyla, 1. Karadut No: 14'te. Tabelalar kendi tasarımımızdır; gerçek logo ve renk kopyalanmadı.
- Zincir markaların, kolejlerin ve özel hastane gruplarının adı yazılmaz; yerlerinde uydurma ad ya da yalnız tür durur.
- Hangi dükkânın önünde ne durduğu tek tabloda (`dukkan-esyasi.ts`). Kapının önü, basamak ve araç yolu boş kalır.
- Gerçek adlı tabelalar yalnız yakına gelince çizilir ve 128 gözlü tek bellekte tutulur; şehirdeki ad sayısı belleği büyütmez.

## Kalan belirsizlikler

- Dükkânın binadaki yeri bilinir, cephedeki sırası **tahmindir**.
- Parkların yeri ve sınırı gerçek; içindeki aletlerin sırası tahmindir.
- Gerçek ekran kartında kare hızı **ölçülmedi**.
- Yeni paket kurulmadı.
