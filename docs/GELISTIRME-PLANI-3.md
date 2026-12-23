# SpiderVerse Geliştirme Planı 3: Şehir Kimliği, Görevler ve Hareket

> Tarih: 2026-12-19. Önceki planlar: `GELISTIRME-PLANI.md` (Faz 0–7) ve `GELISTIRME-PLANI-2.md` (Faz 8–16). Bu plan Faz 17'den başlar.
>
> Bu belge Claude Code'un faz faz uygulaması için yazıldı. Her faz tek başına teslim edilebilir; bir faz bitmeden sonrakine geçilmez. Commit ve push yalnız Kutluhan açıkça istediğinde yapılır; build ve testler geçtiğinde ev sunucusuna deploy sormadan yapılabilir.

---

## 1. Amaç

Oyun bugün 13 şehirde akıcı çalışıyor, sekiz özgün kahramanı ve animasyonlu bir başlık sayfası var. Eksik olan üç şey var:

- **Kimlik:** şehirler birbirinden yeterince ayrışmıyor.
- **Hedef:** yarış ve serbest dolaşma dışında yapılacak iş yok.
- **Hareket çeşitliliği:** sallanma çok iyi, ama süzülme ve fırlatma gibi ikinci bir ritim yok.

Bu plan bu üç boşluğu kapatır. Kapatırken bugün çalışan hiçbir şeyi bozmamak esastır:

- fizik ve skor tablosunun adaleti,
- yakalama (capture) build'inin belirlenimci görüntüleri,
- 60 FPS hedefi,
- telefonun bellek sınırı,
- hareket hassasiyeti ayarları.

Bunlar 3. bölümdeki koruma kurallarıyla güvence altına alınır.

## 2. Önceki önerilerde düzeltmeler

2026-12-19 oturumundaki kısa öneri listesinin bir kısmı kod okunmadan yazılmıştı. Kod incelendikten sonra şu düzeltmeler yapıldı:

- **Şehir başına çizim tarzı kısmen var.** `src/cities/looks.js` her dünya şehri için baskı efektlerinin yoğunluğunu ölçekliyor:
  - Tokyo'da noktalar ve neon,
  - Londra'da tarama,
  - Paris'te yumuşak çizgi ve katmanlı hava,
  - Almanya'da kalın kontur.

  Ama bunlar yalnız var olan efektlerin ayarı. Kâğıt dokusu, ebru akışı, suluboya pigment birikmesi, cel gölge bantları gibi şehre imza atan yeni katmanlar yok. Faz 19 bu farkı kapatır.
- **Şehir geçişinin çıkış yarısı var.** `src/rift.js` şehir değişirken resmi kayan bantlara yırtıp mürekkebe kapatıyor. Yeni sayfanın açılışı ise bu yırtığı devam ettirmiyor: yükleme ekranı düz geliyor. Faz 21 geçişi iki yanlı hale getirir.
- **Su trafiği yalnız Manhattan'da olabilir.** `src/island/water/boats.js` feribot, katamaran, römorkör ve tekneleri çalıştırıyor, ama şeritler (`LANES`) adanın sabit koordinatları. Dünya şehirlerinde tekne olup olmadığı Faz 20'nin ilk adımında ekranda doğrulanır.

Diğer gözlemler doğrulandı:

- Sokak lambası `src/island/look/lights.js` ve `src/world/street/light.js` üzerinden her şehirde aynı lambayı kullanıyor. Trafik ışığı da tek tip.
- Görev sistemi, hayalet yarış, süzülme ve sapan, yaya tepkisi, ayrıntılı grafik ayarları, TR/EN ve tuş atama yok.
- Fizik sürümü `src/game/motor.js` içinde `PHYSICS_VERSION = '2.6'`.

## 3. Koruma kuralları (her fazda geçerli)

### 3.1 Fizik ve skor adaleti
- Oyuncunun hareketini değiştiren her iş `motor.js` içindeki `PHYSICS_VERSION` değerini artırır. Skor tablosu satırları sürümü kaydediyor; eski satırlar korunur.
- Hareketi değiştirmeyen işler motora dokunmaz: görevler, hayalet, yaya tepkisi, görsel efektler. Bunlar yalnız izler ve çizer; `tricks.js` ve `combo.js` bu kalıbın örneğidir.
- Faz 24 dışında hiçbir faz `motor.js` dosyasını değiştirmez. Değiştirirse bu bir plan hatasıdır; durulur ve Kutluhan'a sorulur.

### 3.2 Belirlenimcilik
- Yakalama build'i (`vite build --mode capture`) bugünkü gibi aynı girdiye aynı resmi verir. Zamanla değişen her yeni efekt `__CAPTURE__` altında sabitlenir, tıpkı `render/look.js` içindeki ses yazıları gibi.
- `scripts/replay.mjs` ile mevcut bir yarış girdisi oynatıldığında oyuncunun konumu bit bit aynı kalır. Faz 24 bunun tek istisnasıdır; o fazda yeni girdi kaydı alınır.

### 3.3 Performans bütçesi
- Her görsel faz başında ve sonunda Manhattan, İstanbul ve Tokyo `?hud` ile ölçülür. Kayıt yeri: `docs/archive/olcumler-plan3.md`.
- Masaüstü (Apple M6) için hedef: ortalama 60 FPS, 1% low 55 FPS üstü.
- Yeni bir ekran efekti tam çözünürlükte en çok 0,6 ms GPU süresi alabilir.
- Telefonda (390×844, `?quality=low`) 30 FPS altına düşülmez.
- Bütçeyi aşan efekt Medium'da sadeleşir, Low'da kapanır. Kalite merdiveni zaten bunun için var (`src/quality.js` içindeki `levels`).

### 3.4 Hareket hassasiyeti ve erişilebilirlik
- Yeni her animasyon üç ayara uyar:
  - `prefers-reduced-motion`,
  - oyundaki **Motion comfort**,
  - **Comic dots** ayarı (`comfort.dots`).
- Comfort açıkken ekran sarsıntısı, yanıp sönme ve hızlı yer değiştiren katman yoktur.
- Saniyede üçten fazla yanıp sönen hiçbir şey yoktur.
- Oynanış için okunması gereken öğeler hiçbir şehir tarzında solmaz: rota küreleri, ip, kontrol noktası oku, oyuncu silüeti ve arayüz.

### 3.5 Varlıklar ve bellek
- Dışarıdan model ya da doku alınmaz. Her şey kodla üretilir ya da CC0'dır ve README "Credits" bölümüne yazılır.
- Yeni doku ya da sprite yalnız gerektiğinde ve tembel yüklenir.
- Telefon kademesinde (`low` tier) yeni GPU belleği 8 MB'ı geçmez. `src/graphics.js` içindeki çökme koruması (`guard`) bozulmamalıdır.

### 3.6 Her fazın bitiş listesi
1. `npm run test:activity` (birim testleri), yeni işin kendi testleriyle.
2. `npx vite build`.
3. `npm test` (tarayıcı testleri; makine yüklüyken zaman aşımı verebilir, sakin makinede tekrarlanır).
4. `npm run audit`.
5. Masaüstü 1280×800 ve telefon 390×844 ekran görüntüsü, konsolda hata yok.
6. 3.3'teki ölçüm.
7. Bu belgedeki fazın altına "Sonuç" paragrafı ve `DEVELOPMENT.md` güncellemesi.
8. Build ve testler geçtiyse `scripts/deploy-server.sh`. Commit ve push yalnız açık izinle.

---

## 4. Sıra

| Faz | Konu | Etki | Büyüklük | Motora dokunur mu |
| :--- | :--- | :--- | :--- | :--- |
| 17 | Ölçüm ve görsel karşılaştırma altyapısı | Sonraki her fazın güvencesi | Küçük | Hayır |
| 18 | Ayrıntılı grafik ayarları ve FPS sınırı | Dizüstü ve telefon oyuncusu | Küçük | Hayır |
| 19 | Şehir imza çizim tarzları | En görünür kimlik artışı | Büyük | Hayır |
| 20 | Şehir sokak donanımı, zemin ve su trafiği | Şehirlerin inandırıcılığı | Büyük | Hayır |
| 21 | Başlık sayfası: dönen kahraman, küre seçici, iki yanlı geçiş | İlk izlenim | Orta | Hayır |
| 22 | Görev sistemi | Tekrar oynama sebebi | Büyük | Hayır |
| 23 | Hayalet yarış | Yarışın derinliği | Orta | Hayır |
| 24 | Süzülme ve sapan fırlatma | Hareketin ikinci ritmi | Büyük | **Evet, 2.6 → 2.7** |
| 25 | Yaya tepkileri | Şehrin canlılığı | Orta | Hayır |
| 26 | Şehre özgü sokak sesleri | Atmosfer | Küçük | Hayır |
| 27 | TR/EN arayüz ve tuş atama | Erişim | Orta | Hayır |
| 28 | Gerçek cihaz turu | Güven | Küçük, Kutluhan'da | Hayır |

Faz 17 ve 18 önce gelir, çünkü sonraki görsel işlerin ölçülebilmesi ve oyuncunun ağır bir efekti kapatabilmesi için gereklidir. Faz 24 bilinçli olarak geç sıradadır. Motoru değiştiren tek iş odur ve önce görevlerle hayaletin yeni hareketlerle nasıl etkileşeceğinin görülmesi gerekir.

---

## 5. Fazlar

### Faz 17: Ölçüm ve görsel karşılaştırma altyapısı

**Durum: tamamlandı (2026-12-19).** Sonuçlar ve taban çizgisi `docs/archive/olcumler-plan3.md` dosyasında.

**Neden:** Bu plandaki görsel işlerin çoğu ekran efekti. Bir şehrin tarzı değiştirilirken başka bir şehrin bozulması, ya da Medium'un sessizce yavaşlaması gözden kaçabilir. Önce bunu yakalayan bir altyapı kuruldu.

**Yapılanlar:**
1. **`scripts/looks.mjs` (`npm run looks`):** yakalama build'ini gerçek GPU'da açar ve her şehri iki yerden, üç saatte çeker.
   - Yerler: yarışın zirvesi (`ctx.summit`, ufka bakış) ve oyuncunun başladığı sokak.
   - Saatler: `noon`, `golden`, `night`.
   - Kareler `out/looks/<zaman>/<şehir>-<yer>-<saat>.png` altına yazılır. Her kare bir önceki çalıştırmayla Sharp üzerinden ortalama mutlak piksel farkıyla karşılaştırılır; yeni bağımlılık eklenmedi.
   - Kalite seviyesi `--level 0` ile sabitlenir.
   - Akış şehirlerinde bekleyen parçalar gelene kadar çizim sürdürülür.
2. **Yakalama build'inde saat seçimi:** `?time=<saat>` eklendi. `src/world/time.js` içindeki `heldTime()` adresi okur ve `src/game/play.js` saati buna göre tutar. Bilinmeyen bir değer ya da `cycle` verilirse altın saat kalır; resim yine sabittir. `test/time.test.mjs` içine birim testi eklendi.
3. **`scripts/gpu-bench.mjs` (`npm run bench:gpu`):** gerçek GPU'da, canlı oyunda, görüş bir tur dönerken ölçer.
   - Ölçülenler: ortalama FPS, 1% low, p95 ve en kötü kare süresi, CPU ms, draw call, üçgen ve bitişteki kalite seviyesi.
   - Her şehir üç kez ölçülür; 1% low değeri ortanca olan tur yazılır.
   - Plan ilk yazıldığında `bench.mjs` genişletilecekti. Ancak o araç yazılım rasterleştiriciyle ve çizim çağrıları kapalı halde ana iş parçacığını ölçüyor, yani başka bir şey ölçüyor. Bu yüzden ayrı bir araç yazıldı.
4. **`scripts/chrome.mjs`:** yerel sunucu, Metal üzerinde Chrome ve "yalnız resim" görünümü artık tek yerde. `portraits.mjs`, `looks.mjs` ve `gpu-bench.mjs` bunu kullanıyor.

**Kabul (sağlandı):**
- İki ardışık `npm run looks` arasında 78 karenin en büyük farkı %0,00005 çıktı; sınır %0,1'di.
- Taban çizgisi Manhattan, İstanbul ve Tokyo için Auto, Medium ve telefon boyu Low ayarlarında kaydedildi. Üç şehir de 60 FPS'te, 1% low 59.5'te. CPU süresi kare başına 1,3 ile 2,3 ms arasında.

**Öğrenilenler:**
- **60 Hz tavanı:** M6 ekranın 60 Hz tavanına dayanıyor. Sonraki fazlarda karşılaştırmanın asıl ölçüsü CPU ms ve 1% low olacak.
- **Makine yükü:** yük 6'nın üstündeyken tek bir tur takılabiliyor. Bu yüzden ölçüm üç tekrarla yapılıyor.
- **Öğle göğü:** öğle karelerinde gökyüzünün üst bandı beyaza yanıyor. Faz 19'da gök geçişinde ele alınacak.

---

### Faz 18: Ayrıntılı grafik ayarları ve FPS sınırı

**Sonuç (tamamlandı, 2026-12-22):**
- **`src/display.js`:** üç yeni ayar ve kayıt (`swing-fps-cap`, `swing-shadows`, `swing-scale`). Okuma ve yazma `try/catch` içinde; Auto seçilince anahtar silinir. Yakalama build'i bu ayarları okumaz.
- **FPS sınırı Auto, 30, 60.** Plandaki "Sınırsız" çıkarıldı, çünkü tarayıcı ekranın yenileme hızından hızlı çizmiyor; Sınırsız, Auto ile aynı şey olurdu.
  - `tooSoon()` erken gelen kareyi atlar. Atlanan karenin süresi bir sonraki çizilen kareye geçer, böylece sabit fizik adımı (`beat`) bütün zamanı görür.
  - Bunun testi `test/display.test.mjs` içinde: 60 ve 120 Hz ekranda 30 ve 60 sınırlarıyla kare sayısı ve geçen sürenin toplamı doğrulanıyor.
- **Yönetici sınırı biliyor.** `createGovernor().limit(fps)` hedefi `min(goal, sınır − 5)` yapar ve en iyi hızı (`peak`) sınırla kırpar. `hold(scale)` çözünürlük ölçeğini sabitler. Sabit ölçekte yönetici yalnız özellikleri kısar; ölçek okunurluk tabanının (`lowest`) altına inmez.
  - Yeni testler `test/quality.test.mjs` içinde:
    - "30 sınırında kalite düşmez": haber verilen yönetici 60 saniyede hiç yeniden boyutlandırma yapmıyor. Haber verilmeyen yönetici ise yapıyor.
    - "Sabit ölçek yerinde kalır": ölçek sabit kalıyor, ama okunurluk tabanının altına inmiyor.
- **Gölgeler Auto, High, Low, Off.** `solar_off` uniform'u gölge örneklemesini ve oyuncu silüeti geçişini kapatır; `solar_low` tek dokunuşlu süzme seçer. Gölge haritalarının boyutu sabit kaldı. Haritalar seyrek pişiriliyor, asıl maliyet piksel başına örneklemede.
- **Ayar düzeni:**
  - Başlık sayfasında 11 ayar iki grupta: Display ve Game. Grup başlıkları küçük italik Barlow Condensed. Değer değişince 120 ms'lik baskı kayması oynar; azaltılmış harekette oynamaz.
  - Duraklatma menüsünde Graphics'in yanında **More** düğmesi var. Plandaki ad "Advanced"tı; satıra sığmadığı için kısaltıldı. Düğme satırı Shadows, Scale ve Limit ile değiştirir ve **Back** ile geri döner, böylece kart uzamaz.
  - Kapanmış bir hata da düzeltildi. Ayar sayısı 9'u geçince satır, ayar sayısı kadar sütuna bölünüp sıkışıyordu. Artık masaüstünde 5–6, telefonda 4 sütun kullanılıyor.

**Kabul (sağlandı):**
- 30 sınırında Manhattan, Auto, 1440×900, DPR 2: 30,0 FPS, kalite 40 saniye boyunca `full ×1.00` kaldı. Sınırsız karşılaştırma: 60,0 FPS, aynı kalite.
- Gölge Off'ta kare süresi Manhattan zirvesinde, 2880×1800 ve `gl.finish` ile ölçüldü: yedi tekrarın ortancası 4,22 ms'den 3,97 ms'ye indi (yaklaşık %6).
- Ayarlar sayfa yenilenince korunuyor (birim testi).
- `test/menu.test.mjs` yeni sırayı ve More satırını doğruluyor.
- 1280×800 ve 390×844 ekran görüntülerinde konsol hatası yok.

**Durum:** 2026-12-19'da Graphics ayarına Medium eklendi (Auto / High / Medium / Low) ve bir FPS sayacı geldi. İkisi de başlık sayfasında ve duraklatma menüsünde. Kalite merdiveni `src/quality.js` dosyasında: `full`, `trim`, `lean`, `bare`.

**Yapılacaklar:**
1. **FPS sınırı:** Auto (ekranın yenileme hızı), 30, 60, Sınırsız. `src/main.js` içindeki `paint()` döngüsü, son çizilen kareden bu yana sınırın süresi geçmediyse kareyi atlar.
   - **Kritik nokta:** `createGovernor` hedefi `goal=50` FPS ve en iyi hız (`peak`) üzerinden çalışıyor. 30 sınırı konduğunda yönetici cihazı yavaş sanıp kaliteyi düşürmemeli. Yöneticiye sınır bildirilir: `goal = min(50, sınır − 5)` ve `peak` sınırla kırpılır. Bunun için `test/quality.test.mjs` içine "30 sınırında kalite düşmez" testi yazılır.
   - Fizik adımı zaten sabit (`beat`). Sınır yalnız çizimi seyreltir, simülasyonu değiştirmez; bu bir testle doğrulanır.
2. **Gölge kalitesi:** Auto, Yüksek, Düşük, Kapalı. Merdivendeki `softShadows` ve gölge haritası boyutu seviyeden bağımsız seçilebilir olur. Kapalı seçeneği yalnız çok zayıf cihazlar içindir; gölgesiz oyun okunurluğu düşürür, ayar açıklamasında bu yazılır.
3. **Çözünürlük ölçeği:** Auto, %100, %85, %70, %50. Auto bugünkü yönetici davranışıdır. Sabit seçimde yönetici yalnız özellikleri kısar, ölçeği değiştirmez. Alt sınır `resolution()` içindeki okunurluk tabanıdır (`lowest`); bunun altına inilmez, çünkü ip ve tabelalar kaybolur.
4. **Ayar düzeni:** başlık sayfasındaki ayar sayısı 8'den 11'e çıkar. Ayarlar iki grupta toplanır:
   - **Görüntü:** Graphics, Shadows, Resolution, FPS limit, FPS counter, View distance, Comic dots.
   - **Oyun:** Time, Weather, Motion comfort, Sound.

   Duraklatma menüsünde ayrıntılı üç ayar, Graphics'in yanındaki bir "Advanced" düğmesinin arkasında durur; menü kartı uzamaz.
5. Kayıt anahtarları: `swing-fps-cap`, `swing-shadows`, `swing-scale`. Biçim `comfort.js` ile aynıdır: okuma ve yazma `try/catch` içinde, gizli pencerede de çalışır.

**Animasyon ve tasarım:** Ayar kartı mevcut başlık sayfası dilini kullanır. Grup başlığı küçük italik Barlow Condensed'dir; değer değişince 120 ms'lik bir baskı kayması (`--cx` ofseti) gösterilir. Azaltılmış harekette hiçbir şey kaymaz.

**Kabul:**
- 30 sınırında Manhattan'da kalite seviyesi Auto'da düşmez (`?hud` ile).
- Gölge Kapalı'da GPU süresi ölçülebilir biçimde düşer.
- Tüm ayarlar sayfa yenilenince korunur.
- `test/menu.test.mjs` yeni sırayı doğrular.

---

### Faz 19: Şehir imza çizim tarzları

**Sonuç (tamamlandı, 2026-12-22):**
- **Altyapı:** `src/render/sign.frag` yeni. Son geçişin (`finish.frag`) sonunda, `edgeActor`'dan önce çalışır. `#define CITY_SIGN n` şehrin tekniğini seçer; şehir yüklenmeden önce `ctx.sign(n)` ile verilir. Böylece yalnız o şehrin dalı derlenir, 0 (klasik baskı) hiç kod eklemez.
  - Uniform'lar `render/look.js` içinde: `signature` (x teknik, y kâğıt, z yavaş saat, w kâğıt adımı) ve `paperTint`.
  - Şehir girdileri `src/cities/looks.js` içinde `sign:{kind}` ve `paper:{tint, grain}` olarak duruyor.
- **Okunurluk maskesi:** yeni bir bit gerekmedi. Son geçiş zaten oyuncuyu (`actorMask`) ve ip, halka ve oku (`beamMask`) alfa kanalından okuyor. İmza ve kâğıt `(1-actorMask)*(1-beamMask)` ile bunların dışında kalıyor. Testi `test/look.test.mjs` içinde.
- **Şehirler:**
  - İstanbul ebru: gökte dakikalar süren mermer akış, aydınlık kenarlarda altın varak.
  - Paris suluboya: kenarlarda pigment birikmesi, düşük frekanslı yıkama. Gece %70 azalır.
  - Tokyo cel: ışık üç düz banda iner; histerezis yok, düz `step`.
  - Londra noir: renk üçte bire iner, kırmızılar kalır, gölgede çapraz tarama.
  - Almanya ağaç baskı: kesikler derinlik eğimine göre yön alır.
  - Dubai art deco: gök yatay bantlar, camda altın.
  - Hong Kong risograf: pembe ve turkuaz iki mürekkep.
  - Hollanda Delft: gölgeler kobalta çekilir.
  - Manhattan, Sunset ve Chicago değişmedi: `npm run looks` karşılaştırmasında fark %0,000.
- **Kalem işi yakın şehirde:** Londra taraması ve Almanya kesikleri 180–900 m arasında söner. İlk denemede uzak şehirde ağ gibi duruyorlardı.
- **Kâğıt:** iki oktav değer gürültüsü ve lif çizgileri. Ekrana yapışık, 8 saniyede bir biraz kayıyor. Yakalama build'inde ve azaltılmış harekette (Motion comfort, işletim sistemi ayarı) duruyor.
- **Ayar:** "City style: On / Classic" (`swing-city-style`). Başlık sayfasında Display grubunda, duraklatma menüsünde More satırında.
  - Comic dots kâğıdı ve imzayı birlikte ölçekler; Off ikisini de kapatır.
  - En hafif baskı seviyesinde (look level 0) yalnız kâğıt kalır.
  - Şehre girişte imza 1,2 saniyede gelir.
- **Yan düzeltme:** öğle göğü fazla soluktu. Bulut olmayan gökte son geçişin parıltısı (`veil`) gökyüzünü beyaza boğuyordu. Gündüz açık gökte bu parıltı %75 azaltıldı ve gök mavisi biraz koyulaştı (`sky.js`).
- **Kareler:** `docs/media/plan3/faz19-golden.webp`, `faz19-noon.webp`, `faz19-night.webp`. Her biri sekiz imzalı şehrin zirve görüntüsü.

**Kabul:**
- GPU maliyeti 2880×1800'de, `gl.finish` ile ölçüldü: İstanbul 0,01 ms, Londra (en ağır dal) 0,12 ms. Sınır 0,6 ms.
- Oyuncu ve ip maskeli; maske testi var.
- Yakalama build'i belirlenimci: saat ve kâğıt adımı sıfır.
- **Kutluhan'ın onayı bekleniyor:** şehir başına beğeni. Beğenilmeyen şehir Classic'e döner; bunun için `cities/looks.js` içinde o şehrin `sign` alanını silmek yeterli. Plandaki 20 saniyelik sallanma kaydı yerine şimdilik sabit kareler var.


**Durum:** `src/cities/looks.js` yalnız mevcut efektlerin kazancını ölçekliyor. `render/look.js` içindeki son geçiş (`screen`, `hatch`, `ink`, `plates`, `glow` ve diğerleri) her şehirde aynı kodu çalıştırıyor.

**Fikir:** Her şehir ayrı bir "evren" gibi görünür, ama aynı oyundur. Fark son geçişe eklenen iki yeni katmandan gelir: bir **kâğıt** (yüzey dokusu) ve bir **imza** (şehre özgü bir çizim tekniği). İkisi de ekran uzayında, tek geçişte, ek render hedefi olmadan çalışır.

**Ortak altyapı:**
1. `CITY_LOOKS` girdisine iki alan eklenir: `paper` (kâğıt türü ve gücü) ve `sign` (imza tekniği ve parametreleri). Şader tarafında bunlar tek bir `uniform vec4 signature` ile bir `#define CITY_SIGN n` seçiminden okunur. Şehir başına yalnız kendi dalı derlenir, böylece kullanılmayan kod GPU'ya maliyet bindirmez.
2. **Okunurluk maskesi:** imza katmanı oyuncu, ip, rota küreleri ve kontrol noktası okunun üstüne binmez. `layers.js` ve figür şaderleri zaten bir işaret kanalı yazıyor (`mark`). Bu kanaldan "oynanış öğesi" biti okunur ve imza orada sıfırlanır. Bu bit yoksa eklenir ve `test/look.test.mjs` içinde test edilir.
3. **Ayarlar:**
   - Yeni "City style: On / Classic" ayarı. Classic, bugünkü baskıya döner.
   - Comic dots ayarı imzanın genel çarpanıdır: Off seçiliyse kâğıt ve imza da kapanır.
   - Low kalitede yalnız kâğıt kalır, imza kapanır.
4. Kâğıt dokusu prosedüreldir: iki oktav değer gürültüsü ve lif çizgileri. Dünyaya değil ekrana yapışır ve yalnız 8 saniyede bir çok az kayar; durağan bir kâğıt baskısı hissi verir. Yakalama build'inde kayma sıfırlanır.

**Şehirler** (her biri ayrı alt faz olarak, sırayla):

| Şehir | Kâğıt | İmza tekniği | Dikkat |
| :--- | :--- | :--- | :--- |
| İstanbul | Sıcak krem, hafif lekeli | **Ebru:** gökyüzünde ve suda alan bükmeli gürültüyle akan mermer desen, çok yavaş; kubbe ve minare kenarlarında altın varak parıltısı (`rim` kanalına altın ton) | Ebru yalnız gökte ve suda; binalarda okunurluğu bozar |
| Paris | Kalın suluboya kâğıdı, belirgin gren | **Suluboya:** düz renk alanlarında düşük frekanslı renk kanaması, kenarlarda pigment birikmesi (koyu halka), kontur daha ince ve kesik | Gece sahnesinde kanama azalır, yoksa ışıklar bulanır |
| Tokyo | Beyaz manga kağıdı | **Cel gölge:** aydınlatma üç banda kuantalanır, gölgelerde ekran tonu (mevcut `screen`) iki boyutlu, neon `glow` sert kenarlı | Bant sınırında titreme olmaması için histerezis yok, düz `step`; Faz 8'deki titreme dersleri uygulanır |
| Londra | Soğuk gri, ince | **Mürekkep noir:** renk doygunluğu %35'e iner, yalnız kırmızı tonlar (otobüs, telefon kulübesi) ve oynanış öğeleri tam doygun kalır; gölgede yoğun çapraz tarama | Rota renkleri doygun kalmalı; renk körlüğü testi (deuteranopi simülasyonu) yapılır |
| Almanya | Kaba, lifli | **Ağaç baskı:** tarama çizgileri yüzey normaline göre yön alır, kontur kalın ve titrek (sabit gürültüyle, kare başına değişmez) | Titrek kontur hareket halinde yüzmemeli: gürültü dünya koordinatına bağlanır |
| Dubai | Hafif altın tonlu | **Art deco:** gökyüzü yatay renk bantlarına ayrılır, cam yüzeylerde altın `rim`, gün ortasında ısı titremesi yok (hareket hastalığı) | Bant geçişleri gün döngüsünde yumuşak değişir |
| Hong Kong | Riso kâğıdı | **Risograf:** iki mürekkep (pembe ve turkuaz) baskı kayması, neon tabelalarda mürekkep taşması | `plates` zaten var; burada iki renge kısıtlanır |
| Hollanda | Açık mavi-beyaz | **Delft:** gölgeler kobalt mavisine çekilir, kanal suyunda ince karo deseni | Desen çok ince ve ancak yakından görünür |
| Manhattan, Sunset, Chicago | Bugünkü | Bugünkü klasik baskı | Değişmez; referans şehirlerdir |

**Animasyon ilkeleri:**
- Hiçbir imza oyuncunun hızına bağlı hızlı hareket etmez.
- Ebru akışı ve kâğıt kayması dakikalar ölçeğinde döngü yapar.
- Şehre girişte imza 1,2 saniyede sıfırdan tam güce çıkar (`smoothstep`). Bu, Faz 21'deki iki yanlı geçişle birleşir.

**Kabul:**
- Her şehir için Faz 17 aracıyla gündüz, gün batımı ve gece kareleri alınır ve `docs/media/plan3/` altına konur. Kutluhan her şehri onaylar; beğenilmeyen şehir Classic'te kalır, iş bozulmaz.
- GPU maliyeti şehir başına en çok 0,6 ms.
- Oynanış öğeleri her tarzda okunur (ekran görüntüsünde doğrulanır).
- Yakalama build'i belirlenimci.

**Risk:** En büyük risk "güzel ama oynanmaz" sonuç. Bu yüzden her şehir önce 20 saniyelik bir sallanma kaydıyla (Faz 17 aracının video modu ya da `replay.mjs`) Kutluhan'a gösterilir, sonra kalıcı yapılır.

---

### Faz 20: Şehir sokak donanımı, zemin ve su trafiği

**Sonuç (tamamlandı, 2026-12-22):**
- **Doğrulama tablosu (önceki durum):** tekne yalnız Manhattan ve Sunset'te vardı (`island/water/index.js`, `FLEET`). Diğer 11 şehrin boyalı suyu boştu.
- **Lambalar:** `src/island/dress/regional.js` (plandaki `lamps/` klasörü yerine tek dosya; sekiz model kısa).
  - Paris lir, Londra Viktorya, Almanya gaz lambası, Hollanda kanal lambası, İstanbul klasik tek kol ve yuvarlak fener, Tokyo ince direk, Dubai hurma tepeli, Hong Kong sodyum.
  - Başlar şehir lambasının yerinde (`HEAD`, kol 3,92 m, 8,46 m yükseklik). Böylece `optics` ışığı ve havuzu aynı kodla düşüyor. Test her modelde baş yüksekliğini doğruluyor.
  - İstanbul'da tarihi yarımada ayrımı yapılmadı: şehrin hepsi klasik.
- **Trafik ışığı** (`world/street/lamps.js`, `signal(..., form)`): Tokyo'da baş yatay, Londra ve Hong Kong'da sarı çerçeveli siyah arka levha, Paris, Almanya ve Hollanda'da yaya ışığı kendi kısa direğinde.
- **Yangın musluğu** yalnız ABD şehirlerinde. Diğerlerinde kaldırıma gömülü dökme kapak var, çarpışma kutusu yok.
- **Zemin** (`island/look/paving.js`, `PAVES`): Paris ve Almanya granit küp taş, İstanbul Arnavut kaldırımı, Hollanda çapraz tuğla, Tokyo küçük kare karo, Londra büyük levha, Dubai açık renk taş.
  - Desen dünya koordinatına bağlı.
  - Derz pikselden incelince çizilmiyor, yani uzakta desen taşın ortalama rengine söner.
  - Tokyo'nun sarı hissedilebilir şeridi yapılmadı: kaldırımın yönü şaderde bilinmiyor.
- **Su trafiği:** `src/island/water/lanes.js` şeritleri şehrin kara testinden bulur.
  - Mesafe dönüşümü yapılır, sonra kanalın ortası kıvrımlarıyla birlikte izlenir.
  - Her nokta kıyıdan en az 40 m uzakta. Harita sınırı da kıyı sayılır. Dar kanallara (Amsterdam'ın iç kanalları) tekne girmez.
  - Yeni tekneler `craft.js` içinde: Boğaz vapuru (beyaz gövde, sarı baca bandı), Seine gezi teknesi, iki uçlu liman feribotu, kanal teknesi. Londra mevcut katamaranı kullanıyor. Hepsi markasız.
- **Test:** `test/regional.test.mjs`, 7 test. Kıyıdan uzaklık örnek bir nehirde kaba kuvvetle ölçülüyor, adanın nehri ikiye böldüğü de doğrulanıyor.

**Kabul:**
- Draw call: lamba, ışık ve musluk mevcut türlerin yerini alıyor, ek çağrı yok. Tekneler tür başına bir örneklenmiş çağrı (şehirde en çok 4).
- Paris'te 4 gezi teknesi, Londra'da 2 katamaran yakalama build'inde görüldü.
- İstanbul'un Boğaz'ı bu veride haritanın içinde değil, bu yüzden vapur çıkmadı. Kara maskesi Boğaz'ı kapsarsa vapur kendiliğinden gelir.


**Durum:**
- Lambalar `src/world/street/light.js` (`optics`) ve `src/island/look/lights.js` üzerinden her şehirde New York tipi.
- Sokak eşyaları `src/island/dress/fixtures.js` içinde Manhattan'dan yakalanıyor (yangın musluğu, çöp kutusu, bank, durak).
- Zemin `src/island/look/paving.js` ile ortak.
- Tekne şeritleri `src/island/water/boats.js` içinde sabit.

**Yapılacaklar:**
1. **Doğrulama:** Önce 13 şehirde suya bakan bir kamera açısıyla kare alınır ve hangi şehirde tekne olduğu tabloya yazılır. Plan bu tabloya göre güncellenir.
2. **Lamba kiti:** `src/island/dress/lamps/` altında bölge başına bir lamba modeli. Hepsi aynı `optics` ışığını kullanır; yalnız direk ve fener biçimi değişir, böylece ışık ve gölge kodu tek kalır.
   - Paris: dökme demir, lir biçimli fener.
   - Londra: Viktorya tipi direk.
   - Berlin: gaz lambası biçimli.
   - Amsterdam: kanal lambası.
   - İstanbul: tarihi yarımadada tek kollu klasik, diğer yerlerde çift kollu modern.
   - Tokyo: ince direk.
   - Dubai: uzun ve hurma motifli.
   - Hong Kong: sarı sodyum direk.

   Seçim `registry.js` içindeki şehir girdisine `lamp: 'paris'` gibi bir alanla bağlanır.
3. **Trafik ışığı ve sokak eşyası:**
   - Japonya'da yatay ışık, Birleşik Krallık'ta sarı çerçeveli ışık, Avrupa'da yaya ışığı ayrı direkte.
   - Yangın musluğu yalnız ABD şehirlerinde; Avrupa'da yerine toprağa gömülü kapak.
   - Çöp kutusu ve bank biçimleri bölgeye göre.

   Hepsi `fixtures.js` içindeki yakalama kalıbıyla, bir kez kurulup örneklenir (instanced). Draw call sayısı artmaz.
4. **Zemin dokusu:** `paving.js` şaderine şehir başına prosedürel desen.
   - Paris'te granit küp taş, İstanbul'un eski şehrinde Arnavut kaldırımı.
   - Amsterdam'da balık sırtı tuğla, Tokyo'da sarı hissedilebilir yaya şeritli karo.
   - Dubai'de açık renk taş, Londra'da büyük gri kaldırım levhası.

   Desen dünya koordinatına bağlıdır. Faz 8'deki titreme dersi uygulanır: uzaklıkta desen ortalama renge söner (mip yerine analitik söndürme).
5. **Su trafiği:** dünya şehirleri için şerit verisi. Şeritler şehrin suyunun orta hattından otomatik çıkarılır (`island/water/river.js` kıyı verisi). Su kenarından en az 40 m içeride kalma testi `test/` altında yazılır.
   - İstanbul: Boğaz vapuru (beyaz gövde, sarı baca bandı, özgün çizim).
   - Paris: Seine gezi teknesi.
   - Londra: Thames katamaranı.
   - Amsterdam: kanal teknesi.
   - Hong Kong: Star Ferry benzeri iki uçlu feribot (adı ve logosu olmadan).

**Kabul:**
- Her şehirde kendi lambası, zemini ve (suyu varsa) teknesi var.
- Draw call artışı şehir başına 10'un altında.
- Faz 17 bench'i 60 FPS'i koruyor.
- Hiçbir model gerçek bir markanın logosunu taşımıyor.

---

### Faz 21: Başlık sayfası: dönen kahraman, küre seçici, iki yanlı geçiş

**Sonuç (tamamlandı, 2026-12-23):**
- **Küre:** `src/globe.js` ve `scripts/globe-data.mjs`. Kıyı verisi Natural Earth 110m'den (kamu malı) üretilir: 88 halka, 2787 nokta, `src/cities/globe-data.js` 16,1 KB. Küre parmakla ya da fareyle döner, bir şehre dokununca seçer. Şehir listesi klavye ve ekran okuyucu için kartlarda kalır.
- **Dönen kahraman:** `src/turntable.js` ve `scripts/portraits.mjs --turn`. Her kahraman için 24 karelik bir WebP şeridi (288×360). Kamera sabit, yalnız kahraman döner. Şeritler 100–114 KB (Rook ve Atlas q38, diğerleri q44).
- **Geçiş:** `src/rift.js`. Şehir değişince sayfa yeniden yüklenirken yırtılma perdesi `sessionStorage` (`swing-rift`) ile iki yanda sürer; hareket konforu açıkken atlanır.
- **Görev sayacı:** şehir kartlarında "Missions n / 3".
- **Test:** `test/globe.test.mjs` (5 test).

**Durum:**
- Başlık sayfası (`src/title.js`, `src/title.css`) Chromatic Text dilinde.
- Kahraman portresi 480×600 sabit WebP (`art/people/<id>.webp`, `scripts/portraits.mjs` ile üretiliyor).
- Şehir seçimi bir sekme listesi.
- Çıkış geçişi `src/rift.js` içinde.

**1. Dönen kahraman (önce güvenli yol):**
- Arka plandaki şehir WebGL'i zaten yüklenirken çalışıyor. Başlık için ikinci bir WebGL bağlamı açmak telefonda bellek ve bağlam kaybı riski taşır (`graphics.js` koruması). Bu yüzden canlı render yerine **önceden çizilmiş dönüş şeridi** kullanılır.
- `scripts/portraits.mjs` genişletilir. Her kahraman için 24 kare çekilir: 15°'lik adımlarla tam tur, kahraman `idle` pozunda nefes alırken. Kareler 360×450 boyutunda tek bir WebP sprite şeridine dizilir (hedef 120 KB altı).
- Sayfa yalnız seçili kahramanın şeridini tembel yükler. Şerit gelene kadar bugünkü sabit portre görünür; böylece hiçbir şey bozulmaz.
- Davranış:
  - Fare portrenin üstünde yatay sürüklenirse kahraman döner (sürükleme ile kare indeksi).
  - Bırakınca 0,6 saniyede en yakın ön kareye yaylanır.
  - Boşta beklerken 8 saniyede bir yavaşça yarım tur döner ve geri gelir.
  - Azaltılmış harekette ve Comfort'ta otomatik dönüş yoktur; sürükleme çalışır.
- Kahraman değişince mevcut `swap` animasyonu korunur: plaka kayması ve yüz geçişi.

**2. Küre şehir seçici:**
- "Cities" sekmesinin üstünde Canvas 2D ile çizilmiş bir dünya küresi.
  - Ortografik izdüşüm, elle yazılmış, bağımlılık yok.
  - Kara verisi Natural Earth 110m kıyı çizgisi (kamu malı; README Credits'e yazılır), sadeleştirilip `src/cities/globe-data.js` içine gömülür (hedef 25 KB altı).
- Görünüş:
  - Kara, başlık sayfasının krem rengi ve kırmızı noktalı yarım tonuyla.
  - Okyanus koyu mürekkep.
  - 13 şehir küçük iğne. Seçili şehir cyan halka ve baskı kaymalı etiketle gösterilir.
- Davranış:
  - Sürükleyerek döndürülür.
  - İğneye tıklanınca küre o şehre 0,8 saniyede döner ve şehir seçilir.
  - Mevcut liste altta erişilebilir yol olarak kalır: klavye ve ekran okuyucu listeyi kullanır, küre `aria-hidden` olur.
  - Telefonda küre 240 px.
- Performans: küre yalnız "Cities" sekmesi açıkken ve görünürken çizilir (`IntersectionObserver`). Kapalıyken sıfır maliyetlidir.

**3. İki yanlı geçiş:**
- `rift()` çıkarken `sessionStorage` içine `swing-rift` işareti bırakır.
- Yeni sayfa bu işareti görürse yükleme ekranı (`#dawn`) yırtık bantların tersine açılan hareketiyle başlar. Önce mürekkep, sonra bantlar ayrılarak kâğıt görünür. İşaret hemen silinir.
- Böylece şehir değişimi tek, kesintisiz bir hareket gibi okunur.
- Azaltılmış harekette iki taraf da yalnız soluklaşır.

**Kabul:**
- Dönen kahraman masaüstünde ve telefonda takılmadan dönüyor; ilk boyamada portre anında görünüyor (şerit yüklenmeden).
- Küre 13 şehri doğru konumda gösteriyor (birim testi: enlem ve boylamdan ekran konumu).
- Başlık sayfası açıkken ana döngünün kare süresi bugünkünden en çok 0,3 ms fazla.
- Lighthouse erişilebilirlik puanı düşmüyor.

---

### Faz 22: Görev sistemi

**Sonuç (tamamlandı, 2026-12-23):**
- **Makine:** `src/game/missions/machine.js`. Dört tür: teslimat, kurtarma, kovalama, fotoğraf. Süre, kalan zaman, yıldız (`stars(time, par)`) ve tarayıcıda kayıt (`swing-missions`).
- **Sahne:** `src/game/missions/index.js`. Paket, yardım bekleyen kişi, dron, altın halka ve camgöbeği hedef ışığı; pankart ve yıldızlı sonuç kartı (fotoğraf görevinde küçük resimle).
- **Veri:** `src/cities/missions/<şehir>.js`, 13 şehirde 3'er görev, toplam 39. Noktalar şehrin parkurundan türetilir ve 1,2 saniye sonra çatıya oturtulur.
- **Menü:** duraklatma menüsünde "Missions"; görev sürerken "Give up mission".
- Görevler yarış motoruna ve skor tablosuna dokunmaz (testle doğrulandı).
- **Test:** `test/missions.test.mjs` (7 test).

**Durum:**
- Yarış rotası `src/game/routes/` altında.
- Oyuncunun yaptığı parkurlar `src/game/courses/` altında. Küre ve işaret çizimleri (`courses/marks.js`), başlangıç küresi ve hayalet kabuk zaten var.
- Kayıp eskiz sayfaları (`src/game/pages.js`) şehir başına 20 toplanabilir nesneyi yerleştirme kalıbını içeriyor.

**Tasarım ilkesi:** Görevler motoru değiştirmez. Oyuncu bugünkü hareketlerle görevi yapar; görev yalnız konum, süre ve eylem (tuş) izler. Böylece skor tablosu etkilenmez.

**Görev türleri** (dördü de yalnız izleme ile):
1. **Teslimat:**
   - A noktasındaki çatıda paket belirir. Yaklaşınca paket alınır (otomatik).
   - B noktasına süre içinde gidilir.
   - Paket oyuncunun sırtında küçük bir ikon olarak görünür.
   - Suya düşersen paket ıslanır ve süre 5 saniye azalır. Ceza bu kadar; görev bitmez.
2. **Kurtarma:**
   - Bir çatı kenarında yardım bekleyen biri var: yaya modeli, el sallıyor.
   - Oyuncu yanına inip 1 saniye "E" tutar. Ekranda dolum halkası görünür; kişi güvenli yere ışınlanmaz, bir ip ile aşağı iner (görsel).
   - Üç kişi kurtarılınca görev biter.
3. **Kovalama:**
   - Bir uçurtma ya da drone önceden çizilmiş bir eğri üzerinde ilerler.
   - Oyuncu 8 m içine girerse yakalar.
   - Hız eğrisi oyuncunun ortalama sallanma hızının %85'i; oyuncu iyiyse yetişir, değilse görev zaman aşımıyla biter.
4. **Fotoğraf noktası:**
   - Simge yapıya bakan bir bölge işaretlidir.
   - Oyuncu bölgede ve kamera yapıya 20°'den yakın bakarken "G" (mevcut fotoğraf tuşu) basar.
   - Fotoğraf görevin kartına yapışır.

**Veri:** `src/cities/missions/<şehir>.js`. Her şehir için 3 görev (en az iki farklı tür): noktalar, süre, metinler.
- Noktalar şehrin plan verisinden çatı yüksekliğiyle doğrulanır. Test, her noktanın bir çatı ya da zemin üstünde olduğunu ve başlangıç platformundan 2,5 km içinde kaldığını kontrol eder.

**Arayüz:**
- Duraklatma menüsüne "Missions" düğmesi.
- Başlık sayfasında şehir kartında "Missions 1 / 3" sayacı.
- Görev başlarken ekranın üstünde çizgi roman paneli gibi açılan bir başlık: 0,4 saniye baskı kayması, sonra sabit.
- Hedef yönü mevcut kontrol noktası okuyla gösterilir.
- Bitince sonuç kartı (`panel.results` kalıbı): süre, yıldız (3 kademe).

**Kayıt:** ilerleme `localStorage` içinde (`swing-missions`), sunucuya gitmez.

**Kabul:**
- Her şehirde 3 görev oynanabilir.
- Görev açıkken yarış ve combo bozulmaz.
- Görev sırasında `PHYSICS_VERSION` değişmez.
- `test/missions.test.mjs` görev durum makinesini uçtan uca dener: başla, ilerle, zaman aşımı, bitiş.

---

### Faz 23: Hayalet yarış

**Sonuç (tamamlandı, 2026-12-23):**
- **Kayıt:** `src/game/ghost/trace.js`. 20 Hz örnek, ilk kare Float32, sonrası 2 cm adımlı int16 farklar (hata geri beslemeli), base64. 90 saniyelik bir koşu 14 KB ham, 18,8 KB base64; geri okuma hatası 0,3 m ve 1° altında.
- **Çizim:** `src/game/ghost/index.js`. Kahramanın kopyası yerine %35 opak camgöbeği bir siluet ve 30 noktalık iz çizgisi; Low kademede nokta ve çizgi. Yalnız rekor koşu kaydedilir (`swing-ghost-<parkur sürümü>`).
- **Ayar:** "Ghost" (`swing-ghost-on`).
- **Test:** `test/ghost.test.mjs` (3 test).

**Durum:** `src/game/attempts.js` her yarış denemesinin anonim kaydını tutuyor, ama konum izi yok.

**Yapılacaklar:**
1. **Kayıt:** yarış sürerken oyuncunun konumu ve yönü 20 Hz'de örneklenir.
   - Bir önceki örneğe göre farklar 2 cm ve 1° hassasiyetle int16'ya sıkıştırılır.
   - 90 saniyelik koşu yaklaşık 1.800 örnek × 8 bayt ≈ 14 KB eder; base64 ile `localStorage` içine şehir başına bir kayıt yazılır.
   - Yalnız şehir rekoru kırıldığında kaydedilir.
2. **Çizim:**
   - Hayalet, oyuncunun kendi kahramanının yarı saydam bir kopyasıdır: %35 opaklık, cyan baskı plakası.
   - Poz için `movement.js` hız ve yöne göre seçim yapar; motor çalışmaz, yalnız çizim pozu.
   - Kopyanın maliyeti yüksekse ikinci seviye: tek renk silüet ve ip çizgisi.
   - Low kalitede yalnız ip çizgisi ve bir nokta.
3. **Ayar:** "Ghost: On / Off". Varsayılan On, ama yalnız kayıt varsa görünür.
4. Hayalet çarpışmaz, ses çıkarmaz, combo almaz.

**Kabul:**
- Rekor koşusundan sonra aynı şehirde yeniden başlanınca hayalet aynı yolu ±0,3 m içinde izliyor (test: kaydedilen ve çözülen iz arasındaki en büyük fark).
- Çizim maliyeti 0,4 ms altında.

**Sonra (bu planın dışında):** skor tablosu birincisinin hayaleti. Sunucuda iz saklamak gerekir; `serve.mjs` ve SQLite şeması ayrı bir iştir.

---

### Faz 24: Süzülme ve sapan fırlatma (fizik sürümü 2.7)

**Sonuç (kod tamamlandı, his onayı bekliyor, 2026-12-23):**
- **Hareket:** `src/game/motion/glide.js`, motor `PHYSICS_VERSION = '2.7'`.
  - Süzülme: düşerken zıplama 0,3 saniye basılı tutulunca açılır. Düşüş 6 m/s'ye yumuşar, yatay hız 6–24 m/s arasında kalır, yön yavaşça döner. Sokağa ya da suya 4 m kala kendiliğinden kapanır; bir ip tutulurken ya da dalışta açılmaz.
  - Sapan: çatıda sallanma tuşu ve çubuk geri. 0,8 saniyede gerilir, en çok 32 m/s fırlatır, sonra 3 saniye dinlenir; 0,15 saniyeden kısa çekiş fırlatmaz.
  - Kamera geri çekilir (konforda çekilmez), süzülmede kollar açık poz, iki yeni ses (`src/sound/moves.js`).
- **Bit kimliği:** yeni girişler kullanılmayan koşular 2.6 ile bit bit aynı. `test/fixtures/motor-runs.mjs` beş koşunun hash'i 2532503326, glide eklendikten sonra da aynı.
- **Skor tablosu (karar 3):** önerilen yol uygulandı, 2.7 koşuları ayrı şeritte. `src/game/routes/lane.js` (`laneOf`), sunucuda `'<tarih>~2.7'` ve `'all~2.7'` tabloları; panelde "2.7 · Glide" ve "Classic" sekmeleri. Eski koşular Classic'te kalır, parkur sürüm anahtarları değişmedi.
- **Ertelenenler:** sapanın iki ip görseli çizilmedi; dokunmatikte sapan için ayrı tuş yok; topluluk parkurlarının gönderimi (`worker/community.js`) şeride ayrılmıyor. Modlar yeni mod adı yerine `action.glide` ve `action.sling` bayraklarıyla tutuldu.
- **Kutluhan'ın onayı bekleniyor:** süzülme ve sapanın hissi, oyun testiyle (en iyi sürenin %5'ten fazla değişmemesi kuralı).
- **Test:** `test/motor-glide.test.mjs` (7 test).

**Durum:**
- `motor.js` 51 KB, sallanma, duvar koşusu, dalış ve yüzmeyi yönetiyor.
- `src/player/descent.js` ve `coast.js` iniş ve süzülmeye yakın pozlar içeriyor.
- `PHYSICS_VERSION = '2.6'`.

**Tasarım:**
1. **Süzülme:**
   - Havada, ip bağlı değilken ve düşerken "Space" basılı tutulursa kahraman kollarını açar.
   - Düşüş hızı en çok 6 m/s'ye iner. İleri hız yavaşça %92'ye söner (havada sürüklenme). Yön tuşlarıyla geniş yaylar çizilir.
   - Sallanmadan daha yavaştır: amaç uzun inişler ve keşiftir, rekor değil.
   - Suya ya da zemine yaklaşınca otomatik kapanır.
2. **Sapan:**
   - Yerde ya da çatı kenarında "E" ve geri yön birlikte basılı tutulursa iki ip öne atılır ve 0,8 saniyede gerilir.
   - Bırakınca baktığın yöne fırlatılırsın. Hız en çok 32 m/s, bekleme süresi 3 saniye.
   - Gerilim sırasında kamera hafifçe geri çekilir; Comfort'ta çekilmez.

**Uygulama sırası:**
1. Önce `scripts/replay.mjs` ile bugünkü yarış girdilerinden 5 kayıt alınır: bitiş süreleri ve son konumlar.
2. Hareketler `motor.js` içine ayrı durumlar (`mode:'glide'`, `mode:'sling'`) olarak eklenir. Mevcut durumların koduna dokunulmaz.
3. Aynı 5 kayıt yeniden oynatılır. Yeni tuşlar kullanılmadığı için sonuç bit bit aynı olmalıdır. Değilse yeni kod mevcut yolları etkiliyor demektir; düzeltilmeden ilerlenmez.
4. `PHYSICS_VERSION` '2.7' yapılır. Skor tablosunda 2.7 satırları ayrı gösterilir; 2.6 satırları "classic" etiketiyle kalır.
5. Pozlar `acrobat.js` ve `descent.js` üzerinden (kanat açma, gerilme ve fırlatma pozları), sesler `sound/` altında (rüzgâr uğultusu, ip gerilme gıcırtısı; Web Audio sentezi).
6. Kontroller ekranına (`overlay.js`) iki yeni ipucu. Dokunmatikte süzülme zıplama düğmesini basılı tutmaktır, sapan için yeni bir düğme eklenir.

**Kabul:**
- Yeni tuşlar kullanılmadan eski koşular bit bit aynı.
- Süzülme ve sapan hiçbir yarış rotasında en iyi süreyi bugünkü en iyiden %5'ten fazla düşürmüyor. Bu, Kutluhan'ın oynayarak ya da replay ile ölçülür; düşürüyorsa parametreler ayarlanır.
- `test/motor-glide.test.mjs` sınırları dener: en düşük düşüş hızı, sapan bekleme süresi, suya girince kapanma.

**Risk:** Sallanma hissinin bozulması. Bu yüzden faz iki alt teslimle ilerler: önce yalnız süzülme ve Kutluhan'ın onayı, sonra sapan.

---

### Faz 25: Yaya tepkileri

**Sonuç (tamamlandı, 2026-12-23):**
- **Tepki:** `src/world/sidewalk/cheer.js`. Oyuncu 10 m içine inince ya da 8 m'den alçak geçince 40 m içindeki en yakın en çok 6 yaya 2–4 saniye durur: bakar, el sallar ya da telefonu kaldırır; kombo ×5'in üstündeyken alkışlar. Sonra kaldığı yerden yürüyüşe döner ve 6 saniye yeniden tepki vermez.
- **Yol:** yaya konumu zamanın işlevi olduğu için durma, rota saatini geri çekerek yapılır; yaya rotadan çıkmaz, yola ya da binaya girmez.
- **Poz:** `sidewalk/pose.js` içinde, mevcut poz dokusuyla. Figür başına yeni çizim yok; telefon flaşları altısı tek bir nokta çiziminde, hareket konforunda flaş yok.
- **Süre:** 300 yayalık sahnede kare başına 0,011 ms (kabul sınırı 0,3 ms).
- **Ertelenen:** kurtarma görevindeki kişi henüz bu sistemi kullanmıyor; kendi el sallama modelini koruyor.
- **Test:** `test/cheer.test.mjs` (5 test).

**Durum:** Yayalar `src/world/sidewalk/` ve `src/island/traffic/people.js` ile kaldırımda yürüyor, pozlar `sidewalk/pose.js` içinde. Tepki yok.

**Yapılacaklar:**
1. Oyuncu 10 m içine indiğinde ya da 8 m'den alçak geçtiğinde en yakın en çok 6 yaya tepki verir. Tepki 2–4 saniye sürer, sonra yürüyüşe dönülür. Tepkiler:
   - durup bakmak ve başı takip ettirmek,
   - el sallamak,
   - telefonu kaldırıp fotoğraf çekmek (küçük bir flaş, Comfort'ta yok),
   - combo ×5 üstündeyken alkışlamak.
2. Tepki yalnız oyuncunun 40 m çevresindeki yayalarda hesaplanır. Örnekli (instanced) çizimde poz parametresi `instance` özniteliğine yazılır; yeni draw call yoktur.
3. Kurtarma görevindeki "yardım bekleyen kişi" bu sistemi kullanır (Faz 22 ile ortak).

**Kabul:**
- Yaya tepkisi açıkken ana iş parçacığı süresi 0,3 ms'den fazla artmıyor.
- Yayalar yola ya da binaya girmiyor (mevcut rota testleri geçiyor).

---

### Faz 26: Şehre özgü sokak sesleri

**Sonuç (tamamlandı, 2026-12-23):**
- **Sentez:** `scripts/sound/streets.mjs`, `npm run sound` (ya da `npm run sound -- streets`). 13 şehrin her birine bir sokak yatağı, hepsi gürültü ve osilatörden, dışarıdan dosya yok. Ortak trafik ve bina uğultusunun üstüne şehrin sesi: İstanbul'da martı, uzak vapur motoru ve kalabalık; Tokyo'da gerçek geçitlere benzemeyen iki tonlu bir sinyal ve tren; Paris'te kafe tabakları ve scooter; Amsterdam'da bisiklet zili ve kanal suyu; Dubai'de klima uğultusu ve rüzgâr.
- **Boyut:** 22 saniyelik kesintisiz döngü, mono 64 kbps, her biri yaklaşık 164 KB. Döngü 24 saniye yerine 22: `foley/dsp.mjs` içindeki `drift()` tablosu 24 saniyeyi kapsar.
- **Yükleme:** `src/sound/streets.js` yalnız oynanan şehrin dosyasını ilk sesle birlikte getirir (tarayıcıda yalnız `street-paris` yüklendiği görüldü). Efekt karıştırıcısına bağlı; gece, yağmur ve yükseklik seviyesini düşürür.
- **Test:** `test/sound.test.mjs` içine 3 test: her şehrin yatağı var ve 300 KB altında, döngü dikişsiz ve şehirler birbirinden farklı, yalnız seçilen şehir yükleniyor.

**Durum:**
- Şehir vurguları (`src/sound/accents.js`) var: İstanbul'da vapur düdüğü, Londra'da çan ve diğerleri.
- Sokak yatağı tüm şehirlerde ortak tek bir mp3.

**Yapılacaklar:**
1. `scripts/sound/` FFmpeg sentezleyicisi ile şehir başına bir sokak yatağı. Hepsi özgün, dosya dışarıdan gelmez:
   - İstanbul: martı, uzak vapur motoru, kalabalık uğultusu.
   - Tokyo: yaya geçidi melodisine benzemeyen özgün bir sinyal ritmi, tren uğultusu.
   - Paris: kafe tabak sesi, scooter.
   - Amsterdam: bisiklet zili tıkırtısı ve su.
   - Dubai: klima uğultusu ve rüzgâr.
2. Dosyalar tembel yüklenir: yalnız oynanan şehrin yatağı. Boyut 300 KB altı (mono, 64 kbps).
3. Yağmur sesi (Faz 12) ve gece (Faz 10) yatağın seviyesini zaten değiştiriyor; yeni yataklar aynı karıştırıcıya bağlanır.

**Kabul:**
- `npm run sound` tüm yatakları yeniden üretiyor.
- `test/sound.test.mjs` her şehrin bir yatağı olduğunu doğruluyor.
- İlk tuştan sonra ses çalıyor (tarayıcı testi `qa.audible()`).

---

### Faz 27: TR/EN arayüz ve tuş atama

**Sonuç (tamamlandı, 2026-12-23):**
- **Sözlük:** `src/i18n/en.js` ve `src/i18n/tr.js`, 286 anahtar. Anahtar metnin İngilizcesidir; `{0}` gibi boşluklar doldurulan sayı ya da adlar içindir ve dolan parça da sözlükteyse o da çevrilir.
- **Çeviri yolu:** `src/i18n/index.js`. Oyun arayüzünü İngilizce yazmaya devam eder; Türkçede sayfaya giren her metin ve ekran okuyucu etiketi yerinde çevrilir, sonradan değişenler de (`MutationObserver`). Böylece metinler dosyalara dağılmadan tek sözlükte durur.
- **Dil:** `navigator.language` ile seçilir, `swing-lang` ile kalır, `?lang=tr` ile denenir. Ayar başlık sayfasında ve menüde "Language: English / Türkçe"; değişince sayfa yeni dilde açılır. Logo her dilde kendi yazımını korur.
- **Tuş atama:** `src/game/input/keys.js`. Başlık sayfasının Controls sayfasında 12 ana tuş düğme olarak durur; tıklayıp yeni tuşa basınca değişir, aynı tuştaki iki eylem kırmızı yanar, "Default keys" geri döndürür. Kayıt `swing-keys`, yalnız varsayılandan farklı olanlar. Yedek tuşlar (oklar, Ctrl, T, P, Escape) sabit kalır.
- **Kontrol:** tarayıcıda Türkçe başlık sayfası, Controls, Settings ve oyun içi menü tarandı, sözlükte olup çevrilmeden kalan metin yok. 390 px telefonda metinler sarıyor, sekme şeridi zaten yatay kayıyor.
- **Test:** `test/i18n.test.mjs` (6 test).

**Yapılacaklar:**
1. **Sözlük:** `src/i18n/en.js` ve `src/i18n/tr.js`.
   - Arayüzdeki yaklaşık 290 metin tek seferde taşınır: kontrol ipuçları, menü, başlık sayfası, sonuç kartı, görevler.
   - Dil `navigator.language` ile seçilir; başlık sayfasında ve menüde "Language: English / Türkçe" ayarı.
   - Kahraman tanıtım satırları (`about`) da iki dillidir.
   - Test: iki sözlüğün anahtar kümesi aynı; arayüzde sözlük dışı metin kalmadı (`test/i18n.test.mjs`, DOM'dan metin tarayarak).
2. **Tuş atama:**
   - "Controls" sekmesinde her eylemin yanında tuş.
   - Tıklayıp yeni tuşa basınca değişir; çakışma olursa iki tuş da kırmızı yanar.
   - Varsayılana dön düğmesi.
   - Kayıt `swing-keys`.
   - Oyun kumandası ve dokunmatik bu fazın dışında.

**Kabul:**
- Türkçe arayüzde taşan ya da kırılan metin yok (Türkçe metinler İngilizceden ortalama %15 uzun; 390 px telefon görüntüsüyle kontrol edilir).
- Atanmış tuşlar sayfa yenilenince korunuyor.

---

### Faz 28: Gerçek cihaz turu

**Durum (hazır, tur Kutluhan'da, 2026-12-23):** kontrol listesi ve ölçüm tablosu `docs/CIHAZ-TURU.md` içinde.

**Faz 28 bulguları:** (tur yapıldıkça buraya yazılır)

Bu faz Kutluhan'ın elindedir. Claude Code yalnız kontrol listesini ve ölçüm sayfasını hazırlar:

- iPhone (Safari) ve iPad'de her şehirde 2 dakika oynama.
- `?hud` ile FPS ve sıcaklık hissi.
- Başlık sayfası, küre ve dönen kahraman.
- Görev ve hayalet.
- Ses ilk dokunuşta başlıyor mu?

Bulunan her sorun bu belgeye "Faz 28 bulguları" başlığıyla yazılır ve ayrı iş olarak açılır.

---

## 6. Kararlar ve açık sorular

1. **Kostüm kilitleri bu planda yok.** Önceki kararla karakterler herkese açık kalır; görev yıldızları yalnız kozmetik bir rozet verir.
2. **Şehir tarzı onayı şehir şehir alınır.** Kutluhan bir şehrin tarzını beğenmezse o şehir Classic'te kalır; plan bu yüzden şehirleri ayrı alt faz olarak ele alır. **Uygulanan (2026-12-23):** her şehir kendi tarzıyla açık, "City style: Classic" hepsini klasiğe döndürür; beğenilmeyen şehir için `cities/looks.js` içindeki `sign` alanı silinir.
3. **Süzülme ve sapanın skor tablosuna etkisi.** 2.7 satırlarının 2.6 satırlarından ayrı mı gösterileceği, yoksa ortak tabloda mı tutulacağı Faz 24 başında Kutluhan'a sorulur. Önerilen: ayrı sekme. **Uygulanan (2026-12-23):** ayrı sekme ("2.7 · Glide" ve "Classic"); Kutluhan'ın onayı bekleniyor.
4. **Dönen kahraman için canlı 3B.** Sprite şeridi yeterli bulunmazsa, ikinci aşamada ana WebGL bağlamında makas (scissor) ile portre bölgesine canlı çizim denenebilir. Bu, başlık sayfasındaki bulanıklık filtresinin şadere taşınmasını gerektirir ve ayrı bir iştir.

## 7. Kaynaklar

- Natural Earth 110m kıyı verisi: kamu malı, naturalearthdata.com.
- Tür referansları yalnız mekanik ve his için: konsol sallanma oyunları (süzülme ve fırlatma ritmi), Jet Set Radio (şehir kimliği ve ses), Mirror's Edge (akış). İçerik, karakter ya da görsel kopyalanmaz.
- Proje içi: `GELISTIRME-PLANI.md` (Faz 0–7 sonuçları), `GELISTIRME-PLANI-2.md` (Faz 8–16, titreme ve performans dersleri), `PERFORMANS-GUVENLIK.md`.
