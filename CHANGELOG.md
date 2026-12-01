# Changelog

## 1.0.0 — 2026-12-02
### Added
- Plugin Claude Code `motionlisa` (Katalisa Labs): 12 skill, 3 agent, marketplace `katalisa-labs`
- CLI `scripts/ml.mjs`: project state & lifecycle, 4 approval gates, invalidasi hilir berbasis hash, persetujuan biaya API,
  compile, check, preview, render, verify, QC, doctor, setup integrasi, Creative Factory
- 7 JSON Schema; validator tanpa dependency
- Production Compiler manifest → HyperFrames dengan 16 motion preset, 10 tipe layer, caption, audio lanes
- Library: 12 framework script, 12 pola hook + skoring, 17 gaya visual (kontras diaudit), 5 voice profile, 6 sound profile, 9 mode
- QC otomatis 6 kategori + integrasi `hyperframes check` + reviewer independen
- Test A & Test C dirender dan diverifikasi FFprobe; Test B sampai Gate 1
### Known issues
- Wiggle MP4 export tidak kompatibel dengan lottie-python 0.7.2 (fallback GIF → WebM)
- Belum terpasang di Mac pengguna (disk penuh)
