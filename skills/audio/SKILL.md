---
name: audio
description: MotionLisa voice-over and sound design — Gemini TTS or ElevenLabs voice (paid, approval required), voice profiles, Openverse music/SFX, Real SFX recorded cues, Earshot synthesized SFX and sonic branding, mixing, ducking and loudness. Use for /motionlisa:voice, /motionlisa:sound or /motionlisa:audio in a MotionLisa project.
---

# Voice & Sound Intelligence

`ml <command>` = `MOTIONLISA_DATA="${CLAUDE_PLUGIN_DATA}" node "${CLAUDE_PLUGIN_ROOT}/scripts/ml.mjs" <command>`.
HyperFrames' `media-use` skill does the actual TTS, Openverse retrieval, transcription and placement:
read `${CLAUDE_PLUGIN_DATA}/skills/hyperframes/skills/media-use/SKILL.md` and its `audio/references/tts.md`
(after `ml setup hyperframes-skills`). Do not re-implement those providers.

## Voice-over (audio-first)

1. Script must be Gate-2 approved. Pick a provider (`gemini` | `elevenlabs` | `recording` | `none`) and a profile from
   `${CLAUDE_PLUGIN_ROOT}/libraries/voice-profiles.json` (LISA-01, LISA-02, NARRATOR-01, PRESENTER-01, ENERGETIC-01).
   Profiles are direction, not voice ids: map them to a real voice at configuration time (ElevenLabs voice ids only
   from the user's account list; Gemini voice names from the Gemini docs) and store the mapping in
   `audio/audio-plan.json`.
2. **Cost gate.** Count characters of all VO lines, state provider, model and estimated cost/credits, and ask.
   Only after an explicit yes: `ml approve-cost <id> --provider gemini --estimate "<chars> chars, <model>"`.
   Never switch to another paid provider without asking again. Keys come from the environment only.
3. Generate one file per line with HyperFrames media-use (`provider: "gemini"` or `"elevenlabs"`); cache: reuse files
   whose text hash has not changed. If the API is unavailable, offer: existing audio, no voice-over, or configure.
4. Measure real durations (`ffprobe`), get word timings with `npx --yes hyperframes@0.10.4 transcribe <file> --json`
   (local), and rescale scene timings in the manifest to the real VO. Write captions cues from the word timings.
5. `audio/audio-plan.json`: provider, model, voice mapping, per-line file, text hash, duration, word timings.
   `ml record <id> audioPlan`.

## Sound design

Routing priority: (1) user's verified local library → (2) Openverse recorded audio (via media-use, CC0/CC BY only,
keep source/creator/license/attribution) → (3) Real SFX recorded workflow
(`${CLAUDE_PLUGIN_DATA}/tools/clipwing/skills/real-sfx/SKILL.md`; without a personal library only its CC0 UI
cues) → (4) Earshot synthesized SFX for risers, whooshes, impacts, chimes, sonic logos
(`${CLAUDE_PLUGIN_DATA}/venvs/earshot/bin/earshot make "<description>" -o assets/sfx/<id>.wav`, skill at
`${CLAUDE_PLUGIN_DATA}/tools/earshot/skills/earshot/SKILL.md`) → (5) ask the user for the asset.

Keep generated SFX (role `sfx-generated`) separate from recorded SFX (role `sfx`); never push synthesized sound into the
Real SFX workflow (it forbids synthesis). Every audio file goes into manifest `assets[]` with license and source
(Earshot output: license "generated (earshot MIT)", commercialUse "yes", generated true).

## Mix (in the manifest `audio[]`)

Roles and lanes: voice, music, sfx, sfx-generated, ambience. Defaults: voice 1.0; music 0.35 alone, 0.2–0.25 under
voice; fades 0.3–1.0 s. Ducking: lower music `volume` and split music into segments around VO, or use HyperFrames
`data-automation` envelopes (media-use docs). Target −14 LUFS integrated, true peak ≤ −1 dBFS; `ml qc` measures both
from the render. You cannot hear: describe what you checked by numbers and ask the user to listen.
