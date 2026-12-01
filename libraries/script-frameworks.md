# Script Framework Library — MotionLisa

Baca **tabel pemilihan** dulu, lalu hanya framework yang dipilih. Durasi beat untuk video 30 detik; skalakan proporsional.

## Tabel pemilihan

| Kondisi | Framework utama | Alternatif |
|---|---|---|
| Audiens *unaware*, perlu dibangunkan masalahnya | PAS | Story Arc, Relatable → PAS |
| *Problem-aware*, belum kenal solusi | PAS | BAB, Problem–Mechanism–Proof |
| *Solution-aware*, membandingkan opsi | Problem–Mechanism–Proof | Feature–Benefit–Outcome, Myth Busting |
| *Product-aware*, butuh dorongan | Hook–Value–CTA | AIDA, Product Reveal |
| *Most-aware* (retargeting, promo) | Hook–Value–CTA (offer-first) | HPSC |
| Produk digital/UI yang bisa diperlihatkan | Show–Don't–Tell | Feature–Benefit–Outcome |
| Peluncuran / produk fisik | Product Reveal | AIDA |
| Edukasi / explainer | Open Loop | Myth Busting, Story Arc |
| Durasi ≤ 15 dtk | Hook–Value–CTA | HPSC |
| Bukti kuat (data, sertifikasi, contoh nyata) tersedia | Problem–Mechanism–Proof | BAB |
| Bukti lemah / belum ada | Show–Don't–Tell (perlihatkan isi produk, jangan klaim hasil) | Open Loop |

Pertimbangkan juga: objective, platform (Meta feed/Reels: hook ≤ 1,5 dtk), kompleksitas produk, aset visual yang ada.
Jangan memaksakan satu framework untuk semua video.

---

## 1. AIDA — Attention, Interest, Desire, Action
**Kapan:** iklan umum, product-aware, durasi 20–45 dtk.
**Beat:** Attention (0–3 dtk, hook visual + teks) → Interest (3–12, fakta/fitur paling relevan) → Desire (12–24, manfaat & gambaran hasil) → Action (24–30, CTA tunggal + alasan sekarang).
**Template VO:** "[Hook]. Ternyata [fakta menarik]. Dengan [produk], kamu bisa [manfaat]. [CTA] sekarang."

## 2. PAS — Problem, Agitate, Solution
**Kapan:** problem-aware, produk penyelesai masalah spesifik (kit dokumen, template, kepatuhan).
**Beat:** Problem (0–5) → Agitate (5–13, konsekuensi nyata, jangan menakut-nakuti berlebihan) → Solution (13–25, produk + cara kerja) → CTA (25–30).
**Template:** "Masih [masalah]? Akibatnya [konsekuensi]. [Produk] membantu [mekanisme]. [CTA]."

## 3. BAB — Before, After, Bridge
**Kapan:** transformasi yang bisa digambarkan (alur kerja lama vs baru).
**Beat:** Before (0–8) → After (8–16) → Bridge = produk (16–26) → CTA.
**Aturan:** "After" harus realistis dan didukung fakta; tanpa janji hasil spesifik yang tidak terverifikasi.

## 4. HPSC — Hook, Problem, Solution, CTA
**Kapan:** short-form ≤ 20 dtk, Reels/TikTok.
**Beat:** Hook (0–2) → Problem (2–6) → Solution (6–14) → CTA (14–15+).

## 5. Hook–Value–CTA
**Kapan:** ≤ 15 dtk, retargeting, promo, most-aware.
**Beat:** Hook (0–2) → 1–3 value point (2–11) → CTA (11–15). Satu ide per kartu.

## 6. Story Arc — Setup, Conflict, Resolution
**Kapan:** brand story, faceless UGC naratif, explainer emosional.
**Beat:** Setup (karakter/situasi) → Conflict (hambatan) → Resolution (produk sebagai jembatan, bukan pahlawan instan) → CTA lembut.
**Aturan:** karakter fiktif harus jelas fiktif; jangan menyamar sebagai pengalaman pelanggan nyata.

## 7. Product Reveal
**Kapan:** peluncuran, produk fisik/3D, update besar.
**Beat:** Teaser/detail (0–5) → Build-up (5–12) → Reveal penuh (12–18) → Fitur kunci (18–26) → CTA.

## 8. Show–Don't–Tell
**Kapan:** produk digital, dashboard, spreadsheet, aplikasi — isi bisa diperlihatkan.
**Beat:** Hasil akhir di layar (0–3) → walkthrough 2–3 langkah nyata (3–22) → ringkasan + CTA.
**Aturan:** hanya screenshot/fitur yang benar-benar ada (Mode 02).

## 9. Open Loop
**Kapan:** edukasi, konten panjang, retensi.
**Beat:** Pertanyaan/janji jawaban (0–3) → konteks (3–10) → petunjuk (10–20) → jawaban/payoff (20–27) → CTA.
**Aturan:** loop WAJIB ditutup di video yang sama.

## 10. Myth Busting
**Kapan:** banyak salah kaprah di niche (regulasi, angka kredit, pajak).
**Beat:** Mitos (0–4) → kenapa orang percaya (4–9) → fakta + sumber (9–20) → apa yang sebaiknya dilakukan (20–26) → CTA.
**Aturan:** fakta harus bersumber resmi; tampilkan sumber singkat di layar.

## 11. Feature–Benefit–Outcome
**Kapan:** solution-aware, membandingkan produk.
**Beat:** per fitur (maks 3): fitur → manfaat → hasil bagi audiens. Lalu CTA.

## 12. Problem–Mechanism–Proof
**Kapan:** audiens skeptis, solution-aware, produk dengan mekanisme jelas.
**Beat:** Problem (0–5) → Mechanism: *kenapa* produk ini bekerja (5–15) → Proof: bukti terverifikasi (15–24) → CTA.
**Aturan:** tanpa bukti terverifikasi, ganti Proof dengan demonstrasi isi produk (Show–Don't–Tell).

---

## Aturan umum
- Satu CTA. CTA = aksi + manfaat + (opsional) alasan sekarang yang benar (bukan urgensi palsu).
- On-screen copy ≤ 7 kata per kartu; VO ≈ 2,3 kata/detik.
- Setiap klaim → `claims[]` dengan status verified/assumption/removed.
