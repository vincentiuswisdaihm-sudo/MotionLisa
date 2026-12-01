# Environment Audit — MotionLisa v1.0 (Phase 0)

Tanggal audit: 2026-12-01 · Metode: perintah read-only (tidak ada instalasi, uninstall, atau perubahan global).

Ada dua environment yang relevan:

- **Mac pengguna** — tempat Claude Code lokal dipakai sehari-hari (target utama plugin).
- **Cloud sandbox** — workspace Linux sementara milik sesi ini (bisa untuk development & uji render, tidak permanen).

## 1. Mac pengguna (target utama)

| Item | Hasil | Status | Catatan |
|---|---|---|---|
| OS | macOS 12.7.6 Monterey (21H1320) | ⚠️ WARNING | OS lama; kompatibilitas Chrome headless bawaan HyperFrames harus dicek via `hyperframes doctor` |
| CPU | Intel x86_64, 4 core | ⚠️ WARNING | Render 1080×1920 bisa jalan, tapi lambat; batch render terbatas |
| RAM | 8 GB | ⚠️ WARNING | Cukup untuk 1 render; jangan paralel |
| **Storage** | **Free 67,4 MB dari 121 GB (100% penuh)** | ❌ **BLOCKED** | Tidak bisa install HyperFrames, Chrome bundled, model transkripsi, atau render MP4. Butuh minimal ±15–20 GB kosong |
| Claude Code | 2.1.296 | ✅ OK | Field `engines` di plugin.json butuh ≥2.1.323 → **jangan dipakai**. MCP check di `plugin validate` butuh ≥2.1.281 ✓ |
| Node.js / npm | v24.21.0 / 11.19.0 | ✅ OK | HyperFrames butuh ≥22.19 |
| Python | 3.14.3 | ⚠️ WARNING | Earshot/Wiggle bergantung numpy/scipy/numba/lottie; wheel untuk 3.14 perlu dicek → pakai venv terisolasi |
| Git | 2.37.1 | ✅ OK | |
| FFmpeg / FFprobe | 8.0.1 (evermeet) | ✅ OK | |
| Bun | 1.4.2 | ✅ OK | Dibutuhkan player Text-to-Lottie (opsional) |
| yt-dlp | 2026.08.19 | ✅ OK | Opsional, hanya untuk sumber yang sah |
| Google Chrome | Terpasang | ✅ AVAILABLE | HyperFrames memakai Chrome bundled (puppeteer 25) — `hyperframes browser ensure` |
| HyperFrames | Tidak terpasang (plugin, skill, maupun CLI) | NEEDS_INSTALLATION | |
| GSAP / Three.js / Lottie lokal | Tidak ada di level global | — | Akan dimuat per-project (HyperFrames memakai CDN/asset lokal per komposisi) |

### Plugin Claude Code terpasang di Mac (22)
`chrome-devtools-mcp, claude-api, claude-code-setup, claude-md-management, cli-anything, commit-commands, document-skills, example-skills, figma, frontend-design, github, marketing-skills, mcp-server-dev, nimble, notion, playground, plugin-dev, skill-creator, supabase, superpowers, telegram, vercel`

Skill personal: `base-help, council-review, find-skills, graphify, skill-creator, higgsfield-*` (4 skill Higgsfield).

Tidak ada konflik nama dengan `motionlisa`. Plugin `plugin-dev` sudah ada → bisa dipakai untuk validasi.

## 2. Cloud sandbox (sesi ini)

| Item | Hasil | Status |
|---|---|---|
| OS | Ubuntu 24.04.5 LTS, x86_64 | ✅ |
| CPU / RAM | 2 vCPU / 7,8 GB | ⚠️ cukup untuk uji render pendek |
| Storage | 30 GB free | ✅ |
| Claude Code | 2.1.333 | ✅ |
| Node / npm / Bun / pnpm | 22.23.5 / 10.9.9 / 1.4.4 / 10.28.0 | ✅ |
| Python | 3.13.18 | ✅ |
| FFmpeg / FFprobe | 6.1.1 | ✅ |
| Browser | Google Chrome for Testing 158 | ✅ |
| Jaringan | GitHub + registry npm/pip (allowlist) | ✅ |
| HyperFrames CLI | 0.10.4 via npx — `doctor` lulus (Chrome, FFmpeg, disk, memori) setelah izin Anda | ✅ VERIFIED (2026-12-01) |
| Persistensi | File hilang saat sesi berakhir | ⚠️ hanya untuk dev/test, bukan penyimpanan project |

## 3. Kapabilitas yang sudah ada di akun Claude pengguna (claude.ai)

Relevan untuk aturan "jangan membangun ulang kapabilitas yang sudah ada":

| Skill/plugin | Isi | Dampak ke MotionLisa |
|---|---|---|
| `video-ads-stickman-gelap` | LP Daekan → naskah → VO ElevenLabs → Whisper → HTML+GSAP → **render HyperFrames** | Tumpang tindih besar dengan Mode 01/05 |
| `video-animasi-motion-graphic` | LP Daekan → teks kinetik + UI produk + VO + subtitle karaoke | Tumpang tindih dengan Mode 01/02 |
| `motion` | Brief → VO (Gemini/ElevenLabs) → GSAP scenes → review viewer → MP4 | Tumpang tindih umum |
| `motion-video-director`, `studio-video` | Produksi video umum | Tumpang tindih umum |
| `flowlisa` | Google Flow / Gemini Omni (generative video) | **Dikecualikan** sesuai prinsip MotionLisa |
| `remotion` | Remotion | **Dikecualikan** sesuai prinsip MotionLisa |
| `ads-creative-strategist`, `ads-copy-hook-library`, `ads-production-kit` | Angle, hook, 21 framework copy | Bisa jadi sumber Script Intelligence (hindari duplikasi) |
| ElevenLabs MCP (connector) | Speech, voice design, transcribe — memakai kredit | Opsional, berbayar |

## 4. Kesimpulan audit

1. **Mac tidak bisa dipakai untuk build/render sampai storage dibebaskan** (blocker #1).
2. Cloud sandbox dipakai untuk development dan uji render (disetujui); Test A & C dirender di sana. Folder sandbox tidak permanen — kode disimpan di GitHub.
3. Spesifikasi Mac (Intel, 8 GB, macOS 12) cukup untuk render tunggal, tidak cocok untuk batch Creative Factory besar → pertimbangkan VPS Hermes sebagai render node.
