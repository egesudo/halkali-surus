# Yeni nesil, Paket A raporu: yer açma

Amaç: görüntüyü değiştirmeden ekran kartının yükünü azaltmak. Sonraki paketler (kar izi, sürücü, yeni yollar) bu yerde çalışacak.

## Önce ve sonra

Yüksek kalite, yaz 11.00, sekiz yönün ortalaması. Her hücre: çizim sayısı / üçgen.

| Yer | Görüntü, önce | Görüntü, sonra | Gölge, önce | Gölge, sonra |
| --- | --- | --- | --- | --- |
| 1. Karadut | 269 / 1,29 M | **172 / 0,61 M** | 82 / 0,48 M | **73 / 0,28 M** |
| Halkalı Meydan | 266 / 1,27 M | **199 / 0,75 M** | 80 / 0,50 M | **77 / 0,30 M** |
| Hastane | 291 / 1,91 M | **161 / 0,85 M** | 76 / 0,92 M | **67 / 0,40 M** |

## Ne değişti

- Binaların ve tepelerin ardında kalan yol, tabela, ağaç, araç ve insan artık çizilmiyor. Görünürlük oyun sırasında hesaplanıyor; harita dosyaları aynı kaldı.
- Ot, tek parça yerine öbekler halinde çiziliyor; kadraja girmeyen öbek atlanıyor.
- Yakındaki aracın ve ağaç gövdesinin gölgesi daha sade bir modelden düşüyor.
- Ayarlardaki “Hız ölçümü yap” artık ekran kartının süresini de işlere bölerek yazıyor: dünya ve gölge, köşe gölgesi, yer yansıması, son işlem. Kart bu bilgiyi vermiyorsa satırda görünmüyor.
- Adrese `?orten=0` eklenince eski çizim geri gelir.

## Hedefler

| Hedef | Sonuç | |
| --- | --- | --- |
| Üçgen en az %30 azalsın | %41–55 (bütün üçgenler, yalnız opak değil) | tuttu |
| Gölge üçgeni yarıya insin | %40–57 azaldı | yalnız hastanede tuttu |
| Zemin en çok 60 çizim | Karadut 41, hastane 41, Meydan 62 | Meydan'da 2 çizimle kaçtı |
| Tabela en çok 6 çizim | hastane 6, Karadut 12, Meydan 14 | tutmadı |
| Kadraj dışı üçgen en çok %10 | %14–16 | tutmadı |

Tabelaları tek çizime indirmek 200 çizimin ancak 6–8'ini kazandırırdı, karşılığında yeni bir doku düzeni isterdi; yapılmadı. Kadraj dışında kalanlar ağaç, pencere ve saksı gibi küçük parçalar: bir kısmı kadraja değdiği için grubuyla birlikte çiziliyor.

## Nasıl sınandı

- Arkada kalanı çizmeme açık ve kapalıyken aynı kare çekildi ve karşılaştırıldı. Son sürümle 195 rastgele bakış: gündüz, alçak güneş, yağmurlu gece, kar ve alt geçit içleri. 193'ünde en çok 10 piksel fark var; kalan ikisinde 129.600 pikselin 14'ü ve 44'ü.
- Bu karşılaştırmanın 40 bakışlık hali `e2e/orten.spec.ts` ile kalıcı sınama oldu.
- Görünürlük hesabı rastgele kentlerde gerçek ışınla karşılaştırıldı; görünen hiçbir nokta gizlenmedi.
- 365 birim sınaması ve 45 masaüstü tarayıcı sınaması geçti. Telefon sınamaları kapsam dışı olduğu için atlandı.

## Kalan belirsizlikler

- Gerçek ekran kartında kare hızı **ölçülmedi**. Buradaki sayılar yük sayısıdır, kare hızı değil.
- Kamera 2,5 m ilerlediğinde bir karede 4–7 ms işlemci süresi harcanıyor (bu sunucuda). Yerinde dönerken bedeli yok denecek kadar az.
- Yeni paket kurulmadı.
