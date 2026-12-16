<div align="center">

# 🕷️ SPIDERVERSE

**Gün batımında boyanmış gökdelenler arasında ağla sallan — New York, Sunset City ve İstanbul.**

[![Three.js](https://img.shields.io/badge/Three.js-0.180-e63946?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebGL 2](https://img.shields.io/badge/WebGL_2-Painterly_Shaders-1d3557?style=for-the-badge)](https://www.khronos.org/webgl/)
[![PS5 DualSense](https://img.shields.io/badge/PS5_DualSense-Spider--Man_Layout-003791?style=for-the-badge&logo=playstation&logoColor=white)](#gamepad-kontrolleri-ps5-dualsense--xbox)
[![Xbox Controller](https://img.shields.io/badge/Xbox_Gamepad-Analog_+_Rumble-107C10?style=for-the-badge&logo=xbox&logoColor=white)](#gamepad-kontrolleri-ps5-dualsense--xbox)
[![License: MIT](https://img.shields.io/badge/License-MIT-f4a261?style=for-the-badge)](LICENSE)

*Tarayıcıda 60 FPS çalışan açık dünya, çizgi-roman / boyanmış gün batımı atmosferli 3. şahıs ağ sallanma ve parkur oyunu.*

</div>

---

## 🕸️ Hakkında

**SpiderVerse**, üç farklı şehrin gökdelenleri arasında serbestçe ağ atıp sallanabildiğin, duvarlarda koşabildiğin, köşelerden ivmeyle savrulabildiğin ve zamana karşı yarışabildiğin açık kaynaklı bir WebGL 2 oyunudur.

Çizgi-roman estetiği, sıcak gün batımı paleti, özel GLSL boyama shader'ları ve tam analog **PS5 DualSense / Xbox** kontrolcü desteği ile doğrudan tarayıcıda çalışır.

---

## 🏙️ 3 Oynanabilir Şehir

Sağ üstteki şehir seçiciden dilediğin an haritalar arasında geçiş yapabilirsin:

| Harita | Kaynak & Atmosfer | Başlangıç Zirvesi & Yarış |
| :--- | :--- | :--- |
| **🗽 New York — Manhattan** | Gerçek NYC Open Data bina ayak izleri, sokaklar, parklar ve sahil şeridi | Midtown Zirve · *Island Run* (Broadway, Times Square, Bryant Park, Madison Sq) |
| **🌉 Sunset City** | Brooklyn esintili gün batımı şehri, asma köprü, nehir, yükseltilmiş tren ve iskeleler | Gökdelen Zirvesi · *Summit Run* |
| **🇹🇷 İstanbul — Levent / Maslak** | Gerçek OpenStreetMap (ODbL) verileriyle **Büyükdere Caddesi gökdelenler hattı** — *Istanbul Sapphire (261 m), Skyland, Spine Tower, İş Kuleleri, Levent 199, QNB Kristal Kule, ÖzdilekPark, Kanyon, Metrocity, 42 Maslak, Zorlu Center* ve doğu ufkunda **Boğaz Köprüsü** silüeti | **Istanbul Sapphire (261 m)** seyir terası · *Büyükdere Run* |

---

## 🎮 Gamepad Kontrolleri (PS5 DualSense & Xbox)

Oyun bağlı kontrolcüyü otomatik tanır (**PS5 DualSense** veya **Xbox Wireless Controller**), ekrandaki tuş ipuçlarını kontrolcüye göre günceller ve **PS5 *Marvel's Spider-Man*** tuş dizilimini kullanır.

### Analog & Titreşim (Dual-Rumble)
- **360° Analog Hareket:** Sol analogu hafif ittiğinde yürür, tam ittiğinde koşar; `R2` / `RT` basılı tutulduğunda parkur sprintine geçer.
- **Hassas Analog Kamera:** Sağ analogda kademeli ölü bölge ve karesel hassasiyet eğrisi.
- **Çift Motorlu Titreşim (`dual-rumble` + `hapticActuators`):** Ağ yakalama, yüksek G salınım gerilimi, köşe savrulması, *Web Zip / Point Launch*, yüksek hızlı dalış rüzgârı, duvar koşusu adımları ve sert iniş darbelerinde hız ve gerilime duyarlı titreşim.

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
- **Blender 5.2+** ve **ImageMagick** (yalnızca 3B karakter `.glb` modelini sıfırdan üretirken gerekir)

### 1. Bağımlılıkları kur

```bash
npm ci
```

### 2. 3B karakter modelini üret (`out/scans/Carla.glb`)

Lisans gereği 3B temel insan taraması repoya dahil değildir. [Renderpeople Free 3D People](https://renderpeople.com/free-3d-people/) sayfasından şu iki ücretsiz **FBX** arşivini indirip `assets/renderpeople/` içine koyun:
- `rp_carla_rigged_001_FBX.zip`
- `rp_nathan_animated_003_walking_FBX.zip`

Ardından Blender'da iskelet/yürüme aktarımını çalıştırın:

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

### İstanbul Haritası Verisini Yeniden Üretmek (Opsiyonel)

`data/istanbul/city.json` OpenStreetMap Overpass API üzerinden Levent–Maslak–Büyükdere Caddesi bina, yol ve park verileriyle üretilir:

```bash
node tools/istanbul/build.mjs
```

---

## 🗺️ Yol Haritası

SpiderVerse yaşayan bir proje olarak sürekli geliştirilecektir:
- [x] New York (Manhattan) & Sunset City haritaları
- [x] İstanbul — Levent / Maslak gökdelenler hattı + Boğaz silüeti ve *Büyükdere Run* parkuru
- [x] PS5 DualSense & Xbox *Marvel's Spider-Man* kontrol düzeni + çift motorlu titreşim
- [ ] Özel Spider-Verse kostüm, maske ve ağ efektleri
- [ ] İstanbul için Boğaz geçişi, köprü üstü sallanma ve yeni görevler
- [ ] Türkçe arayüz & ses efektleri genişletmesi

---

## 🙏 Esinlenme ve Lisans

Bu proje, [earthtojake/swingverse](https://github.com/earthtojake/swingverse) (Copyright © 2026 Thompson Labs LLC, **MIT Lisansı**) açık kaynak projesinden esinlenilmiş ve onun Three.js / WebGL 2 boyanmış şehir + fizik altyapısı temel alınarak kendi vizyonumuzla yeniden yorumlanmıştır.

- **Temel motor, Manhattan & Sunset City mimarisi:** [earthtojake/swingverse](https://github.com/earthtojake/swingverse) (MIT)
- **İstanbul harita verileri:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları (ODbL)
- **Manhattan harita verileri:** [NYC Open Data](https://opendata.cityofnewyork.us/)
- **SpiderVerse eklentileri & lisans:** [LICENSE](LICENSE) (MIT)
