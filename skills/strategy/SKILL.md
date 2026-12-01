---
name: strategy
description: MotionLisa Stage 1 creative strategy — research the product or topic, audience, awareness level, pain points, USP, objections and platform, then propose angles and hooks for approval (Gate 1). Use for /motionlisa:strategy or when a MotionLisa project needs its creative brief.
---

# Stage 1 — Creative Strategy (Gate 1)

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`. Project folder: `ml path <id>`.

## Research (facts before ideas)

- Product URL → read it (WebFetch; for a Daekan landing page the user owns, the Daekan connector's
  `get_landing_page` / `get_product` when available). Record every claim you will use with its source.
  Anything you could not verify is an **assumption**, never a fact.
- Audience: who, awareness level (unaware → most-aware), pains, desired outcome, objections.
- Competitive evidence (Meta Ads Library, social listening) only when the user wants it.
- Heavy research across several sources → delegate to the `script-director` agent with the project id.

## Output

1. `brief/creative-brief.json` — schema `creative-brief` (`ml validate creative-brief <file>`):
   `facts.verified[]` (claim + source), `facts.assumptions[]`, `facts.suggestions[]`, and `angles[]`:
   3 angles in Collaborative mode, each with hook, hook pattern, framework and 1–5 scores
   (clarity, relevance, curiosity, specificity, credibility, visualPotential, audienceFit).
2. `strategy/creative-strategy.md` — Indonesian, about one page: objective, audience & awareness, positioning,
   desired emotion, 3 angles with hooks and recommended framework, claims we must not make.
3. `ml record <id> brief`, `ml record <id> strategy`, `ml phase <id> STRATEGY`, `ml gate <id> 1 request`.

Pick frameworks with `${CLAUDE_PLUGIN_ROOT}/libraries/script-frameworks.md` (selection table first) and hooks with
`${CLAUDE_PLUGIN_ROOT}/libraries/hook-patterns.md`. Read only the sections you need.

## Gate 1

Present objective, audience, the 3 angles + hooks (table with scores), the recommended framework, and verified facts
vs assumptions. Ask the user to choose. On approval write the chosen `angle`, `hook`, `framework` into
creative-brief.json, `ml record <id> brief`, then `ml gate <id> 1 approve --note "<angle chosen>"`
(the gate stores the file hash, so record first). Revisions: `ml gate <id> 1 revise --note "..."`.

No clickbait the video does not pay off. No claim beyond verified facts.
