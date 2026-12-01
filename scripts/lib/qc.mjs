// Automated QC. Writes reports/quality-report.json + .md. Merges reviewer findings
// from reports/review-findings.json (written by the quality-reviewer agent).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lintManifest } from "./compiler.mjs";
import { verifyVideo, loudness, blankSegments, frozenSegments } from "./media.mjs";
import { projectDir } from "./state.mjs";
import { DEFAULTS } from "./integrations.mjs";

const readJson = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null);

export function runQc(p, { video, hfCheck } = {}) {
  const dir = projectDir(p.id);
  const checks = [];
  const add = (category, id, status, detail, critical = false) => checks.push({ category, id, status, critical, detail, source: "automated" });

  // --- Script QC
  const ms = readJson(join(dir, "scripts/master-script.json"));
  if (!ms) add("script", "master-script", "WARNING", "master-script.json belum ada");
  else {
    const assumptions = (ms.claims || []).filter((c) => c.status === "assumption");
    add("script", "unsupported-claims", assumptions.length ? "FAIL" : "PASS", assumptions.length ? `${assumptions.length} klaim masih asumsi: ${assumptions.map((c) => c.text).join(" | ")}` : `${(ms.claims || []).length} klaim, semua terverifikasi/dihapus`, assumptions.length > 0);
    add("script", "cta-clarity", ms.cta ? "PASS" : "FAIL", ms.cta ? `CTA: "${ms.cta}"` : "CTA kosong", !ms.cta);
    if (ms.targetDuration && ms.estimatedDuration) {
      const dev = Math.abs(ms.estimatedDuration - ms.targetDuration) / ms.targetDuration;
      add("script", "estimated-duration", dev <= 0.15 ? "PASS" : "WARNING", `estimasi ${ms.estimatedDuration}s vs target ${ms.targetDuration}s (${Math.round(dev * 100)}%)`);
    }
    add("script", "hook", ms.beats?.[0]?.role === "hook" ? "PASS" : "WARNING", ms.beats?.[0]?.role === "hook" ? "Beat pertama adalah hook" : "Beat pertama bukan hook");
  }

  // --- Visual QC (static, from manifest)
  const m = readJson(join(dir, "scripts/production-manifest.json"));
  if (m) {
    const warnings = lintManifest(m);
    const groups = { "safe-area": [], "platform-ui": [], readability: [], "reading-time": [], "first-frame": [], contrast: [], license: [], other: [] };
    for (const w of warnings) {
      const k = (w.match(/^\[([a-z-]+)\]/) || [])[1];
      (groups[k] || groups.other).push(w);
    }
    add("visual", "safe-areas", groups["safe-area"].length ? "WARNING" : "PASS", groups["safe-area"].join("; ") || "Semua teks di title-safe 80%");
    if (m.output.height > m.output.width) add("visual", "platform-ui-zones", groups["platform-ui"].length ? "WARNING" : "PASS", groups["platform-ui"].join("; ") || "Teks di dalam zona aman Reels/TikTok/Shorts");
    add("visual", "first-frame", groups["first-frame"].length ? "WARNING" : "PASS", groups["first-frame"].join("; ") || "Frame 0 menampilkan konten (thumbnail feed)");
    add("visual", "color-contrast", groups.contrast.length ? "WARNING" : "PASS", groups.contrast.join("; ") || "Kontras teks memenuhi WCAG AA");
    add("visual", "text-readability", groups.readability.length ? "WARNING" : "PASS", groups.readability.join("; ") || "Ukuran teks ≥2.6% sisi pendek");
    add("motion", "reading-time", groups["reading-time"].length ? "WARNING" : "PASS", groups["reading-time"].join("; ") || "Semua teks cukup waktu baca");
    if (groups.other.length) add("motion", "timeline", "WARNING", groups.other.join("; "));
    // missing assets
    const srcs = new Set();
    for (const s of m.scenes) {
      if (s.background?.image) srcs.add(s.background.image);
      for (const L of s.layers) if (L.src) srcs.add(L.src);
    }
    for (const a of m.audio || []) srcs.add(a.src);
    const missing = [...srcs].filter((s) => !/^https?:/.test(s) && !existsSync(join(dir, s)) && !existsSync(join(dir, "composition", s)));
    add("visual", "missing-assets", missing.length ? "FAIL" : "PASS", missing.length ? `Hilang: ${missing.join(", ")}` : `${srcs.size} aset ditemukan`, missing.length > 0);
    // commercial / license
    const assets = m.assets || [];
    const nc = assets.filter((a) => a.commercialUse === "no" || /(^|-)NC(-|$)/i.test(a.license));
    const unknown = assets.filter((a) => a.commercialUse === "unknown" || !a.license);
    const unlisted = [...srcs].filter((s) => !assets.some((a) => a.path === s));
    add("commercial", "asset-license", nc.length ? "FAIL" : unknown.length || unlisted.length ? "WARNING" : "PASS", nc.length ? `Lisensi non-komersial: ${nc.map((a) => a.path).join(", ")}` : unknown.length || unlisted.length ? `Lisensi belum jelas: ${[...unknown.map((a) => a.path), ...unlisted].join(", ")}` : `${assets.length} aset berlisensi tercatat`, nc.length > 0);
    const attrib = assets.filter((a) => /BY/i.test(a.license) && !a.attribution);
    add("commercial", "attribution", attrib.length ? "WARNING" : "PASS", attrib.length ? `Perlu atribusi: ${attrib.map((a) => a.path).join(", ")}` : "Atribusi lengkap / tidak diperlukan");
    const allText = JSON.stringify(m.scenes).toLowerCase();
    const testi = /(testimoni|kata pelanggan|review pelanggan|"[^"]*" ?- ?(bu|pak|ibu|bapak) )/.test(allText);
    add("commercial", "no-fabricated-testimonials", testi ? "WARNING" : "PASS", testi ? "Ada teks bergaya testimoni — pastikan asli & ada izin" : "Tidak ada testimoni");
  } else add("technical", "manifest", "FAIL", "production-manifest.json belum ada", true);

  // --- HyperFrames check
  if (hfCheck) {
    add("technical", "hyperframes-validation", hfCheck.errors ? "FAIL" : "PASS", `${hfCheck.errors} error, ${hfCheck.warnings} warning${hfCheck.top?.length ? ": " + hfCheck.top.join("; ") : ""}`, hfCheck.errors > 0);
    const catOf = { lint: "technical", runtime: "technical", layout: "visual", contrast: "visual", motion: "motion", craft: "motion", audio: "audio", hdr: "technical" };
    for (const [sec, info] of Object.entries(hfCheck.sections || {})) {
      const findings = info.findings.filter((f) => f.severity !== "info");
      if (!findings.length) continue;
      const codes = {};
      for (const f of findings) (codes[f.code] ||= []).push(f.selector ? `${f.selector}@${Number(f.time ?? 0).toFixed(1)}s` : "");
      const detail = Object.entries(codes).map(([c, l]) => `${c} ×${l.length}`).join(", ");
      const hasErr = findings.some((f) => f.severity === "error");
      add(catOf[sec] || "technical", `hf-${sec}`, hasErr ? "FAIL" : "WARNING", detail, hasErr);
    }
  }

  // --- Render-level checks
  if (video && existsSync(video)) {
    const exp = { width: p.config.width, height: p.config.height, fps: p.config.fps, duration: m?.output?.duration ?? p.config.duration, audio: Boolean(m?.audio?.length) };
    const v = verifyVideo(video, exp);
    for (const c of v.checks) add("technical", c.id, c.status, c.detail, c.critical && c.status === "FAIL");
    const blanks = blankSegments(video, 0.5);
    add("motion", "unintended-blank-frames", blanks.length ? "FAIL" : "PASS", blanks.length ? blanks.map((b) => `${b.start}-${b.end}s`).join(", ") : "Tidak ada frame hitam ≥0.5s", blanks.length > 0);
    const frozen = frozenSegments(video, 3);
    add("motion", "visual-pacing", frozen.length ? "WARNING" : "PASS", frozen.length ? `Frame diam ≥3s: ${frozen.map((f) => `${f.start}-${f.end ?? "akhir"}s`).join(", ")}` : "Ada perubahan visual setidaknya tiap 3 detik");
    if (v.summary.audio) {
      const l = loudness(video);
      const t = DEFAULTS.audio;
      add("audio", "loudness", l.integratedLUFS == null ? "WARNING" : Math.abs(l.integratedLUFS - t.targetLUFS) <= 2 ? "PASS" : "WARNING", `${l.integratedLUFS} LUFS (target ${t.targetLUFS} ±2)`);
      add("audio", "clipping", l.truePeakDBFS == null ? "WARNING" : l.truePeakDBFS <= t.maxTruePeakDBFS ? "PASS" : "FAIL", `true peak ${l.truePeakDBFS} dBFS (maks ${t.maxTruePeakDBFS})`, l.truePeakDBFS != null && l.truePeakDBFS > 0);
    } else add("audio", "missing-audio-tracks", m?.audio?.length ? "FAIL" : "PASS", m?.audio?.length ? "Manifest punya audio tapi render tanpa audio" : "Video tanpa audio sesuai rencana", Boolean(m?.audio?.length));
  }

  // --- Reviewer findings (human-readable review by quality-reviewer agent)
  const rev = readJson(join(dir, "reports/review-findings.json"));
  for (const c of rev?.checks || []) checks.push({ ...c, source: "reviewer" });

  const summary = {
    pass: checks.filter((c) => c.status === "PASS").length,
    warning: checks.filter((c) => c.status === "WARNING").length,
    fail: checks.filter((c) => c.status === "FAIL").length,
    criticalFail: checks.filter((c) => c.status === "FAIL" && c.critical).length,
  };
  const report = { projectId: p.id, createdAt: new Date().toISOString(), video: video || null, summary, checks };
  writeFileSync(join(dir, "reports/quality-report.json"), JSON.stringify(report, null, 2) + "\n");
  const icon = { PASS: "✅", WARNING: "⚠️", FAIL: "❌" };
  const md = [
    `# Quality Report — ${p.name}`,
    "",
    `Dibuat: ${report.createdAt} · Video: ${video ? video.replace(dir + "/", "") : "—"}`,
    "",
    `**Ringkasan:** ${summary.pass} PASS · ${summary.warning} WARNING · ${summary.fail} FAIL (${summary.criticalFail} kritis)`,
    "",
    "| Kategori | Cek | Status | Detail | Sumber |",
    "|---|---|---|---|---|",
    ...checks.map((c) => `| ${c.category} | ${c.id}${c.critical ? " (kritis)" : ""} | ${icon[c.status]} ${c.status} | ${String(c.detail).replace(/\|/g, "/")} | ${c.source} |`),
    "",
  ].join("\n");
  writeFileSync(join(dir, "reports/quality-report.md"), md);
  return report;
}

// Parse `hyperframes check --json` output defensively (shape may change between releases).
export function parseHfCheck(stdout) {
  let j;
  try {
    j = JSON.parse(stdout.slice(stdout.indexOf("{")));
  } catch {
    return { errors: /✗/.test(stdout) ? 1 : 0, warnings: 0, top: [stdout.trim().split("\n").slice(-3).join(" ")], raw: null };
  }
  const items = [];
  const walk = (o) => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === "object") {
      if (o.severity || o.level) items.push(o);
      Object.values(o).forEach(walk);
    }
  };
  walk(j);
  const sev = (x) => String(x.severity || x.level).toLowerCase();
  const sections = {};
  for (const [k, v] of Object.entries(j)) if (v && Array.isArray(v.findings)) sections[k] = { errors: v.errorCount ?? 0, warnings: v.warningCount ?? 0, findings: v.findings.map((f) => ({ code: f.code, severity: f.severity, selector: f.selector, time: f.time, message: String(f.message || "").slice(0, 240) })) };
  const errors = j.summary?.errors ?? j.errorCount ?? items.filter((x) => sev(x) === "error").length;
  const warnings = j.summary?.warnings ?? j.warningCount ?? items.filter((x) => sev(x).startsWith("warn")).length;
  const top = items.filter((x) => sev(x) === "error").slice(0, 5).map((x) => `${x.rule || x.code || x.id || ""} ${x.message || x.msg || ""}`.trim());
  const secErr = Object.values(sections).reduce((a, b) => a + b.errors, 0);
  const secWarn = Object.values(sections).reduce((a, b) => a + b.warnings, 0);
  return { errors: Object.keys(sections).length ? secErr : errors, warnings: Object.keys(sections).length ? secWarn : warnings, top, sections };
}
