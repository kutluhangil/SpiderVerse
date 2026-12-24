# SpiderVerse Geliştirme Planı 4: Işık, Gece ve Baskı Kalitesi

> Tarih: 2026-12-23. Önceki planlar: `GELISTIRME-PLANI.md` (Faz 0–7), `GELISTIRME-PLANI-2.md` (Faz 8–16), `GELISTIRME-PLANI-3.md` (Faz 17–28). Bu plan Faz 29'dan başlar.
>
> **Durum: Faz 29–40 ve kapanış düzeltmeleri tamam, 2026-12-24; yalnız gerçek cihaz turu ve Kutluhan'ın onayını bekleyen Plan 3 işleri açık.** Kutluhan oyunu yerelde inceledi, "eksikler var ama iyi olmuş" diyerek yayımlanmasını istedi; ardından bütün fazların sırayla bitirilmesini ve her faz sonunda commit ile push yapılmasını istedi. Ölçümler: `docs/archive/olcumler-plan4.md`.
>
> Bu belge Claude Code'un faz faz uygulaması için yazıldı. Her faz tek başına teslim edilebilir; bir faz bitmeden sonrakine geçilmez. Bu planda her faz sonunda commit ve push yapılır (Kutluhan'ın 2026-12-23 izni); build ve testler geçtiğinde ev sunucusuna deploy sormadan yapılabilir.

---

## 1. Kısa sonuç

Oyunun kendine ait bir baskı dili var ve altın saatte çok güzel görünüyor. Sorun üslupta değil. Sorun, bu üslubun **tek bir saate göre boyanmış olması**: öğlen ve gece, altın saatin üstüne eklenmiş ayarlar gibi duruyor.

En büyük görsel kazanç yeni efektlerden değil, şu dört işten gelecek:

1. Günün saatini bütün shader'lara öğretmek (Faz 30).
2. Renk eğrisini düzeltmek (Faz 31).
3. Geceyi gerçekten ışıklandırmak (Faz 32).
4. Orta ve uzak mesafedeki düz kutulara cephe ve çatı vermek (Faz 33).

Bu dördü bitmeden eklenecek her yeni efekt, bozuk bir temelin üstüne binmiş olur. Bu yüzden sıra böyle kuruldu.

**Teknik yön:** WebGL2 ve mevcut GLSL motoru kalır, derinleştirilir. Gerekçesi 4. bölümde.

## 2. Teşhis

### 2.1 Nasıl bakıldı

- 11 şehrin teras görüntüsü üç saatte incelendi: öğle, altın saat, gece.
- Dört şehirde (Manhattan, Tokyo, Paris, Dubai) terastan atlanıp düşerken, sallanırken ve yerde ya da duvarda 32 oyun karesi alındı. Kareler 1600×900, gerçek GPU ile çizildi.
- Karelerden sayı çıkarıldı ve görülen kusurların nedeni kodda arandı.

![Yedi şehir, teras: öğle, altın saat, gece](media/plan4/teras.jpg)

![Manhattan (altın saat, gece) ve Tokyo (öğle, gece): düşüş, sallanma, yer](media/plan4/oyun-1.jpg)

![Paris (öğle, altın saat) ve Dubai (öğle, gece): düşüş, sallanma, yer](media/plan4/oyun-2.jpg)

### 2.2 Ölçülen değerler (başlangıç çizgisi)

| Kare | Ortalama parlaklık (0–255) | Çok karanlık alan | Patlamış beyaz | Doymuş saf mavi | Sıcak ışık alanı |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Manhattan gece, sallanma | 25,6 | **%45,6** | %0 | %0,8 | **%0,17** |
| Manhattan gece, düşüş | 28,8 | %23,6 | %0 | %1,0 | %0,06 |
| Tokyo gece, düşüş | 34,4 | %4,2 | %0 | **%22,3** | %0,33 |
| Tokyo gece, sallanma | 39,8 | %11,4 | %0 | %5,7 | %0,22 |
| Dubai gece, düşüş | 31,0 | %6,4 | %0 | %2,0 | **%0,01** |
| Dubai öğle, düşüş | 110,5 | %0 | **%1,14** | %0 | %19,2 |
| Paris öğle, düşüş | 108,8 | %0,1 | %0,29 | %0 | %13,6 |
| Paris altın saat, düşüş | 81,1 | %0,1 | %0 | %0 | %10,6 |

Tanımlar (0–255 kanal değerleriyle):

- **Çok karanlık:** parlaklık 20'nin altında.
- **Patlamış:** R ve G 247'nin, B 240'ın üstünde.
- **Saf mavi:** B 150'nin üstünde, R 45'in, G 60'ın altında.
- **Sıcak:** R 170'in üstünde ve B'nin 1,25 katından büyük.

En çarpıcı satır sonuncu sütun: **gece karelerinin hiçbirinde sıcak ışık alanı %0,33'ü geçmiyor.** Gece şehri bu yüzden ışıklı değil, sadece mavi görünüyor.

### 2.3 Kusurlar ve kök nedenleri

"Kesin" satırlarında neden kodda okundu. "Olası" satırlarında ilk iş nedeni doğrulamaktır.

| # | Görülen | Neden | Güven | Faz |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Öğle vakti ufukta turuncu ya da pembe bant, gökyüzüyle arasında cetvelle çizilmiş gibi bir kenar; gece aynı yerde koyu levha | `src/island/index.js` içindeki `worldAir`, 4,2 km'den sonra ufku sabit gün batımı renklerine boyuyor ve `mist.w` (gündüz miktarı) değerini okumuyor | Kesin | 30 |
| 2 | Öğle ile altın saatte binalar neredeyse aynı renkte | `u.day` yalnız `look.js`, `aerial.js`, `wash.frag`, `sky.js`, `finish.frag` ve `play.js` içinde var. Nehir (`river.js`) ve karakter (`player/layers.js`) öğleni hiç bilmiyor. (Düzeltme: burada adı geçen `farLook.js` hiçbir yerde kullanılmayan ölü koddu; Faz 33'te silindi) | Kesin | 30 |
| 3 | Gölgeler her saatte aynı yöne ve aynı uzunlukta düşüyor | Gölgeler sabit bir güneşten pişiriliyor (`u.shadowSun`; adada 42°) | Kesin | 30 |
| 4 | Öğle göğü yukarıda mavi, ama ufka yakın geniş bir alanda beyaz-gri. Teras görüntüsü yalnız bu kısmı gösterdiği için gök renksiz duruyor | `sky.js` gündüz karışımı `smoothstep(-.02,.42,height)` ile çok yavaş maviye dönüyor | Kesin | 30 |
| 5 | Gece şehir ışıksız ve tek renk | Dünya şehirlerinde sokak lambaları yüzey ışığı (`ctx.light`) üretmiyor; `look/lights.js` bunu geceyi soldurduğu için bilerek kapatmış. Yakın yüzeyler de en çok 6 lamba görüyor (`wash.frag`, `lantern[6]`) | Kesin | 32 |
| 6 | Uzak binalarda yanan pencere çok az | Uzak binalar yakınla aynı cephe shader'ını kullanıyor (`uptown/glazing.js`); orada yanan oda sayısı az ve uzakta tek renge iniyor. (Düzeltme: ilk teşhisteki `farLook.js` ölü koddu) | Kesin | 32 |
| 7 | Gece doymuş saf mavi yüzeyler (Tokyo, Dubai pencere çerçeveleri) | `finish.frag` içindeki `filmic` omuzu her kanalı ayrı sıkıştırıyor, renk doygunluğu için sınır yok. Tokyo'da cel bantları bunu büyütüyor | Kısmen: eğri kesin, mavinin asıl kaynağı Faz 31'in ilk adımında ayrıştırılacak | 31 |
| 8 | Tokyo'da bant kenarlarında kumlanma | `sign.frag` son parlaklığa sert `step` uyguluyor; parlaklık zaten doku ve nokta gürültüsü taşıyor | Kesin | 31 |
| 9 | Öğlen patlayan çatılar (Dubai), gece bembeyaz yanan anten (Chicago) | Açık malzemede parlaklık sınırı yok; anten ışığı saate göre kısılmıyor | Olası | 31 |
| 10 | Orta ve uzak mesafede düz kutular, büyük boş duvarlar, çıplak çatılar | Uzak kademede cephe ve çatı bilgisi yok, yalnız gövde rengi ve köşe çizgisi var | Kesin | 33 |
| 11 | Dubai ve İstanbul'da binalar boş zemine saçılmış gibi | Kaynak veride bina seyrek; aradaki zemin tek renk düz levha | Olası | 33 |
| 12 | Yol ve cephelerde çapraz çizgi deseni | Tarama deseni uzakta piksel ızgarasıyla çakışıyor | Olası | 34 |
| 13 | Karakter gece koyu zeminde kayboluyor | Kenar ışığı (`edge.js`, `layers.js`) sahnenin arka plan parlaklığını hesaba katmıyor | Olası | 37 |
| 14 | Ağaca yakın duvarda ekranın yarısını yaprak kaplıyor | Kamerayla oyuncu arasındaki yaprak soldurulmuyor | Olası | 37 |
| 15 | `npm run looks` "street" görüntüsü sokağı göstermiyor | Kamera Manhattan'da sütunun arkasında, Tokyo ve Londra'da cephenin önünde kalıyor | Kesin | 29 |
| 16 | Teras karelerinde ufukta açık renkli yatay levha | Uzak zeminin havası ile gökyüzünün ufuk rengi ayrı hesaplanıyordu | Kesin | 30 |

### 2.4 İyi olan ve korunacak olan

- Altın saat ve gün batımı göğü.
- Yakın cephelerin boya ve mürekkep dokusu.
- Yakın plandaki karakter: ceket, kapüşon ve saç katmanları.
- Tokyo'nun öğle vakti sallanma karesi. Mavi gök, dizilmiş kuleler ve okunan silüet, bu planın bütün şehirlerde ulaşmak istediği seviyedir.

## 3. Sanat yönü: "ışık boyanır, gölge basılır"

Tema değişmiyor. Şehir hâlâ boyanmış ve basılmış bir kâğıt dünyası. Aşağıdaki ilkeler her fazda karar ölçütüdür:

1. **Işık boyadır, gölge baskıdır.** Aydınlık alanlar temiz ve geniş boya yüzeyidir. Nokta, tarama ve mürekkep gölgede yoğunlaşır. Doku her yere eşit serpilmez.
2. **Her saatin kendi paleti var.** Öğle: açık mavi gök, nötr sıcak duvar, kısa mavi gölge. Altın saat: bugünkü görünüm, referanstır. Gece: lacivert zemin üstünde kehribar pencereler, renkli tabelalar ve ıslak yansımalar.
3. **Üç değer planı.** Oyuncu, orta plan ve ufuk her karede üç ayrı parlaklık kümesine oturur. Oyuncunun silüeti her zaman arka plandan ayrılır.
4. **Şehir imzası kalır.** Sekiz imza (ebru, suluboya, cel, noir, ağaç baskı, deco, riso, delft) silinmez, temizlenir.
5. **Baskı dokusu yüzeye yapışır.** Kamera hareket ederken nokta ve tarama ekranda yüzmez.
6. **Özgünlük.** Karakterler oyunun kendi kadrosudur (Rook, Nova, Rafa, Ilse, Deniz, Juno, Atlas, Sora). Hiçbir filmin karakteri, sahnesi ya da planı kopyalanmaz.

## 4. Araştırma ve teknik kararlar

### 4.1 Hangi motor

| Seçenek | Kazanç | Bedel | Karar |
| :--- | :--- | :--- | :--- |
| **A. WebGL2 + mevcut motoru derinleştirmek** | Kusurların tamamı burada çözülebilir; üslup korunur | Büyük shader'larda dikkatli iş | **Önerilen** |
| B. WebGPU / TSL'ye taşımak | Kümelenmiş ışık, hesaplama shader'ı | GLSL malzemelerin hepsi yeniden yazılır; ilk günden görünür kazanç yok | Hayır |
| C. Gerçekçi PBR | Fiziksel yansıma ve ışık | Oyunun kimliğini siler | Hayır |

- WebGPU için otomatik geçiş yolu yok, malzemeler tek tek taşınıyor ([geçiş rehberi](https://www.buildmvpfast.com/blog/threejs-webgl-to-webgpu-renderer-migration-2026)). Bir kullanıcı r182 WebGPU'yu r170 WebGL'den yavaş ve gölgelerini daha kötü bulduğunu bildirmiş ([forum](https://discourse.threejs.org/t/webgpu-significant-performance-drop-and-shadow-quality-regression-in-r182-vs-webgl-r170/89322.md)). Bu tek bir rapor, genel kural değil.
- **Three.js 0.180.0'da kalınır.** Yeni sürümler WebGL tarafındaki `GTAOPass`, `SSAOPass` ve `SSRPass` gibi geçişleri kaldırdı ([Migration Guide, r188 → r189](https://github.com/mrdoob/three.js/wiki/Migration-Guide)). Bu projenin kendi geçiş zinciri olduğu için kaldırmalar bizi etkilemez, ama sürüm yükseltmek de bu plana bir şey kazandırmaz.

### 4.2 Teknik teknik karar

| Konu | Bulgu | Karar |
| :--- | :--- | :--- |
| Ton eğrisi | ACES patlayan renkte ton kaydırıyor; AgX tonu daha iyi koruyor ama soluklaştırıyor ([forum](https://discourse.threejs.org/t/tone-mapping-overview/75204), [model-viewer](https://modelviewer.dev/examples/tone-mapping)) | Hazır eğri alınmaz. Mevcut omuz, tonu koruyan kendi eğrimizle değişir; altın saat aynı kalır |
| Çok sayıda ışık | three.js `ClusteredLighting` yalnız WebGPU'da ([belge](https://threejs.org/docs/pages/ClusteredLighting.html)) | Lambalar veri dokusuna yazılır, zemin ızgarasıyla okunur |
| Oda içleri | Interior mapping, ek geometri olmadan pencere arkasında oda çiziyor ([van Dongen](https://gamedeveloper.com/programming/interior-mapping-rendering-real-rooms-without-geometry)) | Yakın cephelerde kullanılır |
| Ortam gölgesi | GTAO yarı çözünürlükte PS4'te yaklaşık 0,5 ms ([Activision](https://www.activision.com/cdn/research/Practical_Real_Time_Strategies_for_Accurate_Indirect_Occlusion_NEW%20VERSION_COLOR.pdf)); visibility bitmask ince nesnelerde daha doğru ([arXiv 2301.11376](https://arxiv.org/pdf/2301.11376)) | Yarı çözünürlük + derinliğe duyarlı yumuşatma |
| Yüzeye yapışan nokta | Surface-stable fractal dithering noktaları yüzeyde tutup ekrandaki boyutunu sabit tutuyor ([runevision](https://runevision.com/tech/dither3d)) | Fikir kullanılır, kod kopyalanmaz (kaynak MPL-2.0). `halftone()` zaten benzer bir oktav düzeni taşıyor; tarama da aynı düzene geçer |
| Boya fırçası filtresi | Anizotropik Kuwahara gerçek zamanlı çalışabiliyor ([CGF 2009](https://diglib.eg.org/handle/10.2312/CGF.v28i7pp1955-1963)); büyük çekirdek ayrıntıyı bozuyor ([Heckel](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders)) | Yalnız en üst kademede ve fotoğraf modunda, deneme kapısıyla (Faz 39) |
| Gök | Hillaire LUT modeli gerçekçi gök veriyor ([makale](https://diglib.eg.org/handle/10.1111/cgf14050)) | Alınmaz. Boyalı gök kimliğin parçası; saat paletleri elle kurulur |
| Zamansal kenar yumuşatma (TAA) | Stilize ve ince çizgili WebGL2 sahnesinde işe yaradığına dair kaynak bulunamadı | Alınmaz, MSAA kalır |

### 4.3 Performans payı

Önceki ölçümde tam kare 2880×1800'de yaklaşık 4 ms sürüyordu ve Apple M6 her yerde 60 FPS'e kilitliydi. 16,7 ms'lik karede masaüstünde ciddi boş yer var. Telefonda yok.

| Kademe | Hedef GPU süresi | Ne alır |
| :--- | :--- | :--- |
| `press` (yeni, Faz 34) | ≤ 11 ms | Hepsi |
| `full` | ≤ 8 ms | Kuwahara dışında hepsi |
| `trim` | ≤ bugünkü + 1 ms | Renk, saat, gece ışığı, sade ortam gölgesi |
| `lean`, `bare` | ≤ bugünkü + 0,3 ms | Yalnız renk, saat ve ucuz gece ışığı |

Fazlardaki ms değerleri **hedeftir, ölçüm değildir**. Her faz gerçek değeri `docs/archive/olcumler-plan4.md` dosyasına yazar.

## 5. Koruma kuralları

Plan 3'ün 3. bölümündeki kuralların tamamı geçerlidir. Bu plana özel ekler:

- **`motor.js` hiçbir fazda değişmez.** `PHYSICS_VERSION` aynı kalır, skor tablosu etkilenmez.
- **Altın saat referanstır.** Faz 30 ve 31'den sonra altın saat kareleri eskisiyle yan yana konur; belirgin bir fark varsa Kutluhan onaylamadan ilerlenmez.
- **Titreme geri gelmez.** Plan 2'deki titreme dersleri geçerlidir; ekran uzayında rastgele değişen desen eklenmez.
- **Ekran efekti sınırı** tek efekt için 0,6 ms olarak kalır. Faz 35 ve 39 yalnız `press` kademesinde bunu aşabilir ve bütçeleri ayrıca yazılıdır.
- **Telefon:** yeni GPU belleği plan toplamında 8 MB'ı geçmez.
- **Kapatılabilirlik:** her yeni efektin kazancı `render/look.js` içindeki `levels` tablosunda bir satırdır; 0 yapıldığında eski görüntü döner.
- **Shader boyutu:** `finish.frag` ve `wash.frag` zaten 300 satırın üstünde. Yeni iş ayrı GLSL parçası olarak eklenir.

**Başlangıç noktası:** Plan 3'ün tamamı `16eabe3` commit'inde ve pushlandı (2026-12-23). Bu plan temiz bir çalışma ağacından başlar; karşılaştırmalar bu commit'e göre yapılır.

---

## 6. Sıra

| Faz | Konu | Görsel etki | Büyüklük | Bağlı olduğu |
| :--- | :--- | :--- | :--- | :--- |
| 29 | Ölçüm: doğru kameralar ve görüntü sayıları | Yok (güvence) | Küçük | — |
| 30 | Günün saati her yerde | **Çok yüksek** | Orta | 29 |
| 31 | Renk eğrisi, doygunluk ve ışıma | **Çok yüksek** | Orta | 30 |
| 32 | Işıklı gece | **Çok yüksek** | Büyük | 31 |
| 33 | Cepheler, çatılar ve uzak şehir | **Çok yüksek** | Büyük | 30 |
| 34 | Mürekkep 2: çizgi, tarama, ortam gölgesi, `press` kademesi | Yüksek | Büyük | 31 |
| 35 | Cam, su ve ıslak sokak | Yüksek | Büyük | 32, 34 |
| 36 | Gök, bulut ve hava | Yüksek | Orta | 30, 31 |
| 37 | Karakter ışığı ve kamera önü | Yüksek | Orta | 31 |
| 38 | Hareket efektleri ve sapan ipi | Orta | Orta | 34 |
| 39 | Boya filtresi ve fotoğraf kalitesi (deneme) | Belirsiz | Orta | 34 |
| 40 | Plan 3 eksikleri, cihaz turu, yayın | Güven | Orta | hepsi |

**Paketler:**

- **Paket A (29–32):** görüntüyü en çok değiştiren bölüm. Burada durulsa bile oyun belirgin biçimde güzelleşir.
- **Paket B (33–35):** şehrin ayrıntısı ve malzemesi.
- **Paket C (36–40):** atmosfer, karakter, hareket ve kapanış.

---

## 7. Fazlar

### Faz 29: Ölçüm: doğru kameralar ve görüntü sayıları

**Neden:** Bugünkü "street" görüntüsü sokağı göstermiyor. Boyut değişince karşılaştırma %100 fark veriyor ve gerçek bozulmayı gizliyor. Görüntü kalitesini sayıyla izleyen bir şey de yok.

**Yapılacaklar:**
1. `scripts/looks.mjs`: her şehir için `teras`, `düşüş`, `sallanma`, `sokak`, `yakın karakter` görüntüleri; su kıyısı olan şehirlerde `su`. Konumlar `window.study.draw` ile sabit girdiden üretilir. Şehre özel başlangıç noktası gerekiyorsa `src/cities/registry.js` yerine script içindeki bir tabloda durur.
2. Sokak görüntüsü için oyuncu ile kamera arasının boş olduğu doğrulanır (`motor.cast`); engel varsa script hata verir, sessizce kötü kare kaydetmez.
3. Boyutu farklı önceki çalışma karşılaştırmaya alınmaz; script bunu açıkça yazar.
4. `scripts/lib/picture.mjs`: 2.2'deki beş sayı ve **ufuk dikişi** ölçüsü. Dikiş, ufuk çevresindeki komşu satır ortalamaları arasındaki en büyük renk sıçramasıdır.
5. Titreme ölçüsü: kamera 30 kare boyunca çok yavaş döner, ardışık kareler hizalanıp farkın ortalaması alınır.
6. Şehirler paralel çekilir (en çok 4 tarayıcı).
7. Başlangıç değerleri `docs/archive/olcumler-plan4.md` dosyasına yazılır.

**Kabul:** 13 şehirde her görüntüde oyuncu görünür. Aynı sürüm iki kez çekildiğinde fark %0. `scripts/lib/picture.mjs` için birim testi var.

**Risk:** Düşük. Oyuna giden kod değişmez.

**Sonuç (2026-12-23):** Tamam. 228 karelik taban çizgisi alındı, hiçbir karede oyuncunun önü kapalı değil, iki çekim arasındaki fark %0. Titreme 30 yerine 24 karede ölçülüyor. Ek araç: `scripts/cost.mjs`, iki build'in GPU süresini karşılaştırır.

---

### Faz 30: Günün saati her yerde

**Neden:** 1–4 numaralı kusurların ortak nedeni, `u.day` değerinin yalnız altı dosyada bilinmesi.

**Yapılacaklar:**
1. `src/render/hour.js`: tek GLSL parçası ve tek palet tablosu. İşlevler: `skyAt(yön)`, `sunTint()`, `fillTint()`, `farTint(yön)`. Girdi: `day`, `dusk`, `night`, `weather`. Dört durak: sabah, öğle, altın saat, gece.
2. `worldAir` ufku kendi sabit renkleri yerine `skyAt` ile alır. Uzak şehir ve gök aynı işlevi okuduğu için dikiş tanımı gereği kapanır.
3. `sky.js`: gündüz mavisi ufka daha yakın başlar; en alttaki ince bant sıcak beyaz kalır.
4. ~~`farLook.js`~~: dosya kullanılmıyordu, Faz 33'te silindi. Uzak şehrin rengi ortak shader'daki değişikliklerden geliyor.
5. `river.js` ve `player/layers.js` güneş rengini aynı yerden alır.
6. **Gölge yönü.** Önce ölçülür: gölge haritalarını yeniden pişirmenin süresi kaydedilir. Sonra gölge yönü üç durağa bağlanır (sabah, öğle, akşam) ve yalnız zaten yapılacak pişirme sırasında değişir. Pişirme kare süresini 4 ms'den fazla uzatıyorsa bu madde bırakılır; öğlende gölge yalnız kısalmış gibi açılır.
7. `CITY_LOOKS` şehir başına küçük palet kaymasını yeni tabloya taşır.

**Bütçe:** ≤ 0,2 ms, bütün kademelerde açık.

**Kabul:**
- Ufuk dikişi 13 şehirde ve üç saatte Faz 29 değerinin en çok dörtte biri.
- İstanbul'da öğle ile altın saat duvarlarının ortalama rengi gözle ve sayıyla ayrışıyor.
- Altın saat kareleri eskisiyle aynı karakterde; Kutluhan yan yana görüp onaylıyor.

**Risk:** Orta. Manhattan kendi havasını (`manhattanAir`) kullanıyor; ayrı doğrulanır.

**Sonuç (2026-12-23):** Kodda; Kutluhan görüp yayımlanmasını istedi.
- Ufuk dikişi öğlen 57,86'dan 6,93'e, gece 30,05'ten 6,69'a indi; dörtte bir hedefi ortalamada tuttu. Altın saatte 11,46'dan 6,26'ya indi, dörtte bire ulaşmadı; bu saatte dikiş zaten küçüktü.
- En yüksek değer Amsterdam'da (17,4). Kamera orada alçak olduğu için ölçülen şey şehrin kendi silüeti.
- Gölge yönü eklendi: akşam 42°, sabah ve ikindi 50°, öğle 62°. Pişirme 4 ms sınırının altında. Yön önce üç basamakla değişiyordu ve geçişte gölgeler bir karede yer değiştiriyordu; kapanışta yarım derecelik adımlara bölündü (Faz 40'ın sonundaki bölüm).

---

### Faz 31: Renk eğrisi, doygunluk ve ışıma

**Neden:** Parlak renkler kanal kanal kırpıldığı için ton kayıyor, gece yüzeyler saf maviye yapışıyor, öğle çatılar patlıyor.

**Yapılacaklar:**
1. **Önce ayrıştırma:** saf mavinin kaynağı bulunur. `finish.frag` içindeki gece renklendirmesi, `filmic` ve `sign.frag` sırayla kapatılıp Tokyo ve Dubai gece kareleri ölçülür. Çözüm bulunan yere yazılır.
2. `src/render/tone.js`: parlaklığa göre sıkıştıran, tonu koruyan eğri. Çok parlak renkler beyaza yumuşak geçer. Orta tonlar bugünkü `filmic` ile aynı kalacak biçimde ayarlanır.
3. Doygunluk sınırı: aynı parlaklıkta izin verilen en yüksek renk yoğunluğu. Tabela ve ip gibi ışıklı öğeler muaf tutulur.
4. Cel bantları (Tokyo) nokta ve doku eklenmeden önceki parlaklığa uygulanır; `step` yerine türeve göre yumuşatılmış geçiş kullanılır.
5. Işıma (bloom): bugünkü zincir yalnız küçültüyor. Büyütme adımı eklenir, böylece kare kare görünen haleler yumuşar.
6. Son çıkışa 8 bit bantlaşmayı kıran sabit desenli ince gürültü eklenir (zamanla değişmez).
7. Aşırı parlak malzemeler: Dubai çatıları ve Chicago anteni kaynağında düzeltilir.

**Bütçe:** ≤ 0,5 ms; `lean` ve `bare` yalnız eğriyi ve sınırı alır.

**Kabul:** Saf mavi alan bütün gece karelerinde %1'in altında (Tokyo düşüş bugün %22,3). Patlamış alan öğlen %0,3'ün altında (Dubai bugün %1,14). Tokyo bant kenarlarında kumlanma yok. Gece göğünde bant görünmüyor.

**Risk:** Orta. Bütün oyunun rengi tek yerden değişiyor; Kutluhan'ın göz onayı şart.

**Sonuç (2026-12-23):** Kodda; Kutluhan görüp yayımlanmasını istedi.
- Saf mavi alan gece karelerinde şehir ortalaması en çok %0,17. Patlamış alan her yerde %0.
- Altın saat kendi sarısını ve koyu mavi göğünü korusun diye eğri bu saatte daha hafif çalışıyor (`develop.y`).
- Dubai göğündeki yeşil ve pembe bant kenarları kalktı; bantlar artık yalnız parlaklıktan kesiliyor.
- Chicago anteninin ışığı kaynağında kısıldı. Dubai çatıları için malzeme değişmedi, eğri yetti.

---

### Faz 32: Işıklı gece

**Neden:** Gece karelerinde sıcak ışık alanı %0,01–0,33. Plandaki en büyük görsel sıçrama burada.

**Yapılacaklar:**
1. **Yanan pencereler:** Cephelerde (yakın ve uzak aynı shader) yanma oranı bina türüne göre ayarlanır: ofis katları blok blok, konutlar dağınık. Hedef %25–40. Renkler kehribar, sıcak beyaz ve seyrek soğuk tonlardan gelir. 1,5 km ötesinde pencere yerine kat başına ortalama ışık çizilir, böylece titremez.
2. **Sokak ışıması:** şehir başına sokak ağından küçük bir ışıma dokusu üretilir (512×512, tek kanal, işçi iş parçacığında). Uzak zemin ve bina etekleri bunu okur; yukarıdan bakınca caddeler ışıklı damarlar gibi görünür.
3. **Yakın lambalar:** 6 lamba sınırı kalkar. Lambalar bir veri dokusuna ve 16 m'lik ızgaraya yazılır; her piksel kendi hücresindeki en çok 4 lambayı okur. Lamba havuzları zemini soldurmasın diye toplam ışık sınırlanır. Önceki denemede sorun tam buydu.
4. **Simge yapılar:** şehir başına yakalanan yapılar alttan ışıklandırılır (`src/cities/landmarks/`). Işık yalnız sahte ışık terimidir, gerçek ışık kaynağı değildir.
5. **Trafik:** uzak araçların far ve stop lambaları kısa ışık çizgisi bırakır.
6. **Gök ışıması:** ufkun hemen üstünde şehir rengine göre hafif parıltı.
7. Şehir başına gece paleti: Tokyo ve Hong Kong renkli tabela, Paris ve Amsterdam kehribar, Dubai beyaz-altın, Londra sisli sodyum.

**Bütçe:** ≤ 0,6 ms `full`; `lean`/`bare` yalnız 1, 2 ve 6. Telefon belleği ≤ 1 MB.

**Kabul:**
- Sıcak ışık alanı gece karelerinde en az %2,5.
- Manhattan gece sallanmada çok karanlık alan %45,6'dan %25'in altına iner.
- Gece hâlâ gece gibi okunur: ortalama parlaklık 60'ı geçmez.
- Yavaş kamera dönüşünde pencereler titremez.

**Risk:** Yüksek. Çok ışık geceyi soldurabilir. Her adım ayrı kazançla açılır ve ayrı ölçülür.

**Sonuç (2026-12-23):** Kodda; plandan üç yerde ayrıldı.
- **Sokak ışıması ve lambalar** doku yerine shader içinde hesaplanıyor (`src/render/night.js`). Yeni bellek 0 MB. Işık havuzları yol üstünde düzensiz bir ızgarada duruyor; gerçek lamba direklerinin tam altında değillerdi; kapanışta düzeltildi (Faz 40'ın sonundaki bölüm). Yakındaki 6 lamba sınırı bu yüzden kaldırılmadı.
- **Simge yapılar:** her şehirde yüksek ve ince en çok altı yapı alttan aydınlanıyor (`src/island/look/beacons.js`). Köprüler ve geniş yapılar dışarıda, çünkü çemberleri çevredeki sokağı da aydınlatıyordu.
- **Trafik ışık çizgileri yapılmadı.** Faz 38'deki hareket efektleriyle birlikte ele alınmalı.

Kabul ölçütleri:
- Sıcak ışık: teras %3,33, düşüş %3,24, sallanma %2,57, sokak %7,69; ortalamada tuttu. Su kıyısı %1,80 ile altında kaldı. Tek tek bakınca Sunset City, Rotterdam, Paris, Berlin ve Dubai bazı kameralarda %2,5'in altında.
- Manhattan gece sallanma: karanlık alan %47'den %22'ye indi. Frankfurt (%47) ve Hong Kong (%41) değişmedi; o karelerde kamera boş gece göğüne bakıyor.
- Ortalama parlaklık: yüksek kameralarda 58'in altında. Sokakta 62; bunu Chicago yükseltiyor (115, başlangıçta da 103'tü).
- Titreme ölçüsü teras gecesinde 3,04'ten 3,91'e çıktı; öğle değerinin (5,24) altında. Işıklar zamana bağlı değil, artış karşıtlığın yükselmesinden. Hareket hâlinde gözle henüz bakılmadı.

---

### Faz 33: Cepheler, çatılar ve uzak şehir

**Neden:** Oyun çoğunlukla havada geçiyor. Oyuncunun en çok gördüğü şey çatılar ve orta mesafedeki binalar; ikisi de bugün en boş yüzeyler.

**Yapılacaklar:**
1. **Çatılar:** su deposu, klima, merdiven kulesi, çatı ışıklığı, teras ve bahçe. Yakında örneklenmiş geometri, orta mesafede desen dokusu. Şehir temasına göre seçilir: İstanbul kiremit ve çanak, Paris çinko mansart, Dubai düz teras.
2. **Boş duvarlar:** 12 m'den geniş penceresiz yüzeylere kat çizgisi, derz, sağır pencere, boyalı eski reklam izi gibi ayrıntılar eklenir. Yazılar özgün ve kurmacadır; gerçek marka yok.
3. **Uzak kademe cephesi:** cephe shader'ı kat ve pencere aralığını bina yüksekliğine göre çizer; mesafeyle birlikte ortalama renge geçer.
4. **Oda içleri:** yakın pencerelerde interior mapping: arka duvar, tavan, zemin ve bir perde ya da mobilya düzlemi. 60 m ötesinde bugünkü kart görüntüsüne döner.
5. **Seyrek şehirler:** önce doğrulanır: Dubai ve İstanbul'da boşluk veri eksikliğinden mi, uzak kademenin ayıklamasından mı? Veri eksikse zemin levhası yol, otopark, kum ve yeşil alan desenleriyle doldurulur. Gerçek haritaya uydurma bina eklenmez.
6. **Kademe geçişi:** yakın ve uzak bina değişimi ani olmaz, nokta desenli kısa geçiş kullanılır.

**Bütçe:** ≤ 1,2 ms `full` (0,6 ms sınırı ekran efektleri içindir, bunlar yüzey shader'ı). Üçgen artışı ≤ %15, çizim çağrısı artışı ≤ 12. Telefonda yalnız 2 ve 3.

**Kabul:** Teras karelerinde 300 m–1,5 km arasında düz renkli büyük duvar kalmıyor. Manhattan, İstanbul ve Tokyo'da 1% low ≥ 55 FPS.

**Risk:** Yüksek. En çok performans harcayan faz. Çatı ve cephe ayrı teslim edilir.

**Sonuç (2026-12-23):** Kodda. Ayrıntılar geometriyle değil, yüzeyin kendi shader'ında çiziliyor; bu yüzden yeni üçgen ve çizim çağrısı yok, yakın ve uzak bina aynı çatıyı giyiyor.
- **Çatılar** (`src/island/look/roofs.js`): her çatı kendi ölçüsünü, yönünü ve tohumunu taşıyor. Zift, çakıl, membran, karo ya da yeşil örtü; korkuluk ve gölgesi, klima, ışıklık, güneş paneli, teras, havuz ve yüksek kulelerde iniş pisti. Karışım şehre göre değişiyor: İstanbul, Berlin, Amsterdam, Londra kiremit ya da arduvaz kırma çatı, Paris çinko, Dubai açık teras.
- **Zemin** (`yards.js`): 11. kusurun nedeni veri seyrekliği. Boş zemin taş, çakıl, bahçe, kum ve araç dolu otopark parselleriyle boyanıyor. Bina eklenmedi.
- **Boş duvarlar** (`blanks.js`): kat çizgisi, derz, örülmüş pencere ve tuğla duvarların bir kısmında yazısız eski reklam lekesi. Simge yapıların uzaktan görünen düz cam gövdeleri de kat, pencere ve gece odası alıyor.
- **Oda içleri** (`uptown/glazing.js`): 60 m içinde resim sığ bir kutunun arkasında duruyor; yan duvar, tavan ve zemin ayrı tonda.
- **Kademe geçişi yapılmadı.** Yakın ayrıntı katmanları zaten piksel piksel bitiyor (`perf/fade.js`); bütün duvarlara `discard` eklemek Apple ve mobil kartlarda erken derinlik elemesini kapatırdı.
- **Telefon:** yalnız boş duvarlar açık. Çatı ve zemin boyası kapalı ve çatı verisi hiç üretilmiyor. Masaüstünde bu veri 12–14 MB.

Kabul ölçütleri: GPU farkı 1080p'de +0,1 ile +0,5 ms arası (sınır 1,2). 1% low üç şehirde 59,5 FPS. Manhattan gece sallanmada karanlık alan %22'den %25'e çıktı; koyu çatılar gece açılarak sınırlandı.

---

### Faz 34: Mürekkep 2: çizgi, tarama, ortam gölgesi, `press` kademesi

**Neden:** Çizgiler bugün yalnız derinlik farkından çıkıyor. Ortam gölgesi 8 örnekle, yumuşatılmadan ve piksel başına rastgele dönerek hesaplanıyor; bu da kir gibi duruyor.

**Yapılacaklar:**
1. **Yarı çözünürlük veri geçişi:** derinlikten yüzey yönü çıkarılır ve küçük bir hedefe yazılır. Çizgi, ortam gölgesi ve yansıma buradan okur. Bütün malzemelere ikinci çıkış (MRT) eklemek yalnız bu yol yetersiz kalırsa düşünülür; 3,11 milyon piksel ve 4× MSAA'da yaklaşık 60 MB ek bellek ister.
2. **Çizgi:** kalınlık mesafeye ve ışığa göre değişir; gölge tarafında kalın, ışık tarafında ince. Şehir imzasına göre karakter alır (ağaç baskıda kırık, delftte fırça).
3. **Ortam gölgesi:** yarı çözünürlükte, derinliğe duyarlı yumuşatmayla. Gri karartma yerine mürekkep rengine çeker. Bina diplerine ve saçak altlarına ağırlık verilir.
4. **Tarama:** yüzeye yapışan ve ekrandaki aralığı sabit kalan oktav düzenine geçer. Aralık 3 pikselin altına inerse düz tona döner; çapraz desen böyle kaybolur.
5. **Yeni `press` kademesi:** `src/quality.js` ve grafik ayarlarında `full` üstü. Otomatik seçilmez; oyuncu açar ya da yönetici uzun süre boş bütçe görürse önerir.

**Bütçe:** veri geçişi + ortam gölgesi ≤ 1 ms, tek tek 0,6 ms'nin altında. `trim` sade ortam gölgesi alır, `lean`/`bare` hiçbirini almaz.

**Kabul:** Titreme ölçüsü Faz 29 değerinden kötü değil. Manhattan öğle yolunda çapraz desen yok. Çizgiler 100 m'de kopmuyor.

**Risk:** Orta. Ters derinlik (`reversedDepthBuffer`) kullanıldığı için yön hesabı ayrıca test edilir.

**Sonuç (2026-12-23):** Kodda.
- `src/render/survey.js` yarı çözünürlükte yüzey yönünü ve ortam gölgesini çıkarır, sonra derinliğe bakarak yumuşatır. İkinci malzeme çıkışına (MRT) gerek kalmadı. Ters derinlikle ve düz derinlikle alınan kareler gözle karşılaştırıldı, aynı görünüyor.
- Ortam gölgesi mürekkep rengine çeker. Çizgi gölgede ve yakında kalın, ışıkta ve uzakta ince; Londra, Almanya ve Delft kendi kalemini kullanır. Kazançlar `look.js` içinde `crease` ve `lean`.
- Londra ve Almanya taraması artık ekrana değil yüzeye bağlı; Berlin'deki halka deseni ve Londra'daki ağ kayboldu. Aralık yaklaşık 3 pikselin altına inince düz tona döner.
- `press` kademesi ayarlarda **Ultra** adıyla duruyor. Yalnız oyuncu seçer; planda yazan otomatik öneri yapılmadı. Telefonun hafif shader'larında bu efektler olmadığı için orada Ultra seçeneği görünmez.
- Sokak titremesi üç saatte de %8–9 azaldı. GPU farkı en çok +0,85 ms (Berlin gece). Ölçümler: `docs/archive/olcumler-plan4.md`.

---

### Faz 35: Cam, su ve ıslak sokak

**Neden:** Camlar yalnız uydurma bir gök çiziyor. Islak zemin düz bir ton. Yağmurlu gece, oyunun en etkileyici sahnesi olabilecekken en sönük olanlardan biri.

**Yapılacaklar:**
1. **Cam:** yansıyan gök `skyAt` işlevinden gelir. Büyük cam kulelerde küp dokusu (6×128, birkaç yüz metrede bir yenilenir) komşu binaların silüetini verir. Yenileme karelere bölünür.
2. **Islak sokak:** `full` ve üstünde ekran uzayı yansıma; yalnız ıslak ve yatay yüzeylerde, dikey uzatılmış fırça darbesi gibi. Ekran dışına çıkan ışın `skyAt` ve sokak ışıması dokusuna düşer.
3. **Su:** nehir ve deniz saat paletini alır; gece şehir ışıklarının dikey boya çizgileri, altın saatte güneş yolu, kıyıda köpük çizgisi.
4. **Yağmur:** su birikintilerinde halkalar, cephelerde ince akış izi.

**Bütçe:** `full` ≤ 0,6 ms, `press` ≤ 1,5 ms; `trim` ve altı yalnız 1 (küp dokusuz) ve 3.

**Kabul:** Yağmurlu Tokyo gecesinde tabelalar zeminde okunuyor. Kuru havada ek süre 0,1 ms'nin altında.

**Risk:** Yüksek. Ekran uzayı yansımanın kenar hataları boya dokusuyla gizlenir; gizlenmiyorsa yalnız ışıma dokusu kullanılır.

**Sonuç (2026-12-23):** Kodda; küp harita dışında hepsi yapıldı.
- **Cam:** `skyAt` (`src/render/hour.js`) saatin göğünü verir; cam, su ve ıslak zemin buradan okur. Kulelerin camındaki karşı siluetin artık katları ve gece yanan pencereleri var.
- **Küp harita denendi ve çıkarıldı.** Şehir binaları yalnız ana kameraya göre açılıp kapandığı için yansımada kuleler görünmüyordu, gök de yüzlerin birleştiği yerde kırılıyordu. Düzeltmek her yüz için şehri yeniden seçmeyi gerektiriyor; ekranda görünen kazanç bunu karşılamıyordu.
- **Islak sokak:** `src/render/street.js`. Işın derinlikte yürür, bulduğunu kısa düşey fırçalarla yere çeker; ekrandan çıkan ışın göğe ve sokak ışığına düşer. Yalnız ıslakken kullanılan ayrı bir programdır, kuru havada maliyeti yoktur. `trim` ve altında eski su birikintisi boyası kalır.
- **Su:** Nehirler öğlen ve gece o saatin göğünü taşır, altın saat aynı kaldı. Gece kıyıdaki lambalar suya kırık şeritler düşürür, kıyıda gelip giden köpük çizgisi var. Fırça yelpazesinin merkezi yanlış taraftaydı ve oyuncunun önünden geçen dikey bir dikiş bırakıyordu; düzeltildi.
- **Yağmur:** Birikintilerde damla halkaları, cephelerde ince akıntılar.
- Çekim build'i `?weather=rain` alır; `looks.mjs` ve `cost.mjs` için `--weather`.
- Tokyo'da yağmurlu gecede pencere ve tabela ışıkları yerde okunuyor. Islak sokak `full` kademesinde +0,22 ms, Ultra'da +0,33 ms. Ölçümler: `docs/archive/olcumler-plan4.md`.
- **Kuru hava ölçütü (0,1 ms) Tokyo'da tutmadı:** gece +0,46, öğle +0,17 ms; ölçülen öbür görüntüler +0,10 ms ve altında. Islak sokak kuru havada hiç çalışmıyor; fark nehir, cam ve duvar boyasından geliyor, en büyük pay nehrin.

---

### Faz 36: Gök, bulut ve hava

**Yapılacaklar:**
1. Öğle ve gece için altın saat kalitesinde iki yeni boyalı gök. Kodla üretilir (`src/render/swatches/` düzenine uyar).
2. İki derinlikte bulut katmanı; yüksek katlarda aralarından geçilir. Bulut gölgeleri (`cloudShade`) aynı desenle eşleşir.
3. Güneş ışınları: bina aralarında ve bulut kenarlarında, bugünkü `rays` hedefi üstünden.
4. Her şehrin kendi havası: İstanbul'da boğaz sisi, Londra'da alçak sis, Hong Kong'da nem, Dubai'de toz.
5. Fırtına ve şimşek geceyi saniyede üçten az çakmayla aydınlatır; Comfort açıkken yalnız yavaş parıltı.

**Bütçe:** ≤ 0,6 ms. Telefonda tek bulut katmanı; yeni gök dokuları ≤ 3 MB ve yalnız gereken saat yüklenir.

**Kabul:** Üç saatin gökleri yan yana konduğunda aynı elden çıkmış görünüyor. Saat değişiminde sıçrama yok.

**Risk:** Düşük–orta.

**Sonuç (2026-12-24):** Kodda.
- **Gök:** `src/render/clouds.js`. Fırça dokusu yüklenirken ekran kartında bir kez boyanır, indirilen dosya yoktur. Tek doku bütün saatlere yeter, rengi saat verir; bu yüzden saate göre ayrı doku yüklenmez. Altın saatin göğü olduğu gibi kaldı: açık havada altın saat ölçümleri Faz 35 ile aynı.
- **Bulutlar:** 7000 m'de ince tüy bulut, 1500 m'de alçak küme. Sokağa düşen gölge alçak kümeyle aynı işlevi (`cloudCover`) okur. Eski gölgede sürüklenme rüzgârla çarpıldığı için oyun uzadıkça gölgeler ileri geri kayıyordu; düzeltildi. 265 m'de geçen ince bulut parçaları yalnız masaüstü shader'ında var.
- **Güneş ışınları:** Bulut aralarından inen ışınlar plandaki `rays` hedefinde değil, gök shader'ında çizilir; bulutun yeri orada biliniyor. Bina aralarındaki ışınlar eskisi gibi `rays` üzerinden gelir.
- **Şehir havası:** `src/render/breath.js`, değerler `src/cities/looks.js` içinde: İstanbul, Londra, Hong Kong, Dubai ve Hollanda şehirleri. Yalnız öğle ve gece yönünde görünür. Yağmur her saatte uzağı grileştirir.
- **Kapalı hava:** Bulutlar öğlen arduvaz, akşam erik, gece alttan aydınlanan mor tonda; ölü gri kalktı.
- **Şimşek:** 0,2 saniye arayla iki çakma, ardından en az beş saniye ara. Motion comfort ya da sistemin azaltılmış hareket ayarı açıkken çizgi çıkmaz, yalnız yavaş bir parıltı gelir. İkisinin de testi var.
- **Telefon:** Tek bulut katmanı, 512² doku (mip'lerle yaklaşık 1,3 MB).
- **Saat geçişi:** Yirmi dört saat 7,5 dakikalık adımlarla gezildi; göğün en büyük değişimi adım başına 255 üzerinden 9, sıçrama yok.
- **Bütçe bir yerde aşıldı:** Oyundaki görüntülerde fark en çok +0,36 ms. Ekranın tamamı gök olduğunda açık öğlede +0,73–0,75, fırtınada +0,70 ms (sınır 0,6). O karenin toplamı 6,2 ms'de, yani şehir görünen karelerin altında kalıyor; bu yüzden bulut boyası daha fazla kısılmadı.

---

### Faz 37: Karakter ışığı ve kamera önü

**Yapılacaklar:**
1. **Ayrışma:** oyuncunun çevresindeki arka plan parlaklığı ışıma zincirinin küçük seviyesinden okunur. Zemin koyuysa kenar ışığı artar, açıksa mürekkep konturu kalınlaşır. Değişim yumuşak ve yavaştır.
2. **Yakın lamba rengi** karaktere yansır; neon altından geçerken ceket renk alır.
3. **Temas:** duvarda el ve ayak altına küçük gölge, inişte zeminde yumuşak koyulaşma.
4. **Malzeme:** kumaş, deri ve saç için ayrı parlaklık; sekiz kahramanda aynı kalite. `scripts/portraits.mjs` ile sekiz portre yan yana kontrol edilir.
5. **Kamera önü:** kamera ile oyuncu arasındaki yaprak, direk ve tabela nokta desenli olarak seyrelir. Çarpışma ve fizik değişmez.

**Bütçe:** ≤ 0,3 ms.

**Kabul:** Bütün gece karelerinde oyuncu silüeti ile çevresi arasındaki parlaklık farkı ölçülüp raporlanır ve Faz 29 değerinin en az iki katıdır. Ağaca yakın duvarda oyuncu tamamen görünür.

**Risk:** Düşük–orta.

**Sonuç (2026-12-24):** Kodda; kabul ölçütü ortalamada tutuyor, her karede tutmuyor.
- **Ayrışma:** `src/render/apart.js`. Işıma zinciri yerine oyuncunun çevresindeki beş metrelik kare 8×8'lik küçük bir haritaya okunur; harita sokağı yavaş izler. Koyu zeminde iki mürekkepli kenar ışığı ve hafif aydınlanma, açık zeminde kalın mürekkep. Kalem basıncı oyuncuya bağlıdır, ekranda kaymaz.
- **Ölçüm:** Gece farkı ortalama 23,2 → 55,5 (2,4 kat), kaybolan çizgi payı %26 → %5,5. 76 gece karesinin 56'sı iki katı geçiyor; sokak ve yakın kameralarda ancak yarısı. Chicago'nun iki, Sunset City'nin bir karesi Faz 29'un altında kaldı. Zirvede altın ve öğle biraz geriledi.
- **Yakın lamba:** Vitrin ve sokak lambaları oyuncuya kendi yerlerinden vurur (`ctx.lamp`); tabela rengi ceketin o yana bakan tarafına düşer.
- **Temas:** El ve ayak gölgesi zaten vardı (`touch.js`). İnişte zeminde yumuşak koyulaşma eklendi; koyu asfaltta neredeyse seçilmez, açık kaldırımda belirgindir.
- **Malzeme:** Deri, saten, kot, triko, saç ve ten ayrı parlar. Sekiz portre yan yana bakıldı; `art/people` içindeki portreler Faz 40'ta yenilendi.
- **Kamera önü:** `src/render/part.js`. Yaprak, direk, tabela, tente ve cephe demirleri oyuncunun önünde noktalara dağılır. Duvar, zemin ve kalabalık seyrelmez. Tokyo'da direk, Amsterdam'da ağaç tacı içinde oyuncu tamamen görünüyor.
- **Bütçe:** Fark −0,27 ile +0,28 ms arasında. Manhattan öğlede bir ölçüm +0,76 verdi, uzun tekrarı −0,08.

---

### Faz 38: Hareket efektleri ve sapan ipi

**Yapılacaklar:**
1. **İp:** gerilince incelen, gevşeyince kıvrılan boya darbesi; tutunma noktasında küçük mürekkep sıçraması.
2. **Sapanın iki ipi** (Plan 3'ten ertelenen) çizilir. Gerilme miktarı iplerin kalınlığından okunur.
3. **Hız:** kenar çizgileri şehir imzasının malzemesini kullanır (ebruda akış, risoda nokta, ağaç baskıda oyma izi). Ekranın ortası temiz kalır.
4. **İniş, sıçrama, duvar koşusu:** toz, mürekkep halkası ve kısa ayak izi.
5. **Kombo vurguları** oyunun kendi grafik işaretleridir; mevcut ses yazıları ve `flourishes` sistemi genişletilir.

**Bütçe:** ≤ 0,4 ms. Motion comfort açıkken 3 ve 5 kapanır.

**Kabul:** Efektler rota kürelerini ve ip yönünü örtmüyor. `replay.mjs` konumları bit bit aynı.

**Risk:** Düşük. Yalnız `motor.action` okunur, yazılmaz.

**Sonuç (2026-12-24):**
- **İp:** `src/game/fiber.js`. Kalınlık gerilmeden okunur: yeni atılmış gevşek ip iki kattan kalın, tam gerildiğinde eskisinden %10 ince. Yük binmeyen ip el ile tutunma noktası arasında kıvrılır. Tutunma noktasında ipin renginden ve mürekkepten 11 damlalık bir sıçrama kurur (`fiber/marks.js`).
- **Sapan:** `src/game/fiber/sling.js`. Her elden bir ip, öndeki duvarlara, yoksa sokağın iki yanına, o da yoksa çatının önüne tutunur. Boya gibi kalın ve sarkık başlar, atışa hazır olunca ince, düz ve parlaktır. Tutunma noktası yalnız çizim içindir; fırlatma motorun kendi kuralıyla sürer.
- **Hız:** Son geçişin vurguları `src/render/accent.frag` dosyasına ayrıldı. Sekiz imzanın sekizi de kendi çizgisini çizer: ebruda taranmış üç renk, sulu boyada kenarı koyu ıslak fırça, selde sert ışık üçgeni, noirda kâğıt kenarlı mürekkep, ağaç baskıda oyma, Dubai'de üç altın cetvel, risoda kayık iki renk nokta, Delft'te kuruyan kobalt. İmzası olmayan şehirler ve Classic stil eski çizgiyi kullanır.
- **Ayaklar:** `src/player/scuff.js`. İnişte ve sıçramada mürekkep halkası ve noktaya dağılan toz, duvar koşusunda taban izi. Tek çizim çağrısı, 72 dörtgen. Islak zeminde toz azalır.
- **Kombo:** Zincir çarpanı her yükseldiğinde oyuncunun çevresinde çarpan kadar kısa darbe çıkar; 3, 5, 7 ve 10'da bir ses yazısı.
- **Trafik:** Faz 32'den kalan ışık çizgileri `src/world/street/light.js` içinde. 40 metreden uzaktaki araçların lambaları yol boyunca kısa çizgi bırakır; fren yapan araçta çizgi kısalır.
- **Kabul:** Manhattan, İstanbul ve Dubai'de 93'er saniyelik aynı giriş bandı eski ve yeni sürümde oynatıldı; 1.393 örneğin hepsinde konum, hız ve hareket kipi bit bit aynı. Vurgular oyuncu ve rota maskesinin üzerine çizilmez.
- **Bütçe:** Durağan sahnede fark −0,07 ile +0,05 ms. Bütün vurgular aynı anda açıkken toplam +0,31 ms, bunun yeni kısmı +0,03 ms.
- **Motion comfort:** Hız çizgileri ve kombo işaretleri kapanır; ip, toz ve izler kalır.

---

### Faz 39: Boya filtresi ve fotoğraf kalitesi (deneme)

**Neden:** Anizotropik Kuwahara şehri gerçekten fırçayla boyanmış gösterebilir, ama ince ayrıntıyı ve okunurluğu bozabilir. Bu yüzden önce deneme yapılır.

**Yapılacaklar:**
1. Yarı çözünürlükte sekiz dilimli deneme sürümü. Oyuncu, ip, rota ve arayüz maskeyle dışarıda kalır.
2. Dört şehir, üç saat; açık ve kapalı kareler Kutluhan'a yan yana gösterilir.
3. **Kapı:** beğenilmezse ya da süre 2,5 ms'yi geçerse `press` kademesine girmez; yalnız fotoğraf modunda kalır ya da silinir.
4. Fotoğraf modunda çözünürlük 2 katına çıkar ve bütün efektler en yüksek kalitede tek kare çizilir.

**Risk:** Orta. Fazın sonucu "hayır" olabilir; bu bir başarısızlık değildir.

**Sonuç (2026-12-24):** Filtre yazıldı ve kapıdan geçemedi. 1920×1080'de üç şehirde kareye 3,1–3,3 ms ekliyor; sınır 2,5 ms idi. Görüntü de aynı yönü gösteriyor: sokakta ağaçlar ve arabalar güzel boyanıyor, ama tepeden bakışta pencereler ve uzak mahalleler eriyor, tabelalar okunmuyor. Bu yüzden oyunda hiçbir kademeye girmedi.

- **Fotoğrafta seçmeli kaldı.** Ayarlarda "Fotoğraf dokusu" var: Baskı (varsayılan) ya da Boya. Boya seçiliyken şehir fırça darbeleriyle, oyuncu ve ip olduğu gibi kaydedilir.
- **Fotoğraf iki kat büyük.** G tuşu kareyi her kenarda iki katına kadar, en yüksek kalitede yeniden çizer; 1600×900 pencereden 3200×1800 resim çıkıyor. Üst sınır masaüstünde 4K kadar piksel, telefonda 3,2 milyon piksel. Oyun ilk fotoğrafta yaklaşık 0,4 saniye durur, süre ve kalite ayarı bundan etkilenmez.
- Oyun karesi değişmedi: maliyet farkı −0,06 ile +0,02 ms, dört şehirde en büyük kare farkı %0,09.
- Kutluhan'ın bakması için dört şehir ve üç saatin yan yana kareleri `out/looks/faz39-boya/` içinde (repo dışında). Boya hiç beğenilmezse `brush.js` ve ayarı silmek yeterli.

---

### Faz 40: Plan 3 eksikleri, cihaz turu, yayın

**Yapılacaklar:**
1. Dokunmatikte sapan için ayrı tuş.
2. Topluluk parkurlarının 2.7 skor sekmesine ayrılması (`worker/community.js`).
3. Kurtarma görevindeki kişinin `cheer.js` tepkilerini kullanması.
4. Gerçek cihaz turu (`docs/CIHAZ-TURU.md`), Kutluhan yapar: telefon, düşük güçlü dizüstü, 120 Hz ekran.
5. README görselleri ve başlık sayfası yeni görüntülerle yenilenir.
6. Bütün şehirler için son `looks` ve GPU ölçümü; `DEVELOPMENT.md` güncellenir.

**Kutluhan'ın onayını bekleyen Plan 3 işleri:** şehir imzalarının görünümü, süzülme ve sapanın hissi, 13 sokak sesinin dinlenmesi.

**Kabul:** Plan 3'teki bitiş listesinin tamamı; 13 şehirde konsol hatası yok; telefonda ≥ 30 FPS.

**Sonuç (2026-12-24):** 1, 2, 3, 5 ve 6 bitti. 4. madde (gerçek cihaz turu) Kutluhan'da.
- **Sapan tuşu:** Ayaklar yere basınca sallanma tuşunun sol üstünde çıkar, havada kaybolur. Basılı tutmak gerer, sürüklemek yönü çevirir, bırakmak fırlatır. Dört telefon boyunda bakıldı; dokunmatik tarayıcı testi tuşu da dener.
- **Topluluk parkurları:** Parkuru yapanın süresi ve listedeki en iyi süre artık kendi fiziğinin sekmesinde (Klasik ya da 2.7). Aynı oyuncu iki sekmede de koşarsa parkuru bitiren bir kişi sayılır. Yolda bir hata düzeldi: yalnız 2.7'de bitirenler, sunucu her yeniden başladığında bitiren sayısından düşüyordu.
- **Kurtarma:** Bekleyen kişiler artık kaldırımdaki gerçek insan modelleri. Uzaktan el sallar, yaklaşınca oyuncuya döner, kurtulunca alkışlar ve solarak çıkar (`src/world/sidewalk/stranded.js`).
- **Görseller:** README'nin altı görüntüsü `scripts/media.mjs` ile yeniden çekildi. Başlık sayfasındaki sekiz portre ve dönen şeritler yeni malzemeyle yenilendi.
- **Konsol:** 13 şehir, masaüstü ve telefon taklidi: hata yok. Her sayfada çıkan tek uyarı (`Permissions-Policy` içindeki tanınmayan `pointer-lock`) kaldırıldı.
- **Hız:** Geliştirme bilgisayarında 13 şehirde 59,8–60 FPS; kare maliyeti Faz 39 ile aynı (fark en çok 0,08 ms). Telefondaki 30 FPS koşulu gerçek cihazda ölçülmedi; cihaz turunu bekliyor.

### Kapanış düzeltmeleri (2026-12-24)

- **Lamba ışıkları direğin altında:** Yüklü semtlerdeki lambaların yeri küçük bir haritaya yazılıyor (`src/island/look/lampmap.js`); yol, yukarıdan bakıldığında ışığını oradan alıyor. Yüklü olmayan uzak yollar eski ızgarayı kullanmaya devam ediyor. Bellek yaklaşık 2,7 MB, telefonda 0,7 MB.
- **Gölge sıçraması:** Gölge yönü artık yarım derecelik adımlarla dönüyor. İstanbul'da öğleden sonra akarken bir anda değişen alan %24'ten trafiğin kendi oynaması olan %12 düzeyine indi.
- **Yarış testi:** `test/race.mjs` yeni şehirlere, kişilere ve skor tablolarına uyarlandı; yedi bölümün hepsi geçiyor. `--gpu` ile dakikalar yerine saniyeler sürüyor.
- **Çok küçük ekran:** 393×206 çerçevede skor tablosundaki Change düğmesi kartın altında kesiliyordu; düzeldi.
- **Gamepad yazısı:** Kol bağlanınca çıkan yazıdaki ve README tablosundaki marka adı kaldırıldı.
- **Gece dış çizgisi:** Işıklı sokakta açık çizgi artık sönmüyor; dışına ince bir mürekkep çizgisi eklendi (`src/render/apart.js`). İki kat hedefini tutan şehir sayısı sokakta 6'dan 9'a, yakın kamerada 6'dan 11'e çıktı (13 şehir).
- **Açık kalan:** Sokakta Manhattan, Sunset City, Amsterdam ve Chicago, yakın kamerada Sunset City ve Chicago iki katın altında. Chicago'nun yolu gece de çok parlak; sokak karesi 0,84'ten 0,68'e indi.

---

## 8. Bilerek yapılmayanlar

- WebGPU/TSL geçişi, gerçekçi PBR, TAA, ışın izleme.
- Hazır 3B model ya da doku paketi.
- Film karakteri, film sahnesi ya da gerçek marka.
- Fizik değişikliği.
- Sürekli açık alan derinliği ve ağır hareket bulanıklığı: hızlı oyunda okunurluğu ve rahatlığı bozar. Alan derinliği yalnız fotoğraf modunda kullanılır.

## 9. Kutluhan'ın kararı gereken noktalar

| Soru | Öneri |
| :--- | :--- |
| Yön A (mevcut motoru derinleştirmek) uygun mu? | Evet |
| Nereye kadar gidilsin? | Önce Paket A (29–32), sonra yeniden bakmak |
| Gece ne kadar parlak olsun? | Koyu lacivert zemin, bol kehribar pencere; gündüz gibi aydınlık değil |

## 10. Kaynakça ve yöntem notları

- Teknik kaynaklar 4. bölümde, kullanıldıkları yerde bağlantılıdır. Ek okuma: stilize çizimde kareler arası tutarlılık ([EG derlemesi](https://diglib.eg.org/bitstreams/309081b8-5f6e-4fb0-b903-2d80a5421fac/download)).
- Kaynaklardaki ms değerleri başka donanımlara aittir. Bu projedeki maliyet yalnız kendi ölçümümüzle bilinir.
- Kuwahara'nın WebGL2 maliyeti için sayı bulunamadı; Faz 39'daki kapı bu yüzden var.
- 2.2'deki sayılar tek karelerden geliyor. Karşılaştırma için yeterlidir, bütün şehri temsil etmez.
