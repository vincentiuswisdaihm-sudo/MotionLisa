---
name: review
description: MotionLisa quality control — automated checks plus an independent reviewer pass over script, visual, motion, audio, technical and commercial/licensing quality, written to quality-report.md/json with PASS/WARNING/FAIL. Use for /motionlisa:review or before delivering a MotionLisa video.
---

# Quality Control

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.

1. Automated: `ml qc <id>` (uses the final video, else the preview). It covers unsupported claims, CTA, hook,
   duration estimate, safe areas, platform UI zones, first frame, contrast, readability, reading time, missing
   assets, licences/attribution, testimonials, HyperFrames check sections, FFprobe output checks, blank and frozen
   frames, loudness and clipping.
2. Independent review: launch the `quality-reviewer` agent with the project id. It did not produce the work; it
   reviews frames (contact sheet + `ffmpeg` stills), scripts and claims against sources, and writes
   `reports/review-findings.json` (`{"checks":[{"category","id","status","critical","detail"}]}`).
3. `ml qc <id>` again to merge reviewer findings into `reports/quality-report.{md,json}`.
4. Summarise in Indonesian: counts, every FAIL with its fix, the WARNINGs worth acting on.

A project is never COMPLETED with a critical FAIL. Commercial checks that are critical: non-commercial licence,
unverified product claim, fabricated testimonial, cloned voice without consent, unauthorised copyrighted asset.
