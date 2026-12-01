# Phase 0 Report — MotionLisa v1.0

Research, Environment Audit & Architecture Design · 2026-12-01 · Katalisa Labs

Status keseluruhan: **Planned** (belum ada kode plugin). Lampiran: `ENVIRONMENT-AUDIT.md`, `DEPENDENCY-MATRIX.md`, `INTEGRATION-STATUS.md`.

---

## 1. Ringkasan eksekutif

| # | Temuan | Dampak |
|---|---|---|
| 1 | **Disk Mac penuh (67 MB tersisa dari 121 GB)** | Blocker: tidak bisa install HyperFrames maupun render di Mac |
| 2 | HyperFrames sudah berupa **Claude Code plugin** lengkap (komposisi, CLI, registry ±450 block, TTS Gemini/ElevenLabs/Kokoro, transkripsi lokal, SFX Openverse, BGM, captions, check/lint) | Scope MotionLisa menyusut: fokus ke **otak kreatif + orkestrasi + QC**, bukan adapter teknis |
| 3 | Akun Anda sudah punya skill video yang tumpang tindih (`video-ads-stickman-gelap` memakai HyperFrames, `video-animasi-motion-graphic`, `motion`) | Perlu keputusan: dilebur ke MotionLisa atau berdampingan |
| 4 | Real SFX butuh library suara pribadi (belum ada) | Default SFX = Openverse + uisfx CC0 |
| 5 | HyperFrames mengirim telemetri usage kecuali ditolak | Perlu keputusan |
| 6 | Uji CLI HyperFrames di sandbox ditolak permission guard | Perlu izin eksplisit sebelum Phase 3 |

## 2. Keputusan arsitektur (penyesuaian terhadap master prompt)

Sesuai aturan "ikuti dokumentasi resmi dan jelaskan perubahan":

| Master prompt | Usulan | Alasan |
|---|---|---|
| Adapter sendiri untuk Gemini TTS, ElevenLabs, Openverse, captions | **Routing ke HyperFrames `media-use`** + file konfigurasi voice/sound profile | Sudah ada & teruji di HyperFrames; menghindari duplikasi |
| Folder `core/`, `integrations/` berisi kode | `core` = skill + script Node tanpa build (`scripts/*.mjs`); `integrations/` = dokumen routing tipis per integrasi | Plugin Claude Code tidak punya runtime "core"; logika deterministik cukup script |
| 15 skill | **12 skill** (status + resume + approve digabung ke `project`) | Hemat konteks/token, tetap semua perintah tersedia |
| 7 agent | **3 agent**: `script-director`, `production-engineer`, `quality-reviewer` | Agent hanya bila ada isolasi konteks nyata; QC independen dari pembuat |
| Hooks / MCP | **Tidak ada di v1** | Tidak dibutuhkan; aturan docs: jangan bungkus CLI jadi MCP |
| Folder `bin/` | **Tidak dipakai** | Plugin dengan `bin/` tidak bisa dipasang di claude.ai/Cowork |
| Field `engines` di plugin.json | **Tidak dipakai** | Claude Code Mac 2.1.296 < 2.1.323 → manifest ditolak |
| Project state di plugin | Disimpan di folder kerja pengguna: `./motionlisa/projects/<id>/` | Docs: `CLAUDE_PLUGIN_ROOT` berganti saat update; cache bukan tempat data pengguna |
| Dependensi script (ajv dll.) | Dipasang ke `${CLAUDE_PLUGIN_DATA}` oleh `doctor` | Persisten antar update, tidak global |

## 3. Arsitektur sistem

```
Pengguna (bahasa natural atau /motionlisa:*)
        │
        ▼
L1  /motionlisa:start  ── Orchestrator & Skill Router (progressive disclosure)
        │      project.json: phase, mode, gates, assets, revisions, invalidation
        ▼
L2  Creative Intelligence  → agent script-director
        strategy · audience · hooks · frameworks · master script · AV script
        ── GATE 1 (strategy) ── GATE 2 (script)
        ▼
L3  Production Direction (skill storyboard + audio)
        design bible · storyboard · motion direction · voice & sound plan
        ── GATE 3 (AV direction)
        ▼
    production-manifest.json  (format internal MotionLisa, divalidasi JSON Schema)
        ▼
L4  Technical Execution → agent production-engineer
        Production Compiler → komposisi HyperFrames (index.html + sub-komposisi)
        /hyperframes:hyperframes · registry · media-use (TTS/SFX/BGM/captions)
        GSAP · Three.js · Lottie/Wiggle · Earshot · Real SFX · FFmpeg
        `hyperframes check/lint` → preview
        ── GATE 4 (preview) ──
        render lokal → FFprobe
        ▼
L5  Quality Assurance → agent quality-reviewer (tidak melihat proses produksi)
        script · visual · motion · audio · technical · commercial/license
        quality-report.md/.json (PASS/WARNING/FAIL) → COMPLETED hanya jika tanpa FAIL kritis
```

Lifecycle: `DRAFT → RESEARCH → STRATEGY → SCRIPT → STORYBOARD → PRODUCTION → PREVIEW → REVIEW → FINAL_RENDER → COMPLETED` (+ `BLOCKED`, `FAILED`, `REVISION_REQUIRED`). Perubahan script menandai storyboard, manifest, audio, dan render sebagai *stale*.

Routing per mode (dimuat hanya yang dibutuhkan):

| Mode | Muatan wajib | Opsional | Workflow |
|---|---|---|---|
| 01 Motion Graphics Ads | hyperframes, gsap-timeline | media-use (VO/SFX) | Audio-first bila ada VO |
| 02 Product Demo | hyperframes, gsap, registry (cursor/UI) | Real SFX (UI) | Audio-first |
| 03 Animated Explainer | hyperframes, media-use | text-to-lottie, style-sampling | Audio-first |
| 04 3D Cinematic | hyperframes, registry 3D / Three.js | Earshot | Visual-first |
| 05 Faceless UGC | hyperframes, media-use | Real SFX | Audio-first, tanpa testimoni palsu |
| 06 Character Animation | hyperframes, SVG/GSAP | Lottie | Audio-first |
| 07 Brand Motion | hyperframes, Wiggle/GSAP | Earshot (sonic logo) | Visual-first |
| 08 Data & Infographic | hyperframes, registry chart | — | Visual-first |
| 09 Hybrid | kombinasi di atas | — | Ditentukan router |

## 4. Struktur plugin yang diusulkan (native Claude Code)

```
motionlisa/
├── .claude-plugin/plugin.json      # name, version 1.0.0, author Katalisa Labs, dependencies, userConfig
├── skills/
│   ├── start/          # orchestrator, intake, router (entry utama, bahasa natural)
│   ├── doctor/         # audit env + dependency + integration status
│   ├── strategy/       # Stage 1 → creative-brief.json, creative-strategy.md
│   ├── script/         # Stage 2–3 → master-script.*, av-script.*
│   ├── storyboard/     # art direction, design bible, motion direction, Stage 4 manifest
│   ├── audio/          # voice + sound + mixing (routing ke media-use, Real SFX, Earshot)
│   ├── produce/        # Production Compiler → komposisi HyperFrames
│   ├── preview/        # draft render + Gate 4
│   ├── render/         # final render + FFprobe + deliverables
│   ├── review/         # QC 6 kategori
│   ├── revise/         # revisi terarah + invalidation
│   └── project/        # status, resume, approve/revise/reject, list
├── agents/  script-director.md · production-engineer.md · quality-reviewer.md
├── libraries/          # script-frameworks (12), hook-patterns (12), visual-styles (17),
│                       # motion-presets (15), voice-profiles (5), sound-profiles
├── modes/              # 9 mode: definisi, workflow, contoh minimal
├── integrations/       # 1 file routing per integrasi (tanpa menyalin repo pihak ketiga)
├── schemas/            # project, creative-brief, master-script, av-script, production-manifest, quality-report
├── templates/          # template komposisi + variabel Creative Factory
├── scripts/            # ml.mjs (project state, gates, invalidation, validate, ffprobe-check)
├── tests/ · examples/ · docs/
├── README.md · CHANGELOG.md · .env.example · .gitignore
```

Perintah yang tersedia: `/motionlisa:start`, `doctor`, `strategy`, `script`, `storyboard`, `audio`, `produce`, `preview`, `render`, `review`, `revise`, `project` (status/resume/approve). Semua juga bisa dipanggil lewat bahasa natural.

Secrets: `GEMINI_API_KEY` / `ELEVENLABS_API_KEY` lewat environment atau `userConfig` dengan `sensitive: true` (disimpan di keychain), tidak pernah di repo, log, atau output project.

## 5. Risiko teknis

| # | Risiko | Level | Mitigasi |
|---|---|---|---|
| R1 | Disk Mac penuh | **Kritis** | Bebaskan ≥15–20 GB, atau render di sandbox/VPS |
| R2 | macOS 12 + Chrome headless puppeteer 25 belum tentu kompatibel | Tinggi | `hyperframes doctor` + `browser ensure` saat Phase 3; fallback render di VPS Linux |
| R3 | Intel 4-core/8 GB lambat untuk batch | Sedang | Render tunggal di Mac; batch di VPS |
| R4 | Dependency plugin lintas-marketplace belum diverifikasi | Sedang | Uji di Phase 1; fallback: `doctor` memandu install |
| R5 | Tabrakan trigger dengan skill video yang sudah ada | Sedang | Deskripsi skill spesifik + keputusan lebur/berdampingan |
| R6 | Animasi tidak deterministik (CSS transition, `Date.now`, rAF) | Sedang | Hanya timeline GSAP yang di-seek; `hyperframes check` + frame sampling |
| R7 | Lisensi aset Openverse (CC BY butuh atribusi; NC tidak boleh komersial) | Sedang | Filter CC0/CC BY, license report wajib, QC komersial FAIL bila NC |
| R8 | Python 3.14 & wheel numba/lottie | Rendah–sedang | venv terisolasi, pin Python 3.12/3.13 bila perlu |
| R9 | Perubahan cepat HyperFrames (rilis harian) | Sedang | Pin versi CLI (`--cli-version`) per project |
| R10 | Telemetri HyperFrames | Rendah | Tanya pengguna; hormati `DO_NOT_TRACK` |
| R11 | Biaya TTS tak terkontrol di batch | Sedang | Estimasi karakter & biaya sebelum generate; approval wajib |

## 6. Rencana implementasi bertahap

| Phase | Isi | Output yang bisa diverifikasi | Prasyarat |
|---|---|---|---|
| 1 Core Foundation | plugin.json, `start`, `doctor`, `project`, schema project.json, gate system, script `ml.mjs` | `claude plugin validate` lulus; project bisa dibuat, di-approve, di-resume | — |
| 2 Script Intelligence | strategy, script, 12 framework, 12 hook, schema brief/script/AV/manifest | Output JSON valid terhadap schema; Gate 1–2 jalan | Phase 1 |
| 3 HyperFrames Production | install HyperFrames, compiler manifest → komposisi, motion presets GSAP, preview, render, FFprobe | **Test A**: MP4 15 dtk 9:16 tanpa VO, dirender lokal, lolos FFprobe | Izin CLI + disk/host render |
| 4 Voice & Sound | routing media-use (Gemini/ElevenLabs), Openverse, Real SFX, Earshot, mixing & ducking | Audio stems + mix tanpa clipping, loudness tervalidasi | API key (opsional) |
| 5 Extended Motion | Three.js, Lottie, Wiggle, 17 visual style, 9 mode template | **Test C**: brand motion 5–10 dtk | Install opsional |
| 6 QA & Packaging | QC otomatis, test E2E, dokumentasi 17 file, marketplace lokal | **Test B**: iklan KIT Angka Kredit 30 dtk | Riset LP Daekan |
| 7 Creative Factory | variabel template, variasi hook×body×CTA, multi aspect ratio | Manifest variasi + estimasi resource sebelum batch | Phase 3–6 |

Git: repo lokal dengan checkpoint per milestone; **tidak ada push** tanpa persetujuan.

## 7. Keputusan yang butuh persetujuan Anda

1. **Host build & render.** Pilihan: (a) develop + uji render di cloud sandbox sekarang, simpan ke repo GitHub privat, pasang di Mac setelah disk dibebaskan; (b) bebaskan disk Mac dulu; (c) VPS Hermes sebagai render node.
2. **Izin menjalankan CLI HyperFrames** (`npx hyperframes …`) dan memasang skill-nya di environment yang dipilih (project-local, bukan global).
3. **Telemetri HyperFrames**: izinkan atau matikan (`DO_NOT_TRACK=1`).
4. **Penyederhanaan scope**: pakai HyperFrames `media-use` untuk TTS/SFX/Openverse/captions (bukan adapter sendiri); 12 skill; 3 agent.
5. **Skill video yang sudah ada** (`video-ads-stickman-gelap`, `video-animasi-motion-graphic`, `motion`): dilebur menjadi preset mode di MotionLisa, atau tetap berdampingan.
6. **Integrasi opsional yang dipasang**: Earshot (Python), Wiggle (Python), Text-to-Lottie (Bun), Claude Design Skills (selektif/lewati), Emil Animate (referensi saja).
7. **Real SFX**: apakah Anda punya library SFX berlisensi? Jika tidak, default Openverse + uisfx CC0.
8. **Voice provider untuk Test B**: Gemini TTS, ElevenLabs, atau tanpa VO (API berbayar hanya dengan persetujuan).
9. **Repo remote**: buat repo GitHub privat (mis. `katalisa/motionlisa`)? Push hanya setelah Anda setuju.
