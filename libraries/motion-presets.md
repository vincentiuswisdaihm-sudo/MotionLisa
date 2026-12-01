# Motion Presets & Layer Types — MotionLisa production manifest

Semua preset dikompilasi ke GSAP deterministik (`scripts/lib/presets.mjs`): `fromTo` di detik absolut scene, repeat
terbatas, tanpa timer/random. Daftar cepat: `ml presets`.

## Parameter `motion` (semua opsional kecuali `preset`)

`at` (dtk, relatif ke awal layer) · `duration` · `ease` (nama GSAP) · `stagger` · `distance` (px) · `scale` ·
`direction` (up/down/left/right) · `pulses` (cta-pulse) · `pressAt` (ui-interaction) · `exit` (none/fade/slide/scale,
mendarat tepat sebelum layer berakhir).

| Preset | Untuk | Layer | Parameter penting |
|---|---|---|---|
| none | Tampil langsung (judul frame 0) | semua | — |
| fade | Masuk halus | semua (video: satu-satunya) | duration |
| text-reveal | Teks keluar dari mask | text, shape | direction, distance |
| kinetic-type | Kata demi kata | text | stagger (0.06–0.12) |
| staggered-entry | Item berurutan | list | stagger, direction |
| product-reveal | Produk/mockup premium | image | scale (1.15) |
| smooth-zoom | Ken Burns / judul hidup di frame 0 | text, image | scale (1.04–1.1) |
| number-counter | Angka menghitung | counter (`from`,`to`,`prefix`,`suffix`,`decimals`) | duration |
| chart-bars | Bar chart tumbuh | chart (`data[]`) | stagger |
| ui-interaction | Tombol ditekan + ring | cta, image, shape | pressAt |
| scroll-simulation | Screenshot panjang di-scroll | image | distance (px) |
| cursor-move | Kursor + klik | cursor (`path[]` t,x%,y%,click) | — |
| morph | Reveal lingkaran | shape, image | duration |
| logo-reveal | Logo pop + kilau | image | scale |
| cinematic-camera | Push-in kamera scene | `scene.camera` | scale, distance |
| rotate-3d | Rotasi Y 3D | image, text | duration |
| cta-pulse | CTA pop + pulse terbatas | cta | pulses |

## Layer types

`text` (text, role display/headline/body/caption/label, size, weight, color token/hex, highlight[], uppercase,
background) · `image` (src, fit, radius, shadow) · `video` (src, muted; hanya fade) · `shape` (rect/circle/line, fill)
· `counter` · `chart` · `list` (items[], icon) · `cta` (text, sub) · `cursor` (path[]) · `html` (escape hatch; wajib
deterministik).

Umum: `id` kebab-case unik, `start`, `duration` (default sisa scene), `box` [x,y,w,h] % frame, `boxByFormat`
per aspect ratio, `align`/`valign` start/center/end, `z`, `{{variable}}` di teks.

Warna: token `ground`, `ink`, `accent`, `surface`, `muted` dari style, atau hex.

## Transisi scene (`scene.transition.in`)

cut · fade · slide-up · slide-left · wipe · zoom (durasi 0.3–0.4 dtk). Untuk transisi lanjutan (shader, glitch,
whip-pan) cari block di registry HyperFrames.
