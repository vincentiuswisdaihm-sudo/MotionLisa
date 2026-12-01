# MODE 04 — 3D Cinematic

**Definisi:** Product reveal dan showcase sinematik dengan Three.js/registry 3D dan kamera bergerak.

| | |
|---|---|
| Use cases | Reveal produk fisik/packaging, Hero shot launch |
| Skill wajib | hyperframes custom scene (Three.js, hf-seek), GSAP camera |
| Skill opsional | claude-design threejs-webgl, registry 3D blocks, Earshot (riser/impact) |
| Workflow | visual-first |
| Visual style | premium-cinematic, 3d-product |
| Script framework | Product Reveal |
| Aset | Model 3D (GLB) berlisensi atau geometri prosedural; tekstur berlisensi |
| Audio | Riser → impact di reveal, pad sinematik |
| Contoh minimal | `custom scene — lihat skills/produce` |

## Workflow produksi
1. `/motionlisa:strategy` → Gate 1 · 2. `/motionlisa:script` → Gate 2 · 3. `/motionlisa:storyboard` (style & preset di atas) → Gate 3
4. `/motionlisa:audio` (jika ada VO/SFX) · 5. `/motionlisa:produce` · 6. `/motionlisa:preview` → Gate 4 · 7. `/motionlisa:render` · 8. `/motionlisa:review`

## Standar kualitas
- Render deterministik (gambar dari e.detail.time)
- Bayangan kontak, tidak melayang
- Build ready via window.__hf.buildReady
- Lolos `ml check` tanpa error, teks di zona aman platform, QC tanpa FAIL kritis
