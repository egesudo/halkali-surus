# Aşama 7: Gerçek yokuşlar — tasarım

## 1. Amaç

Oyun düz; gerçek Halkalı değil. Yol, bina, araç, trafik ve yayalar gerçek arazinin üstüne oturacak.

**Kullanıcının kararları (2026-12-31):** Halkalı Meydan = Turgut Özal, Halkalı, Mahmutbey ve 1. İkitelli caddelerinin kavşağı (doğrulandı). Yükseklik 1:1. Yokuştaki binada küçük fark subasman, bir kat boyunu bulan fark pencereli bodrum kat. Araç gerçekçi, yokuş desteği açık, ayardan kapanır.

**Hedef dışı:** tünel içi yeni yol, heyelan ya da kazı, haritayı büyütmek, haritada eş yükselti çizgisi.

**Olmaması gereken:** havada duran ya da gömülen nesne; yolda basamak; telefonda bütçe aşımı.

## 2. Ölçülenler

| Ne | Değer |
|---|---|
| Kaynak | Copernicus DEM GLO-30, 1 yay saniyesi (23 × 31 m); çatıları da içerdiği için 3 × 3 en küçük, sonra yumuşatma (σ 1,5) |
| Kot | istasyon tarafı 0–20 m, başlangıç 61, Karadut 96, Meydan 119, en yüksek ≈ 129 m |
| Yol eğimi (süzülmüş) | ortanca %3,7; ara sokak %99'luk 14,7, en çok 23,1; ana yol %99'luk 12,5 |
| Bina altında kot farkı | 7.832 binada ortanca 1,3 m; 4.446'sında > 1,2 m; 691'inde > 2,6 m; en çok 15,3 m (büyük sanayi yapıları) |
| Zemin üçgeni | bugün 1,89 M (bütün harita). 10 m ızgarayla bölmek × 3,4; eğriliğe göre bölmek 6 cm payla × 1,28, 3 cm payla × 1,61 |

30 m'lik veri sokak ayrıntısını (merdiven, istinat duvarı) göstermez: genel biçim gerçek, ayrıntı tahmindir.

## 3. Yaklaşımlar

1. **Ortak yükseklik alanı + göreli kot (seçilen).** `arazi(x, z)` tek kaynaktır. Bugünkü bütün kotlar (bordür, bombe, köprü) *araziye göreli* kalır; mutlak yükseklik = arazi + göreli kot. "0,115'in altı asfalttır" gibi yaklaşık 25 denetim olduğu gibi çalışır.
2. **Her köşeye mutlak kot yazmak.** Daha yalın veri, fakat bütün göreli denetimler bozulur, dosya büyür.
3. **Yalnız görüntüyü gölgelendiricide bükmek.** En ucuzu; araç yokuşu hissetmez. Karara aykırı.

## 4. Tasarım

**Alan.** Harita aracı DEM'i süzer, yol ağının boyuna kesitini çözer ve alanı yola uydurur: yol eni + 1,5 m'de enine düz, 12 m'de doğal zemine karışır. Eğim sınırı: sınıf 0–1 %8, 2–3 %12, 4–5 %20. Kotu farklı kesişmede açıklık ≥ 4,5 m; ikisi çelişirse açıklık kazanır, eğim en çok %25 olur. Köprü ve alt geçidin göreli kotu = çözülen kesit − alan. Demiryolu ≤ %2,5, peron ve su yüzeyi düz. Tabanı 1.500 m²'yi aşan binanın altı düzlenir. Her parça 2,5 m aralıklı 101 × 101 değer taşır; komşu kenarlar birebir aynıdır.

**Zemin.** Üçgen, kenarı araziden 5 cm'den çok sapıyorsa o kenardan bölünür. Karar yalnız kenarın iki ucuna bakar; komşu üçgen ve komşu parça aynı kararı verir, çatlak olmaz. Fizik ve görüntü aynı üçgenleri kullanır. Çizgi, geçit ve bordür en çok 3 m'de bir zemine oturur.

**Bina.** Giriş kotu, sokağa bakan cephelerin önündeki en yüksek zemindir; hiçbir köşe 1,2 m'den çok gömülmez. Cephe altındaki boşluk < 2,4 m ise subasman; ≥ 2,4 m ise her 2,7 m için bir bodrum kat (en çok 4), pencereli, üstü subasman. Kapı ve dükkân önünde fark > 0,2 m ise basamak. Bina yüksekliği giriş kotundan ölçülür. Alandaki 1 : 1'den dik, 0,8 m'den yüksek kırıklara taş istinat duvarı konur.

**Araç.** Eğim kuvveti zaten Rapier'in yer çekiminden gelir. Eklenen: yokuş desteği ("Sürüş yardımları" ayarı içinde): dururken frenden ayrılınca 1,5 sn ya da gaza basılana dek tutar. Otomatik vites yokuşta büyütmez, inişte motor freni için küçültür. El freni ve park etmiş araç %25'te kaymaz.

**Trafik ve yaya.** Trafik araçları yola yatar; ağır araçlar %6 üstü yokuşta yavaşlar. Yaya eğime göre yavaşlar (düzde 1, %15'te 0,7), dik durur. Ayrı katta olup olmadığına mutlak kot farkıyla bakılır.

**Uzak ve ışık.** Uzak zemin 50 m'lik kabartma ızgara olur, siluet binalar araziye oturur (alan haritanın 700 m dışına uzar). Uzak gölgenin derinliği 130 m kot farkını kapsar. Lamba ışığı, yansıma, yağmur ve sis mutlak yükseklikle sınanır.

**İzin.** "Copernicus DEM: © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, Avrupa Birliği ve ESA'nın COPERNICUS programı kapsamında sağlanmıştır" emeği geçenlere girer.

## 5. Bütçe

Telefon ≤ 330 çağrı, ≤ 900 bin üçgen (bugün 253 / 627 bin); ilk yükleme ≤ 15 / 30 MB; parça başına yükseklik ≤ 12 KB gzip; ana iş dilimi ≤ 25 ms. Aşılırsa önce bölme payı uzakta 5 cm'den 10 cm'ye çıkar, sonra bodrum pencereleri orta ve düşük kalitede düz dokuya iner.
