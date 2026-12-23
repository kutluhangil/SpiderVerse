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
