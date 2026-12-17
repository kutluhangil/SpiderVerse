# SpiderVerse Geliştirme Planı 2: Görüntü, Hava ve Ana Sayfa

Tarih: 2026-12-17. İlk planın (Faz 0–6) devamıdır ve commit `main` üzerindedir. Faz 7 (ev sunucusunda yayın) bu planın en sonuna kaydı; ancak Kutluhan onay verince başlar.

Bu belgede her faz için şu bilgiler yer alır: neyin neden yapılacağı, hangi dosyalara dokunulacağı ve fazın ne zaman bitmiş sayılacağı. Fazlar sırayla uygulanır. Her fazın sonunda testler (`npm run test:activity`) ve build geçer, değişiklik tarayıcıda capture yapısıyla (`?proof&live&map=X`, `window.study.draw`) aynı karelerden önce/sonra görüntü alınarak doğrulanır.

---

## 1. Araştırma bulguları

### 1.1 Arabalardaki ve yerdeki siyah halkalar

Bunlar oyunun "baskı" stilindeki ofset baskı noktalarıdır (halftone). Kodda `src/render/wash.frag` içindeki `halftone()` fonksiyonu üretir; yanlarındaki çizgi deseni (hatch) de aynı yerden gelir. Desen yüzeye sabitlenmiştir, kaymaması için tasarlanmıştır, ama üç neden yüzünden fare çevrilince yerinden oynuyor ve kalabalık görünüyor:

1. **Nokta boyutu kameraya uzaklığa göre sürekli değişiyor.** Kod `octave = log2(dist * tone.z)` hesabıyla ızgarayı her mesafe ikiye katlandığında yeniden ölçekliyor. Üçüncü şahıs kamerası fareyle karakterin etrafında döndüğünde her yüzeyin kameraya uzaklığı değişiyor. Bu yüzden noktalar büyüyüp küçülüyor, her ikinci nokta solup yeniden beliriyor. Göze "noktalar yer değiştiriyor" gibi geliyor.
2. **`tone.z` görüş açısına (FOV) bağlı.** `src/render/look.js` her karede `tone.z = 2·tan(fov/2) / 96` gönderiyor. Hızlanınca kamera açısı genişliyor (`camera.js` içindeki `surge`, ayrıca yeni View ayarı), bu da sahnedeki bütün noktaları aynı anda yeniden ölçekliyor.
3. **Arabalarda yüzeyin tamamı "kıvrım" sayılıyor.** Nokta, yalnız formun döndüğü yerlere basılmak için `fwidth(N)` ile eğrilik ölçüyor. Araç modellerinde normaller piksel piksel değiştiği için aracın neredeyse tamamı kıvrım sayılıyor ve gölgede kalan her araç baştan sona noktayla kaplanıyor. Yerdeki kırmızı noktalar ise sokak lambası ışık havuzunun kenarından (`poolRim`) geliyor.

### 1.2 Bazı zeminlerdeki titreme

En olası üç kaynak:

- **Üst üste binen zemin katmanları.** Asfalt `STREET` yüksekliğinde, park çimi `STREET + 0.06`, bordür taşı `STREET + 0.11` yüksekliğinde çiziliyor (`src/island/build.js`). OSM verisinde iki park ya da park ile meydan aynı alanı kapladığında iki yüzey tam aynı yükseklikte kalıyor ve derinlik testinde kare kare yer değiştiriyor (z-fighting).
- **Ters derinlik tamponunun açık olmadığı tarayıcılar.** Motor `reversedDepthBuffer: true` istiyor; destekleniyorsa uzak mesafede bile hassasiyet yeterli. Desteklenmeyen tarayıcıda (bazı Safari ve mobil sürümleri) yakın düzlem 0,097 m ve uzak düzlem 7800 m olduğu için 300 m ötede 6 cm'lik katman farkı ayırt edilemiyor ve titreme başlıyor. Bunu kullanıcının tarayıcısında `study` çıktısındaki `reversed` alanıyla doğrulayacağız.
- **Örnekleme titremesi (shimmer).** Uzak çizgiler, yol boyası ve fırça dokusu tek örnekle çizildiğinde, kamera hareket ederken pikseller arasında atlıyor. Bu bir z-fighting değildir, ama göze aynı şekilde "titreme" olarak görünür.

### 1.3 Çizim mesafesi

Değerler `src/island/index.js` içinde sabit:

| Sabit | Yüksek | Düşük | Anlamı |
|---|---|---|---|
| `REACH` | 760 m | 460 m | Karoların tam geldiği yarıçap |
| `MID` | 400 m | 300 m | Cephe süslemelerinin göründüğü mesafe |
| `FINE` | 200 m | 200 m | Pencere ayrıntısı ve dükkân içleri |
| `FAR_FULL` | 2400 m | 1300 m | Bu mesafeden sonra binalar düz kutu olur |
| Ağaç (`dress/kit.js`) | 460 m | 260 m | Sokak ağaçlarının çizildiği mesafe |
| Kamera `far` | 7800 m | | Görüş sonu |

Ekran görüntüsündeki yüksek bakışta 760 m'den sonrası kutu ve sise dönüyor. Pus (`src/render/aerial.js`, `mist`) da bunu erkenden yutuyor.

### 1.4 Ağaçlar

Dünya şehirlerinde sokak ağaçları `src/island/dress/trees.js` ile dikiliyor. Dikim olasılıkları Manhattan semtlerine göre ayarlanmış (`planted` tablosu). Diğer şehirlerin semtleri bu tabloda olmadığı için hep varsayılan değer kullanılıyor: yan sokakta %50, caddede %30. Bunun üstüne her blok cephesi kendi rastgele katsayısıyla seyreliyor ve ağaçlar yalnız 460 m'ye kadar çiziliyor. Sonuç olarak Paris bulvarları ya da Amsterdam kanalları gibi ağacın şehrin kimliği olduğu yerler bile seyrek görünüyor. Ağaç rengi şehre göre ayarlı (`TREE_HUES`), ama yoğunluk ayarlı değil.

### 1.5 Gün ve hava

- Oyunda gün döngüsü yok. Her şehir gün batımına göre boyanmış. Gece yalnız bir anahtar (`N`) ve geçişi `src/game/play.js` yönetiyor (`twilight` → `u.dusk`, `u.night`).
- Gölgeler, güneşe göre sabit kutularda önceden pişiriliyor: şehir, çekirdek, çatı ve karakter haritaları (`src/render/shadows.js`, `inPortions`). Güneş hareket ederse büyük şehir haritasının yeniden pişirilmesi gerekiyor. Gün döngüsünün en büyük teknik riski budur.
- Yağmur hiç yok. Ama yol boyasının dokusunda su birikintisi derinliği zaten saklanıyor (`src/world/street/rain.js`, `runoff`) ve gölgelendirici bu değeri ıslak parlaklık için okuyor (`wash.frag`, `slick`, `dash.a`). Islak zemin için hazır bir temel var.
- Karakterde suya girme durumu var (`action.wetTouch`, `immersion`), ancak bu yalnız yüzme içindir. Yağmurda ıslanma yok.

### 1.6 Referans: Marvel's Spider-Man serisi

İlk oyun hikâye bitince gündüz, gün batımı ve gece arasında seçim sunuyor; gece seçildiğinde yağmur da başlıyor. Miles Morales bunlara kapalı havayı ve kar seçeneklerini ekliyor. Spider-Man 2 ise gün doğumu, sabah, akşam alacası ve kapalı hava seçeneklerini getiriyor. Bizim hedefimiz bunların hepsini kapsayan bir sistem: canlı bir döngü ve isteyene sabit saat seçimi.

### 1.7 Web'de "RTX tarzı" neler yapılabilir

Tarayıcıda donanım ışın izleme yok, ama aynı etkiyi ekran uzayı teknikleriyle taklit edebiliyoruz:

- **Ortam gölgelemesi (SSAO/GTAO):** Köşelere ve bina diplerine yumuşak gölge verir. Yarım çözünürlükte çalıştırılırsa ucuzdur.
- **Islak zemin yansıması:** Ekran uzayı yansıma (SSR) ya da düz zemin için daha ucuz olan ekran uzayı düzlem yansıması (SSPR). Ekranda olmayan bir şey yansıyamaz; bu yüzden sokak lambası ve tabela ışıkları için ayrıca dikey ışık çizgileri ekleyeceğiz.
- **Hacimsel sis ve ışık huzmeleri:** Motorda ışık huzmesi zaten var (`shaftDivisor`); buna sis yoğunluğu bağlanacak.
- **Zamansal örnekleme (TAA):** Titremeyi ve tırtıklı kenarları yumuşatır.
- **Göz uyumu (otomatik pozlama):** Tünelden aydınlığa çıkınca gözün alışması gibi.
- **Bulut gölgeleri:** Şehrin üstünden kayan bulut gölgeleri.
- **Şimşek ışığı:** Bütün sahnenin bir an aydınlanması.

Gerçek ışın izleme ve yol izleme, WebGPU ile ve ancak küçük sahnelerde mümkün. Three.js 0.180'deki WebGPURenderer'a geçiş ise motorun yüzden fazla özel gölgelendiricisinin yeniden yazılması demek. Bu yüzden bu planın dışında tutuldu.

---

## 2. Fazlar

Sıralamanın mantığı şöyle: önce gözle görülen hatalar düzeltilir, sonra çizim mesafesi ve ağaçlar gelir. Ardından gün ve hava sistemi, onun üstüne yağmur ve ses kurulur. Grafik efektleri, gün ve hava sistemi hazır olunca anlam kazandığı için ondan sonra gelir. Ana sayfa, oyun içi bütün seçenekler hazır olduktan sonra yapılır. Performans ve güvenlik en sona, yayından önceye kalır.

### Faz 8: Nokta kayması ve zemin titremesi

**Halftone düzeltmesi (`src/render/wash.frag`, `src/render/look.js`)**
- Nokta ölçeği FOV'dan ayrılacak. `tone.z` sabit bir referans görüş açısıyla hesaplanacak, böylece hızlanma ve View ayarı noktaları yeniden ölçeklemeyecek.
- Oktav geçişi yumuşatılacak. Nokta boyutu mesafeyle sürekli değişmek yerine geniş basamaklarla değişecek. İki oktav arasındaki geçiş, pikselin ekrandaki gerçek izine göre (`fwidth(page)`) yapılacak; kameranın toplam uzaklığına göre değil. Böylece kamera dönerken aynı yüzeyin noktaları yerinde kalacak.
- Araçlar ve küçük nesneler noktadan muaf tutulacak. Malzeme türüne bir "baskı yok" işareti eklenecek: araçlar, insanlar ve sokak eşyası. Bunlar gölge tonunu yalnız renk grubuyla (`grade`) alacak.
- Lamba havuzu kenarındaki nokta inceltilecek ve yoğunluğu yarıya inecek.
- Menüye "Comic dots" ayarı eklenecek: Full / Soft / Off.

**Titreme düzeltmesi**
- Zemin katmanları için tek bir sıra tablosu yazılacak: asfalt, kaldırım, park, meydan, su kenarı. Her katmana `src/render/offset.js` ile derinlik payı verilecek; elle yazılmış 0,06 ve 0,11 gibi yükseklik farkları kaldırılacak.
- Worker'da (`src/island/build.js`, `polygon.js`) aynı türden üst üste binen alanlar birleştirilecek. Farklı türler çakışırsa öncelikli olan kalacak.
- `reversedDepthBuffer` desteklenmediğinde yakın düzlem dinamik yapılacak: karakter havadayken 0,3 m, yerdeyken 0,097 m. Ayrıca kullanıcının tarayıcısında desteğin olup olmadığı ölçülecek.
- Yol boyası ve fırça dokusu için mipmap ve anizotropik filtre kontrol edilecek.

**Bitti sayılır:** Aynı noktadan fareyle 360° dönen 12 karelik bir kayıtta nokta deseni yüzeyde yerinde kalır. Araçlarda nokta yoktur. Titreme bildirilen zeminlerde (yerleri capture ile bulunacak) 60 karelik kayıtta titreme yoktur. Yeni test: zemin katman sıralaması ve alan birleştirme birim testleri.

### Faz 9: Çizim mesafesi ve ağaçlar

**Çizim mesafesi**
- Menüye "View distance" ayarı eklenecek: Standard / Far / Max. Varsayılan donanıma göre seçilecek.

| | Standard (bugünkü) | Far | Max |
|---|---|---|---|
| `REACH` | 760 | 1100 | 1500 |
| `MID` | 400 | 550 | 700 |
| `FAR_FULL` | 2400 | 3400 | 4500 |
| Ağaç | 460 | 750 | 1000 |
| Kamera `far` | 7800 | 9000 | 12000 |

- Uzak binalar (`src/island/farCity.js`, `farLook.js`) düz kutu yerine çatı rengi, cephe bantları ve gece pencere ışığı taşıyacak. Bu ucuz bir ayrıntı düzeyi olacak.
- Pus yeniden ayarlanacak. Bugün 760 m'de başlayan pus, seçilen mesafenin %70'inden sonra başlayacak. Ama derinlik hissini veren katmanlı hava (`layers`) korunacak.
- Hızlı uçuşta karoların yetişmesi için `LOOKAHEAD` ve `SEND_BYTES` çizim mesafesiyle birlikte ölçeklenecek. Kare süresi bütçeyi aşarsa kalite yöneticisi (`src/quality.js`) mesafeyi bir basamak düşürecek.

**Ağaçlar**
- `src/island/theme.js` içine şehir başına bir ağaç profili (`CITY_TREES`) eklenecek. Profil şunları tanımlayacak: yan sokak ve cadde dikim olasılığı, ağaç aralığı, tür ağırlıkları ve park doluluğu. Ağaçlar şehrin gerçek karakterine göre artacak:
  - **Paris:** Bulvarlarda iki sıra çınar, aralık 7–8 m, cadde olasılığı %90.
  - **Amsterdam (Netherlands):** Her kanal kıyısında sıra ağaç; su kenarı yürüyüşleri de dikilecek.
  - **London:** Yan sokaklarda yoğun; meydanlarda (squares) koru.
  - **Berlin (Germany):** Ihlamur sıraları, yüksek yoğunluk.
  - **İstanbul:** Orta yoğunluk; sahil yolunda sıra ağaç; yamaçlarda erguvan ve servi.
  - **Tokyo, Hong Kong:** Düşük ama düzenli (zelkova, banyan); ana caddeler sıra ağaçlı.
  - **Dubai:** Ana caddelerde hurma sırası; yan sokaklar boş.
  - **Chicago:** Orta yoğunluk.
  - **Manhattan:** Mevcut el ayarı korunacak.
- Parklarda ağaç doluluğu (`src/island/park/plant.js`) şehir profiline bağlanacak.
- Ağaç bütçesi artacak: yakın halkadaki koru 900'den 1500 ağaca çıkacak (yalnız yüksek kalite). 750 m'den uzak ağaçlar ucuz kartlarla (impostor) 2 km'ye kadar çizilecek; böylece uzaktan bakınca şehir yeşil görünecek.
- Ağaçlar kaldırım, bina girişi, köprü ve meydan kurallarına uymaya devam edecek (`footprints.clear`, `inPlaza`, `corner`).

**Bitti sayılır:** Paris, Netherlands ve London'da aynı kareden ağaç sayısı en az iki katına çıkar. Max ayarında yüksek bakışta 1,5 km'ye kadar ayrıntılı bina görünür. Yüksek kalitede ortalama kare süresi 16,7 ms'yi aşmaz. Yeni test: şehir profilinden dikim sayısı ve aralık, ve bina önüne ağaç dikilmemesi.

### Faz 10: Gün döngüsü ve sis

**Zaman modeli (`src/render/sky.js`, `src/game/play.js`, yeni `src/world/time.js`)**
- Oyunda 0–24 arası bir saat tutulacak. Varsayılan döngü 24 dakika sürecek (1 oyun saati = 1 dakika). Menüde şu seçenekler olacak: Cycle (döngü) ya da sabit Sunrise / Morning / Noon / Afternoon / Golden hour / Dusk / Night.
- Her saat dilimi için bir anahtar kare tanımlanacak:

| Saat | Ad | Güneş yüksekliği | Hava |
|---|---|---|---|
| 06:00 | Gün doğumu | 3° | Pembe sis, soğuk gölge |
| 09:00 | Sabah | 25° | Açık, hafif pus |
| 13:00 | Öğle | 60° | Sert gölge, az pus |
| 16:00 | İkindi | 35° | Sıcak ışık |
| 18:30 | Altın saat | 8° | Bugünkü görünüm |
| 19:30 | Alaca | −4° | Mor gök, pencereler yanar |
| 22:00 | Gece | −30° | Lambalar, neon, ay |

- Her anahtar karede şunlar tanımlanacak: güneş yönü ve rengi, gök renkleri, ton grupları (`grade`: gölge morunun ve güneş şeftalisinin şiddeti), pus rengi ve yoğunluğu, pencere ışıklarının oranı ve baskı ayarı. Bugünkü gün batımı görünümü "Altın saat" anahtar karesi olarak aynen korunacak. Şehirlerin kendi renk ayarı (`CITY_LOOKS`) her anahtar karenin üstüne uygulanacak.
- Pencereler, sokak lambaları ve neonlar alacada rastgele sırayla tek tek yanacak, sabaha karşı sönecek.
- Mevcut `N` tuşu Night ile Golden hour arasında geçiş yapmayı sürdürecek. Eski kayıtlar ve skor tablosu etkilenmeyecek; skor zamanı oyun saatinden bağımsızdır.

**Gölgeler**
- Güneş sürekli değil, basamaklı hareket edecek: her 2 oyun dakikasında küçük bir adım. Büyük şehir haritası ikinci bir tamponda birkaç kareye bölünerek (`inPortions`) pişirilecek ve eski haritadan yeniye yumuşak geçilecek. Yakın, çatı ve karakter haritaları zaten sık güncelleniyor.
- Öğlen güneşi tepedeyken gölge kutuları daralacak; bunun için `solar_skew` sınırları yeniden ayarlanacak.

**Sis**
- Hava durumuna bağlı dört sis seviyesi olacak: Clear, Haze, Mist (sabah sisi, yere yakın ve yükseklikle azalan), Fog (yoğun, binaların üst katları kaybolur).
- `src/render/aerial.js` içindeki "sokaklara çöken pus" (`mist`) yükseklik sisi olarak genişletilecek. Işık huzmeleri sis yoğunluğuyla güçlenecek.

**Bitti sayılır:** 13 şehrin her birinde 7 anahtar karenin görüntüsü alınır ve gözden geçirilir. Döngüde kare süresinde 4 ms'yi aşan sıçrama olmaz. Gölge geçişlerinde ani atlama görünmez. Yeni test: saatten anahtar kare ara değerleri, güneş yolu ve pencere yanma sırası.

### Faz 11: Yağmur, ıslaklık ve fırtına

**Hava durumu makinesi (yeni `src/world/weather.js`)**
- Durumlar: Clear → Overcast → Rain → Storm, ayrıca Fog. Geçişler yumuşak olacak (30–90 saniye). Menüde iki seçenek olacak: Weather Auto (şehre ve saate göre rastgele) ya da sabit durum. Örneğin Londra'da yağmur olasılığı daha yüksek, Dubai'de neredeyse sıfır olacak.
- Tek bir `wet` değeri (0–1) bütün sisteme dağılacak. Bu değer yağmur başlayınca birkaç saniyede yükselecek, dinince yavaşça düşecek; zemin bir süre ıslak kalacak.

**Yağmur görüntüsü (yeni `src/render/rain.js`)**
- Kameranın etrafında GPU örnekli yağmur çizgileri olacak: tek bir draw call ve rüzgâra göre eğim. Stil çizgi roman mürekkep çizgisi olacak (ince, hafif yarı saydam, uca doğru incelen). Hızlı uçuşta çizgiler hız yönünde uzayacak.
- Çatı altına, köprü altına ve tünele yağmur yağmayacak. Bunun için çatı gölge haritası (`solar_roofs`) yukarıdan bakan bir örtü haritası olarak kullanılacak; böylece ek bir pişirme gerekmeyecek.
- Zeminde damla sıçramaları ve birikintilerde halka dalgalar olacak.
- Şimşek: gök bir an aydınlanacak ve sahne pozlaması kısa bir flaşla yükselecek. Çizgi roman tarzı bir "KRAKA-BOOM" yazısı, mevcut `src/render/words.js` ile ve seyrek olarak çıkacak. Comfort ayarı açıksa flaş yumuşatılacak.

**Islak yüzeyler (`src/render/wash.frag`)**
- `wet` değerine göre zemin koyulaşacak ve parlaklığı artacak. Yol dokusundaki mevcut birikinti haritası (`runoff`) ayna gibi parlayacak.
- Birikintilerde yansıma olacak: düz zemin için ekran uzayı düzlem yansıması (SSPR, yarım çözünürlük). Ekranda olmayan ışıklar için lamba, tabela ve neonların altına dikey ışık çizgileri eklenecek; ünlü "ıslak sokak" görüntüsü buradan gelir.
- Cephelerde yukarıdan aşağı akan su izleri ve koyulaşma olacak; camlarda damla izleri olacak.

**Karakterin ıslanması (`src/player/*`)**
- Kostüm malzemesi `wet` değeriyle koyulaşacak ve parlaklığı artacak. Bu değer kişiye özeldir: karakter çatı altına girince yavaşça kuruyacak.
- Kollardan ve bacaklardan damlalar düşecek. Ağ sallanırken ve inerken su sıçrayacak; ağın kendisi de ıslak parlayacak.
- Kameraya isteğe bağlı, hafif damla izleri gelecek (Comfort açıkken kapalı).

**Bitti sayılır:** Manhattan, London ve Tokyo'da yağmur ve fırtına kayıtları alınır. Çatı ve köprü altında yağmur yoktur. Islak zeminde lamba yansımaları görünür. Karakter yağmurda ıslanır ve altta kurur. Yağmur yüksek kalitede kare süresine en fazla 2 ms ekler. Yeni test: hava durumu geçişleri, `wet` değerinin yükselip düşmesi ve şehir başına olasılıklar.

### Faz 12: Hava sesleri

- **Yağmur yatağı:** Web Audio ile üretilecek, dosya gerektirmeyecek; şehir seslerindeki (`src/sound/accents.js`) yaklaşımla aynı. Üç katman olacak: uzak uğultu, orta şıpırtı ve yakın damlalar. Şiddet `wet` ve yağmur yoğunluğuna bağlı olacak.
- **Yere göre ses:** Çatıdayken metal ve beton üstüne damla tıkırtısı, köprü altında boğuk ses, sokakta oluk şırıltısı.
- **Gök gürültüsü:** İki katman olacak: üretilmiş düşük frekanslı bir gümbürtü ve CC0 lisanslı gerçek bir kayıt. Aday kayıt OpenGameArt'taki "Rain + Long Thunder" (CC0, atıf gerektirmez; 876 KB OGG). Lisans, dosya indirilmeden önce sayfasında yeniden kontrol edilecek ve `assets/sound/` altına kaydedilecek. Şimşekten sonra mesafeye göre gecikme olacak (ses hızı 343 m/s).
- **Rüzgâr:** Fırtınada rüzgâr uğultusu olacak; hızlı uçuşta zaten var olan rüzgâr sesiyle birleşecek.
- **Müzik:** Gök gürlerken müzik kısa süre kısılacak (ducking). Yağmurda müzik katmanları biraz daha sakin karışacak.

**Bitti sayılır:** Ses açıkken yağmur ve fırtına 60 saniye boyunca hatasız çalar. OfflineAudioContext testinde bütün sesler sıfırdan farklı tepe verir. Ses kapalıyken hiç ses düğümü oluşturulmaz. Yeni test: şiddete göre katman kazançları ve gecikme hesabı.

### Faz 13: Grafik yükseltmesi ("RTX tarzı")

Aşağıdakilerin hepsi kalite yöneticisine (`src/quality.js`) bağlanacak. Yeni bir "Ultra" seviyesi eklenecek; Ultra yalnız güçlü cihazlarda açılacak.

- **GTAO ortam gölgelemesi:** Yarım çözünürlükte, derinlik tamponundan hesaplanacak. Bina dipleri, sokak köşeleri ve balkon altları koyulaşacak. Baskı stiliyle çatışmaması için gölge tonuna, mor renk grubuna karışacak.
- **TAA ya da hafif zamansal örnekleme:** Çizgi ve doku titremesini kesecek. Mürekkep çizgileri bulanıklaşmasın diye çizgi geçişinden önce uygulanacak.
- **Göz uyumu:** Ortalama parlaklığa göre pozlama yavaşça ayarlanacak. Gün döngüsünde öğlen ile gece arasındaki fark bununla dengelenecek.
- **Bulut gölgeleri:** Şehrin üstünden kayan yumuşak bulut gölgeleri. Kapalı havada artacak.
- **Gök:** Katmanlı bulutlar gelecek (saate ve hava durumuna göre renklenen, yavaş kayan iki 2B katman). Gece ay ve yıldızlar olacak.
- **Işık huzmeleri:** Mevcut huzme geçişi sis ve gün doğumuyla güçlenecek.
- **Neon ve lamba parlaması:** Mevcut `glow` ıslak havada yansımayla birlikte çalışacak.
- **Karakter için temas gölgesi:** Ayak altında ve duvar koşusunda ekran uzayı kısa gölge.

**Bitti sayılır:** Ultra açıkken her efektin açık ve kapalı görüntüsü yan yana alınır. Yüksek kalitede ortalama kare süresi 16,7 ms içinde kalır. Kalite otomatikken zayıf cihazda efektler sırayla kapanır.

### Faz 14: Ana sayfa (başlık ekranı)

Ayrı bir site yerine oyunun kendi açılış sayfası olacak. Öneri: aynı `index.html` içinde bir başlık ekranı. Bunun iki avantajı var: oyuncu menüdeyken şehir arka planda yüklenmeye devam eder, ve `?map=` gibi paylaşım linkleri bozulmaz.

- **Tasarım:** Oyunun mevcut çizgi roman dili kullanılacak: krem kâğıt, mürekkep, kırmızı vurgu, Barlow Condensed yazı, halftone ve sayfa çerçeveleri. Sayfa çizgi roman panellerinden oluşacak ve paneller sırayla açılacak.
- **Bölümler:**
  1. **Kapak:** Logo, arkada sallanan karakter ve canlı şehir görüntüsü (oyunun kendi render'ı, bulanık), "Play" düğmesi.
  2. **Karakter seçimi:** 8 karakter kartı (Spider-Man, Miles, Gwen, Symbiote, 2099, Rook, Atlas, Sora). Üstüne gelince kostüm portresi ve kısa tanıtım görünecek. Portreler capture ile oyundan alınacak.
  3. **Şehir seçimi:** 13 şehir; her biri ekran görüntüsü ve kısa bir satırla. Yarış adı da gösterilecek.
  4. **Kontroller:** Klavye ve fare şeması ile gamepad şeması. Gamepad bağlanınca sayfa bunu otomatik algılayacak ve ilgili şemayı öne çıkaracak; menü gamepad ile de gezilebilecek.
  5. **Ayarlar:** Saat, hava durumu, çizim mesafesi, Comfort ve ses.
- **Geçişler:** Sayfalar arasında çizgi roman sayfası çevirme efekti olacak. "Play"e basınca mevcut kırmızı-camgöbeği yırtılma geçişi (`src/rift.js`) ile oyuna geçilecek. Hareket azaltma tercihi (`prefers-reduced-motion`) açıksa basit bir solma kullanılacak.
- **Erişilebilirlik:** Klavyeyle tam gezinme, odak halkası, gamepad, ekran okuyucu etiketleri ve mobil düzen.
- **Atlama:** Doğrudan oyuna giden linkler (`?map=X&play`) başlık ekranını atlayacak.

**Bitti sayılır:** Masaüstünde ve 390×844 telefonda kayıtlar alınır. Gamepad ile karakter seçilip oyun başlatılabilir. Lighthouse erişilebilirlik puanı 95 ve üstündedir. Karakter ve şehir seçimi oyunda aynen uygulanır.

### Faz 15: Performans

- **Ölçüm:** Capture yapısıyla 13 şehirde sabit kamera yollarında ölçüm yapılacak: kare süresi (ortalama ve %99), draw call, üçgen ve GPU süresi (`EXT_disjoint_timer_query`). Faz 8 öncesindeki ilk ölçüm temel alınacak.
- **Sunucu (`scripts/serve.mjs`):** Hash'li dosyalara uzun önbellek (`Cache-Control: immutable`) ve ETag verilecek. Sıkıştırılmış dosyalar build sırasında önceden üretilecek (Brotli ve gzip). Her istekte diskten okumak yerine bellekte LRU önbellek tutulacak.
- **Varlıklar:** 1,3 GB'lık `assets/` klasörünün oyuna giden kısmı denetlenecek. Doku sıkıştırma (KTX2/Basis) için hangi dokuların kazanç sağladığı ölçülecek. Model ve doku boyutları raporlanacak.
- **Bellek:** Şehir değiştirirken GPU belleğinin serbest bırakıldığı doğrulanacak (`renderer.info`). Uzun oturum testi yapılacak: 30 dakika boyunca bellek büyümesi olmayacak.
- **Ana iş parçacığı:** Gün döngüsü, hava ve yağmur için her karedeki JavaScript işi ölçülecek. Gereken kısımlar worker'a ya da gölgelendiriciye taşınacak.

**Bitti sayılır:** Ölçüm raporu `docs/` altına yazılır. Yüksek kalitede bütün şehirlerde %99 kare süresi 25 ms'nin altında kalır. İkinci açılış önbellekten gelir.

### Faz 16: Güvenlik

- **Güvenlik başlıkları:** `scripts/serve.mjs` ve worker'a şunlar eklenecek:
  - Content-Security-Policy: yalnız kendi kaynakları; satır içi betikler hash ile; `worker-src 'self' blob:`.
  - `X-Content-Type-Options: nosniff`.
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy`: yalnız gamepad ve tam ekran açık; kamera, mikrofon ve konum kapalı.
  - `Cross-Origin-Opener-Policy`.
  - `frame-ancestors 'none'`.
- **Hız sınırı:** `worker/community.js` hız sınırlayıcıyı (`limiter`) Cloudflare bağlamından bekliyor; yerel sunucuda bu bağlam olmadığı için sınır hiç çalışmıyor. Ev sunucusunda da yerel sunucu kullanılacağından, `serve.mjs`'e bellek içi bir sınırlayıcı eklenecek: IP başına ve yol başına. Skor gönderimine (`attempts`, `race`) de sınır gelecek.
- **Girdi:** POST gövdesinin üst sınırı (bugün 4096 bayt) bütün yollarda doğrulanacak. JSON şeması kontrol edilecek. Ad süzgecine (`names.js`) ek testler yazılacak.
- **SQLite:** WAL kipi, dosya izinleri (600) ve yedekleme yolu (`/srv/data/backups/spiderverse/`) Faz 7 ile birlikte planlanacak.
- **Bağımlılıklar:** `npm audit` bugün 0 açık veriyor; bu kontrol build adımına eklenecek. Kilit dosyası korunacak.
- **Denetim:** Bu fazın sonunda `security-review` ve `semgrep` ile tarama yapılacak; bulgular tek tek kapatılacak.

**Bitti sayılır:** Başlıklar `curl -I` ile doğrulanır. Hız sınırı testi 429 döner. Semgrep taramasında yüksek önemde bulgu kalmaz. Yeni test: güvenlik başlıkları ve hız sınırı.

### Faz 7: Ev sunucusunda yayın (en son, onayla)

İlk plandaki haliyle kalır: Docker, amd64 build, Cloudflare Tunnel, `spiderverse.kutluhangil.dev` ve veritabanı `/srv/data/apps/spiderverse/play.sqlite`. Bu plandaki Faz 15 ve Faz 16 bittiğinde yayın için hazır olunur.

---

## 3. Riskler ve kararlar

- **Stil kimliği.** Şehirlerin renkleri gün batımına göre boyandı. Öğle ışığında aynı paletin solgun görünme riski var. Çözüm: renkler değişmez, değişen ton gruplama, güneş rengi ve gölge morudur. Gerekirse döngünün varsayılan aralığı "altın saat ağırlıklı" tutulur.
- **Gölge pişirme maliyeti.** Gün döngüsünün en pahalı kısmı budur. Faz 10'un ilk işi, şehir haritasının bölünerek pişirilmesinin süresini ölçmektir. Kare süresine yük bindirirse güneş daha seyrek hareket eder.
- **Yansımaların sınırı.** Ekran uzayı yansıma, ekranda olmayan şeyi yansıtamaz. Kenarlarda yansıma solarak kaybolur; ışıklar dikey çizgilerle telafi edilir.
- **Skor adaleti.** Hava ve saat görüntüyü değiştirir, fiziği değiştirmez. Yağmurda kayma gibi oynanış etkileri bilinçli olarak eklenmez; skor tablosu adil kalır.
- **Lisanslar.** Ses ve görsellerde yalnız CC0 ya da kendi üretimimiz kullanılır. Kaynak ve lisans README'nin Credits bölümüne yazılır.

## 4. Kaynaklar

- Three.js ekran uzayı yansıma kütüphanesi (arşivlenmiş, referans): https://github.com/0beqz/screen-space-reflections
- Three.js düzlem yansıma (Reflector) tartışması: https://discourse.threejs.org/t/adding-reflections/44966
- CC0 yağmur ve gök gürültüsü: https://opengameart.org/content/rain-long-thunder
- CC0 yağmur döngüsü: https://opengameart.org/content/rain-loopable
- Marvel's Spider-Man gün ve hava seçenekleri: https://comicbook.com/gaming/amp/news/spider-man-ps4-time-of-day-weather/
- Miles Morales hava seçenekleri: https://gamerant.com/spider-man-miles-morales-change-time-of-day/
- Spider-Man 2 saat seçenekleri: https://twinfinite.net/guides/can-you-change-time-of-day-in-spider-man-2-answered/
