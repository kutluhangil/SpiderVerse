# Performans ve güvenlik raporu (Faz 15–16)

Tarih: 17 Aralık 2026. Ölçümler Mac mini (Apple M6) üzerinde, Chromium ile, yerel sunucuda (`scripts/serve.mjs`) alındı. Ev sunucusu Intel i7 olsa da oyunu oyuncunun tarayıcısı çalıştırır; sunucu yalnızca dosya ve skor tablosu sunar.

## 1. Kare süresi ve çizim yükü

Capture build'iyle (`npx vite build --mode capture`) `?proof` adresinde Manhattan zirvesinden ölçüldü. Kalite `full`, tuval 1200×853. Her durum için 40 ısınma karesinden sonra 120 kare çizildi; süreye `gl.finish()` dahildir, yani GPU'nun işi bitirmesi de sayılır.

| Saat / hava | Ortalama kare | p99 kare | Çizim çağrısı | Üçgen |
|---|---|---|---|---|
| Altın saat, açık | 1,47 ms | 27,6 ms | 212 | 2,06 milyon |
| Öğle, açık | 1,28 ms | 21,8 ms | 212 | 2,06 milyon |
| Gece, fırtına (yağmur + şimşek + ıslak zemin) | 1,09 ms | 3,0 ms | 212 | 1,94 milyon |

Bu tablodan üç sonuç çıkıyor:

- **Gün döngüsü ve hava ek çizim çağrısı getirmiyor.** Gökyüzü, bulut gölgesi, ıslaklık ve şimşek mevcut gölgelendiricilerin içinde hesaplanıyor. Yağmur tek bir `LineSegments` nesnesi.
- **Ortalama kare süresi 60 FPS bütçesinin (16,7 ms) çok altında.**
- **p99 değerindeki sıçramalar** saat değiştirildikten sonraki ilk karelerde oluşuyor: yeni ışık değerleriyle ilk çizim ve çöp toplama. Oyun sırasında saat yavaş aktığı için bu sıçrama yalnız menüden saat değiştirildiğinde bir kez görülür. Fırtına ölçümü, aynı sahne ısındıktan sonra alındığı için düzgün çıktı.

Faz 13'teki ekran-uzayı ortam örtmesi (8 örnek, 150 m'ye kadar) yalnız `full` ve `trim` kalitelerinde açıktır. `lean` ve `bare` kalitelerinde kapalıdır, yani zayıf cihazlarda bedeli yoktur.

### 13 şehir, gerçek oyun döngüsü

Üretim build'inde (`?play&map=<şehir>`) her şehir yüklendikten 5 saniye sonra, 8 saniye boyunca `requestAnimationFrame` aralıkları ölçüldü. Kalite yöneticisi her zamanki gibi açıktı.

| Şehir | FPS | p99 kare | En kötü kare | 25 ms'yi aşan | JS belleği |
|---|---|---|---|---|---|
| Manhattan | 60,1 | 18,5 ms | 18,7 ms | 0 | 535 MB |
| Sunset City | 60,0 | 18,6 ms | 18,7 ms | 0 | 592 MB |
| İstanbul | 60,0 | 18,6 ms | 18,6 ms | 0 | 585 MB |
| Tokyo | 60,0 | 18,6 ms | 18,7 ms | 0 | 387 MB |
| Paris | 60,0 | 18,5 ms | 18,7 ms | 0 | 403 MB |
| Rotterdam | 60,0 | 18,5 ms | 18,7 ms | 0 | 485 MB |
| Amsterdam | 60,0 | 18,6 ms | 18,7 ms | 0 | 434 MB |
| Frankfurt | 60,0 | 18,5 ms | 18,7 ms | 0 | 294 MB |
| Berlin | 60,0 | 18,4 ms | 18,6 ms | 0 | 315 MB |
| Chicago | 60,0 | 18,5 ms | 18,6 ms | 0 | 264 MB |
| Hong Kong | 60,0 | 18,6 ms | 18,7 ms | 0 | 250 MB |
| Dubai | 60,0 | 18,6 ms | 18,7 ms | 0 | 250 MB |
| London | 60,0 | 18,6 ms | 18,8 ms | 0 | 307 MB |

**Plan hedefi (bütün şehirlerde p99 < 25 ms) tuttu.** 18,5 ms'lik p99, 60 Hz ekranın kare aralığıdır (16,7 ms), artı ölçümdeki zamanlama payı.

Capture build'inin `study.draw` döngüsüyle alınan kare süreleri (ortalama 0,7–4,3 ms, 108–212 çizim çağrısı, 0,66–2,06 milyon üçgen) GPU yükünü gösterir. Ancak o düzenekte arada bir 40–150 ms'lik sıçramalar çıkıyor. Chrome profili bunların JS kodunda olmadığını gösterdi: tek bir WebGL çağrısı (`uniform3fv`, `viewport`, `drawElements`) GPU işleminin geri basıncıyla bekletiliyor. Bu, vsync'siz ardışık çizim ve her karede `gl.finish` çağıran ölçüm düzeneğinin yan etkisi; gerçek döngüde görülmüyor. GPU zamanlayıcısı (`EXT_disjoint_timer_query`) Chrome'da kapalı olduğu için GPU süresi ayrıca ölçülemedi.

### Bellek

- **Şehir değişimi:** Sayfa yeniden yüklenir (`chooseMap`). Önceki şehrin bütün GPU ve JS belleği tarayıcı tarafından bırakılır; yukarıdaki tabloda her şehir kendi temiz değeriyle görünüyor.
- **Uzun oturum:** Capture build'inde kamera Manhattan üzerinde 1,6 km'lik bir halkada 4000 kare dolaştırıldı (60 FPS'te yaklaşık 67 saniyelik oyun). Geometri sayısı 2216'da, doku sayısı 62'de sabit kaldı. JS belleği 950–975 MB arasında dalgalandı, büyümedi. Planlanan 30 dakikalık test bu kısaltılmış haliyle yapıldı.

### Varlıklar

Oyuna giden build (`out/build`) **81 MB**. Depodaki 1,3 GB'lık `assets/` klasörünün büyük kısmı ham kaynaktır (taramalar, şehir verisi); oyuna girmez. Build'in içeriği:

- **Sahne:** 6449 küçük `.bin` karo (yalnız görülen karolar indirilir) ve 4,1 MB'lık sıkıştırılmış sahne bloğu.
- **Ses:** iki MP3, toplam 5,1 MB.
- **JS:** en büyük parçalar `world` 3,0 MB, `worker` 2,9 MB, `workshop-worker` 2,1 MB.
- **Şehir planları:** her biri 1,3–2,4 MB `plan.json`; Brotli ile iletilir.

Dokular zaten küçük WebP ve gölgelendiricide üretilen desenler olduğu için KTX2/Basis sıkıştırmanın ölçülebilir bir kazancı yok; bu adım atlandı.

## 2. Sunucu: önbellek, sıkıştırma, sınırlar

`scripts/serve.mjs` ev sunucusunda Worker'ı çalıştıran Node sunucusudur. Bu fazda eklenenler:

| Konu | Davranış | Doğrulama |
|---|---|---|
| Sıkıştırma | Brotli/gzip; sıkıştırılmış çıktı 64 MB'lık bir LRU önbellekte tutulur, aynı dosya tekrar sıkıştırılmaz. | Sayfa ve varlıklar `content-encoding: br` ile geldi. |
| Dosya önbelleği | Diskten okunan dosyalar 256 MB'lık bir LRU'da tutulur. | `test/guard.test.mjs` LRU sırasını ve sınırını sınıyor. |
| ETag / 304 | `no-store` olmayan her 200 yanıta SHA-256 tabanlı ETag eklenir. Sayfanın CSP'si de etikete katılır, böylece politika değişince tarayıcı eski sayfayı tutmaz. | Aynı etiketle ikinci istek 304 döndü. |
| Hash'li varlıklar | `public,max-age=31536000,immutable` | Doğrulandı. |
| Gövde sınırı | 4 KB üstü POST gövdesi 413 ile reddedilir (önceden sessizce boş geçiliyordu). | `test/guard.test.mjs` |
| POST sınırı | IP başına jeton kovası: 40 isteklik ani yük, ardından dakikada 120. Aşılınca 429 ve `Retry-After: 30`. IP, Cloudflare Tunnel'dan gelen `cf-connecting-ip` başlığından okunur. | 45 POST'un 41.'si 429 aldı. |
| Yarış skoru sınırı | Worker'ın `RACE_LIMIT` bağlamı yerelde de vardır: anahtar başına dakikada 10. | `test/guard.test.mjs` |

## 3. Güvenlik başlıkları

Giriş sayfası (`/`, `/index.html`) artık tam bir Content Security Policy ile gelir. Worker, sayfadaki iki satır içi betiğin (yazı tipi yükleyici ve modül yükleyici) SHA-256 özetini her istekte hesaplar. Böylece build değişse de politika elle güncellenmez.

```
default-src 'self';
script-src 'self' 'wasm-unsafe-eval' 'sha256-…' 'sha256-…';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self' blob: data:;
media-src 'self' data: blob:;
worker-src 'self' blob:;
object-src 'none'; base-uri 'none'; form-action 'self';
frame-ancestors 'self' https://x.com https://twitter.com https://*.x.com https://*.twitter.com
```

Bazı izinler bilinçli olarak gevşek bırakıldı:

- **`'wasm-unsafe-eval'`:** Mesh sıkıştırmasını çözen meshopt decoder WebAssembly'dir. `'unsafe-eval'` verilmez.
- **`style-src 'unsafe-inline'`:** Menü ve kostüm panelleri öğelere `style="…"` yazar. Stil enjeksiyonu betik çalıştıramaz; betikler yalnız hash ile izinlidir.
- **`connect-src blob: data:`:** Three.js GLTF yükleyicisi dokuları `blob:` adreslerinden `fetch` ile okur. Bu izin olmadan karakter dokuları yüklenmiyordu; tarayıcıda görüldü ve düzeltildi.

Tüm yanıtlara şu başlıklar eklenir:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: gamepad=(self), fullscreen=(self), camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`

`Strict-Transport-Security` (1 yıl) yalnız HTTPS isteklerinde eklenir. Yayında HTTPS'i Cloudflare sağlar; yerel HTTP'de başlık eklenmez.

Giriş sayfası dışındaki yollar `frame-ancestors 'none'` ve `X-Frame-Options: DENY` ile çerçevelenemez. Giriş sayfası X gönderilerinde oynatıcı kartı olarak açılabilsin diye yalnız X alan adlarına izin verir. X'te çerçeve içinde açılınca ana sayfa (başlık ekranı) gösterilmez; poster ve dokunuşla başlatma akışı aynen kalır.

### Skor veritabanı (SQLite)

- Dosya `600` izinle açılır. `PRAGMA journal_mode=WAL` ile yazma okuyanları bekletmez; `synchronous=NORMAL` ayarıyla elektrik kesintisinde en fazla son an kaybolur.
- `--backup <klasör>` (ya da `PLAY_BACKUP`) her gün `VACUUM INTO` ile tutarlı bir kopya alır ve son 14 kopyayı tutar.
- Ev sunucusunda veritabanı `/srv/data/apps/spiderverse/play.sqlite`, yedekler `/srv/data/backups/spiderverse/` altındadır.
- D1 taklidi `test/d1.mjs`'den `scripts/d1.mjs`'e taşındı, çünkü artık üretim sunucusunun parçası.

## 4. Denetimler

- `npm audit`: üretim ve geliştirme bağımlılıklarında **0 açık**. Denetim, ev sunucusu imajının build adımında çalışır (`deploy/Dockerfile`, yüksek önem derecesinde build durur). Elle çalıştırmak için: `npm run audit`.
- Semgrep (`p/javascript`, `p/nodejsscan`) yeni sunucu, Worker, başlık ekranı, saat, hava ve ses kodunda çalıştırıldı:
  - ETag ve sıkıştırma anahtarındaki SHA-1 kullanımı SHA-256'ya çevrildi. Güvenlik amaçlı değildi ama bulgu kapandı.
  - "Kullanıcı girdisinde düzenli ifade" uyarısı yanlış alarm: ifadeler sabit ve çapalı (`^…$`), geri izleme patlaması yok.

## 5. Testler

- `npm run test:activity`: bütün testler geçti. Yeni testler:
  - `guard.test.mjs`: jeton kovası, LRU, ETag, CSP hash'leri, veritabanı izni/WAL/yedek ve 413.
  - `names.test.mjs`: işaretleme, kontrol karakterleri, benzer görünen harfler, bağlantılar.
  - `trees-city.test.mjs`: şehre göre ağaç sayısı, aralık, tür listesi ve bina önüne dikilmeme.
  - `distance.test.mjs` ve `quality.test.mjs`: yavaş cihazda çizim mesafesinin otomatik düşmesi.
  - Paylaşım testinde CSP beklentisi güncellendi.
- `npm test` (birim testleri, test build'i ve tam tarayıcı testi): **geçti.** Kapsadığı akışlar:
  - masaüstü ve dokunmatik ziyaretler
  - CSP altında konsol hatası olmaması
  - sesin ilk tuşla çalması
  - halka yarışı
  - paylaşım etiketleri ve çerçeveli poster
  - Time of day menüsüyle gece ve altın saat

  İmleç kilidi (tıklayınca fareyi yakalama) kontrolü bu makinede atlanır. Sebep: Chromium 160'ın headless modu boş bir sayfada bile kilidi vermiyor (`WrongDocumentError`). Test bunu açılışta sınar; kilit verilen bir tarayıcıda kontrol yine çalışır.

Tarayıcı testinde benim değişikliklerimden önce kalmış hatalar da düzeltildi:

- Ad, `swingverse` yerine `SpiderVerse` olarak beklendi.
- Paylaşım adresi `https://spiderverse.kutluhangil.dev` ve X hesabı `@kutluhangil` olarak `vite.config.js`'e yazıldı.
- 11 dünya şehrinin yalnız kendi şehrinde yüklenen JS parçaları "eksik varlık" sayılmıyor.
- Kurs listesi testi 13 şehri bekliyor; "Sky" anahtarı yerine Time of day menüsünü kullanıyor.

Test ve capture build'leri saati altın saatte, havayı açık tutar (`__HELD_SKY__`). Böylece ekran görüntüleri ve ses kontrolleri her çalıştırmada aynı kalır.
