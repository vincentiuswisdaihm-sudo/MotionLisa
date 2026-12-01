# Panduan Pengguna MotionLisa

## 1. Mulai project

Ketik saja dengan bahasa biasa, misalnya:

> MotionLisa, buatkan iklan 30 detik 9:16 untuk https://katalisa.daekan.id/lp/... target guru ASN, pakai voice-over perempuan.

MotionLisa hanya menanyakan yang belum jelas. Default: 30 dtk · 9:16 · 1080×1920 · 30 fps · Motion Graphics Ads ·
Collaborative · tanpa VO · Bahasa Indonesia · MP4.

## 2. Empat titik persetujuan (mode Collaborative)

| Gate | Anda menyetujui | Balas dengan |
|---|---|---|
| 1 Strategi | tujuan, audiens, angle, hook, framework | "Setuju A2" / "Revisi: …" |
| 2 Master script | VO, teks layar, klaim produk, CTA | "Setuju" / "Ganti CTA jadi …" |
| 3 Arah audiovisual | storyboard, gaya visual, motion, voice profile, sound | "Setuju" / "Warna lebih terang" |
| 4 Preview | video preview + contact sheet | "Render final" / "Revisi: …" |

Mode Autonomous boleh melewati Gate 1–3. Persetujuan biaya API **tidak pernah** dilewati.

## 3. Mode penulisan script

Autonomous · **Collaborative (default)** · Reference (analisis video referensi yang sah) · Script to Video (script Anda
tidak diubah tanpa izin) · Creative Testing (banyak variasi hook/body/CTA).

## 4. Hasil akhir

```text
motionlisa/projects/<id>/
├── project.json            status, gate, riwayat revisi, error, render
├── brief/  strategy/  scripts/  storyboard/
├── assets/  audio/
├── composition/            project HyperFrames yang bisa diedit (index.html + compositions/)
├── previews/               preview.mp4 + contact-sheet.png
├── reports/                quality-report.md/json, hyperframes-check.json, render-metadata.json
└── exports/
    ├── final-video.mp4
    ├── subtitles.srt       (jika ada caption)
    ├── thumbnail.png
    └── audio-stems/        (jika ada audio)
```

## 5. Revisi

"Ganti hook jadi …", "perlambat scene 3", "warna CTA hijau" — MotionLisa hanya mengubah bagian itu, lalu
menandai langkah yang terdampak (`/motionlisa:revise`). Cek posisi kapan saja: "status project".

## 6. Creative Factory

Setelah satu video disetujui: "buat 3 hook × 2 body × 2 CTA dalam 9:16 dan 1:1". MotionLisa menampilkan jumlah
output, estimasi waktu render, storage, dan biaya API **sebelum** batch render.

## 7. Edit manual

`composition/` adalah project HyperFrames biasa: buka dengan `npx --yes hyperframes@0.10.4 preview` di folder itu,
atau HyperFrames desktop app.
