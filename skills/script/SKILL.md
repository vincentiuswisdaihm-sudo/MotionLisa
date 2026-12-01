---
name: script
description: MotionLisa Stage 2 master script and Stage 3 audiovisual script — hook, story, value, proof, CTA, VO and on-screen copy, then scene-by-scene direction (Gate 2). Use for /motionlisa:script, script-to-video, creative-testing variations, or analysing a reference video for a MotionLisa project.
---

# Stage 2–3 — Script Intelligence

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.
Requires Gate 1 approved (or skipped in Autonomous mode): check `ml status <id>`.

## Stage 2 — Master script → Gate 2

Write from the approved angle, hook and framework (`${CLAUDE_PLUGIN_ROOT}/libraries/script-frameworks.md`).
Beats in order with roles: hook, opening, problem, tension, value, story, demo, benefits, evidence, objection, cta,
outro (use what the framework needs). Each beat: VO line (when there is voice-over) and on-screen copy.

Timing: Indonesian VO ≈ 2.3 words/s (energetic ads ≈ 2.6). `estimatedDuration` = words ÷ rate + 0.3 s per beat.
Stay within ±10 % of the target. On-screen copy ≤ 7 words per card.

Files: `scripts/master-script.md` (readable table) and `scripts/master-script.json` (schema `master-script`) with
`claims[]`: every product claim with `status` verified (+ source) / assumption / removed. Assumptions may not ship —
rewrite them as non-claims or remove them before Gate 2.
Then `ml record <id> masterScript`, `ml phase <id> SCRIPT`, `ml gate <id> 2 request`.
Present VO + on-screen copy + claims + CTA. On yes: `ml gate <id> 2 approve`.

## Stage 3 — Audiovisual script (reviewed at Gate 3)

Scene by scene: id (kebab-case, e.g. `s01-hook`), objective, duration, VO, on-screen text, visual description,
composition, animation direction, camera, transition, music, SFX, assets, mini-hook / pattern interrupt.
Something new every 2–4 s. The hook lands in the first 0.5 s and key text is visible on frame 0 (feed thumbnail).
Files: `scripts/av-script.md` + `scripts/av-script.json` (schema `av-script`), then `ml record <id> avScript`.
`/motionlisa:storyboard` requests Gate 3 together with the storyboard.

## Script modes

- **Script to Video**: the user's script is locked. Never change words without asking; only split into beats/scenes.
- **Reference**: analyse only a lawfully accessible reference (structure, hook, pacing, rhythm, motion language,
  sound). Reuse patterns, never script text, identity, logos or assets. HyperFrames' reverse-any-video skill
  (`${CLAUDE_PLUGIN_DATA}/skills/hyperframes/skills/reverse-any-video/SKILL.md`, after `ml setup hyperframes-skills`)
  helps break a video down.
- **Creative Testing**: write N hooks × M bodies × K CTAs as variables (`{{hook}}`, `{{body}}`, `{{cta}}`) so one
  approved composition renders many variations (Creative Factory in `/motionlisa:render`). Every combination must
  still read as one coherent story.
