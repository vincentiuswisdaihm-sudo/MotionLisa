# Instalasi MotionLisa

## Syarat

| Komponen | Versi | Wajib | Cek |
|---|---|---|---|
| Claude Code | ≥ 2.1.281 (Mac Anda 2.1.296 ✓) | Ya | `claude --version` |
| Node.js | ≥ 22.19 | Ya | `node -v` |
| FFmpeg + FFprobe | 6+ (disarankan 8.0.1) | Ya | `ffmpeg -version` |
| Chrome | dikelola HyperFrames | Ya | `npx --yes hyperframes@0.10.4 browser ensure` |
| Python | 3.10–3.13 disarankan | Opsional (Earshot, Wiggle, Real SFX) | `python3 --version` |
| Disk kosong | ≥ 15–20 GB | Ya | `df -h ~` |

> **Mac Anda saat ini:** disk kosong ±67 MB. Bebaskan ruang dulu, kalau tidak instalasi dan render akan gagal.

## Pasang dari GitHub (repo privat)

```bash
claude plugin marketplace add vincentiuswisdaihm-sudo/MotionLisa
claude plugin install motionlisa@katalisa-labs
```

Repo privat butuh akses GitHub di mesin itu (`gh auth login` atau SSH key).

## Pasang untuk pengembangan (tanpa marketplace)

```bash
git clone https://github.com/vincentiuswisdaihm-sudo/MotionLisa.git
claude --plugin-dir ./MotionLisa
```

## Setelah terpasang

Di Claude Code, jalankan `/motionlisa:doctor`. Integrasi opsional dipasang ke folder data plugin
(`~/.claude/plugins/data/motionlisa-…/`), **tidak global**:

```text
/motionlisa:doctor   → "pasang semua integrasi opsional"
```

(di balik layar: `node scripts/ml.mjs setup all-optional`).

## Kunci voice-over (opsional, berbayar)

Tambahkan ke `~/.zshrc` (jangan pernah ke repo):

```bash
export GEMINI_API_KEY="…"
export ELEVENLABS_API_KEY="…"
```

MotionLisa tetap meminta persetujuan biaya per project sebelum memanggil API berbayar.

## Telemetri HyperFrames

HyperFrames mengirim data pemakaian anonim. Matikan dengan `npx --yes hyperframes@0.10.4 telemetry disable`.
