# MODE 02 — Product Demo

**Definisi:** Demonstrasi produk digital, aplikasi, dashboard, spreadsheet, UI memakai screenshot/rekaman produk sebenarnya.

| | |
|---|---|
| Use cases | Walkthrough template Excel/Sheets, Demo dashboard/aplikasi, Isi paket dokumen/kit |
| Skill wajib | hyperframes, GSAP presets: scroll-simulation, cursor-move, ui-interaction, product-reveal |
| Skill opsional | Animate (prinsip motion UI), Real SFX (klik, ketik), hyperframes capture <url> untuk website |
| Workflow | audio-first (narasi menjelaskan langkah) |
| Visual style | saas-motion, corporate, minimalist |
| Script framework | Show–Don't–Tell, Feature–Benefit–Outcome |
| Aset | Screenshot/rekaman asli resolusi tinggi; DILARANG mengarang fitur atau UI |
| Audio | UI click/keyboard SFX tipis, musik 100–110 BPM rendah |
| Contoh minimal | `examples/test-b-kit-angka-kredit/ (setelah Gate 3)` |

## Workflow produksi
1. `/motionlisa:strategy` → Gate 1 · 2. `/motionlisa:script` → Gate 2 · 3. `/motionlisa:storyboard` (style & preset di atas) → Gate 3
4. `/motionlisa:audio` (jika ada VO/SFX) · 5. `/motionlisa:produce` · 6. `/motionlisa:preview` → Gate 4 · 7. `/motionlisa:render` · 8. `/motionlisa:review`

## Standar kualitas
- Hanya fitur yang benar-benar ada
- Kursor bergerak bertujuan, klik sinkron SFX
- Teks UI terbaca (zoom/crop bila perlu)
- Lolos `ml check` tanpa error, teks di zona aman platform, QC tanpa FAIL kritis
