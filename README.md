<div align="center">

<img src="docs/media/hero.svg" width="100%" alt="SpiderVerse — a painterly open-world web-swinging game across 13 world cities">

[![Three.js](https://img.shields.io/badge/Three.js-0.180-e2384d?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=0c091c)](https://threejs.org/)
[![WebGL 2](https://img.shields.io/badge/WebGL_2-painterly_shaders-ffd23f?style=for-the-badge&labelColor=0c091c)](#how-a-city-is-drawn)
[![Cities](https://img.shields.io/badge/cities-13_playable-3de0ff?style=for-the-badge&labelColor=0c091c)](#thirteen-cities)
[![License](https://img.shields.io/badge/license-MIT-e2384d?style=for-the-badge&labelColor=0c091c)](LICENSE)

*An open-world web-swinging game that runs in the browser at 60 FPS.*<br>
*Thirteen real cities, built from open 3D building data and painted like a comic at sunset.*

<img src="docs/media/shot-manhattan.webp" width="100%" alt="Swinging down a Manhattan street at the golden hour">

</div>

<img src="docs/media/divider.svg" width="100%" alt="">

## What if every city was a page from the same comic?

SpiderVerse drops you on the tallest roof of a real city and hands you a web line. Manhattan, Istanbul, Tokyo, Paris, Dubai, London and seven more are built from public 3D building data, streamed around you in 256 m tiles, and drawn with the same ink, halftone and misprint passes. Each city keeps its own look: Tokyo leans into manga screentone and neon, London into crosshatching, Paris into watercolour haze.

The swinging is physics, not canned animation. The line is a real constraint, momentum carries through every release, and walls, ledges and vaults all come from the same motor. On top of that sit a timed race in every city, a style combo, twenty lost sketch pages per city and a photo mode.

> Everything you see and hear is made in code: the shaders, the city dressing, the score and the city sounds. No stock textures, no sample packs.

<table>
<tr>
<td width="33%"><img src="docs/media/shot-tokyo.webp" alt="Swinging over Shinjuku at night"></td>
<td width="33%"><img src="docs/media/shot-paris.webp" alt="Swinging towards the Eiffel Tower at sunset"></td>
<td width="33%"><img src="docs/media/shot-istanbul.webp" alt="In the air over Levent, Istanbul"></td>
</tr>
<tr>
<td><code>?map=tokyo</code> · Shinjuku at night</td>
<td><code>?map=paris</code> · past the Eiffel Tower</td>
<td><code>?map=istanbul</code> · over the avenue in Levent</td>
</tr>
<tr>
<td><img src="docs/media/shot-dubai.webp" alt="Dubai against the low sun"></td>
<td><img src="docs/media/shot-photo.webp" alt="A photo-mode frame from Frankfurt"></td>
<td><img src="docs/media/shot-manhattan.webp" alt="A Manhattan street in autumn"></td>
</tr>
<tr>
<td><code>?map=dubai</code> · into the low sun</td>
<td><kbd>G</kbd> · a photo-mode frame, saved as PNG</td>
<td><code>?map=manhattan</code> · down a street in autumn</td>
</tr>
</table>

<img src="docs/media/divider.svg" width="100%" alt="">

## Features

| | |
| :--- | :--- |
| **13 cities** | Manhattan, Sunset City, Istanbul, Tokyo, Paris, Rotterdam, Amsterdam, Frankfurt, Berlin, Chicago, Hong Kong, Dubai and London, each with a race and a landmark start. |
| **8 heroes** | Rook, Nova, Rafa, Ilse, Deniz, Juno, Atlas and Sora, each with their own face, hair and back print. Change hero, suit colour and web colour from the pause menu. |
| **Swing physics** | Rope constraint, wall runs, wall kicks, vaults, dives and zip to point. Tricks (flips, twists, barrel rolls) are picked from your speed and height. |
| **Style combo** | Swings, wall runs, vaults, dives, tricks and long flights chain into a score. The multiplier climbs every two moves, up to ×10. Half a second on the ground banks it. The best chain per city is kept. |
| **Sketch pages** | Twenty per city along the race route, each under a thin column of light. Found pages stay found in this browser. |
| **Photo mode** | <kbd>G</kbd> redraws the frame at up to twice its size and full quality, and saves it in a comic-panel border with the city's name and the date. In the settings its finish can be printed or painted. <kbd>H</kbd> hides the HUD. |
| **Comic look** | Ink outlines, halftone, crosshatching, misprint offset, speed lines, impact panels, and animation on twos for the hero. |
| **City styles** | Each city has its own preset over the shared look, its own tree palette and its own facade and roof rules. Paris gets zinc mansards and no fire escapes. |
| **Sound words** | THWIP! on a fast catch, THUD! and WHAM! on hard landings, WHOOSH! on a dive. Never more than one a second. |
| **Music that follows you** | A synthesised score with a layer that rises with height and speed, and drums that come in with your flow. |
| **City sounds** | A ferry horn and gulls in Istanbul, a crossing chime in Tokyo, a tower bell in London, an accordion in Paris. All synthesised live in Web Audio. |
| **Races and courses** | A timed race in every city, a leaderboard, and a course maker to build and share your own. |
| **Gamepad** | DualSense and Xbox with analog curves and dual rumble: R2 swings, L2 + R2 zips to a point, L3 dives. |
| **Comfort settings** | A Comfort switch steadies the speed-driven field of view and turns off speed lines, bursts and sound words. Field of view: Narrow, Normal or Wide. |
| **Graphics and FPS** | Graphics: Auto (adapts to the device as you play), Ultra (everything drawn, for a strong desktop card), High, Medium or Low. An FPS counter can be switched on under the corner map. Both are on the title page and in the pause menu. |
| **Touch** | Plays on phones and tablets, with an optional camera assist. |
| **Day and weather** | A day passes in 24 minutes: sunrise, noon, the golden hour, dusk and night. Rain, storms with lightning and fog come and go by each city's climate. Streets, roofs and the hero get wet. Hold any hour or weather from the menu. |
| **View distance** | Standard, Far or Max. Far and Max stream more of the city and its trees to the horizon. |
| **Rift transition** | Switching city tears the screen in red and cyan bands before the next city loads. |
| **Title page** | A turning hero, a globe to spin and pick a city on, and each city's mission count. |
| **Missions** | Three per city, 39 in all: deliveries, rooftop rescues, drone chases and landmark photos, scored in stars. The people you rescue wave you in and clap when they are safe. |
| **Race ghost** | Your best run rides beside you as a cyan silhouette. |
| **Glide and slingshot** | Physics 2.7: hold jump while falling to glide; on a roof, swing with the stick pulled back to draw and throw yourself; on a touch screen, hold the slingshot button and drag to aim. 2.7 times have their own leaderboard tab, beside Classic, on community courses too. |
| **People react** | Land close to a crowd and the nearest few stop to look, wave, hold up a phone or clap when your combo runs high. |
| **Street sounds** | Every city has its own synthesised street bed, loaded only for the city you play. |
| **English and Türkçe** | The interface follows your browser's language, or pick one under Settings. |
| **Your keys** | Change any main key on the title page's Controls page; a clash lights up red. |

<img src="docs/media/divider.svg" width="100%" alt="">

## Thirteen cities

Pick a city from the selector at the top right, or open `?map=<name>`.

| City | Building data | Start | Race |
| :--- | :--- | :--- | :--- |
| New York — Manhattan | NYC Open Data | Empire State Building | Island Run |
| Sunset City | Hand-built | Summit tower | Summit Run |
| Istanbul — Levent · Maslak · Bosphorus | Overture + TUM GBA | Istanbul Sapphire | Buyukdere Run |
| Tokyo — Shinjuku · Shibuya · Roppongi | MLIT PLATEAU + GBA + Overture | Tokyo Metropolitan Government Building | Shinjuku Sky Run |
| Paris — Eiffel · Champs-Élysées · La Défense | IGN BD TOPO V3 + GBA + Overture | Eiffel Tower | Eiffel to La Defense |
| Rotterdam | 3DBAG LoD2.2 + Overture | De Zalmhaventoren | Maas & Erasmus Run |
| Amsterdam — Zuidas & canals | 3DBAG LoD2.2 + Overture | Ito Tower | Zuidas & Canals Run |
| Frankfurt — Mainhattan | Overture + TUM GBA | Commerzbank Tower | Mainhattan Skyline Run |
| Berlin — Mitte · Potsdamer Platz | Overture + TUM GBA | Fernsehturm | Spree & Mitte Run |
| Chicago — The Loop | Overture + TUM GBA | Willis Tower | Loop & River Run |
| Hong Kong — Central | Overture + TUM GBA | Two IFC | Victoria Harbour Run |
| Dubai — Downtown | Overture + TUM GBA | Burj Khalifa | Burj & Sheikh Zayed Run |
| London — City · Canary Wharf | Overture + TUM GBA | 22 Bishopsgate | City & Thames Run |

<img src="docs/media/divider.svg" width="100%" alt="">

## How a city is drawn

```mermaid
flowchart LR
  D[(data/cities<br/>tiles · plan · skyline)] --> W[Web Workers<br/>256 m tiles]
  T[theme.js<br/>trees · facades · roofs] --> W
  W --> F[Facade kits<br/>coarse · mid · fine]
  F --> S[Scene]
  P[Swing motor<br/>rope · walls · vaults] --> S
  S --> L[look.js<br/>ink · halftone · hatch · misprint]
  C[looks.js<br/>city preset] --> L
  L --> O[Frame at 60 FPS]
```

- **Streaming.** The city is cut into 256 m tiles. Web Workers build the tiles around you first, then the rest of the city and a far skyline ring.
- **One look, many cities.** `src/render/look.js` holds the comic passes. `src/cities/looks.js` scales them per city, so Tokyo's screentone and London's hatching come from the same shader.
- **Dressing by rule.** `src/island/theme.js` sets each city's tree colours, facade districts, fire-escape rate and roof style. The same rules run on the main thread and in the workers.
- **Measured.** First playable frame on an Apple M6 in Chrome with an empty cache: Dubai 1.7 s, Istanbul 2.3–2.8 s, Paris 2.6 s, Manhattan 3.6–4.4 s. Manhattan, Paris and Hong Kong average 60 FPS, with a 1% low of 57.

<img src="docs/media/divider.svg" width="100%" alt="">

## Controls

| Action | Keyboard & mouse | PS5 DualSense | Xbox |
| :--- | :--- | :--- | :--- |
| Move | <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> (<kbd>C</kbd> to walk) | Left stick | Left stick |
| Look | Mouse or arrow keys | Right stick | Right stick |
| Swing · sprint | <kbd>E</kbd> (hold) · <kbd>Shift</kbd> | R2 (hold) | RT (hold) |
| Jump · wall kick · air zip | <kbd>Space</kbd> | × | A |
| Zip to point | <kbd>Space</kbd> in the air | L2 + R2, △ or □ | LT + RT, Y or X |
| Dive | <kbd>Q</kbd> or <kbd>Ctrl</kbd> | L3 or ○ | LS or B |
| Glide | Hold <kbd>Space</kbd> while falling | Hold × | Hold A |
| Slingshot | <kbd>E</kbd> + <kbd>S</kbd> on a roof | R2 + stick back | RT + stick back |
| Face the next checkpoint | <kbd>F</kbd> or <kbd>T</kbd> | R3 | RS |
| Zoom | Mouse wheel | L1 / R1 | LB / RB |
| Photo | <kbd>G</kbd> | | |
| Hide HUD · music | <kbd>H</kbd> · <kbd>M</kbd> | | |
| Restart from the top | <kbd>R</kbd> | Create or touchpad | View |
| Pause | <kbd>Esc</kbd> or <kbd>P</kbd> | Options | Menu |

The keyboard keys can be changed on the title page's Controls page.

<img src="docs/media/divider.svg" width="100%" alt="">

## Türkçe özet

SpiderVerse, tarayıcıda 60 FPS çalışan açık dünya bir ağ sallanma oyunu. Manhattan, İstanbul, Tokyo, Paris, Dubai ve Londra dahil 13 gerçek şehir, açık 3B bina verisinden kuruluyor ve gün batımında boyanmış bir çizgi roman gibi çiziliyor. Her şehrin kendine özgü çizim stili, ağaç renkleri, cephe ve çatı kuralları, sesleri ve bir yarışı var. Havada art arda yapılan hareketler combo puanı topluyor, her şehirde 20 kayıp eskiz sayfası bekliyor, G tuşu çerçeveli bir fotoğraf kaydediyor. Rook, Nova, Rafa, Ilse, Deniz, Juno, Atlas ve Sora, her biri kendi yüzü, saçı ve sırt baskısıyla 8 karakter oynanabiliyor; PS5 ve Xbox kolları destekleniyor. Gün 24 dakikada dönüyor (gün doğumu, öğle, altın saat, akşam, gece); yağmur, şimşekli fırtına ve sis şehrin iklimine göre gelip gidiyor, sokaklar ve karakter ıslanıyor. Saat, hava ve çizim mesafesi menüden sabitlenebiliyor. Her şehirde üç görev, en iyi koşuyu gösteren bir hayalet, süzülme ve sapan fırlatma, oyuncuya tepki veren yayalar ve şehre özgü sokak sesleri var. Arayüz Türkçe ve İngilizce; klavye tuşları başlık sayfasından değiştirilebiliyor. Kâr amacı gütmeyen bir hayran projesi; Marvel ya da Sony ile bir bağı yok.

<img src="docs/media/divider.svg" width="100%" alt="">

## Status

Live at **https://spiderverse.kutluhangil.dev**, served from a home server through a Cloudflare Tunnel: the Worker runs in Node (`scripts/serve.mjs`) in Docker, with the leaderboard in SQLite and a daily copy. The deploy files are in `deploy/`; `scripts/deploy-server.sh` tests, builds and publishes.

## Development

Needs Node.js 24+, and FFmpeg with `libmp3lame` for the sound build.

```bash
npm ci
npm run pack            # sky paintings and the compressed hero into out/pack.bin
npm run sound           # synthesise the score and street sounds into out/sound/
npm run dev             # build, then serve on http://127.0.0.1:4173 with a local SQLite board
npm run test:activity   # 778 unit tests in 123 files
npm run audit           # dependency audit, fails on high severity
scripts/deploy-server.sh  # publish to the home server: https://spiderverse.kutluhangil.dev
npm run capture         # a build for stills: open ?proof&map=<city> and use window.study
node scripts/portraits.mjs  # repaint the hero portraits in art/people/ from the capture build
npm run looks           # every city from six cameras at noon, golden hour and night, compared with the last run
node scripts/cost.mjs <before> <after>  # GPU time of one still view in two builds
npm run bench:gpu       # frame rate on this machine's GPU in Manhattan, Istanbul and Tokyo
```

The local server (`scripts/serve.mjs`) sends text files with Brotli or gzip, keeps recent files and their compressed copies in memory, answers repeat visits with ETags and 304s, and caches hashed assets for a year. It limits POSTs per address (429 past the limit). The page carries a strict Content Security Policy built from the hashes of its own inline scripts. `--db out/local/play.sqlite` keeps the leaderboard between runs. Measurements and the full policy: [docs/PERFORMANS-GUVENLIK.md](docs/PERFORMANS-GUVENLIK.md).

Adding a city takes a preset in `tools/cities/presets/` and three commands:

```bash
node tools/cities/fetch-overture.mjs tools/cities/presets/<city>.json
CITY_RAW=assets/city-raw/<city> node tools/cities/compile.mjs --out data/cities/<city>
node tools/cities/verify-city.mjs data/cities/<city>
```

```
src/
  cities/        city registry, landmarks, per-city look presets
  island/        tile workers, facades, trees and parks, city theme rules
  game/          motor, camera, races, combo, sketch pages, input and menus
  player/        hero rigs, outfits, acrobatics, animation on twos
  render/        comic passes, sound words, sky and water
  sound/         score cues and live city accents
data/cities/     tiles, street plans and skylines for the data-built cities
tools/cities/    fetch and compile pipelines (Overture, PLATEAU, IGN, 3DBAG)
test/            node --test suites
docs/            development plan, city plan, media
```

Development notes and the phase plans, in Turkish: [`DEVELOPMENT.md`](DEVELOPMENT.md), [`docs/GELISTIRME-PLANI.md`](docs/GELISTIRME-PLANI.md), [`-2`](docs/GELISTIRME-PLANI-2.md) and [`-3`](docs/GELISTIRME-PLANI-3.md).

<img src="docs/media/divider.svg" width="100%" alt="">

## Credits

- **Engine, Manhattan and Sunset City:** built on [earthtojake/swingverse](https://github.com/earthtojake/swingverse), © 2026 Thompson Labs LLC, MIT.
- **Buildings, streets, parks and shorelines:** [Overture Maps Foundation](https://overturemaps.org/) and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Heights:** TU Munich [GlobalBuildingAtlas LoD1](https://source.coop/tge-labs/globalbuildingatlas-lod1).
- **Tokyo:** MLIT [Project PLATEAU](https://www.mlit.go.jp/plateau/). **Paris:** [IGN BD TOPO V3](https://geoservices.ign.fr/). **Rotterdam and Amsterdam:** [3DBAG](https://3dbag.nl/) (TU Delft / Kadaster, CC BY 4.0). **Manhattan:** [NYC Open Data](https://opendata.cityofnewyork.us/).
- **Rain and thunder:** synthesised live in Web Audio from noise. No recorded samples.
- **Street beds:** synthesised offline from noise and oscillators (`scripts/sound/streets.mjs`). No recorded samples.
- **Title page globe:** coastlines from [Natural Earth](https://www.naturalearthdata.com/) 110m, public domain.
- **Extra hero base meshes:** [MakeHuman MPFB 2](https://github.com/makehumancommunity/mpfb2) (CC0) and [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (MIT).
- **Hero faces, hair, back prints and portraits:** made for this project in code (`src/player/people/`, `scripts/portraits.mjs`).
- **Title page:** the misprint headline is a vanilla JS/CSS take on [Chromatic Text](https://21st.dev/@hyperiux/components/chromatic-text) from 21st.dev.

> **Fan project.** SpiderVerse is a free, non-commercial fan project. It is not affiliated with, endorsed by or sponsored by Marvel, Sony Pictures or Insomniac Games. Spider-Man and related names belong to their owners; every playable hero here is an original character.

<br>

<a href="https://github.com/kutluhangil"><img src="docs/media/signature.svg" width="100%" alt="Built by kutluhangil"></a>

<sub>MIT licensed, see <a href="LICENSE">LICENSE</a>. The combo score, page count and city in the banner are invented for the illustration.</sub>
