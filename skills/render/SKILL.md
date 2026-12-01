---
name: render
description: MotionLisa final local render with HyperFrames, FFprobe verification, deliverables (MP4, SRT, thumbnail, audio stems, reports) and the Creative Factory batch of hook × body × CTA × aspect-ratio variations. Use for /motionlisa:render or MotionLisa batch/variation rendering.
---

# Final Render & Creative Factory

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.

## Final render

`ml render <id>` refuses (exit 3) unless every gate is approved or skipped and the composition is current. It renders
`exports/final-video.mp4` (delivery quality), verifies it with FFprobe (resolution, fps, duration ±0.1 s, codec,
audio), writes `exports/thumbnail.png`, `exports/subtitles.srt` (when captions), `exports/audio-stems/`,
`reports/render-metadata.json`, runs QC (`reports/quality-report.md`) and sets the phase to COMPLETED only when there
is no critical FAIL; otherwise REVISION_REQUIRED.

Report to the user: file, resolution/fps/duration/size, render time, QC summary, and any WARNING worth acting on.
Deliverables live in the project folder (see the layout in `${CLAUDE_PLUGIN_ROOT}/docs/USER-GUIDE.md`).

## Creative Factory (one approved composition → many variations)

1. The manifest uses `{{variable}}` placeholders and `variables[]`; Gate 4 approved for the base.
2. Write `variations.json` (schema `variations`):
   `{"dimensions": {"hook": [{"id":"h1","values":{"hook":"..."}}], "body": [...], "cta": [...]}, "formats": ["9:16","1:1","4:5","16:9"], "maxOutputs": 48}`.
3. For other aspect ratios, give text layers `boxByFormat` (e.g. `"1:1": [8, 10, 84, 30]`) — never just crop.
4. `ml factory <id> --matrix variations.json` → `variants/<id>/production-manifest.json` + `variation-manifest.json`
   with outputs count, estimated render minutes, storage and API usage.
5. Show the estimate and ask. Paid TTS per variant needs `ml approve-cost` first.
6. After an explicit yes: `ml render-variants <id> --approved [--only id1,id2]` → `exports/variants/*.mp4`,
   `reports/variants-render.json`. Spot-check a few with `ml verify`.
