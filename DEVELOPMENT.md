# SpiderVerse — Geliştirme, Mimari ve Yeniden İnşa Günlüğü

Bu belge, **SpiderVerse** projesinin hangi açık kaynak projeden nasıl başlandığını, analiz ve tersine mühendislik sürecini, 3B karakter / şehir / ses verilerinin nereden alınıp nasıl işlendiğini ve adım adım geliştirme planının nasıl uygulandığını şeffaf biçimde kaydeder.

---

## 1. Orijinal Kaynak Repo ve Nelerin Alındığı

Bu proje, **Thompson Labs LLC** tarafından **MIT Lisansı** ile yayınlanan açık kaynak **[earthtojake/swingverse](https://github.com/earthtojake/swingverse)** projesi temel alınarak geliştirilmiştir.

### Orijinal Repodan Alınan Temel Altyapı
- **WebGL 2 Boyanmış (Painterly) Render Motoru (`src/render/`):** Gün batımı / gece gökyüzü geçişleri, fırça dokusu (`tooth`/`fibre`), halftone nokta ekranı (`dotScreen`), güneş kenar ışığı (`glint`/`duskRim`/`nightRim`), sokak kanyonu gölgelemesi (`canyon.js`) ve dinamik gölge haritası (`shadows.js`).
- **Ağ Sallanma & Akrobasi Fiziği (`src/game/` & `src/player/`):** Sarkaç tabanlı ağ fiziği (`motor.js`, `fiber/`), duvar koşusu, köşe savrulması, nokta çekişi (*Web Zip*), dalış ivmesi ve prosedürel akrobatik iskelet animasyon çözücüleri (`movement.js`, `acrobat.js`, `cadence.js`, `phases.js`).
- **256 m Karo Akışı (Tile-Streaming) ve İlk İki Harita:**
  - **Manhattan (`src/island/`, `data/island/`):** Web Worker tabanlı karo yükleme, 3 kademeli cephe LOD (`coarse / mid / fine`), `plan.json` yol/kavşak/kaldırım/trafik/yaya sistemi ve `river.js` boyanmış su.
  - **Sunset City (`src/world/`):** Brooklyn esintili gün batımı şehri, asma köprü, raylı sistem ve başlangıç zirvesi.
- **Temel Karakter ve Varlık Boru Hattı:**
  - `Rook` ana karakterinin prosedürel terzilik (`tailor.js`), saç (`hair.js`), ayakkabı (`shoes.js`), yüz mimik shader'ı (`features.js`) ve Oklab renk dönüşümlü kıyafet sistemi (`wardrobe.js`).
  - `scripts/rig.py` (Blender iskelet/animasyon birleştirme), `scripts/pack.mjs` (meshopt sıkıştırmalı `pack.bin` paketleyici), `scripts/person.py` (MakeHuman/ICT-FaceKit tabanlı ek karakter üretici) ve `scripts/sound/` (FFmpeg prosedürel ses sentezleyici).

> Orijinal repoda yer alan üç ek karakter (`Tam`, `Nia`, `Kai`) kendi kadromuza **alınmadı**; onun yerine aşağıda detaylandırılan **7 tamamen özgün / Spider-Verse karakteri** sıfırdan tasarlandı ve üretildi.

---

## 2. Analiz ve Tersine Mühendislik Yaklaşımı (REA 7.1.0)

Proje başlangıcı **REA 7.1.0 (`reverse-engineer-anything`)** çalışma disipliniyle planlandı:
- **Summary-first & kanıta dayalı inceleme:** Orijinal proje açık kaynak (MIT) olduğu için derlenmiş binary decompile etmek yerine doğrudan kaynak ağaç, paket sözleşmeleri (`out/pack.bin`, `data/island/tX_Y.bin`, `plan.json`), Web Worker veri akışı, bind-space milimetre koordinat sistemi (`cuttingTable`) ve GLSL shader enjeksiyon noktaları incelendi.
- **Dışa bağımlı parçaların ayrıştırılması:** Repoda telif/boyut nedeniyle bulunmayan 3 parça tespit edildi ve yerel olarak yeniden üretildi:
  1. **Karakter temel iskeleti ve yürüyüş animasyonu** (`Carla.glb` & `Nathan.glb` → Renderpeople + Blender).
  2. **Oyun ses dosyaları** (`rooftops.mp3`, `crossings.mp3` → yerel FFmpeg sentezleyici).
  3. **Ek dünya şehirleri ve ek karakter paketleri** (`data/cities/*`, `out/people/*.bin`).
- **Sıfır regresyon kuralı:** Orijinal Manhattan, Sunset City ve `Rook` karakterinin görsel/fiziksel kalitesi bozulmadan tüm yeni şehirler ve karakterler eklenti/genişletme katmanlarıyla inşa edildi.

---

## 3. Temel 3B Karakter Rig'i, Blender ve Seslerin Üretimi

### Neden Blender ve Renderpeople Kullanıldı?
Oyundaki karakterlerin hiçbiri ekranda ham bir fotoğraf taraması olarak görünmez. [Renderpeople Free 3D People](https://renderpeople.com/free-3d-people/) sayfasından indirilen iki ücretsiz FBX arşivi yalnızca şu amaçla kullanıldı:
- `rp_carla_rigged_001_FBX.zip` → Oyunun tüm akrobatik animasyon çözücülerinin bağlı olduğu standart **iskelet (rig)**, eller, bacaklar ve yüz başlangıç geometrisi (`out/scans/Carla.glb`).
- `rp_nathan_animated_003_walking_FBX.zip` → Carla'nın A-pose iskeletine aktarılan **yürüyüş animasyon klipi** (`Walk`).

**Blender 5.2+** ve **ImageMagick**, `scripts/rig.py` betiğini başsız (`blender -b`) çalıştırarak bu iki FBX'i birleştirip `out/scans/Carla.glb` üretmek için kuruldu. Üzerindeki tüm kıyafetler, saçlar, ayakkabılar, maskeler ve yüz ifadeleri ise tamamen oyunun kendi Three.js + GLSL boyalı shader motoruyla çiziliyor.

### Sesler Nereden Geldi?
Dışarıdan hazır ses/müzik dosyası indirilmedi. `scripts/sound/` altındaki prosedürel ses sentezleyicileri ve yerel **FFmpeg** (`libmp3lame`) kullanılarak rüzgâr, ağ atışı, adım, şehir uğultusu ve kavşak ortam sesleri (`out/sound/rooftops.mp3`, `out/sound/crossings.mp3`) yerel olarak üretildi.

---

## 4. Faz Faz Geliştirme Planı ve Yapılanlar

### Faz A — İlk Kurulum, Çift Harita ve PS5 DualSense / Xbox Gamepad (Commit `146e78f`)
1. **Temel kurulum:** `out/scans/Carla.glb` üretildi, `npm run pack` ile sahne paketi (`out/pack.bin`), `npm run sound` ile sesler derlendi.
2. **Sunset City entegrasyonu:** Manhattan yanına ikinci harita olarak Sunset City eklendi ve şehir değiştirici kuruldu.
3. **PS5 DualSense & Xbox Gamepad desteği:**
   - Bağlı kontrolcüyü otomatik algılayan ve ekrandaki tuş ipuçlarını buna göre güncelleyen girdi katmanı yazıldı.
   - **PS5 *Marvel's Spider-Man*** tuş dizilimi uygulandı (`R2`/`RT` ağ & sprint, `×`/`A` zıpla & duvar tekmesi, `L2+R2` / `△` / `□` nokta çekişi, `L3`/`○` dalış, `R3` hedefe dön).
   - 360° analog hareket, karesel hassasiyetli sağ analog kamera ve çift motorlu (`dual-rumble` + `hapticActuators`) hız/gerilim duyarlı titreşim eklendi.
4. **İlk İstanbul (Levent) denemesi ve çıkarılan dersler:**
   - İlk prototipte zeminin altına düşme, binalarda titreşim, uzak mesafe ufuk bozulması ve sokak/trafik/yaya eksikliği tespit edildi.
   - Bu bulgular üzerine tek şehir yamalamak yerine **tüm dünya şehirlerini Manhattan ile birebir aynı motor kalitesine çıkaracak** genel bir boru hattı tasarlandı.

---

### Faz B — 11 Dünya Şehrinin Manhattan Kalitesine Çıkarılması (Commit `8f96610`)

#### B.0 — Motor Eşitliği (Core Engine Parity)
- **Zemin düşme hatasının kökten çözümü:** `src/island/land.js` içinde `landMaskPolys()` birleşim (union) rasterizatörü yazıldı (XOR çakışma deliklerini kaldırdı); `src/island/build.js` içindeki `buildBase()` tüm `kind === 0` kara poligonlarını çizecek şekilde genişletildi.
- **Uzak mesafe & ufuk çizgisi düzeltmesi:**
  - `src/cities/backdrop.js` ve `worker.js` (`kind === 'backdrop'`, `MAX_BACKDROP = 12000`) ile şehir merkezinin ±5.5 km dışına kadar gerçek kıyı/kara silueti ve boyanmış uzak bloklar eklendi (`worker.js`'deki `id` gölgeleme hatası giderildi).
  - `src/island/water/river.js` içine `uHorizonFade` eklendi ve `src/island/index.js` üzerinde `worldAir` (Manhattan'ın `manhattanAir`'ına dokunmadan) tanımlanarak su ve uzak blokların 4.2–13.2 km arasında gün batımı/gece gökyüzüne kusursuz erimesi sağlandı.
- **Dinamik gölge ve canlı yaşam:** 828 m Burj Khalifa gibi dev yapılar için dinamik `shadowFrame` tavanı, şehre özel taksi/otobüs boyama (`traffic/index.js`), park ağaçlandırması (`dress/tile.js` `dressCityParks`) ve yalnızca Manhattan'a özel sabit koordinat korumaları eklendi.

#### B.1 — Gerçek Açık 3B Veri Boru Hattı ve `plan.json` v3 Derleyicisi
Tüm 11 şehir için DuckDB (`spatial` + `httpfs`) tabanlı otomatik veri çekme ve derleme araçları (`tools/cities/`) geliştirildi:

| Veri Kaynağı | Kapsam ve Kullanım | Araç |
| :--- | :--- | :--- |
| **Overture Maps Foundation** (ODbL / CDLA-Permissive-2.0) | Tüm 11 şehir için bina taban poligonları, sokak/cadde bağlantıları (tek yön, genişlik, tünel filtresi), su kütleleri, kara ve park alanları (`ST_Difference(bbox, water)`) | `tools/cities/fetch-overture.mjs` |
| **TUM GlobalBuildingAtlas LoD1** | Uydu verisiyle tüm şehirlerde eksik bina yüksekliklerinin 1'e 1 tamamlanması (`assignHeightsOneToOne`) | `tools/cities/enrich-heights.mjs` |
| **Japonya MLIT Project PLATEAU** | Tokyo (Shinjuku · Shibuya · Roppongi) — **44.465** resmi devlet 3B bina yüksekliği | `tools/cities/fetch-tokyo.mjs` |
| **Fransa IGN Géoplateforme BD TOPO V3** | Paris (Eyfel · Champs-Élysées · La Défense) — **51.608** resmi 3B bina yüksekliği (12 karo) | `tools/cities/fetch-paris.mjs` |
| **Hollanda 3DBAG v20250903 LoD2.2** (CC BY 4.0) | `tile_index.fgb` toplu CityJSON karoları + EPSG:28992→WGS84 dönüşümüyle Rotterdam (**22.985**) ve Amsterdam (**53.166**) resmi 3B bina yükseklikleri (0 hatalı karo) | `tools/cities/fetch-3dbag.mjs` |
| **Manhattan (Mevcut)** | NYC Open Data (Footprints + PLUTO + Shoreline + Parks) | `tools/island/` |

- **`tools/cities/build-plan.mjs` (v3):** Her şehir için gerçek sokak ağından kavşaklar, kaldırımlar, trafik ışıkları, sokak lambaları, hareketli araç şeritleri (`9.117–37.742` araç/şehir), park eden arabalar (`21.576–90.980`/şehir) ve yaya blokları (`376–1.836`/şehir) üretir.
- **`tools/cities/compile.mjs` & `verify-city.mjs`:** 256 m `.bin` karoları, `plan.json`, `backdrop.json` üretir ve başlangıç noktasının kara üstünde olmasını (`originIsLand: true`), binaların kara kapsamını (`%99.8–100`) doğrular (`data/cities/` toplam **46 MB**, **5.513** karo).

#### B.2 — 11 Özel 3B Simge Yapı Modülü ve Zirve Başlangıçları
`src/cities/landmarks/` altında her şehir için prosedürel 3B simge yapılar (ve başlangıç zirvesi pusula platformları + `src/game/routes/*.js` yarış rotaları) yazıldı:
- **Paris:** Doğrudan **330 m Eyfel Kulesi** tepesinden başlangıç (Arc de Triomphe → Champs-Élysées → La Défense hattına bakan), Arc de Triomphe, Grande Arche, Tour First.
- **İstanbul:** Istanbul Sapphire (261 m) başlangıç zirvesi, 15 Temmuz Şehitler Köprüsü ve Levent–Maslak–Boğaz hattı (sarı taksiler).
- **Tokyo:** TMG İkiz Kuleler (258 m) başlangıcı, Tokyo Tower (333 m), Mode Gakuen Cocoon Tower.
- **Rotterdam & Amsterdam (1:1 gerçek ölçek):** De Zalmhaventoren (215 m), Erasmusbrug (139 m), De Rotterdam; Ito Tower (120 m), Rembrandttoren, A'DAM Toren.
- **Frankfurt & Berlin (1:1 gerçek ölçek):** Commerzbank Tower (298 m), Messeturm, Main Tower, ECB; Berliner Fernsehturm (368 m), Brandenburg Kapısı, Kollhoff-Tower (bej taksiler).
- **Chicago, Hong Kong, Dubai, Londra:** Willis Tower (470 m), Hancock Center, Trump Tower; Two IFC (418 m), ICC (484 m), Bank of China, Central Plaza (kırmızı taksiler); Burj Khalifa (828 m), Emirates Towers, Museum of the Future; 22 Bishopsgate (292 m), The Shard (310 m), Tower Bridge, Gherkin, Leadenhall, One Canada Square (siyah taksiler).

#### B.3 — Görsel Denetim ve Yerel Smoke Test
- 11 dünya şehrinin tamamında Playwright + Metal WebGL 2 ile 4'er açıdan (zirve, ufuk, geniş cadde, simge yapı) ekran görüntüsü alınıp gözle incelendi; serbest düşüş (`dy = 0`) doğrulandı.
- İncelemede yakalanan 3 görsel detay düzeltildi: Hong Kong `Two IFC` `suppressRadius` (`48 → 90`), Rotterdam `Erasmusbrug` kuzey rampası uzatması ve Amsterdam `Ito Tower` zirve yüksekliği (`112 → 120 m`).
- Tüm 13 şehir (`manhattan` + `sunset` + 11 dünya şehri) yerel önizleme sunucusunda (`127.0.0.1:4173`) `13/13 PASS` (`0` konsol/HTTP hatası) verdi.

---

### Faz C — Çoklu Karakter Motoru ve 8 Kişilik Kadro

Upstream'deki `Tam`, `Nia`, `Kai` karakterleri kopyalanmadı. Rook'un yanına, onunla aynı boyalı render kalitesinde, yüzü açık **7 özgün karakter** eklendi (toplam 8, Character panelinde 4×2 düzen). İlk denemedeki 5 maskeli kostümlü karakter (Spider-Man, Miles, Gwen, Symbiote, 2099) görüntü kalitesi yetersiz bulunduğu için 2026-12-18'de kaldırıldı; yerlerine Atlas ve Sora ayarında Nova, Rafa, Ilse, Deniz ve Juno geldi.

#### C.1 — Açık kaynak temel mesh'ler
- **Veri kaynakları:** [MakeHuman MPFB 2](https://github.com/makehumancommunity/mpfb2) (`src/mpfb/data`, **CC0 1.0**) ve [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (`FaceXModel`, **MIT**).
- **`scripts/person.py`:** `scripts/people/<id>.json` tarifinden (cinsiyet, yaş, kas, köken karışımı, yüz hedefleri, kalınlıklar) gövdeyi kurar, `Carla.glb` iskeletine oturtur. `MH_TAIL` (`spine_03 → neck_01`, `clavicle → upperarm`) omuz/boyun geçişini hizalar. Bir karakter yaklaşık 1 saniyede üretilir:
  `python3 scripts/person.py assets/people-src/mpfb2/src/mpfb/data out/scans/Carla.glb scripts/people/<id>.json out/scans/people/<id>.glb`
- **`scripts/pack.mjs`:** her `out/scans/people/*.glb` meshopt ile yaklaşık `140 KiB` `out/people/<id>.bin` olur; yalnız seçildiğinde yüklenir.

#### C.2 — Karakter modülü (`src/player/people/<id>.js`)
Her modül bir `look` döndürür: `face` (kafa heykeli), `hair` (saç, aksesuar), `skin`, `shade` (yüzde yere göre renk: sakal gölgesi, saç çizgisi), `portrait` (GLSL boyalı yüz), `print` (ceketin sırt baskısı), `accent`, `noNails`, `noRings`, `height`. Ortak araçlar:
- **`sculpt.js`:** Atlas/Sora'nın yüz heykelinin parametreli hali (`sculpt({reach, narrow, dome, throat, base, tuck})`), `shaped()`, açı yardımcıları (`at`, `deg`, `curve`, `blend`) ve sakal maskesi `beardOf()`.
- **`painted.js`:** `paintedFace({ink, blush, iris, brow, liner, freckles, lips, mouth, beard, seed})` boyalı yüz shader'ını üretir (her sayı GLSL float olarak noktalı yazılır).
- **`stencil.js`:** 1024×1024 sprey boya sırt baskısı için tuval (`spray`, `poly`, `stroke`, `star`).
- **`scalp.js`, `drape.js`:** kafa yüzeyi (`skull`, `skinOf`, `comb`, `even`), sırta düşen saç için `backOf` ve `hang` ağırlıkları.

#### C.3 — Kadro
| Karakter | Modül | Görünüş |
| :--- | :--- | :--- |
| **Rook** | Dahili (`pack.bin`) | Orijinal ana karakter (değiştirilmedi) |
| **Nova** | `nova.js` | Koyu ten, örgü sıraları ve yüksek at kuyruğunda örgüler, altın halka ve boncuklar; sırtta altın yıldız |
| **Rafa** | `rafa.js` | Yanları kısa, üstü geriye taranmış kabarık saç, kirli sakal ve bıyık, gümüş küpeler; sırtta şimşekli güneş |
| **Ilse** | `ilse.js` | Bakır kızıl dağınık topuz ve yan kakül, çiller, yeşil gözler; sırtta tilki başı |
| **Deniz** | `deniz.js` | Kısa fade saç, dolgun kısa sakal, yuvarlak tel gözlük; sırtta İznik laleli çini |
| **Juno** | `juno.js` | Yanları kazınmış, kökü siyah ucu turkuaz mohikan, kulaklarda dörder gümüş halka; sırtta üç şimşek |
| **Atlas** | `atlas.js` | Kıvırcık koyu saç, kısa sakal, altın halka küpe; sırtta altın pusula |
| **Sora** | `sora.js` | Gümüş-lavanta katlı bob, alında pilot gözlüğü; sırtta neon origami turna |

Her karakterin varsayılan kıyafeti açık kıyafetlerden biridir (dusk, tide, moss, chalk); ember ve gold yarış ödülü olarak kilitli kalır.

#### C.4 — Portreler (`scripts/portraits.mjs`)
`npm run pack && npx vite build --mode capture` sonrası `node scripts/portraits.mjs [id ...]` her karakteri oyunun kendi motorunda, Chicago'da gün batımına yarı dönük çeker ve `art/people/<id>.webp` olarak yazar (480×600, kalite 80, karakter başına yaklaşık 20 KB; test sınırı 28 KB). `QA=<klasör>` verilirse yakın yüz, önden ve arkadan tam boy kontrol kareleri de kaydedilir.

---

### Faz D — Animasyonlu ana sayfa (Chromatic Text)

21st.dev'deki [Chromatic Text](https://21st.dev/@hyperiux/components/chromatic-text) bileşeninin fikri (pembe/camgöbeği baskı kayması) React/GSAP olmadan, düz JS ve CSS ile yeniden yazıldı:
- **`src/title.js`:** sahne iki sütun: solda dev `SPIDER / VERSE` başlığı, sekmeler ve kadro; sağda eğik çizgi roman karesinde seçili karakterin büyük portresi, adı ve `about` satırı, altta Play. `misprint()` imleç hızını `--cx/--cy` renk kaymasına, konumunu `--tx/--ty` 3B eğimine çevirir; 3–7 saniyede bir kendiliğinden "baskı kayması" yapar. Karakter değişince kare silinerek yeniden girer.
- **`src/title.css`:** mürekkep laciverdi zemin, kayan yarım ton noktalar, dönen hız çizgileri, `mix-blend-mode: screen` ile iki renk katmanı, `play-beat` vuruşu. 860 px altında dikey düzen; `prefers-reduced-motion` tüm hareketi kapatır. Başlık açıkken yarış HUD'u gizlenir.

### Faz E — Plan 3: şehir kimliği, görevler ve hareket (`docs/GELISTIRME-PLANI-3.md`)

Ayrıntı ve ölçümler planın her fazının "Sonuç" paragrafında ve `docs/archive/olcumler-plan3.md` dosyasında.

- **Faz 17, ölçüm:**
  - `npm run looks`: şehir karelerini alır ve bir önceki çalıştırmayla karşılaştırır.
  - `npm run bench:gpu`: gerçek GPU'da FPS ölçer.
  - Yakalama build'inde `?time=` saati seçer.
- **Faz 18, ayrıntılı grafik ayarları:**
  - `src/display.js`: FPS sınırı, gölge ve çözünürlük ölçeği ayarları.
  - Yönetici (`createGovernor`) FPS sınırını ve sabit ölçeği biliyor.
  - `solar_off` gölgeyi kapatır.
  - Başlık sayfasında ayarlar iki grupta; duraklatma menüsünde More düğmesi.
- **Faz 19, şehir imzaları:**
  - `src/render/sign.frag`: kâğıt ve şehre özgü çizim tekniği; `CITY_SIGN` yalnız o şehrin dalını derler.
  - Oyuncu ve oynanış öğeleri maskeli.
  - City style ayarı (On / Classic).
- **Faz 20, sokak donanımı ve su:**
  - `island/dress/regional.js`: şehir lambaları, trafik ışığı biçimi, musluk yerine kapak.
  - `island/look/paving.js`: şehir zeminleri.
  - `island/water/lanes.js`: kanal ortasından tekne şeritleri.
- **Faz 21, başlık sayfası:**
  - `src/globe.js`: Natural Earth 110m kıyılarıyla dönen küre, şehre dokununca seçer.
  - `src/turntable.js`: kahraman başına 24 karelik dönen WebP şeridi (`scripts/portraits.mjs --turn`).
  - `src/rift.js`: şehir değişiminde iki yanlı geçiş.
- **Faz 22, görevler:** `src/game/missions/`. Dört tür (teslimat, kurtarma, kovalama, fotoğraf), 13 şehirde 39 görev, yıldızlar ve kayıt.
- **Faz 23, hayalet:** `src/game/ghost/`. En iyi koşu 20 Hz sıkıştırılmış iz olarak saklanır, siluet olarak çizilir.
- **Faz 24, süzülme ve sapan (fizik 2.7):**
  - `src/game/motion/glide.js`; eski girişlerle motor 2.6 ile bit bit aynı.
  - 2.7 koşuları skor tablosunda ayrı şeritte (`src/game/routes/lane.js`).
- **Faz 25, yaya tepkileri:** `src/world/sidewalk/cheer.js`. Bakma, el sallama, telefon flaşı, alkış.
- **Faz 26, sokak sesleri:** `scripts/sound/streets.mjs` ile şehir başına sentezlenmiş döngü; `src/sound/streets.js` yalnız oynanan şehrinkini yükler.
- **Faz 27, dil ve tuşlar:**
  - `src/i18n/`: İngilizce ve Türkçe arayüz.
  - `src/game/input/keys.js`: başlık sayfasında değiştirilebilen ana tuşlar.
- **Faz 28, cihaz turu:** `docs/CIHAZ-TURU.md` kontrol listesi ve ölçüm tablosu; tur Kutluhan'da.

---

### Faz F — Plan 4: ışık, gece ve baskı kalitesi (`docs/GELISTIRME-PLANI-4.md`)

Ölçümler `docs/archive/olcumler-plan4.md` dosyasında. Her yeni efektin `src/render/look.js` içindeki `levels` tablosunda bir kazancı var; 0 eski görüntüyü verir.

- **Faz 29, ölçüm:**
  - `scripts/looks.mjs`: altı kamera ve üç saat; oyuncunun önü kapalıysa hata yazar.
  - `scripts/lib/picture.mjs`: parlaklık, karanlık, patlama, saf mavi, sıcak ışık, ufuk dikişi ve titreme.
  - `scripts/cost.mjs`: iki build'in GPU süresini karşılaştırır.
- **Faz 30, günün saati:**
  - `src/render/hour.js`: ufuk, güneş ve gölge renklerinin tek kaynağı. Gök, hava, uzak şehir, su ve karakter buradan okur.
  - `castHeight` (`src/island/look/index.js`): pişen gölgelerin saate göre yüksekliği. Yön değişince üç harita aynı karede pişer.
- **Faz 31, renk eğrisi:** `src/render/tone.js`. Parlak renkler tonunu korur, saf mavi laciverde döner; altın saatte daha hafif çalışır.
- **Faz 32, ışıklı gece:**
  - `src/render/night.js`: pencereler, sokak ışığı, şehir parıltısı ve simge yapı ışığı. Zamana bağlı terim yok, bu yüzden titremez.
  - `src/island/look/roofs.js`, `yards.js`, `blanks.js`: çatıların, boş zeminin ve penceresiz duvarların boyası. Kazançları `look.js` içindeki `roofs`, `yards`, `blanks`; odaların derinliği `depth`. Telefonda yalnız `blanks` açık.
  - `ROADWAY` tanımı yalnız yol malzemesinde açık; lamba havuzları yalnız orada çizilir.
  - Şehir başına lamba ve hava rengi `src/cities/looks.js` içinde.
- **Faz 34, mürekkep:**
  - `src/render/survey.js`: derinlikten yarı çözünürlükte yüzey yönü ve ortam gölgesi. Yalnız masaüstü shader'ında kurulur; örnek sayısı `src/quality.js` içindeki `occlusion`.
  - `look.js` kazançları: `crease` (köşe gölgesi), `lean` (ışığa ve şehre göre kalem). İkisi 0 iken eski resim çıkar.
  - `press` kademesi ayarlardaki **Ultra**'dır; yalnız oyuncu seçer, telefonda yoktur. Capture build'de `?level=4`.
- **Faz 35, cam, su ve ıslak sokak:**
  - `skyAt` (`src/render/hour.js`): bir yöndeki açık göğün rengi. Cam, nehir ve ıslak zemin buradan okur.
  - `src/render/street.js`: ıslak zeminin yansıması. `finish.js` içinde `SOAKED` tanımlı ayrı program; yalnız zemin ıslakken seçilir. Işın adımı `src/quality.js` içindeki `bounces`.
  - `hourWater` (`src/world/river/water.js`): nehirlerin öğle ve gece rengi; adanın nehri ve Sunset City kanalı ortak kullanır.
  - Kazançlar: `mirror`, `wet`, `tide`. Yağmurlu kare için `npm run looks -- tokyo --weather rain`.
- **Faz 36, gök ve hava:**
  - `src/render/clouds.js`: bulutlar. `cloudCover` hem göğün alçak kümesini hem sokaktaki gölgeyi verir; `cloudSheet` fırça dokusunu yüklenirken bir kez boyar. Hafif shader'da `ONE_BANK` ile tek katman.
  - `src/render/breath.js`: şehrin kendi sisi, tozu ve yağmur grisi; bitiriş geçişinde derinlikten hesaplanır. Şehir değerleri `src/cities/looks.js` içindeki `breath`.
  - Şimşek `src/world/weather.js` içinde: `flash`, `bolt`, `bearing`; `calm` açıkken yavaş parıltı.
  - Kazançlar: `clouds`, `breath`.
- **Faz 37, oyuncunun ışığı ve kamera önü:**
  - `src/render/apart.js`: oyuncunun çevresini 8×8 haritaya okur; bitiriş geçişi kenar ışığını, kalın mürekkebi ve tabela rengini buradan alır.
  - `src/render/part.js`: kamera ile oyuncu arasındakini noktalara dağıtır. Bir malzeme `parts:true` ile katılır; sokak eşyasında ortak ad `trim` yerine `posts`. Pikseli silebilen yüzey daha pahalıdır, yalnız gerekene verilir.
  - `ctx.lamp(...)` (`src/render/light.js`): oyuncuyu aydınlatan sokak ve vitrin ışığı kaydı.
  - Kazançlar: `apart`, `signlight`, `footing`, `cloth`, `part`. `npm run looks` tablosunda "Outline" ve "Lost %" oyuncunun çevresinden ne kadar ayrıldığını verir.
- **Faz 38, hareketin çizgisi:**
  - `src/render/accent.frag`: son geçişin vurguları (yakalama yıldızı, hız çizgisi, sert iniş, kombo). Hız çizgisinin malzemesi `CITY_SIGN` ile seçilir; kazancı `motif`.
  - `src/player/scuff.js`: toz, mürekkep halkası ve duvar izleri; kazancı `scuff`. `src/game/fiber/sling.js`: sapanın iki ipi. İpin boya kalınlığı `cord`, uzak trafiğin ışık çizgisi `tails`. Dördü de `u.kinetic` içinde gelir ve motoru yalnız okur.
- **Faz 39, fotoğraf:**
  - `ctx.still(draw,take,brushed)` (`src/render/index.js`): kareyi bir kez, büyütülmüş ve en yüksek kalitede çizer, `take` resmi okur, sonra oyunun kendi karesini geri koyar. Boyut sınırı `src/photo.js` içindeki `enlarged`.
  - `src/render/brush.js`: şehri fırça darbesiyle boyayan filtre (anizotropik Kuwahara). Kazancı `brush` bütün kademelerde 0; yalnız "Fotoğraf dokusu: Boya" seçiliyken fotoğrafta açılır. Capture build'de `look.set('brush',1)`.
- **Faz 40, Plan 3 eksikleri:**
  - Dokunmatik sapan tuşu: `sling` (`src/game/input/`). `src/main.js` ayak yerdeyken `ui.grounded(true)` der; CSS tuşu yalnız o zaman gösterir.
  - `src/world/sidewalk/stranded.js` (`ctx.stranded(points,done)`): kurtarma görevinin insanları; kaldırım figürleri `ctx.sidewalkGuests` ile çizilir, bakışları `cheer.js` içindeki `regard` ile.
  - Topluluk parkurlarının skor tabloları fizik başına ayrıdır: `LANES` (`src/game/routes/lane.js`), `/courses/list?physics=2.7`.
  - `npm run capture` sonrası `node scripts/media.mjs [ad ...]` README görüntülerini (`docs/media/shot-*.webp`) çeker.

## 5. Repo Hijyeni ve Hariç Tutulan Ham Veriler

`.gitignore` ile büyük ham girdiler ve yerel derleme çıktıları repo dışında tutulur; yalnızca kaynak kod, şehir karo verileri (`data/cities/`), karakter tarifleri (`scripts/people/*.json`) ve küçük portreler (`art/people/*.webp`) sürüm kontrolünde saklanır:

- `out/` — yerel `pack.bin`, `out/people/*.bin`, ses çıktıları ve `vite build` derlemeleri (`npm run pack && npm run sound && npm run build` ile yeniden üretilir).
- `assets/renderpeople/` — Renderpeople FBX arşivleri.
- `assets/city-raw/` — Overture / PLATEAU / IGN / 3DBAG ham indirmeleri.
- `assets/people-src/` — MakeHuman MPFB 2 ve ICT-FaceKit ham kaynak verileri.
