---
name: preview
description: Render a MotionLisa draft preview MP4 and contact sheet locally and ask for Gate 4 approval (motion, audio sync, captions, brand consistency). Use for /motionlisa:preview in a MotionLisa project.
---

# Preview (Gate 4)

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.

1. `ml check <id>` must have 0 errors.
2. `ml preview <id>` → `previews/preview.mp4` (draft quality) + `previews/contact-sheet.png`; sets Gate 4 to
   awaiting-approval.
3. Look at the contact sheet yourself (Read the PNG). Check: hook visible on frame 0, nothing blank or clipped,
   text readable, one hero move per scene, CTA held ≥ 2 s. Fix and re-preview before showing the user if anything is
   clearly broken.
4. Deliver the preview MP4 and contact sheet to the user (send the files; on Claude Code desktop give the paths).
   Ask for Gate 4: motion, audio sync, captions, brand consistency, required revisions. In a Claude Code terminal,
   the user can also edit live with `npx --yes hyperframes@0.10.4 preview` inside `composition/`.
5. On approval: `ml gate <id> 4 approve --note "..."`. On revisions: `ml gate <id> 4 revise --note "<list>"` and go
   to `/motionlisa:revise`.

Never run the final render before Gate 4 is approved in Collaborative mode.
