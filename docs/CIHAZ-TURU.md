# Gerçek cihaz turu (Plan 3 Faz 28, Plan 4 Faz 40)

Bu tur Kutluhan'ın elinde yapılır. Masaüstündeki testler ve tarayıcı betikleri oyunun doğru çalıştığını gösterir, ama telefonun ısınmasını, dokunmatik hissini ve Safari'nin ses davranışını yalnızca gerçek bir cihaz söyler. Aşağıdaki liste her cihazda aynı sırayla yürünür. Ölçümler en alttaki tabloya yazılır, bulunan her sorun da `docs/GELISTIRME-PLANI-3.md` içindeki "Faz 28 bulguları" başlığına bir satır olarak eklenir.

## Hazırlık

Tur canlı sürüm üzerinde yapılır: https://spiderverse.kutluhangil.dev. Ölçüm için adresin sonuna `?hud` eklenir; köşede kare hızı, kalite kademesi ve çizim sayısı görünür. Bir şehri doğrudan açmak için `?hud&map=<şehir>` kullanılır, örneğin `?hud&map=istanbul`. Şehir adları: manhattan, sunset, istanbul, tokyo, paris, rotterdam, amsterdam, frankfurt, berlin, chicago, hongkong, dubai, london.

Cihaz şarjda olmamalı ve ekran parlaklığı orta düzeyde olmalı. Böylece ısınma ve kısılma, bir oyuncunun yaşayacağı gibi görünür. Her şehirden önce sayfa yenilenir ki bir önceki şehrin belleği ölçüme karışmasın.

## Kontrol listesi

1. **Başlık sayfası.** Logo, kahraman kartı ve dönen kahraman şeridi akıcı mı? Şehirler sekmesindeki küre parmakla çevrilebiliyor mu ve bir şehre dokununca seçiliyor mu? Türkçe bir cihazda metinler Türkçe mi, taşan ya da kırpılan bir yazı var mı?
2. **Ses.** İlk dokunuşla ses başlıyor mu? Sokak sesi seçilen şehre ait mi (İstanbul'da martı ve vapur motoru, Tokyo'da sinyal tıkırtısı ve tren, Paris'te kafe tabakları)? Ses kapatılıp açılınca geri geliyor mu?
3. **İki dakikalık oyun.** Her şehirde iki dakika sallanılır. Bu sürede `?hud` köşesindeki kare hızı not edilir: ilk otuz saniyedeki ortalama ve iki dakikanın sonundaki değer. Cihazın elde ne kadar ısındığı üç kademeyle yazılır: serin, ılık, sıcak.
4. **Yeni hareketler.** Düşerken zıplama tuşunu basılı tutunca süzülme açılıyor mu? Çatıda sallanma tuşuyla çubuk geri çekilince sapan geriliyor ve fırlatıyor mu? Dokunmatikte ayaklar yere basınca sallanma tuşunun sol üstünde ayrı bir sapan tuşu çıkar: basılı tutunca gerer, sürükleyince yönü çevirir, bırakınca fırlatır, havada kaybolur. Başparmağın bu tuşa rahat uzanıp uzanmadığı ve yanlışlıkla basılıp basılmadığı yazılır.
5. **Görev.** Duraklatma menüsünden Görevler açılır, bir görev bitirilir. Pankart, süre ve yıldızlı sonuç kartı okunaklı mı? Başlık sayfasındaki "Görevler n / 3" sayacı arttı mı?
6. **Hayalet.** Bir yarış bitirilir, ikinci yarışta hayalet görünüyor mu? Ayarlardan Hayalet kapatılınca kayboluyor mu?
7. **Yayalar.** Kaldırıma yakın inince yakındaki yayalar durup bakıyor, el sallıyor ya da telefon kaldırıyor mu? Hareket konforu açıkken flaş görünmüyor olmalı.
8. **Ayarlar.** Dil değişince sayfa seçilen dilde açılıyor mu? Grafik kademesi, gölgeler ve FPS sınırı değişince kare hızı beklenen yönde oynuyor mu?

## Ölçüm tablosu

Her satır bir cihaz ve bir şehirdir. Kare hızı `?hud` köşesinden okunur. Isı için serin, ılık ya da sıcak yazılır.

| Cihaz | Şehir | Kademe | FPS (ilk 30 sn) | FPS (2. dakika) | Isı | Ses ilk dokunuşta | Not |
|---|---|---|---|---|---|---|---|
| iPhone | manhattan | | | | | | |
| iPhone | sunset | | | | | | |
| iPhone | istanbul | | | | | | |
| iPhone | tokyo | | | | | | |
| iPhone | paris | | | | | | |
| iPhone | rotterdam | | | | | | |
| iPhone | amsterdam | | | | | | |
| iPhone | frankfurt | | | | | | |
| iPhone | berlin | | | | | | |
| iPhone | chicago | | | | | | |
| iPhone | hongkong | | | | | | |
| iPhone | dubai | | | | | | |
| iPhone | london | | | | | | |
| iPad | manhattan | | | | | | |
| iPad | istanbul | | | | | | |
| iPad | tokyo | | | | | | |
| iPad | paris | | | | | | |
| iPad | dubai | | | | | | |
| Düşük güçlü dizüstü | manhattan | | | | | | |
| Düşük güçlü dizüstü | tokyo | | | | | | |
| 120 Hz ekran | manhattan | | | | | | |
| 120 Hz ekran | istanbul | | | | | | |

Dizüstünde ve 120 Hz ekranda ikişer şehir yeterlidir; 120 Hz ekranda kare hızı sınırı ayarlardan kaldırılır ve hareketin akıcı olup olmadığı nota yazılır. iPad'de beş şehir yeterlidir: en kalabalık iki şehir (manhattan, tokyo), en çok suyu olan şehir (istanbul), en yoğun tabelalı şehir (paris) ve en açık havalı şehir (dubai). Bir şehirde iPhone'daki değerden belirgin biçimde kötü bir sonuç çıkarsa o şehir iPad'de de tam turla denenir.

## Bulgular nasıl yazılır

Her sorun plandaki "Faz 28 bulguları" başlığının altına tek satır olarak eklenir: cihaz, şehir, ne görüldüğü ve mümkünse ekran görüntüsünün adı. Örnek: "iPhone, tokyo: ikinci dakikada kare hızı 24'e düştü, cihaz sıcak." Her satır ayrı bir iş olarak ele alınır. Bu belgedeki tablo doldurulduktan sonra arşive (`docs/archive/`) taşınır.

## Plan 5 · 15 dakikalık hareket turu

Otomatik kalitede aynı şehirde kesintisiz 15 dakika hareket et. `?hud` açıkken tarayıcının yerel konsolunda günlükleri korumayı açıp `frame-hud` satırlarını filtrele. İlk ve on beşinci kaydın FPS değeri oynanan dakikanın ortalaması, kalite ve ölçek o dakikanın sonundaki ayardır. Her dakikada en az 30 FPS hedeflenir. `contextLost:true` kesintiyi gösterir. Sayfa yenilenirse önceki ve yeni turları birleştirme. Isınmayı ayrıca not et. Kayıtlar sunucuya gönderilmez.

| Cihaz | Şehir | 1. dk FPS / kalite / ölçek | 15. dk FPS / kalite / ölçek | Bağlam kaybı | Isınma |
|---|---|---|---|---|---|
| iPhone Safari | İstanbul | Bekliyor | Bekliyor | — | — |
| Android Chrome | İstanbul | Bekliyor | Bekliyor | — | — |
