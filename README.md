<div align="center">

# 🕷️ SPIDERVERSE

**Gün batımında boyanmış gökdelenler arasında ağla sallan — 13 Dünya Şehri, Manhattan Kalitesinde Tile Streaming.**

[![Three.js](https://img.shields.io/badge/Three.js-0.180-e63946?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL 2](https://img.shields.io/badge/WebGL_2-Painterly_Shaders-1d3557?style=for-the-badge)](https://www.khronos.org/webgl/)
[![13 World Cities](https://img.shields.io/badge/World_Cities-13_Playable-e76f51?style=for-the-badge)](#13-oynanabilir-dünya-şehri)
[![8 Characters](https://img.shields.io/badge/Characters-8_Spider--Verse-e63946?style=for-the-badge)](#8-oynanabilir-karakter)
[![PS5 DualSense](https://img.shields.io/badge/PS5_DualSense-Spider--Man_Layout-003791?style=for-the-badge&logo=playstation&logoColor=white)](#gamepad-kontrolleri-ps5-dualsense--xbox)
[![Xbox Controller](https://img.shields.io/badge/Xbox_Gamepad-Analog_+_Rumble-107C10?style=for-the-badge&logo=xbox&logoColor=white)](#gamepad-kontrolleri-ps5-dualsense--xbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-f4a261?style=for-the-badge)](LICENSE)

*Tarayıcıda 60 FPS çalışan açık dünya, çizgi-roman / boyanmış gün batımı atmosferli 3. şahıs ağ sallanma ve parkur oyunu.*

</div>

---

## 🕸️ Hakkında

**SpiderVerse**, dünyanın 13 farklı metropolünde gerçek coğrafi 3B bina poligonları arasında serbestçe ağ atıp sallanabildiğin, duvarlarda koşabildiğin, köşelerden ivmeyle savrulabildiğin ve zamana karşı yarışabildiğin açık kaynaklı bir WebGL 2 oyunudur.

Tüm dünya şehirleri aynı **Web Worker 256 m karo akış (tile-streaming)** motorunu, 3 kademeli cephe LOD sistemini (`coarse / mid / fine`), gerçek `plan.json` yol/kavşak/kaldırım/trafik/yaya ağlarını, şehre özgü taksi & otobüs renklerini, boyanmış gün batımı suyunu (`river.js`), uzak ufuk şehir halkasını (`backdrop.json`), özel 3B simge yapıları, 8 oynanabilir Spider-Verse karakterini ve tam analog **PS5 DualSense / Xbox** kontrolcü desteğini paylaşır.

> Projenin orijinal kaynaktan nasıl alındığı, REA analiz süreci, kullanılan tüm açık 3B veri kaynakları ve faz faz geliştirme planı için: **[DEVELOPMENT.md](DEVELOPMENT.md)**.

---

## 🦸 8 Oynanabilir Karakter

Duraklat menüsündeki **Character** panelinden dilediğin an karakter, kostüm rengi ve ağ ipi rengi değiştirebilirsin:

- **Rook** — Orijinal ana karakter (kulaklıklı sokak tarzı, 6 kıyafet paleti)
- **Spider-Man** — Klasik kırmızı-lacivert dar kostüm, analitik siyah ağ, göğüs/sırt örümcek amblemi, bilek ağ-atıcıları, dinamik beyaz lensler
- **Miles** — Siyah-kırmızı örümcek maskesi + beyaz lensler, kapüşonlu sokak ceketi, sırtta sprey grafiti örümcek, 6 kıyafet paleti
- **Gwen** — Ghost-Spider; 3B pembe ağ astarlı beyaz kapüşon, beyaz-siyah-pembe kostüm, elektrik turkuaz şeritler & bale-sneaker
- **Symbiote** — Kaslı simsiyah likit-parlak kostüm, göğüs/sırta sarılan dev beyaz örümcek, el sırtı beyaz yamalar, büyük keskin beyaz lensler
- **2099** — Kobalt-lacivert & parlayan kızıl fütüristik kostüm, kızıl kafatası-örümcek, kırmızı V-lensler, 3B ön kol bıçakları & sırt ağ-pelerin
- **Atlas** — Özgün erkek karakter; kıvırcık koyu saç, kısa bakımlı sakal, altın halka küpe, sırtta altın pusula grafitisi, 6 kıyafet paleti
- **Sora** — Özgün kadın karakter; gümüş-lavanta katlı bob saç, alında 3B pilot gözlüğü, sırtta neon origami vinç, 6 kıyafet paleti

---

## 🌍 13 Oynanabilir Dünya Şehri

Sağ üstteki şehir seçiciden veya `?map=<şehir>` adresiyle dilediğin an geçiş yapabilirsin (`data/cities` toplam **46 MB**):

| Şehir | Veri Kaynağı & Gerçek Yükseklik | Canlı Yaşam (Araç / Park / Yaya Bloğu) | Başlangıç Zirvesi, Özel 3B Anıtlar & Yarış |
| :--- | :--- | :--- | :--- |
| **🗽 New York — Manhattan** | NYC Open Data (Footprints + PLUTO + Shoreline + Parks) | Tam yerel trafik, yaya & nehir | Empire State (443 m) · *Island Run* |
| **🌉 Sunset City** | Brooklyn esintili gün batımı şehri, asma köprü, tren | Tam yerel trafik, yaya & nehir | Gökdelen Zirvesi · *Summit Run* |
| **🇹🇷 İstanbul — Levent · Maslak · Boğaz** | Overture + TUM GBA LoD1 (`48.965` bina, **%57.4** gerçek) | `28.522` / `43.268` / `1.324` (sarı taksiler) | **Istanbul Sapphire (261 m)** · 15 Temmuz Şehitler Köprüsü · *Büyükdere Run* |
| **🇯🇵 Tokyo — Shinjuku · Shibuya · Roppongi** | Japonya MLIT **PLATEAU** (`44.465`) + GBA + Overture (`98.897` bina, **%96.0** gerçek) | `37.742` / `46.878` / `1.229` | **TMG İkiz Kuleler (258 m)** · Tokyo Tower (333 m), Cocoon Tower · *Shinjuku Sky Run* |
| **🇫🇷 Paris — Eyfel · Champs-Élysées · La Défense** | Fransa **IGN BD TOPO V3** (`51.608`) + GBA + Overture (`56.057` bina, **%97.8** gerçek, 1:1) | `23.079` / `90.980` / `1.836` | **Eyfel Kulesi (330 m)** · Arc de Triomphe, Grande Arche, Tour First · *Eiffel to La Defense* |
| **🇳🇱 Rotterdam — Manhattan on the Maas** | Hollanda **3DBAG LoD2.2** (`22.985`) + Overture (`19.689` bina, **%96.7** gerçek, 1:1) | `10.005` / `31.848` / `692` | **De Zalmhaventoren (215 m)** · Erasmusbrug (139 m), De Rotterdam · *Maas & Erasmus Run* |
| **🇳🇱 Amsterdam — Zuidas & Kanallar** | Hollanda **3DBAG LoD2.2** (`53.166`) + Overture (`49.597` bina, **%98.6** gerçek, 1:1) | `16.318` / `54.602` / `1.257` | **Ito Tower (120 m)** · Rembrandttoren, A'DAM Toren · *Zuidas & Canals Run* |
| **🇩🇪 Frankfurt — Mainhattan Skyline** | Overture + TUM GBA LoD1 (`19.351` bina, **%95.6** gerçek, 1:1) | `9.117` / `31.106` / `636` (bej taksiler) | **Commerzbank Tower (298 m)** · Messeturm, Main Tower, ECB · *Mainhattan Skyline Run* |
| **🇩🇪 Berlin — Mitte · Potsdamer Platz** | Overture + TUM GBA LoD1 (`14.232` bina, **%98.6** gerçek, 1:1) | `13.359` / `37.699` / `606` (bej taksiler) | **Berliner Fernsehturm (368 m)** · Brandenburg Kapısı, Kollhoff-Tower · *Spree & Mitte Run* |
| **🇺🇸 Chicago — The Loop & Willis Tower** | Overture + TUM GBA LoD1 (`6.806` bina, **%93.1** gerçek) | `12.358` / `30.398` / `602` | **Willis Tower (470 m)** · Hancock Center, Trump Tower · *Loop & River Run* |
| **🇭🇰 Hong Kong — Central & Victoria Harbour** | Overture + TUM GBA LoD1 (`8.472` bina, **%86.1** gerçek) | `11.647` / `23.023` / `389` (kırmızı taksiler) | **Two IFC (418 m)** · ICC (484 m), Bank of China, Central Plaza · *Victoria Harbour Run* |
| **🇦🇪 Dubai — Burj Khalifa & Downtown** | Overture + TUM GBA LoD1 (`10.074` bina, **%50.7** gerçek, 1:1) | `12.138` / `29.001` / `376` | **Burj Khalifa (828 m)** · Emirates Towers, Museum of the Future · *Burj & Sheikh Zayed Run* |
| **🇬🇧 London — City · The Shard · Canary Wharf** | Overture + TUM GBA LoD1 (`17.700` bina, **%93.2** gerçek, 1:1) | `17.682` / `21.576` / `553` (siyah taksiler) | **22 Bishopsgate (292 m)** · The Shard (310 m), Tower Bridge, Gherkin, Leadenhall, One Canada Sq · *City & Thames Run* |

---

## 🎮 Gamepad Kontrolleri (PS5 DualSense & Xbox)

Oyun bağlı kontrolcüyü otomatik tanır (**PS5 DualSense** veya **Xbox Wireless Controller**), ekrandaki tuş ipuçlarını kontrolcüye göre günceller ve **PS5 *Marvel's Spider-Man*** tuş dizilimini kullanır.

### Analog & Titreşim (Dual-Rumble)
- **360° Analog Hareket:** Sol analogu hafif ittiğinde yürür, tam ittiğinde koşar; `R2` / `RT` basılı tutulduğunda parkur sprintine geçer.
- **Hassas Analog Kamera:** Sağ analogda radyal ölü bölge ve karesel hassasiyet eğrisi.
- **Çift Motorlu Titreşim (`dual-rumble` + `hapticActuators`):** Ağ yakalama, yüksek G salınım gerilimi, köşe savrulması, *Web Zip / Point Launch*, yüksek hızlı dalış rüzgârı, duvar koşusu adımları ve sert iniş darbelerinde hız/gerilim duyarlı titreşim.

| Hareket | PS5 DualSense | Xbox Controller | Klavye & Fare |
| :--- | :--- | :--- | :--- |
| **Hareket (Analog)** | Sol Analog | Sol Analog | `WASD` (`C` yürü) |
| **Kamera** | Sağ Analog | Sağ Analog | Fare / Yön Tuşları |
| **Ağla Sallan / Parkur Sprint** | `R2` (basılı tut) | `RT` (basılı tut) | `E` (sallan) · `Shift` (koş) |
| **Zıpla / Duvar Tekmesi / Havada Zip** | `×` (Çarpı) | `A` | `Space` |
| **Zip to Point (Noktaya Çekiş)** | `L2 + R2` veya `△` / `□` | `LT + RT` veya `Y` / `X` | Havada `Space` |
| **Dalış (Hız Kazan)** | `L3` (Sol Analog basılı) veya `○` | `LS` (Sol Analog basılı) veya `B` | `Q` veya `Ctrl` |
| **Sonraki Hedefe Dön (Spider-Sense)** | `R3` (Sağ Analog tık) | `RS` (Sağ Analog tık) | `F` veya `T` |
| **Kamera Yakınlaştır / Uzaklaştır** | `L1` / `R1` | `LB` / `RB` | Fare Tekerleği |
| **Duraklat / Menü** | `Options` | `Menu` | `Esc` / `P` |
| **Zirveden Yeniden Başlat** | `Create` / `Touchpad` | `View` | `R` |

---

## 🛠️ Kurulum ve Çalıştırma

### Gereksinimler
- **Node.js 24+** ve `npm`
- **FFmpeg** (`libmp3lame` destekli — oyun ses sentezi için)
- **Blender 5.2+** ve **ImageMagick** (yalnızca 3B karakter `.glb` modelini sıfırdan üretirken)
- **DuckDB 2.0+** (`spatial` + `httpfs` — yeni dünya şehirlerini Overture Maps / PLATEAU'dan çekerken)

### 1. Bağımlılıkları kur

```bash
npm ci
```

### 2. 3B karakter modelini üret (`out/scans/Carla.glb`)

[Renderpeople Free 3D People](https://renderpeople.com/free-3d-people/) sayfasından `rp_carla_rigged_001_FBX.zip` ve `rp_nathan_animated_003_walking_FBX.zip` arşivlerini `assets/renderpeople/` içine koyun ve çalıştırın:

```bash
mkdir -p out/scans
blender -b -noaudio -t 4 --factory-startup --disable-autoexec --python-exit-code 1 \
  -P scripts/rig.py -- assets/renderpeople out/scans
```

### 3. Paketle, sesleri üret ve çalıştır

```bash
npm run pack    # Gökyüzü resimleri ve sıkıştırılmış karakteri out/pack.bin içine paketler
npm run sound   # FFmpeg ile rooftops.mp3 ve crossings.mp3 üretir
npm run build   # Üretim derlemesini out/build altına yazar
npm run preview # http://127.0.0.1:4173/ üzerinde yerel sunucuyu başlatır
```

### Yeni Bir Dünya Şehri Üretmek (Tek Komutluk Boru Hattı)

`tools/cities/presets/<şehir>.json` dosyası tanımlayıp şu 3 adımla Manhattan kalitesinde karo seti üretebilirsiniz:

```bash
node tools/cities/fetch-overture.mjs tools/cities/presets/<şehir>.json
CITY_RAW=assets/city-raw/<şehir> node tools/cities/compile.mjs --out data/cities/<şehir>
node tools/cities/verify-city.mjs data/cities/<şehir>
```

Özel resmi zenginleştiriciler: `tools/cities/fetch-tokyo.mjs` (Project PLATEAU), `tools/cities/fetch-paris.mjs` (IGN BD TOPO V3), `tools/cities/fetch-3dbag.mjs` (Hollanda 3DBAG).

---

## 🙏 Esinlenme ve Lisans

Bu proje, [earthtojake/swingverse](https://github.com/earthtojake/swingverse) (Copyright © 2026 Thompson Labs LLC, **MIT Lisansı**) açık kaynak projesinden esinlenilmiş ve onun Three.js / WebGL 2 boyanmış şehir + tile-streaming + fizik altyapısı temel alınarak çoklu dünya şehirleri ve konsol deneyimiyle yeniden yorumlanmıştır.

- **Temel motor, Manhattan & Sunset City:** [earthtojake/swingverse](https://github.com/earthtojake/swingverse) (MIT)
- **Geliştirme günlüğü & kaynak haritası:** [DEVELOPMENT.md](DEVELOPMENT.md)
- **Ek karakter temel mesh'leri:** [MakeHuman MPFB 2](https://github.com/makehumancommunity/mpfb2) (CC0 1.0) & [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (MIT)
- **Küresel bina, sokak, park ve kıyı verileri:** [Overture Maps Foundation](https://overturemaps.org/) (ODbL / CDLA-Permissive-2.0) & © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları
- **Küresel uydu LoD1 yükseklikleri:** TU Munich [GlobalBuildingAtlas LoD1](https://source.coop/tge-labs/globalbuildingatlas-lod1)
- **Tokyo:** Japonya MLIT [Project PLATEAU](https://www.mlit.go.jp/plateau/)
- **Paris:** Fransa [IGN Géoplateforme BD TOPO V3](https://geoservices.ign.fr/)
- **Rotterdam & Amsterdam:** Hollanda [3DBAG v20250903 LoD2.2](https://3dbag.nl/) (TU Delft / Kadaster, CC BY 4.0)
- **Manhattan:** [NYC Open Data](https://opendata.cityofnewyork.us/)
- **Lisans:** [LICENSE](LICENSE) (MIT)
