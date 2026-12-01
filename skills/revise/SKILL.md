---
name: revise
description: Targeted revision of a MotionLisa project — change only what the user asked (a line, a scene, a colour, timing, voice, CTA), invalidate exactly the downstream artifacts and gates that depend on it, and re-run only those steps. Use for /motionlisa:revise or any change request on an existing MotionLisa video.
---

# Revise without rebuilding

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.

1. `ml status <id>`; restate the requested change in one line and which artifact it lives in:

| Change | Edit | Then |
|---|---|---|
| Angle / hook / audience | brief, strategy | Gate 1 again → script onward |
| VO or on-screen copy, claim, CTA | master-script.json (+ av-script, manifest text) | Gate 2 again; regenerate only the changed VO lines (paid approval still applies) |
| Scene order, visuals, style, motion | av-script / design-bible / manifest | Gate 3 again |
| Timing, colour, size, a single layer | production-manifest.json only | compile → check → preview → Gate 4 |
| Music / SFX level | manifest `audio[]` | compile → preview → Gate 4 |

2. Make the smallest edit, then `ml record <id> <artifact>` for each changed file. The CLI marks downstream artifacts
   stale and invalidates any gate whose approved files changed; `ml status <id>` shows what must be redone.
3. Re-run only the stale steps. Keep everything else byte-identical.
4. Log the change in the gate note (`ml gate <id> <n> request --note "rev: ..."`) so the revision history stays in
   `project.json`.
