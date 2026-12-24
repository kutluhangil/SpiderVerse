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


## Faz 37, 2026-12-24

### Oyuncu ile çevresi

Oyuncunun dış çizgisi boyunca, içerideki ve dışarıdaki parlaklığın farkı (0–255) ve bu farkın kaybolduğu çizgi payı. 13 şehrin ortalaması; Faz 29 → Faz 36 → Faz 37. Ölçü `scripts/lib/picture.mjs` içindeki `silhouette`, `npm run looks` tablosunda "Outline" ve "Lost %".

| Kamera | Gece, fark | Gece, kayıp % | Altın, fark | Öğle, fark |
| :--- | :--- | :--- | :--- | :--- |
| summit | 16,5 → 21,5 → 47,3 | 30,6 → 22,0 → 7,0 | 35,6 → 35,7 → 35,1 | 46,4 → 53,7 → 50,6 |
| fall | 27,5 → 25,0 → 65,3 | 20,3 → 23,1 → 2,7 | 34,4 → 32,8 → 46,5 | 43,0 → 45,7 → 52,3 |
| swing | 22,2 → 22,2 → 62,5 | 26,8 → 26,7 → 4,2 | 38,7 → 38,0 → 53,4 | 49,9 → 49,1 → 56,8 |
| street | 24,4 → 30,1 → 42,2 | 26,4 → 17,2 → 9,2 | 30,1 → 31,3 → 39,0 | 31,9 → 37,1 → 40,3 |
| close | 25,0 → 27,2 → 48,0 | 27,3 → 21,3 → 7,9 | 28,7 → 29,8 → 41,4 | 29,5 → 35,2 → 42,3 |
| water | 23,7 → 23,6 → 69,9 | 24,4 → 23,5 → 1,3 | 36,6 → 36,6 → 45,2 | 31,4 → 34,4 → 40,4 |
| hepsi | 23,2 → 25,0 → 55,5 | 26,0 → 22,3 → 5,5 | 33,9 → 34,0 → 43,4 | 38,9 → 42,7 → 47,3 |

Gece ortalaması 2,4 kat. Kare kare bakıldığında 76 gece karesinin 56'sı iki katı geçiyor: summit 12/13, fall 10/13, swing 12/13, street 6/13, close 6/13, water 10/11. Üç karede fark Faz 29'un altında: Chicago street (0,83), Chicago close (0,93), Sunset City street (0,93). Zirvede altın ve öğle kareleri de Faz 36'nın biraz gerisinde; kaybolan pay altında 10,8 → 13,3, öğlen 6,6 → 8,3.

### Görüntü ortalamaları

13 şehir, açık hava, Faz 36 → Faz 37.

| Kamera | Saat | Parlaklık | Karanlık | Patlamış | Saf mavi | Sıcak | Dikiş | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | öğle | 116,8 → 116,8 | 0,52 → 0,54 | 0,00 → 0,00 | 0,00 → 0,00 | 3,66 → 3,65 | 6,98 → 6,98 | 5,33 → 5,38 |
| summit | altın | 99,66 → 99,71 | 0,43 → 0,42 | 0,00 → 0,00 | 0,00 → 0,00 | 28,81 → 28,80 | 6,50 → 6,50 | 4,80 → 4,98 |
| summit | gece | 56,39 → 56,90 | 1,39 → 1,06 | 0,00 → 0,00 | 0,01 → 0,08 | 3,05 → 3,09 | 6,73 → 6,73 | 3,78 → 4,76 |
| fall | öğle | 99,39 → 99,40 | 0,33 → 0,32 | 0,00 → 0,00 | 0,00 → 0,00 | 4,48 → 4,48 | – | – |
| fall | altın | 69,57 → 69,64 | 0,79 → 0,77 | 0,00 → 0,00 | 0,01 → 0,01 | 5,19 → 5,18 | – | – |
| fall | gece | 41,30 → 41,49 | 10,93 → 10,81 | 0,00 → 0,00 | 0,00 → 0,01 | 2,79 → 2,80 | – | – |
| swing | öğle | 106,0 → 106,0 | 0,65 → 0,64 | 0,00 → 0,00 | 0,00 → 0,00 | 2,95 → 2,95 | – | – |
| swing | altın | 71,10 → 71,21 | 3,64 → 3,57 | 0,00 → 0,00 | 0,14 → 0,14 | 7,01 → 7,00 | – | – |
| swing | gece | 42,17 → 42,45 | 14,36 → 14,12 | 0,00 → 0,00 | 0,00 → 0,02 | 2,28 → 2,30 | – | – |
| street | öğle | 75,68 → 75,86 | 5,59 → 5,54 | 0,00 → 0,00 | 0,00 → 0,00 | 5,16 → 5,18 | – | 5,06 → 5,57 |
| street | altın | 68,46 → 68,80 | 5,11 → 4,98 | 0,00 → 0,00 | 0,00 → 0,00 | 9,25 → 9,26 | – | 4,63 → 5,33 |
| street | gece | 61,98 → 62,78 | 4,50 → 4,04 | 0,00 → 0,00 | 0,01 → 0,04 | 7,48 → 7,54 | – | 4,11 → 5,06 |
| close | öğle | 70,51 → 70,92 | 7,46 → 7,28 | 0,00 → 0,00 | 0,00 → 0,00 | 3,89 → 3,92 | – | – |
| close | altın | 66,43 → 67,30 | 7,05 → 6,64 | 0,00 → 0,00 | 0,01 → 0,01 | 8,49 → 8,49 | – | – |
| close | gece | 59,93 → 62,55 | 8,14 → 6,60 | 0,00 → 0,00 | 0,15 → 0,34 | 7,52 → 7,60 | – | – |
| water | öğle | 87,21 → 87,45 | 0,75 → 0,68 | 0,00 → 0,00 | 0,00 → 0,00 | 2,32 → 2,34 | – | – |
| water | altın | 90,53 → 90,78 | 0,81 → 0,76 | 0,00 → 0,00 | 0,00 → 0,00 | 17,84 → 17,84 | – | – |
| water | gece | 39,88 → 40,58 | 26,93 → 26,55 | 0,00 → 0,00 | 0,03 → 0,07 | 1,46 → 1,51 | – | – |

Titreme sütunundaki artış şehirden gelmiyor. Ölçüm kamerayı oyuncunun çevresinde döndürür ve kareleri arka plana göre hizalar; ekranda yerinde duran oyuncunun çizgisi bu hizada kayar ve parlak çizgi daha büyük fark verir. Aynı dönüş, sokak, `apart` ve `signlight` 0 → 1:

| Şehir | Saat | Şehrin kendisi | Oyuncu, arka plana göre | Oyuncu, kendi yerinde |
| :--- | :--- | :--- | :--- | :--- |
| Tokyo | gece | 3,48 → 3,50 | 5,68 → 7,63 | 7,81 → 8,06 |
| Manhattan | gece | 4,32 → 4,33 | 6,30 → 7,19 | 10,02 → 10,73 |
| Londra | gece | 3,15 → 3,14 | 5,20 → 7,49 | 6,42 → 6,60 |
| Tokyo | altın | 4,01 → 4,03 | 5,80 → 7,40 | 8,24 → 8,51 |

Kamera ve dünya dururken art arda kareler arasındaki fark tam sıfır.

### GPU maliyeti

1920×1080, teras görüntüsü, eski ve yeni build. Ölçüm sırasında makinede başka işler vardı; mutlak süreler iki katına kadar oynadı, fark sütunu kullanılabilir.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Tokyo | öğle | 14,15 | 13,93 | -0,21 |
| Tokyo | gece | 7,08 | 7,14 | +0,07 |
| Manhattan | öğle | 14,23 | 14,99 | +0,76 |
| Manhattan | öğle, 14 tur | 6,86 | 6,78 | -0,08 |
| Manhattan | gece | 6,70 | 6,72 | +0,02 |
| Paris | öğle | 7,95 | 8,22 | +0,28 |
| Paris | gece | 14,05 | 13,78 | -0,27 |

İlk sürümde fark +0,12 ile +1,03 ms arasındaydı. Seyrelme bütün sokak kaplamasının malzemesindeydi; yalnız direk, tabela ve tente kendi malzemesine alınınca ve kontur araması dört örnekte elenince bu değerlere indi.

Kare hızı aynı yoğun makinede eski ve yeni build sırayla, ikişer tur, Tokyo, Manhattan ve İstanbul: eski ortalama 55,0, yeni 55,9 FPS. Boş makinede yeniden ölçülmedi.

## Faz 38, 2026-12-24

### Oyun aynı mı

Aynı rastgele giriş bandı (160 giriş, 93 saniye: koşu, ip, sıçrama, sapan, dalış) iki sürümde oynatıldı; her dört adımda konum, hız ve hareket kipi karşılaştırıldı.

| Şehir | Örnek | Sonuç | Geçilen kipler (örnek sayısı) |
| :--- | :--- | :--- | :--- |
| Manhattan | 1393 | bit bit aynı | ip 539, hava 673, iniş 55, sıçrama 52, zemin 8, duvar 66 |
| İstanbul | 1393 | bit bit aynı | ip 516, hava 664, iniş 74, sıçrama 40, zemin 57, duvar 33, atlama 9 |
| Dubai | 1393 | bit bit aynı | ip 537, hava 651, iniş 108, sıçrama 44, zemin 53 |

### Görüntü ortalamaları

Yedi şehir (Manhattan, İstanbul, Tokyo, Londra, Hong Kong, Paris, Dubai), açık hava, Faz 37 → Faz 38. Bu fazın işi harekette olduğu için duran kareler neredeyse aynıdır; en büyük kare farkı %0,61 (İstanbul, swing, gece).

| Kamera | Saat | Parlaklık | Karanlık | Sıcak | Kontur farkı | Kayıp % | Titreme |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| summit | altın | 99,50 → 99,50 | 0,38 → 0,38 | 29,53 → 29,53 | 36,24 → 36,27 | 11,87 → 11,99 | 5,04 → 5,05 |
| summit | gece | 58,53 → 58,53 | 0,69 → 0,69 | 3,45 → 3,45 | 44,36 → 44,36 | 8,81 → 8,81 | 4,93 → 4,93 |
| swing | altın | 70,48 → 70,69 | 2,80 → 2,79 | 5,39 → 5,39 | 53,87 → 53,55 | 8,83 → 8,97 | – |
| swing | gece | 44,76 → 44,98 | 12,65 → 12,58 | 2,64 → 2,65 | 57,39 → 53,42 | 6,12 → 5,80 | – |
| street | altın | 70,33 → 70,33 | 4,56 → 4,56 | 10,93 → 10,94 | 39,47 → 39,47 | 10,76 → 10,78 | 5,32 → 5,32 |
| street | gece | 58,32 → 58,32 | 4,21 → 4,21 | 5,30 → 5,31 | 42,54 → 42,55 | 8,77 → 8,77 | 5,10 → 5,10 |
| close | altın | 72,25 → 72,26 | 4,78 → 4,78 | 9,43 → 9,43 | 40,27 → 40,27 | 11,40 → 11,40 | – |
| close | gece | 60,25 → 60,26 | 4,70 → 4,70 | 4,55 → 4,56 | 45,18 → 45,18 | 8,00 → 8,00 | – |

Salınımda gece kontur farkı 57,4'ten 53,4'e düştü, kaybolan pay da azaldı. Sebebi ayrıca ölçülmedi; bu kamerada değişen yalnız ip ile hız çizgileri olduğu için onlardan geldiği düşünülüyor.

### GPU maliyeti

1920×1080, teras görüntüsü, altı tur, eski ve yeni build.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| İstanbul | altın | 5,56 | 5,59 | +0,03 |
| İstanbul | gece | 5,69 | 5,74 | +0,05 |
| Tokyo | altın | 5,92 | 5,85 | -0,07 |
| Tokyo | gece | 6,42 | 6,42 | +0,01 |
| Manhattan | altın | 5,72 | 5,69 | -0,03 |
| Manhattan | gece | 5,60 | 5,57 | -0,03 |
| Hong Kong | altın | 5,29 | 5,32 | +0,02 |
| Hong Kong | gece | 5,44 | 5,38 | -0,05 |

Sert iniş, hız çizgisi, yakalama yıldızı ve kombo işareti aynı karede, gece, sokak:

| Şehir | Hepsi kapalı | Eski vurgular | Eski ve yeni |
| :--- | :--- | :--- | :--- |
| İstanbul | 7,82 | 8,13 | 8,13 |
| Hong Kong | 6,63 | 6,88 | 6,91 |

Kare hızı: Manhattan, İstanbul ve Tokyo, eski ve yeni build sırayla ikişer tur, 2231×1394 ve 4× MSAA. Hepsinde 60 FPS, %1 düşük 59,5.

## Faz 39, 2026-12-24

### Boya filtresinin kendi maliyeti

1920×1080, sokak görüntüsü, açık hava, `brush` kazancı 0 ve 1. Kapı 2,5 ms idi.

| Şehir | Saat | Kapalı ms | Açık ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Tokyo | gece | 7,81 | 11,13 | +3,32 |
| Paris | öğle | 8,11 | 11,24 | +3,13 |
| İstanbul | altın | 7,06 | 10,22 | +3,16 |

### Oyun karesi, eski ve yeni build

1920×1080, teras görüntüsü, altı tur; filtre oyunda kapalı.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Manhattan | altın | 5,63 | 5,64 | +0,02 |
| Manhattan | gece | 5,65 | 5,59 | -0,06 |
| İstanbul | altın | 5,58 | 5,55 | -0,04 |
| İstanbul | gece | 5,61 | 5,59 | -0,01 |
| Tokyo | altın | 5,80 | 5,78 | -0,02 |
| Tokyo | gece | 6,42 | 6,37 | -0,05 |

Görüntü: Manhattan, İstanbul, Londra ve Paris, altın saat ve gece, summit ve street. Faz 38'e göre en büyük kare farkı %0,089 (Manhattan, street, gece). Kare hızı ayrıca ölçülmedi, çünkü oyunun çizdiği iş değişmedi.

### Fotoğraf

| Pencere | Oyun karesi | Kaydedilen resim (çerçeveyle) | İlk fotoğrafta en uzun kare |
| :--- | :--- | :--- | :--- |
| 1600×900, baskı | 1600×900 | 3326×1964 | 400 ms |
| 1600×900, boya | 1600×900 | 3326×1964 | 433 ms |
| 390×844 telefon taklidi, boya | 713×1543 | 1302×2744 | 450 ms |

Telefon satırı bu bilgisayarda taklit edildi; gerçek telefonda denenmedi.

## Faz 40, 2026-12-24

### Oyun karesi, eski ve yeni build

1920×1080, teras görüntüsü, altı tur.

| Şehir | Saat | Önce ms | Sonra ms | Fark |
| :--- | :--- | :--- | :--- | :--- |
| Manhattan | altın | 5,64 | 5,72 | +0,08 |
| Manhattan | gece | 5,60 | 5,53 | -0,07 |
| İstanbul | altın | 5,57 | 5,55 | -0,02 |
| İstanbul | gece | 5,60 | 5,59 | -0,01 |
| Tokyo | altın | 5,78 | 5,77 | -0,01 |
| Tokyo | gece | 6,42 | 6,36 | -0,06 |

### Kare hızı

Otomatik kalite, 2231×1394, şehir başına 4 saniye, ekran 60 Hz. On iki şehir 60 FPS ve en yavaş %1'lik dilimde 59,5; Sunset City 59,8 FPS ve 44,8 (tek bir 33 ms'lik kare). Kalite hiçbir şehirde düşmedi. Ölçüm geliştirme bilgisayarında yapıldı; telefon ölçümü cihaz turunda.

### Görüntü

13 şehir, üç saat, summit, street ve close: 117 kare, Faz 37'nin tam setiyle karşılaştırıldı. En büyük fark %0,54 (Chicago, street, öğle), sonra %0,27 (Berlin, street, gece) ve %0,16 (Manhattan, street, öğle); kalan karelerin hepsi %0,22'nin altında. Chicago karesi tek başına çekildiğinde Faz 39 ve Faz 40 build'leri aynı farkı verdi, yani fark bu fazdan değil, karelerin çekilme sırasından gelir.

### Konsol

13 şehir, 1280×720 masaüstü ve 390×844 telefon taklidi, birkaç saniye oyun: hata yok, 400 ve üstü yanıt yok.

## Kapanış, 2026-12-24

### Gece sıcak ışık alanı (%)

960×540, düzey 0, önceki derleme → yeni derleme. Şehirler üç grupta çekildi; sayılar grup ortalamasıdır.

| Grup | summit | fall | swing |
| :--- | :--- | :--- | :--- |
| Manhattan, Sunset City, İstanbul, Tokyo | 4,15 → 4,66 | 4,32 → 5,98 | 2,52 → 2,92 |
| Paris, Rotterdam, Amsterdam, Frankfurt | 2,96 → 3,33 | 2,20 → 3,12 | 1,64 → 1,88 |
| Berlin, Chicago, Hong Kong, Dubai, Londra | 2,34 → 2,37 | 2,14 → 3,01 | 2,65 → 3,17 |

Patlayan alan her karede %0,00. En büyük kare farkı İstanbul, fall: %3,01.

### Maliyet

1920×1080, gece, beş tur: İstanbul 7,62 → 7,71 ms, Tokyo 8,85 → 8,72 ms. Fark ölçüm oynaması kadar. Lamba haritası kare başına en çok bir iki parça yazar; tipik parça bilgisayarda 2 ms'nin, telefon boyundaki haritada 1 ms'nin altında (Node'da ölçüldü, telefonda ölçülmedi).

### Gölge yönü

İstanbul, sokağa yukarıdan bakış, 15.54'ten itibaren 3,4 saniyede bir kare. Ardışık iki karede değişen alanın en büyüğü %23,94'ten %12,55'e indi; gölgenin dönmediği karelerde trafik tek başına %12,05'e kadar değiştiriyor. Bir haritanın pişirilmesi en çok 1,6 ms, ortalama 0,8 ms.

### Gece dış çizgisi

960×540, 13 şehir, gece; `silhouette` ölçüsü (0–255) ve kaybolan çizgi payı. Son sütun, Faz 29 değerinin en az iki katı olan şehir sayısıdır.

| Kamera | Fark | Kaybolan % | İki katı geçen |
| :--- | :--- | :--- | :--- |
| street | 42,1 → 49,5 | 9,2 → 5,7 | 6 → 9 |
| close | 48,0 → 57,7 | 7,9 → 4,4 | 6 → 11 |
| summit | 47,4 → 53,4 | 6,9 → 4,6 | 12 → 13 |
| swing | 59,5 → 62,9 | 3,9 → 3,3 | 12 → 12 |

Chicago street geriledi (0,84 → 0,68). Altın saatte street ve close farkı yaklaşık 1 arttı, öğlen en çok 0,3 değişti, summit aynı kaldı. Kare maliyeti İstanbul ve Tokyo gecesinde ölçüm oynaması içinde (-0,07 ve -0,13 ms).
