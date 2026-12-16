# SpiderVerse — Dünya Şehirleri Master Uygulama Planı (Manhattan Kalitesinde Çoklu Şehir Mimarisi)

> **Hedef:** Manhattan (`src/island/`) kalitesinde — gerçek çokgen (poligon) bina ayak izleri, iç avlular, 3 kademeli LOD cephe üretimi (`coarse / mid / fine`), canlı trafik ve yayalar, gerçek kıyı şeritleri, sallanılabilir asma köprüler, 60 FPS Web Worker karo akışı (*tile streaming*) ve %100 etkileşimli duvar/çatı fiziği ile — dünyanın en iyi gökdelen şehirlerini SpiderVerse'e tek tek eklemek.

---

## 1. Neden Manhattan Bu Kadar Kaliteli ve Bunu Tüm Dünyaya Nasıl Taşıyacağız?

Mevcut kod tabanında Manhattan (`src/island/` + `data/island/`) yalnızca **8,1 MB** yer kaplayarak koca bir metropolü 60 FPS'te çalıştırıyor. Bunu sağlayan mimari:

1. **Tek Tip İkili Karo Biçimi (`src/island/format.js`, `VERSION = 3`):**
   - `256 m × 256 m` gzip'li ikili karolar (`t{i}_{j}-<hash>.bin`)
   - Her bina için gerçek poligon halkaları (`rings`, iç avlular dâhil), bitişik duvar bayrakları (`PARTY`), yükseklik, kat sayısı, yapım yılı, mimari aile (`family`), arazi kullanımı (`landuse`) ve sokak merkez hatları (`streets`).
   - `far-<hash>.bin`: Tüm şehrin ufuk silüeti (uzaktan kesintisiz görünüm).
   - `base-<hash>.bin`: Kara sınırı ve park poligonları.
   - `plan.json`: Canlı arabalar ve yayalar için kapalı yol devreleri ve yaya geçitleri.
   - `index.json`: Karo haritası, yön açısı (`gridBearing`), başlangıç noktası ve bölge bantları.
2. **Arka Planda Web Worker Streaming (`src/island/worker.js` + `pool.js`):**
   - Oyuncunun `760 m` yakınındaki karolar tam detaylı yüklenir, `400 m`'de orta cephe katmanı (`mid`), `200 m`'de pencere/vitrin/klima/balkon/tabela katmanı (`fine`) eklenir; uzaklaşınca bellekten boşaltılır.
3. **Fizik & Etkileşim Garantisi:**
   - Motor sokak seviyesi `STREET = -19.2`, su seviyesi `WATER = -22.2`.
   - Her `ctx.solid(x, y, z, w, h, d, { yaw, tag: 'building', grip: true, roof: true })` çarpıştırıcısı `y = STREET + h * 0.5` merkezinde üretilir → her bina otomatik olarak tırmanılabilir, duvar koşulabilir, çatıya inilebilir ve ağla sallanabilir olur.

**Stratejik Karar:** Her şehir için ayrı basit kutu motoru yazmak yerine, **Faz 0'da `src/island/` motorunu parametrik "Çoklu Şehir Streaming Motoru"na** dönüştüreceğiz. Ardından 5 farklı resmi açık veri kaynağından gelen verileri **tek bir ortak GeoJSON şemasına** çevirip aynı karo derleyicisinden (`tools/cities/compile.mjs`) geçireceğiz. Böylece Tokyo'dan İstanbul'a, Paris'ten Frankfurt'a her şehir **birebir Manhattan kalitesinde** olacak.

---

## 2. Donanım, Disk ve Araç Gereksinimleri

- **Mevcut Disk:** `/Volumes/ProjectClaude` — **172 GB boş alan** (fazlasıyla yeterli).
- **Şehir Başına Boyut Bütçesi:** `4–12 MB` (gzip'li `data/cities/<şehir>/` karoları). 8–10 dünya şehri toplam `< 80 MB`.
- **Gerekli Ek CLI Araçları (Faz 0'da Homebrew ile tek seferde kurulacak, onaylı):**
  - `duckdb` (`spatial` + `httpfs` eklentileriyle) — Overture Maps S3 GeoParquet ve PLATEAU Parquet sorguları için (API anahtarsız, saniyeler içinde şehrin bbox'ını çeker).
  - `gdal` (`ogr2ogr`) veya Python `pyproj` / `shapely` (`uv` ile izole sanal ortamda) — CityGML / CityJSON / EPSG koordinat dönüşümleri (`EPSG:25832` Almanya, `EPSG:28992` Hollanda, `EPSG:6677` Japonya → `WGS84`) için.
- **İzole Ham Veri Klasörü (Git'e girmez):** `/Volumes/ProjectClaude/SpiderVerse/assets/city-raw/<şehir>/` (`.gitignore` altında tutulur; repoya yalnız derlenmiş kompakt `data/cities/<şehir>/` dosyaları girer).

---

## 3. Ortak Veri Boru Hattı Mimarisi (`tools/cities/`)

Her veri kaynağı kendi adaptörüyle şu 5 standart GeoJSON dosyasını üretir:

```text
assets/city-raw/<city>/
  ├── buildings.geojson   # Polygon/MultiPolygon + { height_m, floors, year, landuse, bldg_class, name }
  ├── streets.geojson     # LineString + { kind, width_m, lanes, oneway, name }
  ├── parks.geojson       # Polygon/MultiPolygon + { name, kind }
  ├── water.geojson       # Polygon/MultiPolygon (nehir, boğaz, kanal, körfez)
  └── shore.geojson       # Ana kara sınırı (veya oynanabilir şehir poligonu)
```

Ardından tek ortak derleyici her şehir için tam Manhattan formatında çıktı üretir:

```bash
CITY_RAW=assets/city-raw/<city> node tools/cities/compile.mjs --city <city> --out data/cities/<city>
```

**Ortak derleyicinin (`tools/cities/compile.mjs`) ürettikleri:**
1. En uygun sokak ızgara açısını (`gridBearing`) veya kuzey eksenini hesaplar, başlangıç gökdelenini `(0, 0)` merkezine oturtur.
2. Tüm bina poligonlarını temizler, dar parçaları eler, `>= 80 m²` iç avluları korur, bitişik duvarları (`PARTY`) işaretler.
3. Yükseklik hiyerarşisi: **Resmi LiDAR / LoD2 yükseklik → Kat sayısı × 3.6 m + 1.5 m → Overture/GBA tahmini → Bölgesel minimum**.
4. Her binayı mimari aileye (`SUPERTALL`, `MODERN`, `SETBACK`, `PREWAR`, `WALKUP`, `LOFT`, `CIVIC`, `HOUSING`) sınıflandırır.
5. `256 m` karolara bölüp `t{i}_{j}-<hash>.bin`, `far-<hash>.bin`, `base-<hash>.bin`, `plan.json` (trafik + yaya rotaları) ve `index.json` dosyalarını yazar.
6. Otomatik kalite denetimi çalıştırır: başlangıç çatısı çarpışma kontrolü, yarış kürelerinin bina içinde kalmaması, maksimum karo boyutu (`< 120 KB`), boş karo elemesi.

---

## 4. Faz Faz Detaylı Uygulama Planı

### Faz 0 — Çoklu Şehir Streaming Motoru & Mimari Tema Altyapısı (Temel Faz)
**Amaç:** Mevcut Manhattan (`src/island/`) motorunu tek bir dosya bile bozmadan tüm dünya şehirlerini çalıştıracak genel bir motora çevirmek.

**Değişecek / Eklenecek Dosyalar:**
1. **`src/cities/registry.js` (Yeni):** Her şehrin tek kaynak tanımı:
   - `id`, `label`, `region`, `dataPath` (`island/` veya `cities/<id>/`), `engine` (`stream` | `sunset`)
   - `summit`: `{ position: [x, y, z], yaw }`
   - `course`: ilgili yarış parkuru modülü
   - `theme`: mimari cephe & renk teması (`manhattan`, `istanbul`, `tokyo`, `paris`, `netherlands`, `germany`)
   - `water`: kıyı şeridi, su rengi, yansıma ve köprü tanımları
   - `landmarks`: özel el yapımı ikonik yapılar (Eyfel, Tokyo Tower, Boğaz Köprüleri, Sapphire, Erasmus Köprüsü, Commerzbank Tower vb.)
   - `elevatedLines` / `corners`: opsiyonel yükseltilmiş tren hatları ve köşe yükseltmeleri
2. **Manhattan bağımlılıklarını parametrikleştirme (`src/island/` içindeki 9 nokta):**
   - `src/island/index.js`: `path` fonksiyonu `cityConfig.dataPath` okur; `course`, `landmarks`, `water`, `corners` artık `cityConfig`'ten gelir.
   - `src/island/worker.js` & `seams.js`: Worker başlatılırken `cityConfig` (tema + landmarks + dataPath) parametre olarak gönderilir.
   - `src/island/scale.js`: `corners-data.js` sadece Manhattan için aktif; diğer şehirlerde opsiyonel.
   - `src/island/anchors/median.js` & `dress/median.js`: `lines-data.js` şehre göre yüklenir.
   - `src/island/water/index.js`, `shores.js`, `mirror.js`: Manhattan köprüleri yalnız Manhattan'da; diğer şehirler kendi köprü/nehir/boğaz modülünü geçirir.
   - `src/island/facade/themes.js` (Yeni): Şehre özgü cephe paletleri, çatı tipleri (düz gökdelen / mansard çinko / üçgen tuğla alınlık / Japon çatı tabelaları), dükkan vitrini renkleri ve pencere ışık yoğunlukları.
   - `vite.config.js`: `data/island` yanında `data/cities/*` klasörlerini de `out/build/cities/` altına kopyalar.
3. **Ortak Derleyici (`tools/cities/`):**
   - `tools/cities/compile.mjs` (mevcut `tools/island/build.mjs` genelleştirmesi)
   - `tools/cities/plan.mjs` (mevcut `tools/island/plan.mjs` genelleştirmesi — canlı araç ve yaya devreleri)
   - `tools/cities/verify-city.mjs` (otomatik fizik, başlangıç çatısı, çarpışma ve yarış kontrolü)
4. **Araç kurulumu:** `brew install duckdb` + Python `pyproj`/`shapely` (gerektiğinde `uv` ile).

**Faz 0 Çıkış Kapısı (Doğrulama):**
- Manhattan ve Sunset City %100 sıfır gerileme ile çalışır; mevcut tüm testler ve Chrome WebGL 2 kontrolü `0` hata verir.

---

### Faz 1 — Küresel Overture Maps Boru Hattı + İstanbul Tam Ölçek (v2 Manhattan-Grade)
**Amaç:** Hem dünya genelinde çalışan **Overture Maps (DuckDB S3 GeoParquet)** boru hattını ayağa kaldırmak hem de İstanbul haritamızı basit kutu prototipinden **tam Manhattan kalitesinde streaming şehre** yükseltmek.

**Veri Kaynakları:**
- **Overture Maps (`s3://overturemaps-us-west-2/release/latest/`):** `buildings` (gerçek poligonlar + `height` + `num_floors` + `roof_shape`), `transportation` (gerçek cadde/otoyol ağı), `base/water` (Boğaz & Haliç kıyı şeridi), `base/land_use` (parklar).
- **OpenStreetMap & TUM GlobalBuildingAtlas tamamlaması:** Overture'da eksik kalan özel yükseklikler ve ikonik İstanbul kulelerinin birebir yüksekliği.

**Kapsama Alanı (~10 km × 7 km):**
- **Büyükdere Gökdelenler Hattı:** Zincirlikuyu – Zorlu – Gayrettepe – Levent – 4. Levent – Maslak – Seyrantepe (Skyland).
- **Boğaz Hattı:** Beşiktaş – Ortaköy – Bebek – Emirgan kıyısı + Boğaz suyu + Anadolu yakası ufuk silüeti.
- **Tahmini İçerik:** ~35.000–50.000 gerçek poligon bina, avlular, gerçek Büyükdere/Barbaros/TEM trafiği ve yayalar.

**Özel El Yapımı Hero Landmark'lar (`src/cities/istanbul/landmarks.js`):**
- **Istanbul Sapphire (261 m):** Başlangıç zirvesi, seyir terası, bronz-altın cam bantlar ve kule antenleri.
- **Skyland Istanbul (284 m)** ikiz kuleleri, **Spine Tower (202 m)**, **İş Kuleleri (181 m)**, **Kanyon** (ikonik kavisli kanyon formu!), **QNB Kristal Kule (169 m)**, **Zorlu Center**, **42 Maslak**.
- **15 Temmuz Şehitler Köprüsü & Fatih Sultan Mehmet Köprüsü:** Gerçek çelik kuleler, sallanılabilir ana askı kabloları ve köprü tabliyesi!

**Mimari Tema (`istanbul`):**
- Büyükdere boyunca mavi-bronz gün batımı cam gökdelenleri, arka sokaklarda sıcak Anadolu pişmiş toprak/taş apartmanlar, dükkan vitrinleri, kırmızı-altın Boğaz gün batımı yansıması.

**Yarış Parkuru (`src/game/routes/istanbul.js`):**
- **Büyükdere & Boğaz Run:** Sapphire zirvesinden dalış → Büyükdere gökdelen kanyonu (Levent 199, İş Kuleleri, Kanyon, Metrocity) → Zorlu → Ortaköy'e iniş → **15 Temmuz Köprüsü kabloları üzerinden Boğaz geçişi**!

**Çıkış Kapısı:** Tüm binalarda `STREET = -19.2` hizalı çarpışma, Sapphire ve köprü testleri PASS, Chrome 60 FPS WebGL 2 `0` hata.

---

### Faz 2 — Tokyo (Shinjuku · Shibuya · Roppongi · Tokyo Tower) — Project PLATEAU
**Amaç:** Dünyanın en yüksek kaliteli resmi 3B şehir veri seti olan Japonya MLIT **Project PLATEAU** ile ağ sallanma açısından Manhattan'a rakip Tokyo haritasını üretmek.

**Veri Kaynağı ve Adaptör (`tools/cities/fetch-tokyo.mjs`):**
- **Birincil:** Japonya MLIT **Project PLATEAU** (`Shinjuku-ku 13104`, `Shibuya-ku 13113`, `Minato-ku 13103`) — resmi LoD1/LoD2 bina ayak izleri, ölçülmüş gerçek yükseklikler (`measuredHeight`), zemin kotu ve kullanım sınıfı.
  - Hızlı yol: DuckDB ile `hf://datasets/japan-opendata/japan_plateau_3d_city_master` + Overture/PLATEAU GeoJSON poligon eşleştirme; tam LoD2 için resmi G-Spatial PLATEAU CityGML indiricisi.
- **Sokaklar & Parklar:** Overture Maps + OSM (Yoyogi Park, Shinjuku Gyoen, Meiji Jingu ormanı, Yamanote demiryolu koridoru).

**Kapsama Alanı (~6 km × 6 km):**
- **Nishi-Shinjuku** gökdelen ormanı → **Kabukicho** → **Shibuya Crossing** → **Roppongi Hills / Midtown** → **Minato / Tokyo Tower**.

**Özel El Yapımı Hero Landmark'lar (`src/cities/tokyo/landmarks.js`):**
- **Tokyo Metropolitan Government Building (243 m — Başlangıç Zirvesi):** İkonik ikiz kule çatısı.
- **Mode Gakuen Cocoon Tower (204 m)**, **Shibuya Scramble Square (229 m)**, **Roppongi Hills Mori Tower (238 m)**, **Azabudai Hills Mori JP Tower (325 m)**.
- **Tokyo Tower (333 m):** Kırmızı-beyaz çelik kafes kule (tırmanılabilir, etrafında ağla dönülebilir!).
- **Shibuya Scramble Kavşağı:** Yaya geçidi çizgileri ve ışıklı cephe ekranları (`times-screens.js` teknolojisinin Tokyo uyarlaması!).

**Mimari Tema (`tokyo`):**
- Soğuk-sıcak kontrastlı yüksek cam kuleler, parlak gün batımı + akşam alacakaranlığında canlı neon/izakaya tabelaları, sıkı ara sokak dokusu, yükseltilmiş **Yamanote / Shuto Expressway** otoyol viyadükleri (`elevatedLines`).

**Yarış Parkuru (`src/game/routes/tokyo.js`):**
- **Shinjuku → Shibuya → Tokyo Tower Run:** Metropolitan Gov zirvesinden Nishi-Shinjuku kanyonuna dalış → Yoyogi Park kenarından Shibuya Scramble ekranlarının altından geçiş → Roppongi kuleleri → Tokyo Tower eteğinde bitiş.

---

### Faz 3 — Paris (La Défense · Champs-Élysées · Eyfel · Seine) — IGN Géoplateforme BD TOPO V3
**Amaç:** Hem Avrupa'nın en büyük modern gökdelen bölgesi **La Défense**'ı hem de ikonik Haussmann Paris'ini + Eyfel Kulesi'ni tek kesintisiz haritada sunmak.

**Veri Kaynağı ve Adaptör (`tools/cities/fetch-paris.mjs`):**
- **Birincil:** Fransa resmi **IGN Géoplateforme WFS** (`https://data.geopf.fr/wfs/ows`, `typenames=BDTOPO_V3:batiment`, `outputFormat=application/json`) — her binanın resmi poligonu, `hauteur` (yükseklik), `nombre_d_etages` (kat) ve çatı kotu (`altitude_maximale_toit`).
- **Su & Parklar:** `BDTOPO_V3:surface_hydrographique` (Seine Nehri) + Overture/OSM (Champ de Mars, Jardin des Tuileries, Bois de Boulogne, Seine köprüleri).

**Kapsama Alanı (~8 km × 4,5 km):**
- **La Défense** (batı gökdelen kümesi) → Neuilly → **Arc de Triomphe & Champs-Élysées** → **Eyfel Kulesi & Champ de Mars** → **Tour Montparnasse**.

**Özel El Yapımı Hero Landmark'lar (`src/cities/paris/landmarks.js`):**
- **Tour First (231 m — La Défense Başlangıç Zirvesi)**, **Tour Hekla (220 m)**, **Tour Majunga (194 m)**, **Grande Arche de la Défense** (ortasından ağla geçilebilen 110 m dev kemer!).
- **Eyfel Kulesi (330 m):** 4 ayaklı çelik kafes yapı, kemerin altından uçuş ve tepeye tırmanış.
- **Arc de Triomphe (50 m)** ve **Tour Montparnasse (210 m)**.
- **Seine Köprüleri:** Pont Alexandre III, Pont de Bir-Hakeim, Pont d'Iéna.

**Mimari Tema (`paris`):**
- Tarihi eksende ikonik **Haussmann krem kalker blokları**, koyu mavi-gri **çinko mansard çatılar**, ince siyah ferforje balkonlar ve şömine bacaları; La Défense'da keskin cam gökdelenler.

**Yarış Parkuru (`src/game/routes/paris.js`):**
- **La Défense → Eyfel Run:** Tour First'ten dalış → Grande Arche'ın içinden geçiş → Seine üzerinden Champs-Élysées → Arc de Triomphe çevresinde *corner swing* → Eyfel Kulesi kemerinden geçerek Champ de Mars'ta bitiş.

---

### Faz 4 — Hollanda: Rotterdam ("Manhattan on the Maas") & Amsterdam — 3DBAG (`api.3dbag.nl`)
**Amaç:** Santimetre hassasiyetinde LoD2 3B çatı verisi sunan Hollanda **3DBAG** ile hem yüksek gökdelenli **Rotterdam**'ı hem de kanal mimarili **Amsterdam (Zuidas + Kanallar)**'ı eklemek.

**Veri Kaynağı ve Adaptör (`tools/cities/fetch-3dbag.mjs`):**
- **Birincil:** `https://api.3dbag.nl/collections/pand/items` (OGC API Features / CityJSONSeq — `b3_h_dak_max`, `b3_h_dak_50p`, `b3_dak_type` çatı tipi, `oorspronkelijkbouwjaar` yapım yılı).
- **Koordinat Dönüşümü:** `EPSG:28992` (Amersfoort / RD New) → `WGS84` → yerel metrik ızgara.
- **Su & Sokaklar:** Overture Maps + OSM (Nieuwe Maas Nehri, Amsterdam Grachtengordel kanalları, köprüler).

**İki Harita Seçeneği (İkisi de Plan Kapsamında):**
1. **Rotterdam — Kop van Zuid & Centrum (~5 km × 4 km):**
   - *Hero Landmark'lar:* **De Zalmhaventoren (215 m — Başlangıç Zirvesi)**, **Maastoren (165 m)**, **New Orleans (158 m)**, **De Rotterdam (149 m)**, **Erasmus Köprüsü** (ikonik eğik askılı beyaz kule — kablolarından sallanılabilir!).
   - *Yarış:* **Maas & Erasmus Run**.
2. **Amsterdam — Zuidas & Tarihi Kanallar (~5 km × 4,5 km):**
   - *Hero Landmark'lar:* **Rembrandt Tower (135 m — Başlangıç Zirvesi)**, **Zuidas** (Ito, Viñoly, Valley, Symphony kuleleri), Amstel Nehri ve karakteristik tuğla üçgen çatılı dar kanal evleri.
   - *Yarış:* **Zuidas → Kanallar Run**.

**Mimari Tema (`netherlands`):**
- Sıcak Hollanda kırmızı-kahverengi tuğlası, beyaz pencere doğramaları, üçgen/basamaklı kanal alınlıkları (3DBAG `b3_dak_type` verisinden otomatik!), modern bölgelerde keskin cam-beton kuleler ve kanal yansımaları.

---

### Faz 5 — Almanya: Frankfurt ("Mainhattan") & Berlin — Resmi LoD2 Open Data
**Amaç:** Almanya'nın açık lisanslı (`Datenlizenz Deutschland – Zero 2.0`) resmi LoD2 CityGML 3B bina modelleriyle Avrupa'nın en yoğun gökdelen ufku **Frankfurt**'u ve dev metropol **Berlin**'i eklemek.

**Veri Kaynakları ve Adaptör (`tools/cities/fetch-germany.mjs`):**
- **Frankfurt am Main:** Hessen HVBG `gds.hessen.de` (`3D-Gebäudemodell HE LoD2`, CityGML `EPSG:25832`) + Overture/OSM yollar & Main Nehri.
- **Berlin:** `daten.berlin.de` (`3D-Gebäudemodelle LoD2`, CityGML `EPSG:25833`) + Overture/OSM yollar, Tiergarten & Spree Nehri.
- **CityGML Çözücü:** Python `lxml` + `pyproj` (hızlı akışlı XML ayrıştırıcı — taban poligonu, saçak/mahya yüksekliği ve çatı tipi çıkarır; ham 500 MB XML'i saniyeler içinde `~6 MB` ikili karolara indirger).

**İki Şehir:**
1. **Frankfurt — Bankenviertel & Mainhattan (~4,5 km × 4 km):**
   - *Hero Landmark'lar:* **Commerzbank Tower (259 m — Başlangıç Zirvesi)**, **Messeturm (257 m)**, **Westendstraße 1 (208 m)**, **Main Tower (200 m)**, **FOUR Frankfurt (233 m)**, **ECB Tower (185 m)**, Main Nehri köprüleri.
   - *Yarış:* **Mainhattan Skyline Run**.
2. **Berlin — Mitte · Potsdamer Platz · Alexanderplatz (~6 km × 5 km):**
   - *Hero Landmark'lar:* **Fernsehturm (368 m — ikonik küreli TV kulesi, zirve/yan platform başlangıcı)**, **Potsdamer Platz** (BahnTower, Kollhoff-Tower), **Estrel / Edge East Side**, **Brandenburg Kapısı**, Spree Nehri & Tiergarten.
   - *Yarış:* **Spree & Mitte Run**.

**Mimari Tema (`germany`):**
- Frankfurt'ta yoğun çelik-cam gökdelen kanyonları ve taş tabanlı tarihi binalar; Berlin'de geniş bulvarlar, modernist bloklar ve ılık kırmızı-sarı tuğla/sıva cepheler.

---

### Faz 6 — Küresel Bonus Gökdelen Şehirleri (Overture Maps Tek Komutla) & UI v2
**Amaç:** Faz 1'de kurulan **Overture Maps + DuckDB** küresel boru hattıyla tek bir yapılandırma dosyası (`tools/cities/presets/<şehir>.json`) ekleyerek dünyanın en ikonik gökdelen şehirlerini hızla üretmek ve şehir seçim deneyimini üst seviyeye taşımak.

**Tek Komutla Eklenebilecek Küresel Şehir Paketleri:**
- **Chicago (The Loop & Riverwalk):** Willis Tower (442 m), John Hancock Center, Chicago River köprüleri.
- **Hong Kong (Central & Victoria Harbour):** IFC2 (415 m), Bank of China Tower (367 m), dikey gökdelen yoğunluğu + liman.
- **Dubai (Downtown & Marina):** Burj Khalifa (828 m — dünyanın en yüksek dalışı!), Sheikh Zayed Road gökdelen koridoru.
- **Londra (City of London & Canary Wharf):** The Shard (310 m), Walkie-Talkie, Gherkin, Tower Bridge.

**Şehir Seçici & Arayüz v2 (`src/game/live.js` + `src/game/input/`):**
- Ülke/kıta gruplu, gökdelen yüksekliği ve parkur bilgili **Spider-Verse Şehir Seçme Paneli** (PS5 DualSense / Xbox D-Pad + sol analogla tam gezinilebilir).
- Her şehir için bağımsız liderlik tablosu (`worker/courses.js`) ve özel parkur paylaşım linkleri (`#c=1<harf>.`).

---

## 5. Her Faz İçin Değişmez Kalite ve Doğrulama Kapıları

Hiçbir şehir aşağıdaki **6 kapıdan geçmeden** "tamam" sayılmaz:

1. **Veri & Boyut Kapısı:** Tüm karolar `VERSION = 3` formatında, şehir klasörü `< 12 MB`, en büyük tek karo `< 120 KB`.
2. **Fizik & Çarpışma Kapısı (Otomatik Node Testi):**
   - Başlangıç zirvesi çatısı `body.below()` ile tam temas (`±0.05 m`), boşluğa düşme yok.
   - Sokak seviyesi her açık noktada `STREET = -19.2`, su seviyesi `WATER = -22.2`.
   - Rastgele seçilen 100 binanın tamamında çatı + duvar çarpışması ve `grip: true` doğrulanır.
   - Yarış parkurundaki hiçbir küre bir binanın içinde kalmaz.
3. **Canlı Tarayıcı WebGL 2 Kapısı (Headless Chrome):**
   - Şehir `< 5 sn` içinde yüklenir (`dawn.classList.contains('ready')`).
   - `0` konsol hatası, `0` `pageerror`, `0` HTTP 4xx/5xx.
4. **Görsel & Atmosfer Kapısı:**
   - SpiderVerse gün batımı & alacakaranlık (`Sunset` / `Dusk`) shader geçişi, gölge fırınlama (`shadow.bake`), ışık yansımaları ve `painter` çizgi-roman konturları eksiksiz.
5. **Kontrol & Gamepad Kapısı:**
   - Klavye/fare, dokunmatik, PS5 DualSense (`R2 / × / L3 / L2+R2 / R3`) ve Xbox (`RT / A / LS / LT+RT / RS`) + dual-rumble titreşim tüm yeni şehirlerde aynı akıcılıkla çalışır.
6. **Git Temizliği:**
   - `assets/city-raw/`, `assets/renderpeople/` ve `out/` asla commitlenmez; commit/push yalnız kullanıcı açıkça istediğinde, AI imzası olmadan yapılır.

---

## 6. Önerilen Uygulama Sırası

1. **Faz 0** — Çoklu Şehir Streaming Motoru + `duckdb` + Ortak Derleyici *(tüm sonraki şehirlerin temeli)*
2. **Faz 1** — Küresel Overture Boru Hattı + **İstanbul Tam Ölçek (v2 Manhattan Kalitesi + Boğaz Köprüleri)**
3. **Faz 2** — **Tokyo (Shinjuku · Shibuya · Roppongi · Tokyo Tower)** — Project PLATEAU
4. **Faz 3** — **Paris (La Défense · Eyfel · Seine)** — IGN BD TOPO V3
5. **Faz 4** — **Rotterdam & Amsterdam** — Hollanda 3DBAG
6. **Faz 5** — **Frankfurt ("Mainhattan") & Berlin** — Almanya Resmi LoD2
7. **Faz 6** — **Bonus Gökdelen Şehirleri (Chicago / Hong Kong / Dubai / Londra)** + Şehir Seçici UI v2
