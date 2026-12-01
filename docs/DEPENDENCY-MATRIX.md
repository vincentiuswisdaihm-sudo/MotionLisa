# Dependency Matrix — MotionLisa v1.0 (Phase 0)

Semua repository di-clone (shallow, read-only) pada 2026-12-01 untuk diperiksa. Tidak ada installer pihak ketiga yang dijalankan.

## 1. Repository & tools

| # | Integrasi | Repo / sumber | Commit (tgl) | Lisensi | Bentuk sebenarnya | Runtime | API key / biaya | Commercial use |
|---|---|---|---|---|---|---|---|---|
| 0 | **HyperFrames** | heygen-com/hyperframes | `9292cfb` (2026-12-01), plugin v0.10.5 | Apache-2.0 | **Claude Code plugin** (`hyperframes@hyperframes`) + npm CLI `hyperframes` + 9 skill publik | Node ≥22.19, FFmpeg, Chrome bundled (puppeteer 25) | Lokal gratis. `cloud render`, `lambda`, HeyGen TTS/Pro = akun/berbayar | ✅ |
| 0b | HyperFrames Launch Video | heygen-com/hyperframes-launch-video | `930f891` (2026-04-16) | **Tidak ada file LICENSE** | Contoh project (17 sub-komposisi) | Node ≥22, FFmpeg | — | ⚠️ Referensi struktur saja, **jangan salin aset** |
| 1 | Animate (Emil Kowalski) | emilkowalski/skills | `cdc447a` (2026-11-29) | MIT | 20 skill animasi **UI web/React** (animate, choreograph, animation-vocabulary, …) | — | Tidak | ✅ |
| 2 | GSAP Skills | greensock/gsap-skills | `aed9cfd` (2026-04-21) | MIT (skill) | 8 skill resmi: core, timeline, utils, plugins, react, frameworks, scrolltrigger, performance | — | Tidak | ✅ (GSAP sendiri gratis termasuk plugin bonus sejak 2025 — dicek ulang di Phase 3) |
| 3 | Claude Design Skills | freshtechbro/claudedesignskills | `1da73fe` (2025-11-19, ±1 tahun tidak update) | MIT | Marketplace 20+ skill web 3D/animasi (threejs-webgl, lottie-animations, gsap-scrolltrigger, …) | — | Tidak | ✅ |
| 4 | Text-to-Lottie | diffusionstudio/lottie | `3c72912` (2026-07-25) | MIT | 1 skill + **player Skia Skottie lokal** (Vite/Bun) untuk verifikasi | Bun/Node | Tidak | ✅ |
| 5 | Wiggle ⚠️ MP4 export tidak kompatibel dengan lottie 0.7.2 (fallback GIF→WebM) | talknerdytome-labs/wiggle-claude-skill | `134544b` (2025-10-19) | Apache-2.0 | 1 skill + script Python; output Lottie/GIF/MP4 animasi logo | Python: pillow, imageio, `lottie[all]` | Tidak | ✅ |
| 6 | Openverse | openverse.org API | — | Per aset (CC0 / CC BY / dll.) | **Sudah dipakai di dalam HyperFrames `media-use`** (SFX dicari di Openverse, fallback 21 file bundled) | — | Tidak (rate limit) | ⚠️ per aset; prioritaskan CC0/CC BY |
| 7 | Real SFX | Clipwing/skills → `skills/real-sfx` | `edbefcb` (2026-10-21) | Scripts MIT, uisfx: kode MIT + suara CC0 (menurut README; **tidak ada file LICENSE di root repo**) | 1 skill + script Python | Python, FFmpeg | Tidak | ✅ untuk script & uisfx; library suara milik pengguna ikut lisensinya masing-masing |
| 8 | Earshot | Leonxlnx/earshot | `7a7f7c5` (2026-11-20) | MIT | CLI + paket Python + MCP server (20 tools) + Claude Code plugin + 2 skill | Python: numpy, scipy, soundfile, soxr, numba. Model "listening" opsional butuh torch (berat) | Tidak | ✅ ("every sound it makes is yours to use") — install dari GitHub, **bukan** PyPI (nama dipakai proyek lain) |
| 9 | Gemini TTS | ai.google.dev | — | ToS Google | **Sudah didukung HyperFrames `media-use`** (`provider: "gemini"`, default `gemini-3.8-flash-tts` menurut docs HyperFrames) | — | API key, **berbayar/kuota** | ✅ sesuai ToS |
| 10 | ElevenLabs | elevenlabs.io | — | ToS ElevenLabs | **Sudah didukung HyperFrames `media-use`** + ElevenLabs MCP terhubung di akun claude.ai | — | API key/kredit, **berbayar** | ✅ sesuai plan; voice clone butuh consent |
| 11 | FFmpeg | sistem | 8.0.1 (Mac), 6.1.1 (sandbox) | LGPL/GPL (build) | Binary | — | Tidak | ✅ |
| 12 | yt-dlp (opsional) | sistem | 2026.08.19 (Mac) | Unlicense | Binary | Python | Tidak | ⚠️ hanya sumber yang sah |
| — | Three.js | npm/CDN | — | MIT | Library; sudah ada block 3D di registry HyperFrames | — | Tidak | ✅ |

## 2. Temuan kunci (mengubah arsitektur)

1. **HyperFrames sudah mencakup banyak hal yang di prompt diminta dibangun ulang**: TTS (Gemini, ElevenLabs, HeyGen, Kokoro lokal), transkripsi lokal (Parakeet / whisper.cpp), SFX Openverse + library bundled, BGM, beat grid, captions, `check`/`lint`/`doctor`, ~450 block registry (chart, kinetic type, 3D, transisi), style-sampling, reverse-any-video. → MotionLisa **tidak** membuat adapter Gemini/ElevenLabs/Openverse sendiri; cukup **routing + konfigurasi** ke `media-use`.
2. **HyperFrames adalah Claude Code plugin** → MotionLisa mendeklarasikannya sebagai `dependencies` (perlu diverifikasi bahwa dependency lintas-marketplace `hyperframes@hyperframes` didukung; jika tidak, `doctor` memandu instalasinya).
3. **Telemetri**: setiap skill HyperFrames mengirim "usage note" (`hyperframes events`) kecuali pengguna menolak; menghormati `DO_NOT_TRACK`. Perlu keputusan Anda.
4. **Emil "Animate" untuk UI interaktif**, bukan timeline video yang di-seek per frame. Prinsip easing/durasi berguna, tapi kode CSS transition/interrupt tidak berlaku di render deterministik → dipakai sebagai **referensi Motion Director**, bukan engine.
5. **Real SFX butuh library suara milik pengguna** (`config.json` → `libraries: []` masih kosong). Tanpa library hanya ada 78 UI cue CC0 (uisfx). Aturannya "tidak pernah sintetis" → tetap dipisah dari Earshot.
6. **Claude Design Skills** sebagian besar duplikat (gsap-scrolltrigger bentrok dengan skill resmi GSAP, Three.js sudah ada di registry HyperFrames) dan sudah setahun tidak diperbarui → ambil selektif (`threejs-webgl`, `lottie-animations`) atau lewati.
7. **Text-to-Lottie** butuh player Skottie lokal untuk verifikasi (berat). HyperFrames sudah bisa memutar Lottie di komposisi → Phase 5, opsional.

## 3. Kebutuhan disk (perkiraan, diverifikasi saat install)

| Komponen | Perkiraan |
|---|---|
| HyperFrames CLI + Chrome bundled | ±0,5–1 GB |
| Model transkripsi lokal (whisper small / Parakeet) | ±0,5–2,5 GB |
| Earshot inti (tanpa torch) | ±0,3 GB · dengan torch ±2–3 GB |
| Per project video 30 detik (aset + preview + render + stems) | ±0,2–1 GB |
| **Total aman untuk mulai** | **≥15–20 GB kosong** |
