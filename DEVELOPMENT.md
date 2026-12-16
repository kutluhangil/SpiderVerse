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

### Faz C — Çoklu Karakter Motoru ve 8 Kişilik Spider-Verse Kadrosu

Upstream'deki `Tam`, `Nia`, `Kai` karakterlerini kopyalamak yerine, `Rook` ile birebir aynı Spider-Verse boyalı render kalitesinde **5 Spider-Verse kostümlü karakter** ve **2 tamamen özgün yüzü açık karakter** eklendi (toplam **8 oynanabilir karakter**, Character panelinde 4×2 düzen):

#### C.1 — Açık Kaynak 3B Temel Mesh'ler ve İskelet Hizalama
- **Veri kaynakları:** [MakeHuman MPFB 2](https://github.com/makehumancommunity/mpfb2) (`src/mpfb/data`, **CC0 1.0**) ve [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (`FaceXModel`, **MIT**).
- **`scripts/person.py` genişletmeleri:**
  - Tam spandex kostümlü karakterler için `"full_body": true` modu eklendi (göğüs, omuz ve üst kol üçgenleri kesilmeden korunur).
  - MakeHuman `spine_03` ve `clavicle_l/r` kemik uçlarının `Carla.glb` ile birebir hizalanması için `MH_TAIL` (`spine_03 → neck_01`, `clavicle → upperarm`) ve köprücük eksen düzeltmesi eklendi; bu sayede tam kostümlü karakterlerde omuz/boyun geçişindeki şişme tamamen giderildi.
- **`scripts/pack.mjs`:** Alfanümerik karakter ID'leri (`spider2099`) desteklendi; 7 yeni karakter meshopt ile `140–161 KiB` boyutunda `out/people/<id>.bin` olarak paketlendi (yalnızca seçildiğinde lazy-load edilir).

#### C.2 — Tam Kostüm, Maske ve Dinamik Lens Motoru
- **`src/player/figure.js`, `src/player/layers.js`, `src/player/index.js`:**
  - `Rook` için tek piksel değişmeden, tam kostümlü karakterler için `fullBody`, `fixedSuit`, `noNails`, `print`, `accessories` ve GLSL `suitDye` / `suitSheen` / `fullHeadMask` / `maskCloth` / `suitCloth` kancaları eklendi.
- **`src/player/people/spider-common.js`:**
  - **`maskSculpt()`:** Dudak yarığı, burun deliği gölgesi ve kulak çıkıntısını maske kumaşı altında pürüzsüzleştirip göz yuvalarını dışbükey lens yüzeyine çevirir.
  - **`spiderMaskPortrait()` & `SPIDER_SDF_GLSL`:** Bind-space milimetre koordinatında sonsuz çözünürlüklü anti-aliased radyal örümcek ağı, 8 bacaklı analitik SDF göğüs/sırt örümcek amblemleri (`spiderEmblem`) ve oyunun `look.z` (göz kırpma) + `look.w` (mimik) + `motion.w` (hız) sinyalleriyle canlı kısılıp açılan Spider-Verse göz lensleri.
  - **3B Aksesuarlar:** Bilek `spool()` çıkışıyla hizalı metalik `webShooter`, atletik `suitSoles`, Gwen için 3B pembe ağ astarlı beyaz `spiderHood`, Spider-2099 için 3B ön kol bıçak yüzgeçleri ve sırt ağ-pelerin şeritleri (`spider2099Gear`), Miles için 1024×1024 sprey boya grafiti örümcek sırt baskısı (`spiderBackPrint`).

#### C.3 — 8 Karakterlik Final Kadro ve Görsel Kalite Turu
| Karakter | Modül | Özellikler |
| :--- | :--- | :--- |
| **Rook** | Dahili (`pack.bin`) | Orijinal ana karakter (değiştirilmedi) |
| **Spider-Man** | `src/player/people/spiderman.js` | Klasik kırmızı-lacivert dar kostüm, analitik siyah ağ, göğüs/sırt örümcek amblemi, bilek ağ-atıcıları, dinamik beyaz lensler |
| **Miles** | `src/player/people/miles.js` | Siyah-kırmızı örümcek maskesi + beyaz lensler, kapüşonlu sokak ceketi, sırtta 1024×1024 kırmızı grafiti örümcek, kırmızı-siyah eldivenler, 6 `OUTFIT` uyumlu |
| **Gwen** | `src/player/people/gwen.js` | Ghost-Spider; 3B pembe ağ astarlı beyaz kapüşon, beyaz-siyah-pembe kostüm, elektrik turkuaz şeritler & bale-sneaker |
| **Symbiote** | `src/player/people/symbiote.js` | Kaslı simsiyah likit-parlak organik kostüm, göğüs/sırta sarılan dev beyaz örümcek, el sırtı beyaz yamalar, büyük keskin beyaz lensler |
| **2099** | `src/player/people/spider2099.js` | Kobalt-lacivert & parlayan kızıl fütüristik kostüm, kızıl kafatası-örümcek amblemi, keskin kırmızı V-lensler, 3B ön kol bıçak yüzgeçleri & sırt ağ-pelerin |
| **Atlas** | `src/player/people/atlas.js` | Özgün erkek karakter; kıvırcık koyu saç, kısa bakımlı sakal, kaş çentiği, sol kulak altın halka küpe, sırtta altın pusula grafitisi, 6 `OUTFIT` uyumlu |
| **Sora** | `src/player/people/sora.js` | Özgün kadın karakter; gümüş-lavanta katlı bob saç, alında çift camlı 3B pilot gözlüğü, sırtta neon origami vinç baskısı, 6 `OUTFIT` uyumlu |

- **Motor içi gerçek portreler (`art/people/*.webp`):** Tüm 7 yeni karakterin `112×112` WebP menü portresi, tıpkı `rook.webp` gibi oyunun kendi WebGL 2 motorundan gün batımı gökyüzü önünde render alınarak üretildi.
- **2 turlu görsel kalite kontrolü:** 8 karakterin yakın yüz + tam vücut ön + tam vücut arka kontak sayfaları incelendi; ilk turda tespit edilen omuz/boyun geçişi, maske dudak/burun kabarıklığı, Gwen kapüşon açıklığı, 2099 kırmızı şerit/lens ayrımı, Sora yüz/saç yoğunluğu ve portre arka planı temizlenip ikinci turda doğrulandı.
- **Yerel doğrulama:** `http://127.0.0.1:4173/` üzerinde 8/8 karakter menüden seçildi, `0` konsol hatası, `0` HTTP `>= 400`, `npm run test:activity` birim testleri (`640/650` PASS; tüm character/look/closet/history/attempts testleri geçti).

---

## 5. Repo Hijyeni ve Hariç Tutulan Ham Veriler

`.gitignore` ile büyük ham girdiler ve yerel derleme çıktıları repo dışında tutulur; yalnızca kaynak kod, şehir karo verileri (`data/cities/`), karakter tarifleri (`scripts/people/*.json`) ve küçük portreler (`art/people/*.webp`) sürüm kontrolünde saklanır:

- `out/` — yerel `pack.bin`, `out/people/*.bin`, ses çıktıları ve `vite build` derlemeleri (`npm run pack && npm run sound && npm run build` ile yeniden üretilir).
- `assets/renderpeople/` — Renderpeople FBX arşivleri.
- `assets/city-raw/` — Overture / PLATEAU / IGN / 3DBAG ham indirmeleri.
- `assets/people-src/` — MakeHuman MPFB 2 ve ICT-FaceKit ham kaynak verileri.
