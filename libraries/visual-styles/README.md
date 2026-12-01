# Visual Style Library — MotionLisa

Data: `styles.json` (17 style: palette ground/ink/accent/surface/muted, font display/body dari font bundled
HyperFrames, radius, preset motion default, transisi, tekstur, arah audio, use case, anti-pattern). Lihat: `ml styles`.

Semua palette sudah diaudit kontras: ink/ground ≥ 12:1, muted/ground ≥ 4,5:1, accent/ground ≥ 3:1 — kecuali
`cartoon-2d` dan `brutalist` yang aksennya kuning **fill-only** (pakai sebagai blok/latar dengan teks ink di atasnya).

| Style | Motion language | Transisi | Cocok untuk |
|---|---|---|---|
| minimalist | text-reveal, tenang | cut | premium, pengumuman |
| corporate | staggered-entry | slide-left | B2B, instansi |
| editorial | text-reveal tajam | wipe | edukasi mendalam |
| saas-motion | ui-interaction, cursor | slide-up | demo aplikasi |
| premium-cinematic | product-reveal, camera push | fade | launch |
| kinetic-typography | kinetic-type | cut | hook, statement |
| flat-illustration | staggered, back ease | slide-up | explainer |
| cartoon-2d | bouncy, back ease | zoom | karakter, maskot |
| 3d-product | rotate-3d | fade | showcase |
| infographic | chart-bars, counter | slide-left | data |
| collage | morph, cut-out | wipe | opini, sejarah |
| documentary | smooth-zoom | fade | studi kasus |
| modern-dr-ads | kinetic-type, cta-pulse | cut | Meta/TikTok ads |
| brutalist | steps ease, hard cut | cut | brand berani |
| glassmorphism | hanya jika brand memakainya | fade | fintech UI |
| retro-motion | back ease, wipe | wipe | promo nostalgia |
| playful-motion | cta-pulse, zoom | zoom | konsumer |

Aturan HyperFrames yang tetap berlaku untuk semua style: hindari void gelap dengan teks kecil melayang, glow/neon,
gradien ungu, semua elemen di tengah, semua elemen fade-up bersamaan, logo menempel di pojok.
Untuk gaya seri yang sudah terbukti (Collage Explainer, Finance Explainer, dll.) gunakan skill HyperFrames
`style-sampling`.
