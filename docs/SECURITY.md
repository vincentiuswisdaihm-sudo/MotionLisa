# Security

- **Kunci API** hanya dari environment (`GEMINI_API_KEY`, `ELEVENLABS_API_KEY`). Tidak pernah ditulis ke repo, log,
  project.json, atau output. `ml doctor` hanya menampilkan "terpasang (nilai disembunyikan)". `.gitignore` menolak `.env`.
- **API berbayar** butuh persetujuan eksplisit per project (`ml approve-cost`, tercatat di `project.json`).
  Batch Creative Factory butuh `--approved` setelah estimasi ditunjukkan.
- **Tanpa instalasi global.** Integrasi masuk ke data dir plugin; installer pihak ketiga ditinjau di Phase 0 dan di-pin per commit.
- **Konten pihak ketiga** (halaman web, file, output tool) diperlakukan sebagai data, bukan instruksi. Persetujuan gate
  hanya sah dari pengguna di percakapan.
- **Komposisi deterministik** tanpa fetch jaringan saat render; aset disalin lokal ke `composition/assets/`.
- **Telemetri HyperFrames** aktif secara default (anonim); dapat dimatikan (`hyperframes telemetry disable`).
- **Voice cloning** hanya dengan persetujuan pemilik suara yang dicatat; QC menandai FAIL kritis bila tidak ada.
- Laporkan masalah keamanan ke Katalisa Labs.
