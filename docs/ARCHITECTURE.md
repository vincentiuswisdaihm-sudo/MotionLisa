# Arsitektur MotionLisa

```
L1 Orchestrator        skills/start (intake, routing per mode, progressive disclosure, recovery)
L2 Creative Intel      skills/strategy, skills/script, agent script-director, libraries/{script-frameworks,hook-patterns}
L3 Production Dir.     skills/storyboard (art, motion), skills/audio (voice, sound), libraries/{visual-styles,motion-presets,voice-profiles,sound-profiles}
L4 Technical Exec.     scripts/ml.mjs + scripts/lib/{compiler,presets,media,integrations,factory} → HyperFrames CLI 0.10.4
                       agent production-engineer · integrasi pihak ketiga di data dir
L5 Quality Assurance   scripts/lib/qc.mjs + hyperframes check + agent quality-reviewer (independen)
State                  scripts/lib/state.mjs → motionlisa/projects/<id>/project.json (bukan di cache plugin)
```

## Keputusan desain (dan alasannya)

| Keputusan | Alasan |
|---|---|
| Tidak membuat adapter Gemini/ElevenLabs/Openverse sendiri | Sudah ada & teruji di HyperFrames `media-use` |
| HyperFrames bukan `dependencies` plugin | Dependency lintas-marketplace tanpa allowlist membuat plugin gagal dimuat; CLI dipanggil langsung dengan versi terkunci |
| Tanpa hooks, MCP server, folder `bin/` | Tidak dibutuhkan; `bin/` membuat plugin tak bisa dipasang di claude.ai |
| Tanpa field `engines` | Claude Code 2.1.296 di Mac akan menolak manifest |
| 12 skill, 3 agent | Hemat konteks; agent hanya untuk isolasi kerja berat (riset, loop produksi, QC independen) |
| Manifest internal + compiler | Format MotionLisa (`schemas/production-manifest.schema.json`) diterjemahkan ke kontrak HyperFrames resmi |
| Validator JSON Schema tanpa dependency | Plugin jalan tanpa `npm install`; mendukung subset draft 2020-12 (type, enum, const, required, properties, additionalProperties, items, min/max, pattern, $ref lokal, oneOf/anyOf/allOf) |
| Integrasi pihak ketiga di-pin per commit ke data dir | Tidak mengubah environment global; reproducible |

## Production Compiler

Manifest (scene → layer → motion preset) → `composition/index.html` (root `main`, host per scene, audio dengan
lane otomatis, caption host) + `compositions/<scene>.html` (`<template>`, `#root`, satu timeline GSAP paused per
scene, `window.__timelines`). Aturan kontrak: `.clip` + `data-start/duration`, `fromTo` saja,
`immediateRender:false` untuk tween berulang di target yang sama, tanpa timer/`Date.now`/random, transformasi hanya
di elemen anak `-in`. Lint compiler: title-safe 80 %, zona UI TikTok/Reels/Shorts (dari `core/src/safeAreas.ts`
HyperFrames), ukuran teks ≥ 2,6 % sisi pendek, waktu baca 0,5 s + 0,3 s/kata, frame 0, kontras WCAG, lisensi audio.

## Determinisme

Semua animasi fungsi dari waktu timeline; HyperFrames men-seek per frame. Angka counter memakai `onUpdate` tween,
chart memakai tween, kursor memakai titik path berwaktu.
