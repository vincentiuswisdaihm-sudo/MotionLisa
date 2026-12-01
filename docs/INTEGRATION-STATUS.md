# Integration Status — MotionLisa v1.0.0

Diperbarui 2026-12-02 setelah implementasi & pengujian. Status env: AVAILABLE · INSTALLED · VERIFIED ·
NEEDS_INSTALLATION · NEEDS_CONFIGURATION · INCOMPATIBLE · OPTIONAL · BLOCKED.
Tahap: Planned · Implemented · Tested · Verified · Blocked.

| Integrasi | Peran | Sandbox (uji) | Mac pengguna | Tahap | Bukti |
|---|---|---|---|---|---|
| HyperFrames CLI 0.10.4 | Engine render tunggal | VERIFIED | BLOCKED (disk penuh) | **Verified** | Test A & C dirender, `doctor` ✓ |
| HyperFrames skills (9292cfb) | Kontrak, media-use, registry | INSTALLED | NEEDS_INSTALLATION | Implemented | dibaca skill on-demand |
| Chrome (HyperFrames) | Capture frame | VERIFIED | NEEDS_INSTALLATION (cek macOS 12) | Verified | `hyperframes doctor` ✓ |
| FFmpeg / FFprobe | Verifikasi, loudness, stems | VERIFIED (6.1.1) | AVAILABLE (8.0.1) | **Verified** | verifikasi Test A & C |
| GSAP 3.15.0 (vendor lokal) | Runtime animasi | INSTALLED | NEEDS_INSTALLATION | **Verified** | 16 preset dirender |
| GSAP skills (aed9cfd) | Referensi | INSTALLED | NEEDS_INSTALLATION | Implemented | — |
| Animate / Emil (cdc447a) | Prinsip motion | INSTALLED | NEEDS_INSTALLATION | Implemented (referensi) | — |
| Claude Design Skills (1da73fe) | Three.js, Lottie | INSTALLED | NEEDS_INSTALLATION | Implemented | belum dipakai di render |
| Text-to-Lottie (3c72912) | Authoring Lottie | INSTALLED (npm install OK) | NEEDS_INSTALLATION | Implemented | player belum dijalankan |
| Wiggle (134544b) | Logo → Lottie | INSTALLED · **INCOMPATIBLE (MP4 export)** | NEEDS_INSTALLATION | **Tested (partial)** | Lottie valid, GIF OK, MP4 gagal → fallback WebM (Test C) |
| Earshot (7a7f7c5) | SFX sintetis / sonic logo | INSTALLED | NEEDS_INSTALLATION | **Verified** | 3 SFX dipakai di Test C |
| Real SFX (edbefcb) | SFX rekaman | NEEDS_CONFIGURATION (uisfx CC0 saja) | NEEDS_INSTALLATION | Implemented | belum ada library pribadi |
| Openverse | Musik/SFX berlisensi | AVAILABLE (via media-use) | AVAILABLE | Implemented | belum diuji retrieval nyata |
| Gemini TTS | Voice-over (berbayar) | NEEDS_CONFIGURATION | NEEDS_CONFIGURATION | Implemented (routing) | butuh `GEMINI_API_KEY` + persetujuan biaya |
| ElevenLabs | Voice-over (berbayar) | NEEDS_CONFIGURATION | NEEDS_CONFIGURATION | Implemented (routing) | butuh `ELEVENLABS_API_KEY` + persetujuan biaya |
| Transkripsi lokal (whisper.cpp/Parakeet) | Word timings, caption | NEEDS_INSTALLATION | NEEDS_INSTALLATION | Planned | `hyperframes doctor` menandai belum ada |
| yt-dlp | Referensi sah | OPTIONAL (tidak ada) | AVAILABLE | Optional | — |
| HyperFrames cloud/lambda, HeyGen berbayar | — | Diblok tanpa izin | — | — | kebijakan |
| Google Flow / Veo / Sora / Kling / Remotion | — | Dikecualikan | — | — | prinsip v1 |

Tidak ada integrasi yang diklaim berfungsi tanpa bukti di kolom terakhir.
