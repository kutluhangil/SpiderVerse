# Plan 3 ölçümleri

Bu dosya `docs/GELISTIRME-PLANI-3.md` boyunca alınan ölçümleri tutar. Her görsel faz başında ve sonunda aynı komutlarla yeni bir satır eklenir. Sonraki fazlar 2026-12-19 taban çizgisiyle karşılaştırılır.

## Nasıl ölçülür

Ölçümlerden önce yakalama build'i alınır:

```bash
npm run capture
```

### Görüntü karşılaştırma

```bash
npm run looks
```

- **Ne çeker:** 13 şehir, iki yer ve üç saat, toplam 78 kare.
  - Yerler: yarışın zirvesinden ufka bakış ve oyuncunun başladığı sokak.
  - Saatler: öğle, altın saat, gece.
- **Nereye yazar:** `out/looks/<zaman>/` (git dışı). Her kare bir önceki çalıştırmayla piksel piksel karşılaştırılır. Fark, ortalama mutlak piksel farkının yüzdesidir; %0 aynı resim demektir.
- **Kabul sınırı:** iki ardışık çalıştırma arasında fark %0,1'in altında kalmalı.
- **Sabitlenenler:** kalite seviyesi `--level 0` ile, saat `?time=` ile, hava yakalama build'inde açık.
- **Süre:** Apple M6 üzerinde yaklaşık 4,5 dakika.

### GPU kare hızı

```bash
npm run bench:gpu -- <etiket> [--quality auto|high|medium|low] [--size 1440x900]
```

- **Nasıl çalışır:** Chrome gerçek GPU'da (ANGLE Metal) açılır. Oyun canlı oynar (`?proof&live&hud`). Görüş 12 saniyede oyuncunun çevresinde bir tur döner.
- **Tekrar ve ortanca:** her şehir üç kez ölçülür ve 1% low değeri ortanca olan tur yazılır. Böylece makinedeki başka bir programın tek bir takılması şehrin değeri sayılmaz.
- **Çıktı:** `out/bench/gpu-<etiket>.json`. Ekrana Markdown tablo basılır.
- **60 FPS tavanı:** Chrome ekranın yenileme hızına (60 Hz) kilitli çizdiği için ölçüm 60 FPS'te tavana vurur. Kalan payı **CPU ms** sütunu gösterir: bir karenin ana iş parçacığında harcadığı süre (HUD'un `cpu` değeri, son çeyrek saniyenin ortalaması).

## Taban çizgisi: 2026-12-19, Faz 17

**Ortam:**
- Makine: Apple M6, 32 GB, Chrome (kanal sürümü), ANGLE Metal.
- Build: `8f4840c` ve Faz 17 araçları.
- Makine yükü 4 ile 8 arasındaydı; aynı anda başka oturumlar da çalışıyordu.

### Masaüstü, Auto

Ayar: 1440×900 CSS piksel, DPR 2, `etiket=baseline`.

| Şehir | FPS | 1% low | p95 ms | En kötü ms | CPU ms | Draw call | Üçgen | Bitişte kalite |
|---|---|---|---|---|---|---|---|---|
| manhattan | 60 | 59.5 | 16.7 | 16.8 | 1.9 | 211 | 1875k | auto full ×1.00 2231×1394 msaa 4 |
| istanbul | 60 | 59.5 | 16.7 | 16.8 | 1.3 | 130 | 900k | auto full ×1.00 2231×1394 msaa 4 |
| tokyo | 60 | 59.5 | 16.7 | 16.8 | 1.6 | 142 | 942k | auto full ×1.00 2231×1394 msaa 4 |

### Masaüstü, Medium

Ayar: aynı boyut, `--quality medium`, `etiket=baseline-medium`.

| Şehir | FPS | 1% low | p95 ms | En kötü ms | CPU ms | Draw call | Üçgen | Bitişte kalite |
|---|---|---|---|---|---|---|---|---|
| manhattan | 60 | 59.5 | 16.8 | 16.8 | 2.3 | 211 | 1875k | medium trim ×1.00 1744×1090 msaa 2 |
| istanbul | 60 | 59.5 | 16.7 | 16.8 | 1.6 | 130 | 900k | medium trim ×1.00 1744×1090 msaa 2 |
| tokyo | 60 | 59.5 | 16.7 | 16.8 | 1.9 | 142 | 942k | medium trim ×1.00 1744×1090 msaa 2 |

Manhattan'ın ilk Medium ölçümünde üç turun 1% low değerleri 26.7, 34.2 ve 59.5 çıktı; en kötü kare 66.7 ms'ydi. Makine yükü 8 iken tekrarlanan ölçümde üç tur da 59.5 çıktı. Takılmalar oyundan değil, aynı anda çalışan diğer işlerden geliyor. Tabloda tekrarlanan ölçüm yer alıyor.

### Telefon boyu, Low

Ayar: 390×844 CSS piksel, DPR 2, `--quality low`, `etiket=baseline-phone-low`. Bu ölçüm M6 üzerinde alındı; gerçek telefon sayısı Faz 28'de ölçülür.

| Şehir | FPS | 1% low | p95 ms | En kötü ms | CPU ms | Draw call | Üçgen | Bitişte kalite |
|---|---|---|---|---|---|---|---|---|
| manhattan | 60 | 59.5 | 16.7 | 16.8 | 1.6 | 187 | 1655k | low bare ×1.00 713×1543 msaa 0 |
| istanbul | 60 | 59.5 | 16.7 | 16.8 | 1.5 | 122 | 873k | low bare ×1.00 713×1543 msaa 0 |
| tokyo | 60 | 59.5 | 16.7 | 16.8 | 1.5 | 128 | 911k | low bare ×1.00 713×1543 msaa 0 |

### Görüntü belirlenimciliği

Karşılaştırılan iki çalıştırma: `out/looks/20261219-102342` ve `20261219-102823`.

- 78 karenin hepsi karşılaştırıldı. En büyük fark %0,00005 çıktı; sınır %0,1'di.
- Ölçüm aracının farkı gerçekten yakaladığını görmek için farklı saatler de karşılaştırıldı:
  - Tokyo zirvesi, öğle ile gece: %22,2.
  - Manhattan zirvesi, altın saat ile öğle: %11,3.

### Faz 19 için gözlem

Öğle karelerinde gökyüzünün en üst bandı her şehirde beyaza yanıyor. Bu, şehir imza tarzları işlenirken gök geçişinde ele alınmalı.

## Faz 18: Ayrıntılı grafik ayarları

Ölçüm M6 üzerinde Chrome ile (ANGLE, Metal) yapıldı. Kullanılan build ve sunucu: `out/build`, `scripts/serve.mjs`. Ayarlar `localStorage` üzerinden verildi.

| Durum | Şehir | Boyut | FPS (son 8 s) | Kalite (40 s boyunca) |
|---|---|---|---|---|
| Auto, sınır yok | manhattan | 1440×900, DPR 2 | 60,0 | auto full ×1.00 |
| Auto, FPS sınırı 30 | manhattan | 1440×900, DPR 2 | 30,0 | auto full ×1.00 |

Yönetici, sınırın düşürdüğü kare hızını yavaşlık sanmıyor: kalite seviyesi de ölçek de yerinde kaldı.

**Gölge maliyeti.** Yakalama build'inde, Manhattan zirvesinde, 2880×1800 boyutunda ölçüldü. Her tekrarda 120 kare çizildi ve süre `gl.finish` ile alındı; yedi tekrar yapıldı.

| Gölge | Kare süresi, ortanca |
|---|---|
| Auto (full seviyede, yumuşak) | 4,22 ms |
| Off | 3,97 ms |

Off yaklaşık %6 kazandırıyor. M6'da bu küçük bir fark; gölgeleri piksel başına dört kez örnekleyen zayıf GPU'larda pay daha büyük olur. Başsız Chrome vsync kapatma bayraklarına rağmen 60 FPS'te kilitli kaldığı için FPS üzerinden karşılaştırma yapılamadı.

## Faz 19: Şehir imzaları

GPU maliyeti yakalama build'inde ölçüldü: zirve görüntüsü, 2880×1800, `level=0`. Her tekrarda 80 kare çizildi, süre `gl.finish` ile alındı. İmza açık ve kapalı (`ctx.sign(0)`) beş kez dönüşümlü ölçüldü; tablodaki değer ortanca.

| Şehir | Teknik | Açık (ms) | Kapalı (ms) | Fark (ms) |
|---|---|---|---|---|
| istanbul | ebru | 4,07 | 4,06 | 0,01 |
| london | noir | 4,19 | 4,07 | 0,12 |

`npm run looks` (golden, noon, night, zirve) karşılaştırmasında Manhattan, Sunset ve Chicago farkı %0,000. İmzalı şehirlerde fark %0,5 ile %6,3 arasında.

## Faz 20: Sokak donanımı ve su

| Şehir | Bulunan şerit | Tekne |
|---|---|---|
| paris | 2 | 4 gezi teknesi |
| london | 1 | 2 katamaran |
| istanbul | 0 (Boğaz haritanın içinde değil) | yok |

Lamba, trafik ışığı ve musluk yeni draw call eklemiyor, çünkü var olan türlerin geometrisini değiştiriyorlar. Tekneler tür başına tek örneklenmiş çağrı.

## Faz 21: Başlık sayfası

| Ölçü | Değer |
|---|---|
| Küre verisi (`cities/globe-data.js`) | 16,1 KB, 88 halka, 2787 nokta |
| Dönen kahraman şeritleri (24 kare, 288×360 WebP) | 100–114 KB |

## Faz 22–23: Görev ve hayalet

- 13 şehirde 39 görev. Görev makinesi yarış motoruna dokunmuyor.
- 90 saniyelik hayalet izi: 14 KB ham, 18,8 KB base64; geri okuma hatası 0,3 m ve 1° altında.

## Faz 24: Fizik 2.7

- `test/fixtures/motor-runs.mjs` beş koşu, 900 tik: hash 2532503326, 2.6 ile aynı.
- Süzülmede en hızlı düşüş 6 m/s, yatay hız en çok 24 m/s. Sapan en çok 32 m/s, dinlenme 3 saniye.

## Faz 25: Yaya tepkileri

- 300 yayalık sahnede tepki hesabı kare başına 0,011 ms (kabul sınırı 0,3 ms).
- Yeni çizim yalnız telefon flaşlarının tek nokta çağrısı.

## Faz 26: Sokak sesleri

- 13 dosya, 22 saniyelik döngü, mono 64 kbps: 164,2–165,4 KB (kabul sınırı 300 KB).
- Paris açıldığında ağdan yalnız `street-paris` indi.

## Faz 27: Dil ve tuşlar

- Sözlükte 286 anahtar. Türkçe taramada (başlık, Controls, Settings, menü) çevrilmeden kalan metin yok.
- 12 değiştirilebilir ana tuş.

## Testler

`npm run test:activity` 761 testte 761 geçti.

