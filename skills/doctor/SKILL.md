---
name: doctor
description: Audit the MotionLisa environment and integrations (Node, FFmpeg, Chrome, HyperFrames CLI, GSAP, Earshot, Wiggle, Text-to-Lottie, Real SFX, voice API keys). Use for /motionlisa:doctor, before a first MotionLisa render, or when a MotionLisa render or setup fails.
---

# MotionLisa Doctor

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`, run in the user's working folder.

1. `ml doctor --deep` (deep also runs `hyperframes doctor` for Chrome). Show the table in Indonesian.
2. Status meanings: VERIFIED (tested now) · INSTALLED · AVAILABLE · NEEDS_INSTALLATION · NEEDS_CONFIGURATION ·
   INCOMPATIBLE · OPTIONAL · BLOCKED. Never upgrade a status by assumption.
3. Fix with consent:
   - Required pieces missing (node ≥22.19, ffmpeg/ffprobe, hyperframes-cli, Chrome): explain the fix; system
     package installs (brew/apt) need the user's yes. Chrome for HyperFrames: `npx --yes hyperframes@0.10.4 browser ensure`.
   - Optional integrations install only into the MotionLisa data dir (`${CLAUDE_PLUGIN_DATA}`), never globally:
     `ml setup <id>` or `ml setup all-optional`. List ids with `ml integrations`.
   - Voice keys: tell the user to export `GEMINI_API_KEY` / `ELEVENLABS_API_KEY` in their shell profile.
     Never ask them to paste a key into chat; never print, log or write a key to any file.
4. Low disk (<15 GB free) or a very old OS: say so plainly; rendering may fail.
5. Optionally save the report: `ml doctor --deep --json --write motionlisa/doctor-report.json`.

HyperFrames sends anonymous usage telemetry by default; the user can turn it off with
`npx --yes hyperframes@0.10.4 telemetry disable`. Mention it once.
