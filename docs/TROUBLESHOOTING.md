# Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| `Gate 3 … Minta approval dulu` saat compile | Gate belum disetujui | Setujui di percakapan, atau `ml compile <id> --draft` untuk eksplorasi |
| `Final render diblokir` | Gate belum disetujui / artefak stale | `ml status <id>` → ikuti "Berikutnya" |
| `hyperframes check` error `content_overlap` | Teks membungkus ke baris baru dan menabrak layer lain | Kecilkan `size`, lebarkan `box`, atau pisahkan box |
| `outside_safe_zone` | Teks di zona UI TikTok/Reels/Shorts | Teks di y 15–65 %, x 11,5–82 % (atas) / 11,5–72 % (bawah y 44 %) |
| `contrast_aa_failure` | Warna aksen/teks kurang kontras | Pakai palette style (sudah diaudit) atau teks ink di atas aksen |
| `first_frame_empty` | Semua layer animasi masuk dari 0 | Beri judul preset `none`/`smooth-zoom` di frame 0 |
| `duplicate_audio_track` | Audio tanpa durasi | Compiler kini mengisi durasi dari file; pastikan file ada di `assets/` |
| Render: Chrome tidak ditemukan | Chrome HyperFrames belum dipasang | `npx --yes hyperframes@0.10.4 browser ensure` |
| Render lambat | CPU/RAM kecil | `--quality draft` untuk preview; tutup aplikasi lain; batch di mesin lain |
| Wiggle: `cannot import name 'export_mp4'` | lottie-python 0.7.2 memindahkan exporter | Render ke GIF dengan Wiggle, lalu `ffmpeg -i x.gif -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 x.webm` |
| Real SFX "NEEDS_CONFIGURATION" | Belum ada library SFX pribadi | Pakai uisfx CC0 + Openverse, atau `setup.py init --library main=<folder>` |
| `npm notice` / jaringan | Proxy/allowlist | Pastikan registry npm & jsdelivr terjangkau; `ml setup gsap` untuk GSAP lokal |
| Disk penuh | — | Kosongkan ≥ 15–20 GB; hapus `motionlisa/projects/*/previews` lama |
