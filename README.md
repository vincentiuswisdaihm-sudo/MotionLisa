# MotionLisa

**From Creative Brief to Performance-Ready Video.**
AI Creative & Motion Production Engine untuk Claude Code — oleh **Katalisa Labs** · v1.0.0 · plugin id `motionlisa`

MotionLisa bekerja seperti creative director: memahami tujuan iklan, menyusun strategi dan hook, menulis script,
merancang storyboard dan motion, mengatur suara, lalu merender video MP4 **di komputer Anda sendiri** dengan
[HyperFrames](https://github.com/heygen-com/hyperframes) (HTML + GSAP → video). Tidak ada API video generatif
(tanpa Google Flow, Veo, Sora, Kling, atau Remotion), jadi tidak ada biaya token video.

## Yang bisa dibuat

9 mode produksi: Motion Graphics Ads · Product Demo · Animated Explainer · 3D Cinematic · Faceless UGC ·
Character Animation · Brand Motion · Data & Infographic · Hybrid. Output 9:16, 1:1, 4:5, 16:9.

## Cara pakai singkat

```text
/motionlisa:start   Buat video iklan 30 detik untuk https://… (Meta Ads, 9:16)
```

MotionLisa akan bertanya yang kurang saja, lalu berhenti di 4 titik persetujuan:
**Gate 1** strategi & hook → **Gate 2** master script → **Gate 3** storyboard & arah visual → **Gate 4** preview.
Final render hanya setelah Gate 4 disetujui.

| Perintah | Fungsi |
|---|---|
| `/motionlisa:start` | Mulai/lanjutkan project (bisa juga bahasa natural) |
| `/motionlisa:doctor` | Cek environment & integrasi |
| `/motionlisa:strategy` · `:script` · `:storyboard` | Strategi, script, storyboard + manifest |
| `/motionlisa:audio` | Voice-over (Gemini/ElevenLabs, berbayar dengan izin) & sound design |
| `/motionlisa:produce` · `:preview` · `:render` | Komposisi HyperFrames, preview, render final + Creative Factory |
| `/motionlisa:review` · `:revise` · `:project` | QC, revisi terarah, status/resume/approve |

## Instalasi

Lihat [docs/INSTALLATION.md](docs/INSTALLATION.md). Singkatnya (Node ≥ 22.19 dan FFmpeg wajib):

```bash
claude plugin marketplace add vincentiuswisdaihm-sudo/MotionLisa
claude plugin install motionlisa@katalisa-labs
```

Lalu di Claude Code: `/motionlisa:doctor`.

## Status v1.0.0

| Bagian | Status |
|---|---|
| Plugin manifest, 12 skill, 3 agent | Implemented · `claude plugin validate` lulus |
| Project state, approval gates, invalidation | Implemented · Tested (unit test) |
| Production Compiler → HyperFrames | Implemented · Verified (Test A & C dirender, FFprobe PASS) |
| QC otomatis (+ `hyperframes check`) | Implemented · Verified |
| Creative Factory (variasi × format) | Implemented · Tested (unit test, belum batch render nyata) |
| Gemini TTS / ElevenLabs | Lewat HyperFrames media-use · **Needs configuration** (API key) |
| Earshot, Wiggle, Text-to-Lottie, GSAP/Design skills, Real SFX | Installed di sandbox; Wiggle MP4 export bermasalah (pakai fallback GIF→WebM) |
| Di Mac pengguna | **Belum dipasang** — disk Mac penuh (lihat ENVIRONMENT-AUDIT) |

Detail jujur per integrasi: [docs/INTEGRATION-STATUS.md](docs/INTEGRATION-STATUS.md) · hasil uji:
[docs/TEST-REPORT.md](docs/TEST-REPORT.md).

## Dokumentasi

[Installation](docs/INSTALLATION.md) · [User Guide](docs/USER-GUIDE.md) · [Workflow](docs/WORKFLOW.md) ·
[Architecture](docs/ARCHITECTURE.md) · [Script Intelligence](docs/SCRIPT-INTELLIGENCE.md) ·
[Production Modes](docs/PRODUCTION-MODES.md) · [Integration Registry](docs/INTEGRATION-REGISTRY.md) ·
[Dependency Matrix](docs/DEPENDENCY-MATRIX.md) · [Environment Audit](docs/ENVIRONMENT-AUDIT.md) ·
[Integration Status](docs/INTEGRATION-STATUS.md) · [Security](docs/SECURITY.md) · [Licensing](docs/LICENSING.md) ·
[Troubleshooting](docs/TROUBLESHOOTING.md) · [Test Report](docs/TEST-REPORT.md) · [Roadmap](docs/ROADMAP.md) ·
[Changelog](CHANGELOG.md)

© 2026 Katalisa Labs. Proprietary — lihat [docs/LICENSING.md](docs/LICENSING.md).
