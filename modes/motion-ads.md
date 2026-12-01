# MODE 01 — Motion Graphics Ads

**Definisi:** Iklan direct response, peluncuran produk, promosi dengan teks kinetik, kartu manfaat dan CTA kuat.

| | |
|---|---|
| Use cases | Iklan konversi Meta/TikTok, Promo diskon/bundle, Launch produk digital |
| Skill wajib | hyperframes (CLI + skill), GSAP presets: kinetic-type, text-reveal, cta-pulse |
| Skill opsional | media-use (VO/BGM/SFX), Earshot (whoosh/impact), Real SFX UI cues |
| Workflow | audio-first bila ada VO, selain itu visual-first |
| Visual style | modern-dr-ads, kinetic-typography, playful-motion, minimalist |
| Script framework | HPSC, Hook–Value–CTA, PAS, AIDA |
| Aset | Logo, foto/mockup produk asli, harga & penawaran terverifikasi |
| Audio | Musik 115–128 BPM, whoosh di cut, pop di entri, ding di CTA; −14 LUFS |
| Contoh minimal | `examples/test-a-kinetic/production-manifest.json` |

## Workflow produksi
1. `/motionlisa:strategy` → Gate 1 · 2. `/motionlisa:script` → Gate 2 · 3. `/motionlisa:storyboard` (style & preset di atas) → Gate 3
4. `/motionlisa:audio` (jika ada VO/SFX) · 5. `/motionlisa:produce` · 6. `/motionlisa:preview` → Gate 4 · 7. `/motionlisa:render` · 8. `/motionlisa:review`

## Standar kualitas
- Hook terlihat di frame 0, teks ≤ 7 kata/kartu
- Satu CTA ditahan ≥ 2 dtk
- Semua klaim terverifikasi
- Lolos `ml check` tanpa error, teks di zona aman platform, QC tanpa FAIL kritis
