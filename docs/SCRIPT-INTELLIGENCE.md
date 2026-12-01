# Script Intelligence Engine

Empat tahap — tidak pernah langsung dari prompt ke video.

| Tahap | Output | Schema | Gate |
|---|---|---|---|
| 1 Creative Strategy | `brief/creative-brief.json`, `strategy/creative-strategy.md` | creative-brief | G1 |
| 2 Master Script | `scripts/master-script.{md,json}` | master-script | G2 |
| 3 Audiovisual Script | `scripts/av-script.{md,json}` | av-script | G3 |
| 4 Technical Production Script | `scripts/production-manifest.json` | production-manifest | (dikompilasi) |

## Fakta vs asumsi

`facts.verified[]` (klaim + sumber) · `facts.assumptions[]` · `facts.suggestions[]`. Di master script setiap klaim
punya status `verified` / `assumption` / `removed`. QC memberi **FAIL kritis** bila ada klaim berstatus asumsi.

## Framework (12)

AIDA · PAS · BAB · HPSC · Hook–Value–CTA · Story Arc · Product Reveal · Show–Don't–Tell · Open Loop · Myth Busting ·
Feature–Benefit–Outcome · Problem–Mechanism–Proof. Tabel pemilihan berdasarkan objective, audiens, awareness,
durasi, platform, kompleksitas produk, bukti, dan aset: `libraries/script-frameworks.md`.

## Hook (12 pola) & penilaian

Curiosity gap · Contrarian · Problem recognition · Unexpected fact · Visual surprise · Direct question ·
Outcome-first · Before & after · Myth busting · Demonstration-first · Open loop · Relatable frustration.
Dinilai 1–5 pada 7 kriteria (maks 35); ≥ 26 layak uji, < 20 dibuang, credibility ≤ 2 dibuang:
`libraries/hook-patterns.md`.

## Retention Director

Hook dalam 0,5–1,5 dtk · sesuatu yang baru tiap 2–4 dtk · pattern interrupt di 30–40 % · mini-hook sebelum drop-off ·
payoff sebelum CTA · CTA ditahan ≥ 2 dtk · tanpa clickbait.

## Lima mode penulisan

Autonomous · Collaborative (default) · Reference · Script to Video · Creative Testing — lihat `skills/script/SKILL.md`.
