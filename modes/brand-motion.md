# MODE 07 — Brand Motion

**Definisi:** Logo animation, bumper, intro/outro, sonic branding 3–10 dtk.

| | |
|---|---|
| Use cases | Logo reveal, Intro/outro konten, Bumper iklan |
| Skill wajib | hyperframes, GSAP logo-reveal / morph |
| Skill opsional | Wiggle (logo → Lottie/MP4), Earshot (sonic logo), Lottie |
| Workflow | visual-first |
| Visual style | minimalist, premium-cinematic, kinetic-typography |
| Script framework | Product Reveal (versi singkat) |
| Aset | Logo vektor/PNG resolusi tinggi milik brand |
| Audio | Sonic logo 1–3 dtk (Earshot), tanpa musik panjang |
| Contoh minimal | `examples/test-c-brand-motion/production-manifest.json` |

## Workflow produksi
1. `/motionlisa:strategy` → Gate 1 · 2. `/motionlisa:script` → Gate 2 · 3. `/motionlisa:storyboard` (style & preset di atas) → Gate 3
4. `/motionlisa:audio` (jika ada VO/SFX) · 5. `/motionlisa:produce` · 6. `/motionlisa:preview` → Gate 4 · 7. `/motionlisa:render` · 8. `/motionlisa:review`

## Standar kualitas
- Logo tidak terdistorsi
- Loop/ending bersih
- Durasi 5–10 dtk
- Lolos `ml check` tanpa error, teks di zona aman platform, QC tanpa FAIL kritis
