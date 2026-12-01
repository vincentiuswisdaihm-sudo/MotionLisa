# Workflow MotionLisa

## Lifecycle

`DRAFT → RESEARCH → STRATEGY → SCRIPT → STORYBOARD → PRODUCTION → PREVIEW → REVIEW → FINAL_RENDER → COMPLETED`
(+ `BLOCKED`, `FAILED`, `REVISION_REQUIRED`). COMPLETED hanya diset otomatis oleh `ml render` bila QC tanpa FAIL kritis.

## Audio-first (narasi sebagai fondasi)

Brief → Strategy (G1) → Master Script (G2) → Voice-over → Audio alignment (transcribe lokal) → AV Script →
Storyboard (G3) → Komposisi HyperFrames → Sound design → Preview (G4) → Final render.
Durasi VO **aktual** menentukan timing scene.

## Visual-first (brand motion, kinetic type, reveal tanpa narasi)

Brief → Strategy → Visual concept → Storyboard (G3) → Motion composition → Music/beat sync → Sound design →
Preview (G4) → Final render.

## Artefak & invalidasi

| Artefak | Bergantung pada | Gate |
|---|---|---|
| brief, strategy | — | G1 |
| masterScript | strategy | G2 |
| avScript, designBible, storyboard | masterScript / avScript | G3 |
| audioPlan | masterScript | biaya API |
| manifest | avScript, designBible, audioPlan | — |
| composition | manifest | — |
| preview, final | composition | G4 |

Setiap `ml record` menyimpan hash file. Bila file berubah, semua artefak hilir menjadi **stale** dan gate yang
mencakup file itu menjadi **invalidated** — harus disetujui ulang. `ml status <id>` menunjukkan langkah berikutnya.

## Perintah CLI (dipanggil oleh skill)

`init, list, status, set, phase, path, error, record, validate, gate, approve-cost, compile, check, preview, render,
verify, qc, factory, render-variants, doctor, setup, integrations, styles, presets` — `node scripts/ml.mjs help`.
