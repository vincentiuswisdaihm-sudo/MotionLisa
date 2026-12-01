---
name: produce
description: MotionLisa Production Compiler — turn the approved production-manifest.json into an editable HyperFrames composition, validate it with hyperframes check, and hand-build custom scenes (Three.js, Lottie, registry blocks) when a preset is not enough. Use for /motionlisa:produce in a MotionLisa project.
---

# Production (manifest → HyperFrames)

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.
Requires Gate 3 approved (or skipped). For a long compile → check → fix loop, delegate to the `production-engineer`
agent with the project id.

1. `ml compile <id>` → `composition/` (index.html + one sub-composition per scene + optional captions; GSAP pinned
   3.15.0, vendored locally when `ml setup gsap` ran). Read and act on every warning.
2. `ml check <id>` → runs `hyperframes check --json` (lint, runtime, layout, platform safe areas, contrast, craft,
   audio). Fix every error; weigh every warning. Report: `reports/hyperframes-check.json`.
3. Fix in the manifest first and recompile. Edit the generated HTML only for things the manifest cannot express, then
   `ml record <id> composition` so later steps see the change (a recompile overwrites manual edits — note them in
   `storyboard/design-bible.md`).

## Custom scenes (beyond presets)

Follow the HyperFrames contract exactly — read `${CLAUDE_PLUGIN_DATA}/skills/hyperframes/skills/hyperframes/SKILL.md`
and `references/format.md`, `references/runtimes.md` before writing one:
- every timed element `class="clip"` + `data-start` + `data-duration`; one paused timeline per composition,
  registered last on `window.__timelines["<id>"]`; host id = scene root `data-composition-id` = timeline key;
- `fromTo` only; no `Date.now()`, unseeded `Math.random()`, timers, network fetches or `repeat: -1`;
- Three.js/canvas: draw from `e.detail.time` in an `hf-seek` listener; Lottie: `autoplay:false`, push to
  `window.__hfLottie`; assets via `assets/...` paths.
- Search the HyperFrames registry before hand-building a named effect (~450 blocks):
  `${CLAUDE_PLUGIN_DATA}/skills/hyperframes/skills/hyperframes-registry/SKILL.md`; add with
  `npx --yes hyperframes@0.10.4 add <block>` inside `composition/`.
- 3D: `${CLAUDE_PLUGIN_DATA}/skills/claudedesign/plugins/bundles/core-3d-animation/skills/threejs-webgl/SKILL.md`.
- Lottie authoring: `${CLAUDE_PLUGIN_DATA}/tools/lottie/skills/text-to-lottie/SKILL.md`; logo → Lottie/MP4:
  `${CLAUDE_PLUGIN_DATA}/tools/wiggle/SKILL.md` (Python in `${CLAUDE_PLUGIN_DATA}/venvs/wiggle`).
  Use the resulting MP4/WebM as a `video` layer, or the JSON via a dotLottie custom scene.

Never use HyperFrames `cloud render`, `lambda` or HeyGen paid generation without explicit approval.
