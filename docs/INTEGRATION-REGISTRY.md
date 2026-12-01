# Integration Registry

Sumber kebenaran: `config/integrations.json`. Semua integrasi pihak ketiga diambil pada commit terkunci ke data dir
MotionLisa (`MOTIONLISA_DATA` / `${CLAUDE_PLUGIN_DATA}`), tidak pernah global. `ml setup <id>` · `ml integrations`.

| Id | Jenis | Versi/commit | Lisensi | Peran | Dipakai lewat |
|---|---|---|---|---|---|
| hyperframes-cli | npm CLI | 0.10.4 | Apache-2.0 | Satu-satunya engine render | `npx --yes hyperframes@0.10.4` |
| hyperframes-skills | skills | 9292cfb | Apache-2.0 | Kontrak komposisi, media-use, registry, style-sampling, reverse-any-video | dibaca on-demand oleh skill |
| gsap | vendor | 3.15.0 | GSAP standard license (gratis termasuk komersial) | Runtime animasi (lokal, fallback CDN) | compiler |
| gsap-skills | skills | aed9cfd | MIT | Referensi timeline/core | storyboard/produce |
| animate (Emil Kowalski) | skills | cdc447a | MIT | Prinsip motion (UI-oriented) | storyboard |
| claude-design-skills | skills | 1da73fe | MIT | threejs-webgl, lottie-animations, modern-web-design | produce (Mode 04/06) |
| text-to-lottie | tool | 3c72912 | MIT | Authoring Lottie + player Skottie | produce |
| wiggle | tool + venv | 134544b | Apache-2.0 | Logo → Lottie → GIF (→ WebM via FFmpeg) | Mode 07 |
| real-sfx | tool | edbefcb | Scripts MIT; uisfx kode MIT + suara CC0 | SFX rekaman asli (perlu library pribadi) | audio |
| earshot | Python venv | 7a7f7c5 | MIT | SFX sintetis, sonic logo | audio |
| gemini-tts | API berbayar | — | ToS Google | Voice-over | HyperFrames media-use |
| elevenlabs | API berbayar | — | ToS ElevenLabs | Voice-over | HyperFrames media-use |
| openverse | API gratis | — | per aset | Musik/SFX berlisensi | HyperFrames media-use |
| ffmpeg/ffprobe | binary | sistem | LGPL/GPL | Verifikasi, loudness, thumbnail, stems | `scripts/lib/media.mjs` |
| yt-dlp | binary | sistem | Unlicense | Referensi sah (opsional) | Reference mode |

Dikecualikan: Google Flow, Veo, Sora, Kling, generative video API apa pun, Remotion, HyperFrames cloud/lambda tanpa izin.
