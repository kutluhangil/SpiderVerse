# SpiderVerse — Denetim Raporu ve Geliştirme Planı

> Tarih: 2026-12-16 · Hazırlayan: Claude Code (Opus 5.5) · Kapsam: tüm repo, 3 commit (`146e78f`, `8f96610`, `eaf17c7`)
> Çalışma ortamı: **yalnız localhost** (`http://127.0.0.1:4173`). Ev sunucusuna yayın en son faz (Faz 7), ayrıca onayla.
> Kural: her faz sonunda `npm run test:activity` + `npm run build` + tarayıcıda görsel kontrol. Commit/push yalnız açık izinle.

---

## 1. Özet

Oyunun çekirdeği (upstream swingverse'ten gelen boyalı render, sallanma fiziği, Manhattan ve Sunset City) çok güçlü. Antigravity'nin eklediği üç katman (11 dünya şehri, 7 karakter, gamepad) **çalışıyor ama yarım**:

| Alan | Durum | Kanıt |
| :--- | :--- | :--- |
| Telif / marka | Kabul edildi (hayran projesi) | Proje adı, 5 karakter adı ve tasarımı Marvel/Sony'ye ait; README'de "Marvel's Spider-Man" geçiyor (23 dosyada ilgili terim) |
| Upstream kalıntıları | Temizlenmemiş | `.github/FUNDING.yml` upstream yazarına bağış yönlendiriyor; `SIGNUP_URL` varsayılanı `api.earthtojake.com`; "Made with RenderBoy" reklamı (`src/renderboy.js`); `LICENSE` yalnız upstream telif satırı |
| Testler | **10 / 650 kırık** | `cities`, `island-course`, `menu`, `renderboy`, `community`, `courses` testleri; varsayılan şehir artık `sunset` ama test `manhattan` bekliyor vb. |
| Ölü kod | Var | `tam/nia/kai` modülleri, `*-features.js`, `art/people/{tam,nia,kai}.webp`, `scripts/people/{tam,nia,kai}.json` hiçbir yerden çağrılmıyor |
| Dünya şehirleri görsel kalitesi | Manhattan'ın gerisinde | Ekran görüntüleri: İstanbul ve Paris'te cepheler Manhattan tuğla ızgarasının kopyası, çatılar çıplak, zemin düz, her şehirde aynı turuncu sonbahar ağacı |
| Başlangıç noktaları | Belgeyle çelişiyor | DEVELOPMENT.md "Paris'te 330 m Eyfel tepesinden başlangıç" diyor; oyunda oyuncu **166 m'lik genel sekizgen pusula sütununda** başlıyor (İstanbul 110 m, Manhattan 239 m, hepsi aynı sütun) |
| Yükleme süresi | Yavaş | Yerel Playwright ölçümü: İstanbul < 20 sn, Manhattan ~45 sn, Paris ~55 sn (headless Chromium yazılım GPU kullanabilir; gerçek Chrome'da yeniden ölçülecek). `out/build` 81 MB |
| Belgeler | Kısmen yanlış | "Canlı production sunucuda 13/13 PASS" ifadesi aslında yerel önizleme; yayın Cloudflare Workers'a göre kurulu (kurala aykırı) |
| Yayın altyapısı | Yanlış hedef | `wrangler.jsonc` + D1 + R2 + Worker. Hedef: ev sunucusu, Docker, Cloudflare Tunnel |

İyi haber: `scripts/serve.mjs` Worker'ı Node içinde zaten çalıştırıyor ve `scripts/d1.mjs` (eskiden `test/d1.mjs`) Node SQLite üstünde bir D1 taklidi içeriyor. Ev sunucusuna geçiş için gereken parçaların çoğu repoda hazır.

---

## 2. Adlar: Karar

**2026-12-17 kararı:** Proje kâr amacı gütmeyen, herkese açık bir hayran projesi. Ad ve kostüm değişikliği **yapılmıyor**. Proje adı **SpiderVerse**, karakterler (Spider-Man, Miles, Gwen, Symbiote, 2099) ve tasarımları birebir korunur. Kısa bir deneme (WebVerse adı, yeniden çizilmiş kostümler) geri alındı.

**2026-12-18 kararı:** Maskeli beş karakter (Spider-Man, Miles, Gwen, Symbiote, 2099) görüntü kalitesi yetersiz bulunduğu için kaldırıldı. Yerlerine Atlas ve Sora kalitesinde, yüzü açık beş özgün karakter geldi: Nova, Rafa, Ilse, Deniz, Juno. Proje adı SpiderVerse olarak kalır.

README'de upstream (swingverse, Thompson Labs, MIT) atfı ve "hayran projesi, Marvel/Sony ile bağı yok" notu yer alır.

---

## 3. Eksikler ve Yarım Kalanlar (ayrıntı)

### 3.1 Kırık testler (10)
| Test | Muhtemel neden |
| :--- | :--- |
| `cities.test.mjs:18,…` | Varsayılan şehir `manhattan` → `sunset` olmuş; şehir adları yeni registry'ye göre |
| `island-course.test.mjs:67` | Rota artık yalnız adada değil, her stream şehrinde açılıyor; test güncellenmeli ya da davranış kasıtlı değilse düzeltilmeli |
| `menu.test.mjs:17` | Duraklat kartı düzeni değişmiş (Get Updates) |
| `renderboy.test.mjs` ×3 | RenderBoy kredisi metni değişmiş; Faz 0'da kredi tamamen kaldırılacak, testler buna göre yeniden yazılacak |
| `community.test.mjs:389`, `courses` ×2 | Şehir listesi 13'e çıkınca Worker'ın rota anahtarları ve "veritabanı yok → 204" yolu kaymış |

### 3.2 Upstream kalıntıları
- `.github/FUNDING.yml` → upstream yazarına bağış yönlendiriyor. **Silinir** ya da senin hesabına çevrilir.
- `vite.config.js:252` `SIGNUP_URL` varsayılanı `https://api.earthtojake.com/subscribe` → kaldırılır. `SIGNUP=on` iken URL zorunlu olur.
- `src/renderboy.js`, `screen.css` içindeki `.renderboy`, `ink.js`, `overlay.js` → upstream'in kendi ürününün reklamı. **Kaldırılır** (veya kendi "Made by kutluhangil" kredine çevrilir).
- `src/game/routes/names.js:24` rezerve adlarda `earthtojake` → `kutluhangil` eklenir.
- `docs/preview.webp` ve `docs/screenshot.jpg` (upstream görselleri) silindi; README görselleri `docs/media/` altında. `share/card.jpg` oyun içi render olduğu için kalır.
- `LICENSE` → MIT gereği Thompson Labs satırı **kalır**, altına `Copyright (c) 2026 Kutluhan Gül` eklenir.

### 3.3 Ölü kod
- `src/player/people/{tam,nia,kai}.js` + `*-features.js`, `art/people/{tam,nia,kai}.webp`, `scripts/people/{tam,nia,kai}.json` → silinir (`person.py` yalnız JSON ile çalıştığı için kayıp yok).

### 3.4 Dünya şehirleri: Manhattan ile görsel fark
Ekran görüntüleriyle doğrulanan farklar:
1. **Cephe kiti tek tip.** Tüm şehirler Manhattan tuğla ve pencere ızgarasını kullanıyor; İstanbul'da cam kuleler, Paris'te Haussmann taş cephe ve mansard çatı, Tokyo'da tabela ve neon yok.
2. **Çatılar çıplak.** Manhattan'da su tankları, kulübeler ve korkuluklar var; dünya şehirlerinde düz kutu (`roofTanks:false` ama yerine bir şey konmamış).
3. **Zemin düz gri-mor.** Kaldırım, yaya geçidi ve meydan dokusu Manhattan'daki kadar okunmuyor.
4. **Ağaç türü ve mevsim her yerde aynı** (turuncu sonbahar). Dubai'de palmiye, Tokyo'da kiraz ya da ginkgo, İstanbul'da çınar olmalı.
5. ~~Başlangıç sütunu genel.~~ **Düzeltme (2026-12-17):** Yanlış tespit. Oyuncu gerçekten simge yapının tepesinde başlıyor (Paris: Eyfel kafesinin üstündeki pusula platformu, yandan çekimle doğrulandı). Manhattan'daki pusula platformu bilinçli olarak her şehirde ortak imza.
6. **Su yüzeyi canlı değil.** Boğaz, Seine ve Thames'te tekne, vapur ya da köprü trafiği yok.

### 3.5 Performans
- Manhattan ve Paris'te ilk oynanabilir kare 45–55 sn (yerel, headless). Gerçek Chrome + GPU ile `perf.js` span'ları ve `?hud` kullanılarak yeniden ölçülecek.
- `out/build` 81 MB. Karo, `plan.json` (İstanbul 2,3 MB) ve `far-*.bin` dosyaları sıkıştırılmadan sunuluyor olabilir (Brotli kontrol edilecek).

### 3.6 Belgeler
- README ve DEVELOPMENT.md içindeki "production 13/13 PASS", "Eyfel tepesinden başlangıç" ve "640/650 PASS" gibi iddialar gerçeğe göre düzeltilir. Cloudflare Workers anlatımı ev sunucusu planıyla değiştirilir.

---

## 4. Araştırma: Bu Türde Ne Eksik?

Tür referansları (yalnız mekanik ve his; içerik kopyalanmaz): konsol sallanma oyunları, "Into the Spider-Verse" film dilinin genel teknikleri (yarım ton, kare atlatma, baskı kayması), Mirror's Edge (akış ve parkur), Tony Hawk (combo skoru), Jet Set Radio (şehir kimliği + müzik).

### 4.1 Grafik: "Verse" görsel dili
Film dilinin genel teknikleri, Marvel'e özgü öğe olmadan:
- **Kare atlatma (animating on twos):** Karakter pozu 12 fps'de, kamera ve dünya 60 fps'de. Hız arttıkça "ones"a geçer. Projede bunun için bir altyapı yok; `src/player/cadence.js` üzerinden yapılabilir. AnimatingOnTwos projesindeki deneyim buraya taşınabilir.
- **Baskı kayması (CMYK misregistration):** Hızlı dalışta ve ekran kenarlarında renk kanallarının 1–3 px kayması.
- **Mürekkep kontur:** Derinlik ve normal kenar tespitiyle karakter ve yakın binalara el çizimi çizgi. Uzakta kaybolur.
- **Hız çizgileri ve smear kareleri:** Yüksek hızda ekranın kenarında manga tarzı çizgiler; dönüşlerde tek karelik smear.
- **Onomatope yazıları:** "ZWIP", "FWOOSH", "THUD" gibi özgün ses yazıları, yerde ve havada kısa süreli.
- **Her şehir ayrı bir evren, ayrı bir çizim stili** (projenin en güçlü fikri): Manhattan klasik boya; İstanbul minyatür ve ebru dokusu; Tokyo cel-shade ve manga yarım tonu; Paris suluboya ve gravür; Berlin ekspresyonist tahta baskı; Dubai art deco altın; London mürekkep çizim (noir benzeri, gri tonlu). `src/render/look.js` zaten efekt seviyelerini preset olarak tutuyor, bu yüzden şehir başına bir "look" preseti tanımlamak doğal.
- **Şehirler arası boyut geçişi:** Şehir değiştirirken yükleme ekranı yerine glitch ve kâğıt yırtılması geçişi; arka planda karo akışı sürer.
- **Gece ve hava:** Gün batımı tek mod. Gece modu (pencere ışıkları zaten `radiance.js` içinde var), yağmur (ıslaklık için `wet.js` mevcut) ve sis eklenebilir.

### 4.2 Oynanış
| Özellik | Neden | Mevcut altyapı |
| :--- | :--- | :--- |
| **Hile combo puanı** | Akışı ödüllendirir; tekrar oynama sebebi | `src/player/tricks.js` var, puan ve çarpan yok |
| **Süzülme (web-wing / glide)** | Uzun mesafe ve yüksekten iniş zevki | `descent.js` ve `coast.js` genişletilebilir |
| **Sapan fırlatma** | İki bina arası gerilip fırlama | `strand.js` ip kısıtı uygun |
| **Koleksiyonlar** | Keşfi ödüllendirir: her şehirde 20 "kayıp eskiz sayfası" | Rota küreleri (`spheres.js`) yeniden kullanılabilir |
| **Şehir görevleri** | Kurtarma, teslimat (kurye), fotoğraf noktası, takip | `routes/` + `courses/` görev motoruna dönüştürülebilir |
| **Fotoğraf modu** | Paylaşım ve tanıtım; painterly motor bunu hak ediyor | Paylaşım kartı (`card.js`, `share.js`) mevcut |
| **İlerleme ve kostüm kilidi** | Uzun vadeli hedef: renkler ve kıyafetler görevle açılır | `closet.js`, `outfits.js` |
| **Başarımlar ve istatistik ekranı** | Toplam mesafe, en yüksek hız, en uzun combo | `stats.js` sayaçlar tutuyor |
| **Hayalet yarış** | Kendi en iyi koşunla yarışma | `attempts.js` koşuları kaydediyor; replay altyapısı var (`scripts/replay.mjs`) |
| **NPC tepkileri** | Yayalar el sallar, fotoğraf çeker, alkışlar | Yaya sistemi var, tepki yok |
| **Dünya haritası / küre seçici** | 13 şehri bir küre üstünden seçmek | Şehir seçici şu an açılır liste |

### 4.3 Ses ve müzik
- Şu an iki prosedürel mp3 var (`rooftops`, `crossings`).
- **Dinamik katmanlı müzik:** Hız ve yüksekliğe göre davul, bas ve melodi katmanları açılır.
- **Şehre özgü ambiyans:** İstanbul'da vapur düdüğü ve martılar, Tokyo'da geçit sinyali, Paris'te akordeon motifi, London'da Big Ben benzeri saat sesi (özgün).
- Mevcut FFmpeg sentezleyici (`scripts/sound/`) genişletilir; dışarıdan lisanslı dosya gerekmez.

### 4.4 Erişilebilirlik ve ayarlar
- Tuş ve buton yeniden atama, FOV ayarı, kamera sarsıntısı ve hız çizgisi kapatma (hareket hastalığı için).
- Renk körlüğü dostu rota rengi.
- Dil: arayüz şu an yalnız İngilizce; **TR/EN** seçimi.
- Dokunmatik zaten var (`pointers.js`). Mobilde ekran üstü buton düzeni gözden geçirilecek.

---

## 5. Faz Faz Uygulama Planı

Her faz bağımsız teslim edilebilir. Sıra etkiye göre seçildi: önce temizlik ve hukuk, sonra performans, sonra görsel kalite, sonra oynanış.

### Faz 0 — Temizlik ve Yerel Çalışma Düzeni
1. (Ad değişikliği iptal, bkz. Bölüm 2.)
2. Upstream kalıntılarını temizleme (Bölüm 3.2) ve ölü kodu silme (Bölüm 3.3).
3. 10 kırık testi düzeltme. Her biri için önce "davranış mı yanlış, test mi eski?" kararı verilir.
4. Yerel çalışma düzeni:
   - `npm run dev` → build + `serve.mjs --board`.
   - `--board` şu an bellekte tutuyor; `PLAY_DB=out/local/play.sqlite` ile kalıcı yerel SQLite seçeneği eklenir.
5. Cloudflare izlerini devre dışı bırakma: `deploy` script'i kaldırılır, `wrangler.jsonc` `docs/archive/` altına taşınır (Faz 7'de Docker'la değiştirilecek).
6. README ve DEVELOPMENT.md'yi gerçeğe göre düzeltme.
- **Kabul:** tüm testler geçer, `grep -ri "earthtojake\|renderboy"` kaynakta boş döner, 8 karakter menüden seçilebilir.

### Faz 1 — Performans ve Yükleme
1. Gerçek Chrome'da 13 şehir için ölçüm tablosu: ilk kare, ilk oynanabilir kare, ortalama ve 1% low FPS (`perf.js`, `probe.js`, `?hud`).
2. Karo önceliği: oyuncunun etrafındaki ilk 9 karo önce, `far-*.bin` ve `plan.json` sonra. Oyun, uzak şehir gelmeden başlar.
3. Sıkıştırma: `serve.mjs` içinde Brotli/gzip, uzun `Cache-Control` (dosya adları zaten hash'li).
4. Service Worker ile ikinci açılışta anında yükleme.
5. `plan.json` → ikili biçim ya da karo başına bölme (İstanbul 2,3 MB tek parça).
- **Kabul:** Manhattan ve Paris'te ilk oynanabilir kare < 10 sn (yerel, ilk açılış), < 3 sn (ikinci açılış).
- **Sonuç (2026-12-17, tamam):** Eski 45–55 sn ölçümü headless yazılım GPU'sundan geliyordu. Gerçek Chrome (Apple M6, Metal), boş önbellekle ilk oynanabilir kare: Dubai 1,7 sn, İstanbul 2,3–2,8 sn, Paris 2,6 sn, Sunset 2,7 sn, Manhattan 3,6–4,4 sn. Manhattan, Paris ve Hong Kong'da ortalama 60 FPS, 1% low 57 FPS. Karolar zaten sıkıştırılmış ikili (gzip kazancı yok) ve hash'li adlarla bir yıl önbellekte; bu yüzden Service Worker ve `plan.json` bölme gereksiz bulundu. `scripts/serve.mjs` metin yanıtlarını (JS, CSS, HTML, JSON) bir kez Brotli/gzip ile sıkıştırıp saklıyor; ev sunucusunun upload'ında JS ve JSON yaklaşık üçte bire iniyor (`test/serve-compress.test.mjs`).

### Faz 2 — Dünya Şehirlerinde Görsel Eşitlik
1. **Şehre özgü cephe kitleri** (`src/island/facade/` + `theme.js`):
   - İstanbul cam ve kompozit cephe ile eski apartman.
   - Paris Haussmann taş, balkon şeridi ve mansard çatı.
   - Tokyo tabela kutuları ve dikey neon.
   - Dubai cam ve altın.
   - London tuğla ve Portland taşı.
   - Amsterdam ve Rotterdam kanal evi alınlıkları.
2. **Çatı donatıları:** Şehir başına 4–6 prosedürel parça (klima, anten, güneş paneli, çatı bahçesi, helipad).
3. **Ağaç türleri ve mevsim:** Şehir başına tür paleti (çınar, palmiye, kiraz, ıhlamur).
4. ~~Gerçek simge yapı başlangıcı~~: zaten var (bkz. 3.4/5).
5. **Su trafiği:** Boğaz'da vapur, Seine'de bateau-mouche, Thames'te tekne. `traffic/` sistemi su yoluna genişletilir.
6. **Zemin dokusu:** Yaya geçidi, meydan taşı ve tramvay rayı.
- **Kabul:** Her şehirde 4 açıdan ekran görüntüsü alınır. Manhattan ile yan yana konunca "aynı oyunun aynı kalitedeki şehri" olarak okunur, ama şehir adı söylenmeden tanınır.
- **Sonuç (2026-12-17):**
  - Ağaç tepe renkleri şehre özgü (`src/island/theme.js` `TREE_HUES`): İstanbul çınar yeşili ve erguvan pembesi, Tokyo kiraz ve ginkgo, Dubai palmiye yeşili ve begonvil, Hong Kong banyan ve alev ağacı, Paris/Londra/Hollanda/Almanya yeşil ağırlıklı. Manhattan ve Chicago sonbaharda kalır.
  - Cephe bölgeleri şehre göre yeniden eşlenir (`cityDistrict`): Paris taş apartman ve masonry, Hollanda tuğla, Dubai açık taş ve cam, Tokyo ve Hong Kong boyalı ve cam.
  - Yangın merdiveni oranı şehre göre (`fireEscapes`): Paris, İstanbul, Dubai, Hollanda, Almanya 0; Chicago 1; diğerleri düşük.
  - Paris'te dikdörtgen çatılı eski binalara çinko mansard ve çatı pencereleri (`cityRoofs`, `world/borough/mint/roofs.js` `dormers`); taşma olmasın diye yalnız çatı halkası kütleyi ≥ %93 dolduran binalarda.
  - Capture yapısında sahne dosyası GET ile istendiği için `serve.mjs --build capture` bunu doğrudan sunar; yakın plan ekran görüntüleri `?proof` ve `window.study` ile alınabilir.
  - Ertelenen: su trafiği (vapur, bateau-mouche), şehre özgü sokak lambası ve trafik ışığı (hepsi hâlâ New York tipi), zemin dokusu.

### Faz 3 — "Verse" Görsel Dili
1. Karakterde kare atlatma: hız ve akrobasiye bağlı ones/twos geçişi.
2. Post-process seti: baskı kayması, mürekkep kontur, hız çizgileri, smear. Hepsi `look.js` seviyelerine bağlanır ve `quality.js` düşük modda kapatır.
3. Onomatope yazıları (özgün kelimeler, Barlow Condensed).
4. Şehir başına çizim stili presetleri (Bölüm 4.1).
5. Şehirler arası glitch ve yırtılma geçişi.
6. Gece modu ve yağmur (pause menüsünden seçilir).
- **Kabul:** Orta GPU'da (M-serisi entegre) 60 FPS korunur; efektlerin her biri tek tek kapatılabilir.
- **Sonuç (2026-12-17):**
  - Zaten vardı (denetimde gözden kaçmıştı): karakterde kare atlatma (`src/player/cadence.js`, akışa göre ones/twos/threes, `?twos=0` ile kapanır); mürekkep kontur, baskı kayması, hayalet plaka, yarım ton, tarama, hız çizgileri, patlama ve darbe paneli (`src/render/look.js`); gece modu (menüde).
  - Yeni: onomatope yazıları (`src/render/words.js`): hızlı ağ yakalamada "THWIP!", sert inişte "THUD!" / "WHAM!", dalışta "WHOOSH!". Saniyede en çok bir tane, efekt seviyesi kapalıyken ve capture yapısında çıkmaz, azaltılmış harekette yalnız solarak görünür.
  - Yeni: şehir başına çizim preseti (`src/cities/looks.js`, `ctx.look.style()`): Tokyo manga yarım tonu ve neon, Londra mürekkep tarama, Paris suluboya ve katmanlı sis, Berlin/Frankfurt ağaç baskı, Dubai altın ve cam, Hong Kong neon, İstanbul parlak baskı, Hollanda yumuşak kanal ışığı.
  - Yeni: şehirler arası yırtılma geçişi (`src/rift.js`).
  - Ertelenen: yağmur.


### Faz 4 — Oynanış Derinliği
1. Combo puanı (`tricks.js`), süzülme ve sapan hareketleri.
2. Koleksiyon ve görev motoru: `routes/` genelleştirilir. Görev türleri: yarış, kurtarma, teslimat, fotoğraf noktası, koleksiyon.
3. İlerleme: kostüm, renk ve ip rengi kilitleri. Kayıt `localStorage`'da, sunucuda değil.
4. Fotoğraf modu: serbest kamera, filtre (şehir look'ları) ve çerçeve; paylaşım kartına bağlanır.
5. Başarımlar ve istatistik ekranı.
6. Hayalet yarış.
7. NPC tepkileri.
- **Kabul:** Her şehirde en az 1 yarış, 3 görev ve 20 koleksiyon; yeni hareketler için `motor.js` sürümü artırılır (zamanlı koşuların adil kalması için).
- **Sonuç (2026-12-17):**
  - Combo zinciri (`src/game/combo.js`, ekranda `src/game/input/combo.js`): havada art arda yapılan sallanma, duvar koşusu, atlama, dalış, takla ve uzun uçuş puan toplar. Çarpan her iki harekette bir artar (en çok ×10); yerde ya da suda yarım saniye durunca zincir kapanır, puan "+1.234" olarak patlar, şehir rekoru kırılırsa "CITY BEST" yazar. Yalnız izler: motoru ve süreyi değiştirmez. Takla sayacı `src/player/feats.js`'ten gelir.
  - Kayıp eskiz sayfaları (`src/game/pages.js`): her şehirde 20 sayfa, yarış rotasının iki yanında her ziyarette aynı yerde. Yükseklik oyuncu yaklaşınca yukarıdan ışın atılarak bulunur, su üstüne düşerse rotaya doğru çekilir. Uzaktan ince bir ışık sütunuyla seçilir; toplananlar tarayıcıda kalır.
  - Fotoğraf modu (`src/photo.js`): G tuşu o anki kareyi çizgi roman çerçevesine, şehir adı ve tarihle koyup PNG olarak indirir. Arayüz zaten H ile gizlenebiliyordu.
  - Duraklatma kartında şehrin ilerlemesi: "Sketch pages 3 / 20 · Best combo 4,780".
  - Ertelenen: süzülme ve sapan (motor fiziğini, dolayısıyla skor tablosunun adaletini değiştirir; `motor.js` sürüm artışıyla ayrı iş), görev motoru, kostüm kilitleri (karakterler herkese açık kalsın diye bilerek yapılmadı), hayalet yarış, NPC tepkileri.


### Faz 5 — Ses ve Müzik
1. Katmanlı dinamik müzik (FFmpeg sentezi, `scripts/sound/` genişletmesi).
2. Şehir ambiyansları.
3. Yeni hareketlerin sesleri (süzülme rüzgârı, sapan gerilimi, combo zil sesi).
- **Kabul:** `npm run sound` tüm dosyaları yeniden üretir; dışarıdan ses dosyası yok.
- **Sonuç (2026-12-17):**
  - Katmanlı dinamik müzik zaten vardı (denetimde gözden kaçmıştı): `src/sound/scene.js` yüksekliğe ve hıza göre `lift` katmanını, akışa göre `drive` davullarını ana parçanın üstüne bindiriyor.
  - Yeni: şehir vurguları (`src/sound/accents.js`). Hepsi Web Audio'da osilatör ve gürültüden üretilir, dosya yüklenmez. İstanbul'da vapur düdüğü ve martılar; Hong Kong'da düdük ve tramvay zili; Tokyo'da yaya geçidi sinyali; Londra'da kule çanı; Paris'te sokak akordeonu; Hollanda'da bisiklet zili; Almanya'da tramvay zili ve çan; Dubai'de çöl rüzgârı; Chicago'da gemi düdüğü. 18–38 saniyede bir, rastgele yönden çalar; ses kapalıyken çalmaz.
  - Yeni: combo kapanınca çarpanla yükselen zil (×4 ve üstünde akor).
  - Ertelenen: şehir başına ayrı sokak yatağı (`npm run sound` ile yeni mp3; bugünkü sokak sesleri tüm şehirlerde ortak).


### Faz 6 — Erişilebilirlik, Dil, Mobil
1. Tuş atama, FOV ve hareket hastalığı ayarları.
2. TR/EN arayüz (`navigator.language` + menü seçimi).
3. Mobil düzen kontrolü (gerçek iPhone ve iPad testi).
- **Kabul:** Tüm metinler bir sözlükten gelir; mobilde 30+ FPS.
- **Sonuç (2026-12-17):**
  - Yeni: duraklatma menüsünde iki ayar (`src/game/input/comfort.js`), ikisi de tarayıcıda saklanır.
    - **Comfort:** hızla gelen görüş genişlemesinin yalnız üçte birini bırakır. Hız çizgilerini, patlamaları, darbe panelini, inişte donan kareyi ve onomatope yazılarını kapatır (`look.calm()`). Böylece Faz 3'ün "her efekt kapatılabilir" kabulü de karşılandı.
    - **View:** görüş açısı Narrow / Normal / Wide (−6° / 0 / +8°), kameranın kendi çerçevesine eklenir.
  - Mobil düzen 390×844'te kontrol edildi: ayarlar 3×2 ızgaraya kırılıyor, taşma yok. Gerçek iPhone/iPad testi Kutluhan'da.
  - Ertelenen:
    - **TR/EN arayüz.** Arayüzde ~290 metin var; yarım çeviri iki dili karıştıracağı için sözlük tek seferde, ayrı bir işte kurulmalı.
    - **Tuş atama.**


### Faz 7 — Ev Sunucusu Yayını (en son, ayrı onayla)
- `sunucu-yayin` skill'i adımlarıyla:
  - `Dockerfile` (Node 24, `serve.mjs`, amd64 build).
  - D1 yerine kalıcı SQLite: `/srv/data/apps/spiderverse/play.sqlite`.
  - R2 yerine dosya sistemi arşivi.
  - Zamanlanmış recount.
  - Compose içinde `cloudflared`, adres `<ad>.kutluhangil.dev`.
- Worker'ın şifreli sahne teslimi (`src/delivery.js`) Node sunucusunda aynen çalışır; `serve.mjs` bunu zaten yapıyor.
- **Kabul:** Sunucuda `127.0.0.1` portu; dışarıya yalnız tünel açık; 13 şehir canlıda 0 konsol hatası.

---

## 6. Önerilen Sıra ve Tahmini Büyüklük

| Faz | Etki | Büyüklük |
| :--- | :--- | :--- |
| 0 Temizlik + ad | Hukuk riski biter, test yeşil | Orta (1 oturum) |
| 1 Performans | İlk izlenim | Orta |
| 2 Şehir eşitliği | En görünür kalite artışı | Büyük (şehir başına alt faz) |
| 3 Verse dili | Oyunun kimliği | Büyük |
| 4 Oynanış | Tekrar oynama | Büyük |
| 5 Ses | Atmosfer | Küçük-orta |
| 6 Erişilebilirlik | Kapsayıcılık | Küçük-orta |
| 7 Yayın | Canlıya çıkış | Orta |

**Hemen başlanabilecek tek adım:** Faz 0.
