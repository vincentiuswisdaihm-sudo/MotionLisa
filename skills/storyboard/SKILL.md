---
name: storyboard
description: MotionLisa art direction, design bible, storyboard, motion direction and the machine-readable production manifest (Stage 4), presented for Gate 3. Use for /motionlisa:storyboard or /motionlisa:motion, or when a MotionLisa project needs visual style, motion presets or a production-manifest.json.
---

# Art, Motion & Production Manifest (Gate 3)

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.
Requires Gate 2 approved and `avScript` recorded.

## 1. Design bible — `storyboard/design-bible.md`

Pick a style: `ml styles` (17 styles, data in `${CLAUDE_PLUGIN_ROOT}/libraries/visual-styles/styles.json`,
guidance in `${CLAUDE_PLUGIN_ROOT}/libraries/visual-styles/README.md`). Brand colours/logo from the user override the
palette. Write every adjective as a number (HyperFrames spec rule): ground/ink/accent hex and where the accent may
appear, display + body font with px sizes, radius, grid and margins, motion eases by role, transition language,
audio direction, and a BANNED list (HyperFrames defaults: dark void with floating small text, glow, purple
gradients, glass cards unless the brand uses them, everything centred, everything fading up at once, logo docked in
a corner, three cards in a row).

## 2. Storyboard — `storyboard/storyboard.md`

One row per scene: time range, the one hero move, what the viewer reads (and for how long), layout sketch in words,
motion preset(s), transition, SFX cue, asset. Use real product screenshots/mockups when they exist (never invent UI or
features). Show it as a table; for visual review the user can also see the Gate 4 preview.

## 3. Production manifest — `scripts/production-manifest.json`

MotionLisa's own format (schema `production-manifest`), compiled to HyperFrames by `ml compile`. Read
`${CLAUDE_PLUGIN_ROOT}/libraries/motion-presets.md` for layer types, presets and parameters, and copy the shape of
`${CLAUDE_PLUGIN_ROOT}/examples/test-a-kinetic/production-manifest.json`.

Layout rules for 9:16 (checked by `ml compile` and `hyperframes check`):
- Boxes are `[x, y, w, h]` in % of the frame. Text inside y 15–65 %; x 11.5–82 % above y 44 %, x 11.5–72 % below
  (TikTok/Reels/Shorts UI). Decorative shapes/images may use the rest.
- Text ≥ 28 px (2.6 % of 1080); on screen ≥ 0.5 s + 0.3 s per word; the closing line ≥ 2 s.
- Frame 0 shows the hook (use `smooth-zoom` or `none` on the first title, not an entry preset).
- One hero move per scene; something new every 2–4 s; contrast ≥ 3:1 large / 4.5:1 body.
- Every asset in `assets[]` with source, license, commercialUse.
- Audio-first: scene starts/durations come from the measured VO timings (`audio/audio-plan.json`).

`ml validate production-manifest scripts/production-manifest.json`, then `ml compile <id> --draft` to see lint
warnings before the gate. Fix every warning you can.

## 4. Gate 3

`ml record <id> designBible`, `ml record <id> storyboard`, `ml gate <id> 3 request`. Present style, storyboard table,
motion direction, voice profile and sound direction. On yes: `ml gate <id> 3 approve`.

## Motion direction principles

Timing and easing by role (enter `expo.out`/`power3.out`, move `power2.inOut`, exit `power2.in`), anticipation and
follow-through on hero moves, stagger 0.06–0.12 s for words/items, parallax via a slower background layer,
camera push only on the scene stage (`camera` field). Never animate text while it is being read. For deeper GSAP
technique read `${CLAUDE_PLUGIN_DATA}/skills/gsap/skills/gsap-timeline/SKILL.md`; for motion vocabulary
`${CLAUDE_PLUGIN_DATA}/skills/emil/skills/animation-vocabulary/SKILL.md` (UI-oriented: take the principles, not
interaction code). All motion must be a pure function of timeline time.
