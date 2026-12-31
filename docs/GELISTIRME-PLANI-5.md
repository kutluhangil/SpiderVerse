# Plan 5 · Hareket hâlinde şehir

Başlangıç sürümü `a24f450`. 31 Aralık 2026. Hedef, yüksekten dalışta cephenin okunması, alçaktan geçerken oyuncunun arka plandan ayrılması ve iki durumda da karelerin düzenli gelmesi. Mevcut boyalı görünüm korunacak.

## Nasıl karar vereceğiz?

- Aynı cihaz ve çözünürlükte eski ve yeni sürümleri sırayla çalıştır. Performans ölçülürken başka GPU testi çalıştırma. 1440×900 otomatik kalitede üç adet 12 saniyelik dönüşü, sabit kalitedeki 1080p maliyet karşılaştırmasından ayrı raporla. Dönüşler arasında çözünürlük veya MSAA düşerse bunu hız kazancı sayma.
- Masaüstünde 60 FPS, en yavaş yüzde birlik bölümde en az 55 FPS hedefle. Her turun p99 süresini, 25 ms üstü kare sayısını ve bitiş kalitesini sakla. Sunset City'de ilk turu sonraki turlarla karşılaştır. Sıçrama tekrar ederse Chrome performans kaydından yükleme, shader derlemesi ve ana iş parçacığı sürelerini ayır.
- `scripts/cost.mjs` sabit görünümde CPU ve GPU birlikte geçen süreyi ölçer. Yeni ekran efekti için 1080p'de +0,5 ms sınırı kullan. GPU için 13 ms hedefini yalnız zamanlayıcı sorgusu desteklenirse ve sonuç geçerliyse değerlendir.
- Görsel referanslar için `scripts/looks.mjs` ile aynı şehir, açı, saat, hava ve kaliteyi eşleştir. Görünümü değiştirmeyen işlerde ortalama mutlak piksel farkı her karede %0,1 altında kalsın. Sanatsal değişikliklerde farkı tek başına başarı kabul etme. Hem iyileşen hem gerileyen örnekleri incele.
- Öncelikli sahneler Manhattan zirvesi, İstanbul sahili, Tokyo yağmurlu gece, Chicago aydınlık sokak ve Sunset City dalışı. Kapanışta 13 şehirde gündüz, altın saat ve gece kontrolü yap.

## 41 · Çizilmeyen detayın maliyeti

1. Birden fazla indeks aralığı tek çağrıda çizilirken sayaçtaki boşlukları çıkar. Eski 1,87 milyon Manhattan sayısı üst sınır. Önce aynı sayacı iki sürümde çalıştır, sonra %20–30 azaltma ve 1,5 milyon hedefini yeniden değerlendir.
2. Yakın duvar, çatı, yol ve iskelelerin kamera dışında kalan parçalarını mevcut çoklu çizim yolunda ele. Gölge geçişinde tüm geometriyi koru. Karo çıkıp yeniden geldiğinde indeks sırasını test et.
3. Suda sıfır katkılı ince dalga ve tekne izlerini, uzak ortam gölgesinde sıfır katkılı örnekleri atla. Bu sırada yansımalar için normal bilgisini koru.
4. Bulut kalitesini değiştirmeden önce tam gök ile gerçek dalış maliyetlerini ayrı ölç. Uzak LOD için ekran boyutu eşiklerini ancak görünür üçgen dağılımına göre değiştir.

## 42 · Hareket netliği

`render/gesture.frag` içindeki mevcut çift görüntü filtresini ağ ve oyuncu maskeleriyle sınırla. 24 yarım piksellik dönüşte `looks` titreşim ölçüsünü ve hızlı dalışta ip kesintilerini kontrol et. Hedef uzak cephelerde %10 daha az titreşim. TAA deneyi yapılırsa kamera kesmesi, yeniden doğuş ve çözünürlük değişiminde geçmişi sıfırla. Hayalet iz bırakan deneyi çıkar.

## 43 · Gece ışığı

`render/apart.js` içindeki çevre parlaklığı ve doğrudan dış çizgi örneklerini kullan. Chicago gece sokak görünümünde kaybolan kontur payını azalt. 13 şehirde gece ortalaması sokakta %5,7, yakında %4,4, sallanmada %3,3 değerini aşmasın. Öğlen renkleri ve tabelalar önünde geçiş de kontrol edilsin.

## 44 · Cephe ve çatı

Mevcut pencere koordinatlarını kullanarak yalnız yakın ve büyük camlarda görüş açısıyla kayan iç yüzey dene. Pencere kenarında taşma ve kamera dönüşünde kayma kontrolü yap. Aynı sokağın mevcut çatı ekipmanı ve dükkân çeşitliliğini say. Yeni geometri eklemeden önce malzeme, ışık ve renk varyasyonunu dene. Uzakta ek örnek alma.

## 45 · Baskı ve hız

`wash.frag` içindeki tramları ve `gesture.frag` içindeki hız çizgilerini yüzeye ve hıza göre ayarla. Hareket konforunda ek hareket kapalı kalsın. Ağ, karakter, tabelalar ve arayüz temiz kalmalı. Faz 39'da +3,1–3,3 ms ölçülen tam ekran boya fotoğrafa özel kalacak.

## 46 · Atmosfer

İstanbul’da ufkun sıcaklığı, Tokyo’da ıslak zeminin tabela rengi ve Londra’da pus ile başla. Saat döngüsü boyunca uzak silueti ve oynanabilir görüşü koru. Açık, yağmur ve fırtına geçişlerinde sıçrama aramak için aynı kameradan seri kare al.

## 47 · Telefon

[Gerçek cihaz turunu](CIHAZ-TURU.md) iPhone Safari ve Android Chrome'da uygula. 15 dakikalık hareketli oturumun ilk ve son dakikasında FPS, ölçek, kalite ve bağlam kaybını kaydet. En az 30 FPS hedefle. Masaüstü telefon boyutu yalnız yerleşim kontrolüdür. Isınma doğrulanırsa önce ölçülen en pahalı geçişi azalt.

## 48 · Ultra ve kapanış

Mevcut `press` seviyesinde yakın gölge, yansıma ve detay mesafesini ayrı ayrı karşılaştır. 90 Hz için 11,11 ms, 120 Hz için 8,33 ms bütçeyi gerçek yüksek yenilemeli ekranda dene. Oyun fiziği sabit kalmalı. WebGPU deneyini tek bir sahneyle sınırla. WebGL 2 ile görüntü eşliği ve ölçülebilir kazanç olmadan motor geçişi yapma.

## Teknik dayanaklar

[WebGL maliyetleri ve bellek](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) · [Chrome kare takibi](https://developer.chrome.com/docs/devtools/rendering/performance) · [Plan 4 ölçümleri](archive/olcumler-plan4.md)

## Faz 41 · İlk uygulama ve ölçüm

Eski sürüm `a24f450`. Yeni sürümde yakın karo geometrileri mevcut çoklu çizim yoluna katıldı. Tekli çizim ve gölge haritası tam geometriyi kullanabiliyor. Kamera dışında kalan parçalar indeks sırasına göre atlanıyor. İnce dalga örnekleri 145 metreden, tekne izleri 3000 metreden sonra hesaplanmıyor. 1400 metre ötesinde ortam gölgesi için tarama yapılmıyor, yüzey normalleri korunuyor.

**Sayaç doğrulaması.** Manhattan 1440×900, sabit Full, başlangıç konumunda yükleme tamamlandıktan sonra 36 adet 10 derecelik adım. WebGL çizim çağrılarında gönderilen üçgenleri ayrıca saydık.

| Sürüm | Three.js ortalaması | WebGL ortalaması |
| --- | ---: | ---: |
| Önce | 1.335.176 | 1.130.079 |
| Sonra | 964.565 | 964.565 |

Gerçek azalma %14,6. Kalan fark eski sayacın aralardaki boşlukları da toplamasından geliyor. %20–30 hedefine ulaşılmadı. Bu ölçüm aşağıdaki canlı kamera turundan farklı çözünürlük ve zaman adımı kullanıyor.

**Canlı tur.** `npm run bench:gpu -- plan5-41 --cities sunset,manhattan --repeat 3 --seconds 12`. Otomatik Full, 2231×1394, 4× MSAA. Her iki şehirde üç turda da 60 FPS, en yavaş %1’de 59,5 FPS, en uzun kare 16,8 ms. 25 ms üstü kare yok. Ortanca turda Manhattan 1.428.734, Sunset City 751.179 üçgen. Sunset City'deki eski düşüş tekrarlanmadı. Nedeni doğrulanmadı.

**Kare maliyeti.** `node scripts/cost.mjs out/plan5-base out/capture --cities manhattan,tokyo --times night,golden --rounds 7`. 1920×1080, aynı kamera ile sırayla 20 karelik gruplar. Sonuçlar CPU ve GPU toplam süresi. Yazılım çizimli tarayıcı testleri arka planda çalıştığı için küçük farklar ölçüm gürültüsü olabilir.

| Şehir | Saat | Önce (ms) | Sonra (ms) |
| --- | --- | ---: | ---: |
| Manhattan | Gece | 6,65 | 6,57 |
| Manhattan | Altın | 6,57 | 6,57 |
| Tokyo | Gece | 7,33 | 7,24 |
| Tokyo | Altın | 6,84 | 6,61 |

**Görsel kontrol.** `npm run looks -- --times golden,night --views street,summit,swing,water` ile 13 şehirde 100 çift görüntü karşılaştırıldı. 99 çift %0,1 altında. Dubai altın saat sokak karesinde gölge kenarları değişti (%0,185). Aynı iki sürümün Dubai sokak ve sallanma çekimlerini tek sayfada yeniden aldığımızda dört karşılaştırma da %0,000 çıktı. İlk sapmanın kaynağı açık.

**Sıradaki kontrol.** Hareketli uçuşta karo yükleme sırasında CPU sıçramalarını ve bulut maliyetini ayır. Daha agresif LOD kararını bu ölçümden sonra ver.

### 41 · Dalış ve yükleme

Manhattan 1080p Full altın saat, yedi dönüşümlü 20 karelik grubun ortancası. Yalnız skyClouds çağrısını kaldırınca yukarı bakış 2,93 → 2,85 ms, zirveden 30 adım koşup 2 adım zıplayarak 150 adım düştükten sonra 9,82 → 9,79 ms. Dağılım bu farktan büyük. Bulut ve LOD kalitesi korundu.

310 m yükseklikte kare başına 3 m ilerleyen 480 karelik sentetik uçuşta draw çağrısı (GPU beklemesi dahil olabilir) yükleme bekleyen 330 karede ortanca 2,9 ms, p99 7,6 ms, en fazla 50,3 ms. Diğer 150 karede 3,4 / 8,3 / 8,8 ms. Tek sıçramayı karoya bağlayan kanıt yok.

### 42 · Hareket netliği

Eski looks her örnekte reset ile kamera geçmişini siliyordu. Aynı düzeltilmiş ölçümde (ilk kareden sonra her adımda yarım piksel dönüş komutu, fizik ve animasyon da ilerliyor) Manhattan, Chicago ve Tokyo altın saatte 960×540 Full ortalaması zirvede 5,26 → 4,55 (%13,5 azalma), sokakta 6,33 → 6,06. Bu, orta kırpımın tamamını ölçer. Kamera hareket ederken uzakta kâğıt grenini hafifletip iki örneği en fazla 1,2 piksele sınırladık. Sabit altı görüntü değişmedi. Ağ artık tabela maskesini paylaşıyor. TAA eklenmedi.

### 43 · Aydınlık tabelanın önünde

İlk ayar 13 şehir ortalamasını iyileştirse de Chicago sokak kaybını %10,945'ten %12,212'ye taşıdı. Aydınlık zeminde çevre ortalamasına daha fazla ağırlık verip mürekkebe geçişi öne aldık. Aynı karede kayıp %6,912'ye indi. Chicago, Hong Kong ve Sunset City için gece ve öğlen üç açı karşılaştırıldı. Geceye özgü katsayılar öğlen sıfırlanıyor.

### 44 · Cam ve çatı

Manhattan sokak örneğini içeren (-1,-1) karosunda varsayılan buildTile ile 113 aydınlık vitrin bölümü, iki ondalığa yuvarlanmış 6 ışık rengi ve tank ölçülerine uyan 23 yüksek silindirik çarpışma şekli var. Bunlar bina veya işletme sayısı değil. Mevcut iç mekân izdüşümünü büyük kule camlarına genişlettik. Camın iki ekseninin ekrandaki boyutu, kenarı ve 38–60 m geçişi derinliği belirliyor. Çatı ışıklıklarının rengi çatı başına sabit. Yeni çizim veya doku örneği yok. Manhattan ve Tokyo'da sekiz açı/saat çekimi ve 44 test geçti.

### 45 · Baskı ve hız

Parlak yazı, cam ve ıslak yatay yüzeylerde tram yoğunluğu azaldı. Hız çizgileri yumuşak başlayıp hızlandıkça kuvvetleniyor. Ağ, tabela ve oyuncu iz örneklerinden korunuyor. Sunset City'de aynı 660 adımlık kilitli ileri + tutunma kaydında konfor açık ve kapalıyken tepe hız 92,88 m/s, iki turda da 82 sallanma karesinin tamamında ağ geometrisi vardı. Bu, piksel düzeyinde kesintisizlik testi değil. Konfor açıkken hız, dönüş ve renkli iz efektleri 660 kare boyunca sıfır kaldı. 25 test geçti.

### 46 · Atmosfer

İstanbul'da gündüz ve gece ufku ile deniz seviyesindeki pus ısındı. Londra'da pus 50 yerine 85 metrede başlayıp yüksekte daha yavaş inceliyor. Tokyo'da ıslak zeminin gece yansımasında ışığın baskın rengini artırdık. Ek doku okuması yok. 40 test ve yağmurda 12 görüntü kontrol edildi.

Üç şehrin aynı sokak kamerasında altın saat, gece ve öğlen için açık → yağmur → fırtına → açık dizisinde 432 örnek alındı. Yıldırım yumuşatıldı. Ortadaki 160×90 alanda ardışık iki saniyelik örneklerin en büyük ortalama parlaklık farkı 9,09/255. Bu aralık tek karelik sıçramayı dışlamaz.

### 47 · Telefon ölçüm desteği

`?hud` açıkken her oyun dakikası ve bağlam kaybı yerel konsola yazılıyor. 15 dakikalık sentetik sayaç testi dahil 54 test geçti. iPhone ilk kontrolde çevrimdışıydı, kapanışta Xcode listesinde göründü. Ön planda cihaz otomasyonu için izin gelmedi. ADB hedefi emülatör. [Gerçek cihaz turu](CIHAZ-TURU.md) bekliyor. Isınma kanıtı olmadan kalite düşürülmedi.

### 48 · Ultra ve kapanış ölçümleri

1080p, sabit Press, sokak kamerası, sırası değişen yedi grubun ortancası (20 kare/grup, ms). Her sütun yalnız bir ayarı değiştiriyor. Gölge filtresi yakın plan dahil tüm haritalara uygulanıyor.

| Sahne | Press | Gölge 4 yerine 1 örnek | Detay 1,25 yerine 1 | Yansıma 28 yerine 14 adım |
|---|---:|---:|---:|---:|
| Sunset City, açık öğlen | 7,67 | 7,65 | 7,72 | 7,71 |
| Tokyo, yağmurlu gece | 11,04 | 11,08 | 11,16 | 10,97 |

Kuru sahnede ıslak zemin geçişi zaten kapalı. Detay değişiminde Sunset City 571.936 → 569.480, Tokyo 987.350 → 987.350 üçgen. Kazanç tutarlı olmadığı için Press korundu. Tokyo'nun 11,04 ms ortancası 90 Hz için yalnız 0,07 ms pay bırakıyor, 120 Hz bütçesini aşıyor. Ekran 144 Hz olsa da arka plandaki tarayıcı 60 Hz civarında çalıştı. Bu sonuçlar gerçek 90/120 Hz sunum testi yerine geçmez. Oyun hâlâ 60 Hz sabit fizik adımı olmayan kareyi atlıyor.

**WebGPU deneyi.** Manhattan zirvesinde dört duvar/çatı ağı, tek düz malzeme, 960×540, Three.js WebGPURenderer ile WebGL 2 ve WebGPU arka uçları. Her iki siluette de 236.441 dolu piksel, yön düzeltmesinden sonra maske farkı sıfır. 7×30 karede ortanca 0,57 ve 0,12 ms. Arka planda yazılım çizimiyle test çalışıyordu. Bu deney oyun shader'larını ve ışığı karşılaştırmıyor. WebGL 2 korunuyor.

**Son görüntüler.** 13 şehir × 3 saat × 4 açı, 156 çekim. Gece kontur kaybı ortalaması sokak %3,74, yakın %2,03, sallanma %2,91. Chicago gece sokak %6,912. Üç şehirde aynı dönüş ölçümünün son zirve ortalaması 4,64 (başlangıç 5,26). Faz 41 referansıyla en büyük fark Manhattan zirvesinde gece %0,837. İki çekimde uzaktaki bina siluetleri de farklı. Bu farkı tek başına malzeme değişikliğine bağlayamayız.

**Sabit Full maliyeti.** Faz 41 sonuna karşı 1080p, yedi dönüşümlü grup. Manhattan gece +0,13 ms, altın saat +0,43 ms. Tokyo gece −0,31 ms, altın saat +0,14 ms. Aynı sırada CPU üzerinde derleme de çalıştı. Bunlar tek başına GPU zamanlaması değil.

**Canlı dönüş.** 1440×900, otomatik Full, 2231×1394, 4× MSAA. Üçer 12 saniyelik turda iki şehrin ortanca sonucu 60 FPS, en yavaş %1'i 59,5 FPS. Manhattan'ın tüm turları ve Sunset City'nin son iki turunda p99 16,8 ms, 25 ms üstü kare yok. Sunset City ilk turunda 59,1 FPS, en yavaş %1'de 30 FPS, p99 33,3 ms, 25 ms üstü 11 kare ile hedef kaçtı.

Ayrı Chrome zaman çizelgesinde Sunset City'nin ilk turu 721 karede sıçramayı tekrarlamadı. CPU adım + çizim p99 5,0 ms, en fazla 17,3 ms. Program durumunu soran GetProgramiv en fazla 12,9 ms, küçük çöp toplama 0,66 ms. Tur aralığında kaynak indirme olayı görülmedi. Sıçramanın nedeni doğrulanmadığı için shader yükleme sırasına müdahale edilmedi.

**Doğrulama.** 820 birim testi, üretim derlemesi, yerel masaüstü ve dokunmatik tarayıcı kontrolleri geçti. Tarayıcının desteklemediği fare kilidi atlandı. Gerçek telefon ve yüksek yenilemeli ön plan ölçümleri açık.

### 48 · İlk dönüşü yeniden ölçme

Canlı ölçüm (`?proof&live`) zirveye yükleme bittikten sonra geçiyor, oyunun diğer üç yönü hazırladığı adımı atlıyordu. Canlı çekim artık zirvede başlayıp bu hazırlıktan geçiyor. Sabit çekimler eski kamera geçmişini koruyor. `scripts/gpu-bench.mjs` her turun sonunda başta olmayan ve hâlâ bellekte duran programları `newPrograms` alanında bildiriyor.

Sunset City'de üç ayrı açılışta, hazırlık sonrasındaki dönüşte dört yeni program bağlandı. Oyun döngüsüne özel nesneler eklenince mevcut hazırlığı tekrar çağırmak üç temel materyal programını öne aldı. Dördüncü programın farkı kavşakların örnek başına rengiydi. Yakın ve uzak kaldırım grupları artık renk tamponunu ilk kez göründüklerinde değil oluşturulduklarında alıyor.

`node scripts/gpu-bench.mjs curb48 --cities sunset,manhattan --repeat 3 --seconds 12` ile altı turda da yeni program listesi boştu. Her tur 2231×1394 Full, 4× MSAA, ölçek 1,00. Sütunlar sırasıyla ortalama FPS, en yavaş %1 FPS, p99, 25 ms üzeri kare ve en uzun kareyi gösteriyor.

| Şehir ve tur | FPS | %1 | p99 ms | >25 ms | En uzun ms |
|---|---:|---:|---:|---:|---:|
| Sunset City 1 | 60 | 59,5 | 16,8 | 0 | 16,8 |
| Sunset City 2 | 59,9 | 53 | 16,8 | 1 | 33,3 |
| Sunset City 3 | 58,2 | 21 | 33,4 | 16 | 133,2 |
| Manhattan 1 | 59,8 | 47,8 | 16,8 | 2 | 33,4 |
| Manhattan 2 | 60 | 59,5 | 16,8 | 0 | 16,8 |
| Manhattan 3 | 60 | 59,5 | 16,8 | 0 | 16,8 |

Sunset City'de derlemeler bittikten sonra 36 saniye kesintisiz üç dönüşte WebGL çağrıları ve ana iş parçacığı izlendi. 60 FPS, 25 ms üzerinde kare yok, yeni program bağlantısı yok, 16 ms üzerinde fizik + çizim yok. Önceki 133,2 ms sıçrama tekrarlanmadı. Program hazırlığını doğruladık, tüm sıçramaların nedenini belirleyemedik. 821 birim testi ile üretim ve çekim derlemeleri geçti.
