# Aşama 9: Halkalı'nın tamamı, sokak kimliği, yaya ve trafik yenilemesi

> Yürütme: Native (superpowers:executing-plans). Kullanıcı onayı önceden verdi; ana dala birleştirme ona bırakıldı.

**Amaç:** Kullanıcının 2026-12-31 tarihli "World Restoration" isteğini var olan oyunun üstüne uygulamak. Sıfırdan yazılmaz, çalışan sistem sökülmez.

**Değişmez sınırlar:** çalışma anında dış istek yok; OSM künyesi hep görünür; gerçek marka yok; yaralanma görüntüsü yok; ilk yükleme ≤ 30 MB; en ağır kare < 4 M üçgen ve ≤ 700 çağrı; Türkçe arayüz; bütün sınamalar geçer.

## Denetim: istek ile bugünkü durumun farkı

| # | Bulgu | Önem | Görev |
|---|---|---|---|
| 1 | Harita Halkalı Merkez Mahallesi sınırının kuzeyini ve doğusunu kesiyor (sınır 28,8110 / 41,0458; oyun 28,8030 / 41,0400) | yüksek | 1 |
| 2 | Bütün şehirde yalnız 12 tabela var; OSM'deki dükkan türü kullanılmıyor (eczane yerinde kasap çıkabiliyor) | yüksek | 2 |
| 3 | Apartman adı, yana çıkan tabela, hız/park levhası, ilan panosu, inşaat alanının içi yok | orta | 2, 3 |
| 4 | Yayalar hep tek yürüyor; durakta bekleyen, dükkana giren, yağmurda şemsiye açan yok; bedenler aynı boyda | yüksek | 4 |
| 5 | Trafik şerit değiştirmiyor; yoğunluk yalnız saate bağlı, bölgeye ve ayara değil; ışıklar birbirinden habersiz | yüksek | 5 |
| 6 | Görüntü: 6. görevde ekran görüntüsüyle listelenir | yüksek | 6 |
| 7 | Uzun sürüşte bellek ve kare süresi hiç ölçülmedi | orta | 7 |

Zaten olan ve korunan: parça parça yükleme, uzaklığa göre ayrıntı, örneklemeli çizim, iki kademeli gölge, süspansiyonlu araç fiziği, çarpışma ve hasar, trafik ışıkları ve yaya ışığı, hava, gece, cami, durak, pazar, simitçi.

## Görevler

1. **Harita:** `KUTU` = 41,0145–41,0465 / 28,7625–28,8118; ham veriye yalnız eksik şeritler eklenir. Sınama: mahalle sınırının her köşesi oyunun içinde; sınır içindeki sürülebilir OSM yollarının ağda olma oranı ölçülür.
2. **Dükkan kimliği:** `src/oyun/dunya/dukkan.ts`; en az 20 tür, tür başına en az 3 uydurma ad. OSM'de türü bilinen bina o türü alır. Yana çıkan tabela ve kapı üstünde "... APT." levhası.
3. **Sokak ayrıntısı:** hız sınırı ve park yasağı levhaları, ilan panosu, inşaat alanlarında yarım kalmış betonarme yapı ve malzeme yığını.
4. **Yayalar:** ikili yürüyenler, durakta bekleyenler, dükkana girip çıkanlar, beden farkı, yağmurda şemsiye.
5. **Trafik:** çok şeritli yolda güvenli şerit değiştirme; yol türü × saat × çarşı yakınlığı × ayar ile yoğunluk; aynı caddedeki ışıklarda yeşil dalga.
6. **Görüntü:** ağaç, boya, cephe ve ışık düzeltmeleri; önce ve sonra aynı yerden görüntü.
7. **Başarım:** şehir turunda bellek ve kare süresi ölçümü, bulunan darboğazın giderilmesi.
8. **Son denetim:** bütün sınamalar, sürüş turu, rapor (`docs/rapor-asama-9.md`), birleştirme isteği.
