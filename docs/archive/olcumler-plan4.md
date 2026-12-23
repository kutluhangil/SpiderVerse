# Plan 4 ölçümleri

Bu dosya `docs/GELISTIRME-PLANI-4.md` boyunca alınan ölçümleri tutar. Taban çizgisi, Plan 4 başlamadan önceki sürümdür (`16eabe3`). Bütün ölçümler Apple M6 üzerinde alındı.

## Nasıl ölçülür

```bash
npm run capture
npm run looks -- --against <önceki çalışma>
node scripts/cost.mjs <eski build> <yeni build> --size 3200x1800 --rounds 4
```

- **`npm run looks`:** 13 şehir, altı kamera (`summit`, `fall`, `swing`, `street`, `close`, `water`) ve üç saat; toplam 228 kare, yaklaşık bir buçuk dakika. Kareler `out/looks/<zaman>-<etiket>/` altına yazılır (git dışı).
  - Aynı build iki kez çekildiğinde fark %0,000.
  - Kamerayla oyuncu arasında bir şey varsa çalışma bunu hata olarak yazar.
- **`scripts/cost.mjs`:** iki build'i aynı durağan görüntüde sırayla çizdirir ve GPU kuyruğu boşalana kadar geçen süreyi karşılaştırır. Milisaniyenin onda birlerini ayırır; `bench:gpu` ise oyundaki kare hızını ölçer.

Sütunlar (`scripts/lib/picture.mjs`):

| Sütun | Anlamı |
| :--- | :--- |
| Parlaklık | Ortalama parlaklık, 0–255 |
| Karanlık | Okunamayacak kadar koyu alan, % |
| Patlamış | Beyaza yanmış alan, % |
| Saf mavi | Tek kanala yapışmış mavi alan, % |
| Sıcak | Sıcak ışık alanı, % |
| Dikiş | Ufuk çevresinde komşu satırlar arasındaki en büyük renk sıçraması |
| Titreme | Kamera yavaş dönerken hizalanmış kareler arasındaki fark |

## Paket A (Faz 29–32), 2026-12-23

13 şehrin ortalaması, önce → sonra:

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 119,7 → 118,1 | 0,45 → 0,48 | 0 → 0 | 0 → 0 | 10,97 → 3,58 | 57,86 → 6,93 | 5,00 → 5,24 |
| summit | altın | 102,5 → 101,8 | 0,41 → 0,41 | 0 → 0 | 0 → 0 | 26,63 → 29,25 | 11,46 → 6,26 | 4,82 → 4,82 |
| summit | gece | 48,8 → 58,2 | 2,66 → 1,03 | 0,04 → 0 | 0,36 → 0,02 | 0,61 → 3,33 | 30,05 → 6,69 | 3,04 → 3,91 |
| fall | öğle | 96,1 → 102,7 | 0,14 → 0,14 | 0,14 → 0 | 0,06 → 0 | 9,42 → 4,21 | – | – |
| fall | altın | 75,1 → 75,1 | 0,27 → 0,27 | 0 → 0 | 0,06 → 0,02 | 5,89 → 6,06 | – | – |
| fall | gece | 30,6 → 44,1 | 18,98 → 8,12 | 0 → 0 | 2,39 → 0 | 0,16 → 3,24 | – | – |
| swing | öğle | 107,0 → 106,4 | 0,34 → 0,32 | 0,04 → 0 | 0,03 → 0 | 7,00 → 2,77 | – | – |
| swing | altın | 75,6 → 75,5 | 1,86 → 1,87 | 0,01 → 0 | 0,66 → 0,14 | 7,04 → 7,37 | – | – |
| swing | gece | 32,3 → 42,8 | 27,49 → 17,23 | 0 → 0 | 0,88 → 0 | 0,29 → 2,57 | – | – |
| street | öğle | 71,3 → 75,6 | 4,93 → 4,94 | 0 → 0 | 0 → 0 | 6,98 → 4,72 | – | 5,15 → 5,51 |
| street | altın | 69,4 → 69,2 | 4,36 → 4,41 | 0,01 → 0 | 0 → 0 | 8,52 → 8,84 | – | 5,00 → 5,00 |
| street | gece | 50,2 → 62,2 | 10,75 → 4,45 | 0 → 0 | 0,11 → 0,01 | 4,10 → 7,69 | – | 4,08 → 4,51 |
| close | öğle | 68,0 → 69,2 | 6,66 → 6,87 | 0 → 0 | 0,01 → 0 | 4,85 → 2,66 | – | – |
| close | altın | 66,6 → 66,5 | 6,45 → 6,48 | 0 → 0 | 0,01 → 0,01 | 7,11 → 7,26 | – | – |
| close | gece | 49,3 → 60,1 | 15,20 → 8,22 | 0 → 0 | 0,24 → 0,17 | 4,50 → 7,68 | – | – |
| water | öğle | 92,4 → 89,4 | 0,88 → 0,73 | 0 → 0 | 0 → 0 | 4,75 → 2,47 | – | – |
| water | altın | 91,3 → 90,9 | 0,71 → 0,71 | 0,01 → 0 | 0 → 0 | 17,83 → 18,06 | – | – |
| water | gece | 37,8 → 42,5 | 28,48 → 26,27 | 0 → 0 | 0,18 → 0,03 | 0,31 → 1,80 | – | – |

### GPU maliyeti

Eski ve yeni build, 3200×1800, teras görüntüsü:

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Tokyo | altın | 21,08 | 22,16 | +1,08 |
| Tokyo | gece | 16,82 | 18,13 | +1,32 |
| Manhattan | altın | 24,69 | 20,38 | ölçülemedi |
| Manhattan | gece | 17,00 | 17,59 | +0,59 |

Manhattan altın saatte iki ölçüm arasındaki oynama farktan büyük, bu satır güvenilir değil. Paketin toplam bütçesi 1,3 ms. 1920×1080'de, son küçük ayarlardan önce ölçülen fark 0,29–0,78 ms.

Yeni doku ya da ekran arabelleği eklenmedi.

### Gölge pişirme

| Şehir | Yakın ve uzak harita | Çatı haritası |
| :--- | :--- | :--- |
| Manhattan | 1,0 ms (en çok 1,7) | 0,9 ms (en çok 1,3) |
| Tokyo | 1,7 ms (en çok 2,2) | 0,5 ms (en çok 2,1) |

Sınır 4 ms olduğu için gölge yönü saate bağlandı: akşam 42°, sabah ve ikindi 50°, öğle 62°.

## Faz 33, 2026-12-23

13 şehrin ortalaması, Paket A → Faz 33. Bu tablodan sonra koyu çatılar ve parseller gece biraz açıldı; Manhattan'da karanlık alan son durumda düşüşte %10,3, sallanmada %25,3.

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 118,1 → 116,7 | 0,48 → 0,48 | 0,00 → 0,00 | 0,00 → 0,00 | 3,58 → 3,85 | 6,93 → 7,31 | 5,24 → 5,27 |
| summit | altın | 101,8 → 100,9 | 0,41 → 0,41 | 0,00 → 0,00 | 0,00 → 0,00 | 29,25 → 29,29 | 6,26 → 6,48 | 4,82 → 4,83 |
| summit | gece | 58,16 → 57,86 | 1,03 → 1,20 | 0,00 → 0,00 | 0,02 → 0,01 | 3,33 → 3,36 | 6,69 → 6,76 | 3,91 → 3,93 |
| fall | öğle | 102,7 → 99,32 | 0,14 → 0,22 | 0,00 → 0,00 | 0,00 → 0,00 | 4,21 → 5,22 | – | – |
| fall | altın | 75,09 → 73,20 | 0,27 → 0,59 | 0,00 → 0,00 | 0,02 → 0,02 | 6,06 → 5,98 | – | – |
| fall | gece | 44,10 → 43,50 | 8,12 → 11,61 | 0,00 → 0,00 | 0,00 → 0,00 | 3,24 → 3,27 | – | – |
| swing | öğle | 106,4 → 102,9 | 0,32 → 0,40 | 0,00 → 0,00 | 0,00 → 0,00 | 2,77 → 3,17 | – | – |
| swing | altın | 75,46 → 73,70 | 1,87 → 2,91 | 0,00 → 0,00 | 0,14 → 0,15 | 7,37 → 7,35 | – | – |
| swing | gece | 42,76 → 42,11 | 17,23 → 20,91 | 0,00 → 0,00 | 0,00 → 0,00 | 2,57 → 2,60 | – | – |
| street | öğle | 75,57 → 75,48 | 4,94 → 5,16 | 0,00 → 0,00 | 0,00 → 0,00 | 4,72 → 5,27 | – | 5,51 → 5,47 |
| street | altın | 69,18 → 69,11 | 4,41 → 4,56 | 0,00 → 0,00 | 0,00 → 0,00 | 8,84 → 9,33 | – | 5,00 → 5,00 |
| street | gece | 62,17 → 62,02 | 4,45 → 5,40 | 0,00 → 0,00 | 0,01 → 0,01 | 7,69 → 7,63 | – | 4,51 → 4,51 |
| close | öğle | 69,24 → 69,98 | 6,87 → 7,00 | 0,00 → 0,00 | 0,00 → 0,00 | 2,66 → 3,70 | – | – |
| close | altın | 66,50 → 67,02 | 6,48 → 6,61 | 0,00 → 0,00 | 0,01 → 0,01 | 7,26 → 8,44 | – | – |
| close | gece | 60,09 → 60,17 | 8,22 → 8,62 | 0,00 → 0,00 | 0,17 → 0,17 | 7,68 → 7,65 | – | – |
| water | öğle | 89,41 → 89,03 | 0,73 → 0,74 | 0,00 → 0,00 | 0,00 → 0,00 | 2,47 → 2,51 | – | – |
| water | altın | 90,90 → 90,65 | 0,71 → 0,75 | 0,00 → 0,00 | 0,00 → 0,00 | 18,06 → 18,09 | – | – |
| water | gece | 42,52 → 42,44 | 26,27 → 26,56 | 0,00 → 0,00 | 0,03 → 0,03 | 1,80 → 1,79 | – | – |

### GPU maliyeti

1920×1080, teras görüntüsü, eski ve yeni build:

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Manhattan | öğle | 6,38 | 6,62 | +0,24 |
| Manhattan | gece | 7,38 | 7,12 | −0,26 (ölçüm oynaması) |
| İstanbul | öğle | 7,34 | 7,75 | +0,41 |
| İstanbul | gece | 5,96 | 6,46 | +0,50 |
| Tokyo | öğle | 6,13 | 6,44 | +0,32 |
| Dubai | öğle | 5,31 | 5,47 | +0,16 |

Üçgen ve çizim çağrısı aynı. Çatı verisi masaüstünde Manhattan'da 13,6 MB, İstanbul'da 12,0 MB; telefonda 0.

Kare hızı (2231×1394, `auto full`): Manhattan, İstanbul ve Tokyo 60 FPS, 1% low 59,5. İlk Manhattan turunda tek kare düştü (33,3); uzun tekrar ölçümünde düşmedi.

---

## Faz 34, 2026-12-23

13 şehrin ortalaması, Faz 33 → Faz 34.

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 116,7 → 115,1 | 0,48 → 0,52 | 0,00 → 0,00 | 0,00 → 0,00 | 3,85 → 3,62 | 7,31 → 7,30 | 5,27 → 5,26 |
| summit | altın | 100,9 → 99,60 | 0,41 → 0,44 | 0,00 → 0,00 | 0,00 → 0,00 | 29,29 → 28,88 | 6,48 → 6,48 | 4,83 → 4,80 |
| summit | gece | 57,86 → 57,52 | 1,20 → 1,14 | 0,00 → 0,00 | 0,01 → 0,01 | 3,36 → 3,23 | 6,76 → 6,72 | 3,93 → 3,86 |
| fall | öğle | 99,32 → 95,19 | 0,22 → 0,40 | 0,00 → 0,00 | 0,00 → 0,00 | 5,22 → 4,47 | – | – |
| fall | altın | 73,20 → 69,62 | 0,59 → 0,80 | 0,00 → 0,00 | 0,02 → 0,01 | 5,98 → 5,20 | – | – |
| fall | gece | 43,50 → 42,24 | 11,61 → 10,01 | 0,00 → 0,00 | 0,00 → 0,00 | 3,27 → 2,96 | – | – |
| swing | öğle | 102,9 → 99,92 | 0,40 → 0,62 | 0,00 → 0,00 | 0,00 → 0,00 | 3,17 → 2,93 | – | – |
| swing | altın | 73,70 → 71,18 | 2,91 → 3,53 | 0,00 → 0,00 | 0,15 → 0,14 | 7,35 → 7,01 | – | – |
| swing | gece | 42,11 → 41,09 | 20,91 → 19,46 | 0,00 → 0,00 | 0,00 → 0,00 | 2,60 → 2,38 | – | – |
| street | öğle | 75,48 → 74,88 | 5,16 → 5,62 | 0,00 → 0,00 | 0,00 → 0,00 | 5,27 → 5,23 | – | 5,47 → 5,06 |
| street | altın | 69,11 → 68,45 | 4,56 → 5,13 | 0,00 → 0,00 | 0,00 → 0,00 | 9,33 → 9,25 | – | 5,00 → 4,62 |
| street | gece | 62,02 → 61,76 | 5,40 → 4,91 | 0,00 → 0,00 | 0,01 → 0,01 | 7,63 → 7,50 | – | 4,51 → 4,10 |
| close | öğle | 69,98 → 69,41 | 7,00 → 7,49 | 0,00 → 0,00 | 0,00 → 0,00 | 3,70 → 3,89 | – | – |
| close | altın | 67,02 → 66,40 | 6,61 → 7,08 | 0,00 → 0,00 | 0,01 → 0,01 | 8,44 → 8,49 | – | – |
| close | gece | 60,17 → 59,87 | 8,62 → 8,69 | 0,00 → 0,00 | 0,17 → 0,15 | 7,65 → 7,53 | – | – |
| water | öğle | 89,03 → 88,31 | 0,74 → 0,75 | 0,00 → 0,00 | 0,00 → 0,00 | 2,51 → 2,28 | – | – |
| water | altın | 90,65 → 89,96 | 0,75 → 0,88 | 0,00 → 0,00 | 0,00 → 0,00 | 18,09 → 17,66 | – | – |
| water | gece | 42,44 → 41,97 | 26,56 → 25,84 | 0,00 → 0,00 | 0,03 → 0,03 | 1,79 → 1,70 | – | – |

### GPU maliyeti

1920×1080, teras görüntüsü, eski ve yeni build. Ölçüm sırasında makinede başka işler de çalışıyordu.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Manhattan | öğle | 8,87 | 9,18 | +0,31 |
| Manhattan | gece | 9,24 | 8,78 | −0,46 (ölçüm oynaması) |
| Berlin | öğle | 7,76 | 8,37 | +0,61 |
| Berlin | gece | 6,74 | 7,59 | +0,85 |

Yazılımla çizimde (tarayıcı testi, Sunset City) açılış: Faz 33 58,9 sn, Faz 34 59,6 sn.

---

## Faz 35, 2026-12-23

13 şehrin ortalaması, açık hava, Faz 34 → Faz 35. Bu tablo çekildikten sonra gece suyunun derin tonu biraz açıldı; yalnız gece su ve teras görüntüleri yeniden çekildi.

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 115,1 → 114,7 | 0,52 → 0,52 | 0,00 → 0,00 | 0,00 → 0,00 | 3,62 → 3,66 | 7,30 → 7,27 | 5,26 → 5,37 |
| summit | altın | 99,60 → 99,66 | 0,44 → 0,43 | 0,00 → 0,00 | 0,00 → 0,00 | 28,88 → 28,81 | 6,48 → 6,50 | 4,80 → 4,80 |
| summit | gece | 57,52 → 56,93 | 1,14 → 1,74 | 0,00 → 0,00 | 0,01 → 0,01 | 3,23 → 3,22 | 6,72 → 6,74 | 3,86 → 3,83 |
| fall | öğle | 95,19 → 95,54 | 0,40 → 0,36 | 0,00 → 0,00 | 0,00 → 0,00 | 4,47 → 4,48 | – | – |
| fall | altın | 69,62 → 69,57 | 0,80 → 0,79 | 0,00 → 0,00 | 0,01 → 0,01 | 5,20 → 5,19 | – | – |
| fall | gece | 42,24 → 41,52 | 10,01 → 12,05 | 0,00 → 0,00 | 0,00 → 0,00 | 2,96 → 2,93 | – | – |
| swing | öğle | 99,92 → 99,51 | 0,62 → 0,71 | 0,00 → 0,00 | 0,00 → 0,00 | 2,93 → 2,91 | – | – |
| swing | altın | 71,18 → 71,10 | 3,53 → 3,64 | 0,00 → 0,00 | 0,14 → 0,14 | 7,01 → 7,01 | – | – |
| swing | gece | 41,09 → 40,54 | 19,46 → 21,82 | 0,00 → 0,00 | 0,00 → 0,00 | 2,38 → 2,35 | – | – |
| street | öğle | 74,88 → 75,07 | 5,62 → 5,61 | 0,00 → 0,00 | 0,00 → 0,00 | 5,23 → 5,14 | – | 5,06 → 5,07 |
| street | altın | 68,45 → 68,46 | 5,13 → 5,11 | 0,00 → 0,00 | 0,00 → 0,00 | 9,25 → 9,25 | – | 4,62 → 4,63 |
| street | gece | 61,76 → 61,79 | 4,91 → 4,82 | 0,00 → 0,00 | 0,01 → 0,01 | 7,50 → 7,49 | – | 4,10 → 4,10 |
| close | öğle | 69,41 → 69,49 | 7,49 → 7,47 | 0,00 → 0,00 | 0,00 → 0,00 | 3,89 → 3,86 | – | – |
| close | altın | 66,40 → 66,43 | 7,08 → 7,05 | 0,00 → 0,00 | 0,01 → 0,01 | 8,49 → 8,49 | – | – |
| close | gece | 59,87 → 59,90 | 8,69 → 8,57 | 0,00 → 0,00 | 0,15 → 0,15 | 7,53 → 7,53 | – | – |
| water | öğle | 88,31 → 86,67 | 0,75 → 0,75 | 0,00 → 0,00 | 0,00 → 0,00 | 2,28 → 2,28 | – | – |
| water | altın | 89,96 → 90,53 | 0,88 → 0,81 | 0,00 → 0,00 | 0,00 → 0,00 | 17,66 → 17,84 | – | – |
| water | gece (son ton) | 41,97 → 40,57 | 25,84 → 28,41 | 0,00 → 0,00 | 0,03 → 0,03 | 1,70 → 1,65 | – | – |

Gece suyu biraz koyulaştı: eski su gece de gündüzün soluk mavisini taşıyordu.

### GPU maliyeti, kuru hava

1920×1080, teras görüntüsü, eski ve yeni build. Son su tonundan önce ölçüldü; değişen yalnız bir renk sabitidir.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Tokyo | öğle | 6,45 | 6,62 | +0,17 |
| Tokyo | altın | 6,03 | 6,05 | +0,02 |
| Tokyo | gece | 5,92 | 6,38 | +0,46 |
| İstanbul | öğle | 5,83 | 5,92 | +0,10 |
| İstanbul | gece | 5,73 | 5,74 | 0,00 |

Tokyo gece farkı gerçek: eski build kendisiyle ölçüldüğünde fark 0,00–0,03 ms çıkıyor. Cam, duvar boyası ve nehir parçaları tek tek eski hâline döndürüldüğünde sırasıyla +0,49, +0,46 ve +0,29 ms kaldı; yani en büyük pay nehrin.

### GPU maliyeti, ıslak sokak

Tokyo, yağmurlu gece, sokak görüntüsü; aynı sayfada `wet` kazancı 0 ve 1 sırayla.

| Kademe | Kapalı ms | Açık ms | Fark |
| :--- | :--- | :--- | :--- |
| `full` | 8,25 | 8,47 | +0,22 |
| Ultra | 8,85 | 9,18 | +0,33 |

Kare hızı (2231×1394, `auto full`): Tokyo, Manhattan ve İstanbul 60 FPS, 1% low 59,5. İlk İstanbul turunda 50 ms'lik tek kare görüldü; üç turluk tekrarda görülmedi.

## Faz 36, 2026-12-24

13 şehrin ortalaması, açık hava, Faz 35 → Faz 36.

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 114,7 → 116,8 | 0,52 → 0,52 | 0,00 → 0,00 | 0,00 → 0,00 | 3,66 → 3,66 | 7,27 → 6,98 | 5,37 → 5,33 |
| summit | altın | 99,66 → 99,66 | 0,43 → 0,43 | 0,00 → 0,00 | 0,00 → 0,00 | 28,81 → 28,81 | 6,50 → 6,50 | 4,80 → 4,80 |
| summit | gece | 56,93 → 56,39 | 1,74 → 1,39 | 0,00 → 0,00 | 0,01 → 0,01 | 3,22 → 3,05 | 6,74 → 6,73 | 3,83 → 3,78 |
| fall | öğle | 95,54 → 99,39 | 0,36 → 0,33 | 0,00 → 0,00 | 0,00 → 0,00 | 4,48 → 4,48 | – | – |
| fall | altın | 69,57 → 69,57 | 0,79 → 0,79 | 0,00 → 0,00 | 0,01 → 0,01 | 5,19 → 5,19 | – | – |
| fall | gece | 41,52 → 41,30 | 12,05 → 10,93 | 0,00 → 0,00 | 0,00 → 0,00 | 2,93 → 2,79 | – | – |
| swing | öğle | 99,51 → 106,0 | 0,71 → 0,65 | 0,00 → 0,00 | 0,00 → 0,00 | 2,91 → 2,95 | – | – |
| swing | altın | 71,10 → 71,10 | 3,64 → 3,64 | 0,00 → 0,00 | 0,14 → 0,14 | 7,01 → 7,01 | – | – |
| swing | gece | 40,54 → 42,17 | 21,82 → 14,36 | 0,00 → 0,00 | 0,00 → 0,00 | 2,35 → 2,28 | – | – |
| street | öğle | 75,07 → 75,68 | 5,61 → 5,59 | 0,00 → 0,00 | 0,00 → 0,00 | 5,14 → 5,16 | – | 5,07 → 5,06 |
| street | altın | 68,46 → 68,46 | 5,11 → 5,11 | 0,00 → 0,00 | 0,00 → 0,00 | 9,25 → 9,25 | – | 4,63 → 4,63 |
| street | gece | 61,79 → 61,98 | 4,82 → 4,50 | 0,00 → 0,00 | 0,01 → 0,01 | 7,49 → 7,48 | – | 4,10 → 4,11 |
| close | öğle | 69,49 → 70,51 | 7,47 → 7,46 | 0,00 → 0,00 | 0,00 → 0,00 | 3,86 → 3,89 | – | – |
| close | altın | 66,43 → 66,43 | 7,05 → 7,05 | 0,00 → 0,00 | 0,01 → 0,01 | 8,49 → 8,49 | – | – |
| close | gece | 59,90 → 59,93 | 8,57 → 8,14 | 0,00 → 0,00 | 0,15 → 0,15 | 7,53 → 7,52 | – | – |
| water | öğle | 86,67 → 87,21 | 0,75 → 0,75 | 0,00 → 0,00 | 0,00 → 0,00 | 2,28 → 2,32 | – | – |
| water | altın | 90,53 → 90,53 | 0,81 → 0,81 | 0,00 → 0,00 | 0,00 → 0,00 | 17,84 → 17,84 | – | – |
| water | gece | 39,74 → 39,88 | 30,42 → 26,93 | 0,00 → 0,00 | 0,03 → 0,03 | 1,55 → 1,46 | – | – |

### GPU maliyeti, oyundaki görüntüler

1920×1080, teras görüntüsü, açık hava, eski ve yeni build. Ölçüm sırasında makinede başka işler de vardı; build'ler sırayla çizildiği için fark kullanılabilir, mutlak süreler yüksektir.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Manhattan | öğle | 8,33 | 8,21 | -0,13 |
| Manhattan | gece | 8,22 | 8,37 | +0,15 |
| İstanbul | öğle | 9,06 | 8,88 | -0,18 |
| İstanbul | gece | 8,36 | 8,72 | +0,36 |

### GPU maliyeti, tek tek

Aynı sayfada `clouds` ve `breath` kazançları 0 ve 1 sırayla. "Tam gök" kamerası yukarı bakar ve ekranda neredeyse hiç şehir yoktur.

| Görüntü | Kapalı ms | Açık ms | Fark |
| :--- | :--- | :--- | :--- |
| Manhattan, öğle, tam gök | 5,33 | 6,08 | +0,75 |
| Manhattan, öğle, tam gök (tekrar) | 5,43 | 6,16 | +0,73 |
| Tokyo, öğle, fırtına, tam gök | 4,15 | 4,85 | +0,70 |
| Tokyo, gece, tam gök | 4,32 | 4,69 | +0,37 |
| Londra, öğle, sokak | 9,53 | 9,55 | +0,02 |
| Tokyo, gece, yağmur, sokak | 12,51 | 12,86 | +0,35 |

0,6 ms sınırı yalnız ekranın tamamı gök olduğunda aşılıyor.

Kare hızı (2231×1394, `auto full`): Tokyo, Manhattan ve İstanbul 60 FPS, 1% low 59,5.
