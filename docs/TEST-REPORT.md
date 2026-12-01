# Test Report — MotionLisa v1.0.0

Lingkungan uji: cloud sandbox Ubuntu 24.04, 2 vCPU, 7,8 GB RAM, Node 22.23.5, FFmpeg 6.1.1, Chrome for Testing 158,
Claude Code 2.1.333, HyperFrames CLI 0.10.4. Tanggal: 2026-12-01/02. **Belum diuji di Mac pengguna** (disk penuh).

## 1. Validasi plugin

| Uji | Hasil |
|---|---|
| `claude plugin validate --strict .` (Claude Code 2.1.333) | **Validation passed** (tanpa warning) |
| `claude --plugin-dir . plugin details motionlisa` | Dimuat: 12 skill, 3 agent, 0 hooks/MCP; biaya selalu-aktif ≈ 1.161 token |
| `node --test tests/*.test.mjs` | 8/8 PASS (schema, lifecycle & invalidasi gate, penolakan schema, kontrak HyperFrames, lint, SRT, Creative Factory 24 varian, blokir render tanpa gate) |
| `ml doctor --deep` (sandbox) | Siap produksi lokal; Gemini/ElevenLabs NEEDS_CONFIGURATION; Real SFX NEEDS_CONFIGURATION (tanpa library pribadi) |

## 2. Test A — Basic Motion Graphics

| Item | Hasil |
|---|---|
| Status | **Executed · Verified** |
| Spesifikasi | 15 dtk · 9:16 · 1080×1920 · 30 fps · tanpa VO · kinetic typography · GSAP · render lokal |
| Output | `tests/results/test-a/final-video.mp4` (1,67 MB, H.264 yuv420p) |
| FFprobe | resolusi, fps, durasi 15,000 s, codec, pixel format: semua PASS |
| Waktu render | 35,4 dtk final (delivery) · 33,1 dtk preview (draft) · faktor ≈ 2,4× realtime di 2 vCPU |
| `hyperframes check` | 0 error setelah perbaikan (awal: 1 error `content_overlap`, 26 warning safe-zone/kontras) |
| QC | 0 FAIL; WARNING: belum ada master script (uji teknis), `timeline_track_too_dense`; film tanpa audio (sesuai spesifikasi, info) |
| API eksternal | **Tidak ada** (GSAP & font dari CDN publik/cache; tanpa API generatif) |
| Dependensi | HyperFrames 0.10.4, GSAP 3.15.0, FFmpeg |

Perbaikan yang lahir dari uji ini: `immediateRender:false` untuk tween berulang, lint zona UI TikTok/Reels/Shorts,
pemilihan warna teks terbaca di atas aksen, audit kontras 17 palette, lint frame 0, counter `nowrap`, opt-out
overflow untuk bentuk dekoratif.

## 3. Test C — Brand Motion

| Item | Hasil |
|---|---|
| Status | **Executed · Verified** |
| Spesifikasi | 8 dtk · 16:9 · 1920×1080 · 30 fps · logo Katalisa dirakit (GSAP logo-reveal + text-reveal + camera push) · lockup dengan loop Wiggle · sonic logo Earshot |
| Output | `tests/results/test-c/final-video.mp4` (1,22 MB) |
| FFprobe | semua PASS, audio AAC ada |
| Waktu render | 30,4 dtk final · 31,7 dtk preview |
| QC | 19 PASS · 4 WARNING · 0 FAIL — loudness −20,9 LUFS (bumper hanya SFX, di bawah target −14), frame 0 hanya latar (intro logo dari kosong, disengaja), belum ada master script (uji teknis) |
| Earshot | VERIFIED: 3 SFX dibuat lokal (`logo/bloom`, `whoosh/airy`, `kick/soft`) |
| Wiggle | PARTIAL: Lottie valid & loop sempurna; render MP4 gagal (`export_mp4` tidak ada di lottie 0.7.2); GIF OK → WebM alpha via FFmpeg |
| Bug ditemukan & diperbaiki | efek kilau logo tertinggal di frame (jarak tempuh kurang), audio tanpa durasi menumpuk di satu lane |

## 4. Test B — Product Advertising (KIT Angka Kredit)

| Item | Hasil |
|---|---|
| Status | **In progress · berhenti di Gate 1 (menunggu persetujuan pengguna)** |
| Riset | LP dibaca; 9 fakta terverifikasi, 5 asumsi ditandai (rating 4.9/5 tanpa sumber, testimoni kosong, tanggal berlaku perlu dicek ke JDIH, cara pengiriman tidak disebut, "siap diajukan" vs "perlu disesuaikan") |
| Output | `examples/test-b-kit-angka-kredit/` (creative-brief.json, creative-strategy.md) — 3 angle dengan skor |
| Voice-over | Belum dijalankan; Gemini & ElevenLabs butuh API key + persetujuan biaya |

## 5. Belum diuji (jujur)

Mode 03–06 end-to-end · voice-over nyata · Openverse retrieval · Real SFX dengan library · batch render varian nyata ·
pemasangan dan render di Mac pengguna · Text-to-Lottie player (terpasang, belum dijalankan) · Claude Design Skills
(terpasang, belum dipakai dalam render).
