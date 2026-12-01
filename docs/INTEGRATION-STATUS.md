# Integration Status — MotionLisa v1.0

Status per 2026-12-01 (akhir Phase 0). Legenda: AVAILABLE · INSTALLED · VERIFIED · NEEDS_INSTALLATION · NEEDS_CONFIGURATION · INCOMPATIBLE · OPTIONAL · BLOCKED.

Tahap implementasi: **Planned** (belum ada kode) untuk semua baris. Tidak ada integrasi yang diklaim berfungsi.

| Integrasi | Peran di MotionLisa | Status Mac | Status sandbox | Prioritas | Tahap |
|---|---|---|---|---|---|
| HyperFrames (plugin + CLI) | Satu-satunya engine komposisi & render | NEEDS_INSTALLATION · **BLOCKED** (disk penuh) | NEEDS_INSTALLATION · **BLOCKED** (eksekusi CLI butuh izin) | Wajib | Planned |
| HyperFrames `media-use` (TTS, SFX Openverse, BGM, transcribe) | Voice + sound backbone | NEEDS_INSTALLATION | NEEDS_INSTALLATION | Wajib | Planned |
| FFmpeg / FFprobe | Mixing, verifikasi output | AVAILABLE (8.0.1) | AVAILABLE (6.1.1) | Wajib | Planned |
| Chrome headless (bundled HyperFrames) | Render frame | NEEDS_INSTALLATION (cek kompatibilitas macOS 12) | AVAILABLE (Chrome for Testing 158) | Wajib | Planned |
| Node.js | Runtime CLI & script MotionLisa | AVAILABLE (24.21) | AVAILABLE (22.23) | Wajib | Planned |
| GSAP Skills (core, timeline, utils) | Motion presets | NEEDS_INSTALLATION | NEEDS_INSTALLATION | Tinggi | Planned |
| Openverse | Musik/SFX/visual berlisensi | AVAILABLE via HyperFrames (tanpa akun) | AVAILABLE via HyperFrames | Tinggi | Planned |
| Gemini TTS | Voice-over opsional | NEEDS_CONFIGURATION (API key di env, berbayar) | NEEDS_CONFIGURATION | Opsional | Planned |
| ElevenLabs | Voice-over opsional | NEEDS_CONFIGURATION (API key, berbayar); MCP terhubung di claude.ai | NEEDS_CONFIGURATION | Opsional | Planned |
| Real SFX | SFX rekaman asli | NEEDS_INSTALLATION + NEEDS_CONFIGURATION (library suara kosong) | NEEDS_INSTALLATION | Opsional | Planned |
| Earshot | SFX sintetis / sonic branding | NEEDS_INSTALLATION (Python venv; cek wheel 3.14) | NEEDS_INSTALLATION | Opsional | Planned |
| Animate (Emil) | Referensi prinsip motion | OPTIONAL (referensi) | OPTIONAL | Rendah | Planned |
| Three.js | Mode 04 3D Cinematic | OPTIONAL (via registry HyperFrames) | OPTIONAL | Sedang | Planned |
| Text-to-Lottie | Lottie kustom | OPTIONAL (butuh player Skottie) | OPTIONAL | Rendah | Planned |
| Wiggle | Animasi logo → Lottie | OPTIONAL (Python venv) | OPTIONAL | Sedang (Mode 07) | Planned |
| Claude Design Skills | Skill 3D/animasi web | OPTIONAL (selektif / dilewati) | OPTIONAL | Rendah | Planned |
| yt-dlp | Ambil video referensi sah | AVAILABLE | NEEDS_INSTALLATION | Opsional | Planned |
| HyperFrames `cloud render` / `lambda` / Studio Pro | — | **Tidak dipakai** (berbayar, bertentangan dengan local-first) | — | — | Diblok tanpa izin |
| Google Flow / Veo / Sora / Kling / Remotion | — | **Dikecualikan** | — | — | — |
