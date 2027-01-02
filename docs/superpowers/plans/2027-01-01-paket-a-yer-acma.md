# Paket A: yer açma

**Amaç:** Görüntüyü değiştirmeden çizim ve üçgen sayısını indirmek.
**Tasarım:** docs/superpowers/specs/2027-01-01-yeni-nesil-yol-haritasi-design.md, bölüm 4
**Yürütme:** aynı oturumda, sırayla.

## Başlangıç (yüksek kalite, 8 yönün ortalaması)

| Yer | Ana çizim | Gölge | Gizli (opak) |
| --- | --- | --- | --- |
| 1. Karadut ortası | 268 / 1,29 M | 81 / 0,48 M | 190 / 0,96 M |
| Halkalı Meydan | 267 / 1,26 M | 80 / 0,50 M | 178 / 0,88 M |

Üçgende ilk sıralar: araçlar 282 bin, ot 230 bin, ağaç gövdesi ve dalı 234 bin (gölgeleriyle).

## Kurallar

- Yeni paket yok, harita dosyası biçimi değişmez.
- Örtme elemesi açık ve kapalıyken resim aynı: rastgele 200 bakışta sınanır. `?orten=0` ile kapatılır.
- Sınır: 700 çizim, 4 M üçgen.

## Tasarımdan ayrılan kararlar

- **Görünürlük derlemede değil, oyunda hesaplanır.** Kameranın çevresine ışın yürütülür, bina izleri 2 m daraltılır. Daraltma, 2,5 m'lik göz karesinin her noktası için sonucu güvenli yapar. Harita dosyası büyümez, derleme uzamaz. Yanlışsa bedeli: her 2,5 m'de bir kaç ms CPU.
- **Önce eleme, sonra birleştirme.** Zemin ve tabela çizimlerinin %85'i arkada kalan karolardan. Eleme hedefleri tutturursa atlas ve karo birleştirme yapılmaz: çözülmüş soruna ek karmaşıklık olur.
- **Gölge haritası saklanmaz.** Harita her kamera adımında kaydığı için saklanan kopya kısa ömürlü olur. Yerine gölge düşüren geometri sadeleşir.

## Adımlar

- [x] 1. **Ekran kartı süresi.** `goruntu/gpu-sure.ts` `GpuSure`; hız ölçümü sonucuna `gpu` (ms) girer. Uzantı yoksa alan boş kalır. Sınama: sahte GL ile sıralı sorgu, kopuk ölçüm atılır.
- [x] 2. **Ot öbekleri.** `Otlar.mesh` yerine öbekler; boş öbek çizilmez, ötekiler kadraja göre elenir. Sınama: `ot.test.ts` + boş yerde 0 görünür öbek.
- [x] 3. **Örtme.** `dunya/orten.ts`: `ortenKur` (işçide), `bloklar` (ağın 10 m'lik karelerdeki tepesi), `Orten`. Sınama: duvar arkası gizli, üstünden görünen yüksek nesne açık, iki bina arasındaki aralık açık, binanın içinde her şey açık, rastgele sahnede gerçek ışınla karşılaştırma.
- [x] 4. **Bağlama.** Karo ağları, araçlar, insanlar, ağaçlar, yakın bina parçaları.
- [x] 5. **Gölge vekili.** Yakın araç ve ağacın gölgesi orta ayrıntıdan düşer.
- [x] 6. **Ölçüm ve resim sınaması.** Hedefler tutmazsa tabela atlası ve zemin birleştirme.
- [x] 7. Tam sınama, rapor, kararlar, birleştirme isteği.

## Gözden geçirirken bakılacaklar

- Köprü üstü ve altı, iç mekân, fotoğraf kipi, ışınlanma anı.
- Gizlenen nesnenin görünen yere düşen gölgesi.
- Araba boyasındaki ve ıslak yerdeki yansıma.
