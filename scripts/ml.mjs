#!/usr/bin/env node
// MotionLisa CLI — deterministic helpers behind the /motionlisa:* skills.
// Usage: node ml.mjs <command> [args]   (run `node ml.mjs help`)
// Env: MOTIONLISA_HOME (projects root, default ./motionlisa), MOTIONLISA_DATA (tools, default ~/.motionlisa)

import { existsSync, readFileSync, writeFileSync, readdirSync, statSync, copyFileSync, mkdirSync } from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import * as S from "./lib/state.mjs";
import { validateFile } from "./lib/schema.mjs";
import { compileManifest, loadStyles, toSrt } from "./lib/compiler.mjs";
import { PRESET_INFO } from "./lib/presets.mjs";
import { verifyVideo, thumbnail, contactSheet, extractStem } from "./lib/media.mjs";
import { runQc, parseHfCheck } from "./lib/qc.mjs";
import { doctor, setup, hyperframes, dataDir, DEFAULTS, REGISTRY } from "./lib/integrations.mjs";
import { expandVariations } from "./lib/factory.mjs";

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = JSON.parse(readFileSync(join(PLUGIN_ROOT, ".claude-plugin", "plugin.json"), "utf8")).version;

function parseArgs(argv) {
  const pos = [], flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) flags[k] = argv[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { pos, flags };
}

const out = (flags, obj, text) => console.log(flags.json ? JSON.stringify(obj, null, 2) : text ?? JSON.stringify(obj, null, 2));
const die = (msg, code = 1) => {
  console.error(`✗ ${msg}`);
  process.exit(code);
};

function need(id) {
  if (!id) die("project id wajib. `ml list` untuk melihat project.");
  return S.loadProject(id);
}

function fingerprint(dir) {
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of readdirSync(d).sort()) {
      if (e === ".ml-build.json" || e === "renders" || e === "node_modules" || e.startsWith(".hyperframes")) continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else h.update(relative(dir, p)).update(readFileSync(p));
    }
  };
  walk(dir);
  return h.digest("hex").slice(0, 16);
}

function hfCheck(compDir, reportsDir) {
  const r = hyperframes(["check", "--json"], compDir);
  writeFileSync(join(reportsDir, "hyperframes-check.json"), r.stdout || r.stderr);
  return parseHfCheck(r.stdout || r.stderr);
}

function hfRender(compDir, outFile, quality, extra = []) {
  const t0 = Date.now();
  const r = hyperframes(["render", "-q", quality, "-o", outFile, "--quiet", ...extra], compDir);
  const seconds = (Date.now() - t0) / 1000;
  if (r.code !== 0 || !existsSync(outFile)) throw new Error(`hyperframes render gagal (exit ${r.code}):\n${(r.stderr || r.stdout).split("\n").slice(-25).join("\n")}`);
  return { seconds, log: (r.stdout + r.stderr).split("\n").filter((l) => /\[(INFO|WARN|non-blocking)|✗|warn/i.test(l)).slice(-15) };
}

const cmds = {
  help() {
    console.log(`MotionLisa ${VERSION} — Katalisa Labs
Project : init, list, status, set, phase, path, error
Artefak : record <id> <artifact>, validate <schema> <file>
Gates   : gate <id> <1-4> <approve|revise|reject|request> [--note], approve-cost <id> --provider --estimate
Produksi: compile <id>, check <id>, preview <id>, render <id>, verify <file>, qc <id> [--video]
Factory : factory <id> --matrix <file>, render-variants <id> --approved
Env     : doctor [--deep], setup <integration>, integrations
Library : styles, presets
Flag umum: --json`);
  },

  init({ flags }) {
    const d = DEFAULTS.project;
    const p = S.createProject({
      name: flags.name,
      format: flags.format || d.format,
      duration: flags.duration || d.duration,
      fps: flags.fps || d.fps,
      modes: flags.modes ? String(flags.modes).split(",") : d.modes,
      scriptMode: flags["script-mode"] || d.scriptMode,
      voiceProvider: flags.voice || d.voiceProvider,
      voiceProfile: flags["voice-profile"],
      visualStyle: flags.style || d.visualStyle,
      language: flags.lang || d.language,
      platform: flags.platform || d.platform,
      objective: flags.objective || d.objective,
      workflow: flags.workflow,
    });
    out(flags, { id: p.id, dir: S.projectDir(p.id), config: p.config }, `✓ Project ${p.id}\n  ${S.projectDir(p.id)}\n  ${p.config.width}x${p.config.height} ${p.config.fps}fps ${p.config.duration}s · mode ${p.config.modes.join("+")} · script ${p.config.scriptMode} · voice ${p.config.voiceProvider}`);
  },

  list({ flags }) {
    const l = S.listProjects();
    out(flags, l, l.length ? l.map((p) => `${p.id}  [${p.phase}]  ${p.name}`).join("\n") : "Belum ada project.");
  },

  path({ pos }) {
    console.log(S.projectDir(need(pos[0]).id));
  },

  status({ pos, flags }) {
    const p = need(pos[0]);
    const stale = S.staleArtifacts(p);
    const gates = Object.fromEntries(Object.keys(S.GATES).map((n) => [n, S.gateState(p, n)]));
    const res = { id: p.id, name: p.name, phase: p.phase, config: p.config, gates, artifacts: Object.fromEntries(Object.keys(S.ARTIFACTS).map((a) => [a, p.artifacts[a] ? (stale[a] ? `STALE (${stale[a]})` : `ok v${p.artifacts[a].version}`) : "—"])), errors: p.errors.slice(-3), renders: p.renders.slice(-3), paidApprovals: p.approvals.paidApi, next: S.nextStep(p) };
    const t = [
      `${p.name}  (${p.id})`,
      `Phase: ${p.phase} · ${p.config.width}x${p.config.height} ${p.config.fps}fps ${p.config.duration}s · ${p.config.modes.join("+")} · ${p.config.scriptMode}`,
      "Gates: " + Object.entries(gates).map(([n, g]) => `G${n} ${g.effective}`).join(" · "),
      "Artefak: " + Object.entries(res.artifacts).map(([a, s]) => `${a}=${s}`).join(", "),
      p.errors.length ? `Error terakhir: ${p.errors.at(-1).step}: ${p.errors.at(-1).message.slice(0, 160)}` : "",
      `Berikutnya: ${res.next}`,
    ].filter(Boolean).join("\n");
    out(flags, res, t);
  },

  set({ pos, flags }) {
    const p = need(pos[0]);
    for (const kv of pos.slice(1)) {
      const [k, ...rest] = kv.split("=");
      let v = rest.join("=");
      if (["duration", "fps"].includes(k)) v = Number(v);
      if (k === "modes" || k === "skipGates") v = v.split(",").filter(Boolean).map((x) => (k === "skipGates" ? Number(x) : x));
      if (k === "format") {
        if (!S.FORMATS[v]) die(`format harus salah satu: ${Object.keys(S.FORMATS).join(", ")}`);
        [p.config.width, p.config.height] = S.FORMATS[v];
      }
      p.config[k] = v;
    }
    S.logEvent(p, "config", { changes: pos.slice(1) });
    S.saveProject(p);
    out(flags, p.config, "✓ config diperbarui");
  },

  phase({ pos, flags }) {
    const p = need(pos[0]);
    if (!S.PHASES.includes(pos[1])) die(`Phase harus salah satu: ${S.PHASES.join(", ")}`);
    if (pos[1] === "COMPLETED") die("COMPLETED hanya diset otomatis oleh `render` setelah QC tanpa FAIL kritis");
    S.logEvent(p, "phase", { from: p.phase, to: pos[1] });
    p.phase = pos[1];
    S.saveProject(p);
    out(flags, { phase: p.phase }, `✓ phase ${p.phase}`);
  },

  record({ pos, flags }) {
    const p = need(pos[0]);
    try {
      if (pos[1] === "composition") {
        // manual edits to the HyperFrames project: refresh its fingerprint so downstream invalidates
        const compDir = join(S.projectDir(p.id), "composition");
        const bf = join(compDir, ".ml-build.json");
        const prev = existsSync(bf) ? JSON.parse(readFileSync(bf, "utf8")) : {};
        const fp = fingerprint(compDir);
        if (fp !== prev.fingerprint) writeFileSync(bf, JSON.stringify({ ...prev, at: new Date().toISOString(), fingerprint: fp, manualEdit: true }, null, 2) + "\n");
      }
      const a = S.recordArtifact(p, pos[1]);
      S.saveProject(p);
      const stale = S.staleArtifacts(p);
      const down = Object.keys(stale).filter((k) => k !== pos[1]);
      out(flags, { artifact: a, staleDownstream: down }, `✓ ${pos[1]} tercatat v${a.version} (${a.hash})${down.length ? `\n⚠ perlu diperbarui: ${down.join(", ")}` : ""}`);
    } catch (e) {
      S.logError(p, `record ${pos[1]}`, e.message);
      S.saveProject(p);
      die(e.message);
    }
  },

  validate({ pos, flags }) {
    const r = validateFile(pos[0], pos[1]);
    out(flags, r, r.valid ? `✓ ${pos[1]} valid (${pos[0]})` : `✗ tidak valid:\n  ${r.errors.join("\n  ")}`);
    if (!r.valid) process.exit(1);
  },

  gate({ pos, flags }) {
    const p = need(pos[0]);
    try {
      const g = S.setGate(p, pos[1], pos[2], flags.note === true ? "" : flags.note || "");
      const phaseAfter = { 1: "SCRIPT", 2: "STORYBOARD", 3: "PRODUCTION", 4: "FINAL_RENDER" };
      if (g.status === "approved") p.phase = phaseAfter[pos[1]];
      S.saveProject(p);
      out(flags, g, `✓ Gate ${pos[1]} (${S.GATES[pos[1]].name}) → ${g.status}`);
    } catch (e) {
      die(e.message);
    }
  },

  "approve-cost"({ pos, flags }) {
    const p = need(pos[0]);
    if (!flags.provider || !flags.estimate) die("--provider dan --estimate wajib (catat persetujuan user, bukan asumsi)");
    S.recordPaidApproval(p, { provider: flags.provider, estimate: flags.estimate, note: flags.note || "" });
    S.saveProject(p);
    out(flags, p.approvals.paidApi.at(-1), `✓ Persetujuan biaya ${flags.provider} dicatat`);
  },

  error({ pos, flags }) {
    const p = need(pos[0]);
    S.logError(p, pos[1] || "manual", pos.slice(2).join(" "));
    S.saveProject(p);
    out(flags, p.errors.at(-1), "✓ error dicatat");
  },

  compile({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    const g3 = S.gateState(p, 3).effective;
    if (!["approved", "skipped"].includes(g3) && !flags.draft) die(`Gate 3 (Audiovisual Direction) ${g3}. Minta approval dulu, atau --draft untuk eksplorasi`, 3);
    const manifestPath = flags.manifest || join(dir, "scripts/production-manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (!flags.manifest) {
      try {
        S.recordArtifact(p, "manifest");
      } catch (e) {
        S.logError(p, "compile", e.message);
        S.saveProject(p);
        die(e.message);
      }
    }
    const compDir = flags.out || join(dir, "composition");
    const gsapLocal = join(dataDir(), "vendor", "gsap.min.js");
    let res;
    try {
      res = compileManifest(manifest, compDir, { assetsDir: join(dir, "assets"), gsapLocal, clean: true, version: VERSION, lang: p.config.language.slice(0, 2) });
    } catch (e) {
      S.logError(p, "compile", e.message);
      S.saveProject(p);
      die(e.message);
    }
    if (res.srt) writeFileSync(join(dir, "exports", "subtitles.srt"), res.srt);
    writeFileSync(join(compDir, ".ml-build.json"), JSON.stringify({ at: new Date().toISOString(), fingerprint: fingerprint(compDir), manifestHash: p.artifacts.manifest?.hash, hyperframes: DEFAULTS.hyperframesVersion }, null, 2) + "\n");
    if (!flags.out) {
      S.recordArtifact(p, "composition");
      p.phase = "PRODUCTION";
      S.saveProject(p);
    }
    out(flags, res, `✓ Komposisi HyperFrames: ${relative(process.cwd(), compDir) || compDir}\n  ${res.scenes} scene · ${res.total}s · ${res.audio} audio · ${res.captions} caption${res.warnings.length ? `\n⚠ ${res.warnings.length} peringatan:\n  - ${res.warnings.join("\n  - ")}` : ""}`);
  },

  check({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    const r = hfCheck(join(dir, "composition"), join(dir, "reports"));
    out(flags, r, `${r.errors ? "✗" : "✓"} hyperframes check: ${r.errors} error, ${r.warnings} warning${r.top.length ? "\n  " + r.top.join("\n  ") : ""}\n  detail: reports/hyperframes-check.json`);
    if (r.errors) process.exit(1);
  },

  preview({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    const stale = S.staleArtifacts(p);
    if (!p.artifacts.composition || stale.composition) die("Komposisi belum ada / usang. Jalankan `compile` dulu.");
    const file = join(dir, "previews", "preview.mp4");
    try {
      const r = hfRender(join(dir, "composition"), file, DEFAULTS.render.previewQuality);
      const sheet = contactSheet(file, join(dir, "previews", "contact-sheet.png"), { every: Math.max(1, Math.round(p.config.duration / 15)) });
      S.recordArtifact(p, "preview");
      S.setGate(p, 4, "request", "preview siap ditinjau");
      p.phase = "PREVIEW";
      p.renders.push({ at: new Date().toISOString(), kind: "preview", file: relative(dir, file), seconds: r.seconds });
      S.saveProject(p);
      out(flags, { file, sheet, seconds: r.seconds }, `✓ Preview: ${file}\n  Contact sheet: ${sheet}\n  Waktu render: ${r.seconds.toFixed(1)}s\n  Gate 4 menunggu persetujuan.`);
    } catch (e) {
      S.logError(p, "preview", e.message);
      p.phase = "FAILED";
      S.saveProject(p);
      die(e.message);
    }
  },

  render({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    const gate = S.canFinalRender(p);
    if (!gate.ok) die(`Final render diblokir:\n  - ${gate.blockers.join("\n  - ")}`, 3);
    const exp = join(dir, "exports");
    const file = join(exp, "final-video.mp4");
    p.phase = "FINAL_RENDER";
    S.saveProject(p);
    let r;
    try {
      r = hfRender(join(dir, "composition"), file, flags.quality || DEFAULTS.render.finalQuality);
    } catch (e) {
      S.logError(p, "render", e.message);
      p.phase = "FAILED";
      S.saveProject(p);
      die(e.message);
    }
    const manifest = JSON.parse(readFileSync(join(dir, "scripts/production-manifest.json"), "utf8"));
    const duration = manifest.output.duration ?? p.config.duration;
    const ver = verifyVideo(file, { width: p.config.width, height: p.config.height, fps: p.config.fps, duration, audio: Boolean(manifest.audio?.length) });
    thumbnail(file, manifest.output.thumbnailAt ?? Math.min(duration * 0.35, 3), join(exp, "thumbnail.png"));
    if (manifest.captions?.enabled && manifest.captions.cues?.length) writeFileSync(join(exp, "subtitles.srt"), toSrt(manifest.captions.cues));
    const stems = [];
    if (ver.summary.audio) {
      if (extractStem(file, join(exp, "audio-stems", "mix.wav"))) stems.push("mix.wav");
      for (const a of manifest.audio || []) {
        const src = join(dir, "composition", a.src);
        if (existsSync(src)) {
          const name = `${a.role}-${a.id}${a.src.slice(a.src.lastIndexOf("."))}`;
          copyFileSync(src, join(exp, "audio-stems", name));
          stems.push(name);
        }
      }
    }
    S.recordArtifact(p, "final");
    const meta = { at: new Date().toISOString(), plugin: `motionlisa ${VERSION}`, engine: `hyperframes ${DEFAULTS.hyperframesVersion}`, renderSeconds: r.seconds, realtimeFactor: Number((r.seconds / duration).toFixed(2)), output: ver.summary, verification: ver.checks, stems, apiUsage: p.approvals.paidApi, compositionFingerprint: JSON.parse(readFileSync(join(dir, "composition/.ml-build.json"), "utf8")).fingerprint };
    writeFileSync(join(dir, "reports", "render-metadata.json"), JSON.stringify(meta, null, 2) + "\n");
    p.renders.push({ at: meta.at, kind: "final", file: "exports/final-video.mp4", seconds: r.seconds, ok: ver.ok });
    const hc = hfCheck(join(dir, "composition"), join(dir, "reports"));
    const qc = runQc(p, { video: file, hfCheck: hc });
    p.phase = ver.ok && qc.summary.criticalFail === 0 ? "COMPLETED" : "REVISION_REQUIRED";
    S.logEvent(p, "final-render", { ok: ver.ok, qc: qc.summary });
    S.saveProject(p);
    out(flags, { file, meta, qc: qc.summary, phase: p.phase }, `${ver.ok ? "✓" : "✗"} Final: ${file}\n  ${ver.summary.width}x${ver.summary.height} ${ver.summary.fps}fps ${ver.summary.duration.toFixed(2)}s ${ver.summary.codec} · ${(ver.summary.sizeBytes / 1e6).toFixed(2)} MB · render ${r.seconds.toFixed(1)}s\n  QC: ${qc.summary.pass} PASS · ${qc.summary.warning} WARNING · ${qc.summary.fail} FAIL (${qc.summary.criticalFail} kritis)\n  Phase: ${p.phase}`);
  },

  verify({ pos, flags }) {
    const exp = {};
    for (const k of ["width", "height", "fps", "duration"]) if (flags[k]) exp[k] = Number(flags[k]);
    if (flags.audio) exp.audio = flags.audio !== "false";
    const r = verifyVideo(pos[0], exp);
    out(flags, r, `${r.ok ? "✓" : "✗"} ${pos[0]}\n` + r.checks.map((c) => `  ${c.status.padEnd(7)} ${c.id}: ${c.detail}`).join("\n"));
    if (!r.ok) process.exit(1);
  },

  qc({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    const video = flags.video || [join(dir, "exports/final-video.mp4"), join(dir, "previews/preview.mp4")].find(existsSync);
    const hc = existsSync(join(dir, "composition/index.html")) ? hfCheck(join(dir, "composition"), join(dir, "reports")) : null;
    const r = runQc(p, { video, hfCheck: hc });
    out(flags, r.summary, `QC: ${r.summary.pass} PASS · ${r.summary.warning} WARNING · ${r.summary.fail} FAIL (${r.summary.criticalFail} kritis)\n  reports/quality-report.md`);
  },

  doctor({ flags }) {
    const r = doctor({ deep: Boolean(flags.deep) });
    const t = [`MotionLisa ${VERSION} doctor · data: ${r.dataDir}`, ...r.rows.map((x) => `  ${x.status.padEnd(19)} ${x.id.padEnd(22)} ${x.detail || ""}`), r.ready ? "✓ Siap produksi lokal" : `✗ Wajib dibereskan: ${r.blocked.join(", ")}`].join("\n");
    if (flags.write) writeFileSync(flags.write, JSON.stringify(r, null, 2) + "\n");
    out(flags, r, t);
  },

  setup({ pos, flags }) {
    const ids = pos[0] === "all-optional" ? REGISTRY.filter((i) => ["skills", "tool", "python", "vendor"].includes(i.kind)).map((i) => i.id) : pos;
    if (!ids.length) die("sebutkan integrasi, mis. `setup gsap` atau `setup all-optional`");
    const results = [];
    for (const id of ids) {
      try {
        results.push({ id, ok: true, ...setup(id) });
        console.error(`✓ ${id}`);
      } catch (e) {
        results.push({ id, ok: false, error: e.message.slice(0, 1500) });
        console.error(`✗ ${id}: ${e.message.split("\n")[0]}`);
      }
    }
    out(flags, results, results.map((r) => `${r.ok ? "✓" : "✗"} ${r.id}${r.ok ? "\n    " + r.log.join("\n    ") : ": " + r.error}`).join("\n"));
    if (results.some((r) => !r.ok)) process.exitCode = 1;
  },

  integrations({ flags }) {
    out(flags, REGISTRY, REGISTRY.map((i) => `${i.id.padEnd(22)} ${i.kind.padEnd(7)} ${i.required ? "wajib " : "opsional"} ${i.license || ""}${i.paid ? " · BERBAYAR" : ""}`).join("\n"));
  },

  styles({ flags }) {
    const s = loadStyles();
    out(flags, s, s.map((x) => `${x.id.padEnd(20)} ${x.palette.ground}/${x.palette.ink}/${x.palette.accent}  ${x.fonts.display} + ${x.fonts.body}  → ${x.useCases}`).join("\n"));
  },

  presets({ flags }) {
    out(flags, PRESET_INFO, Object.entries(PRESET_INFO).map(([k, v]) => `${k.padEnd(18)} ${v}`).join("\n"));
  },

  factory({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    if (!flags.matrix) die("--matrix <variations.json> wajib");
    const g = S.gateState(p, 4).effective;
    if (!["approved", "skipped"].includes(g)) die(`Creative Factory butuh komposisi yang sudah disetujui (Gate 4: ${g})`, 3);
    const base = JSON.parse(readFileSync(join(dir, "scripts/production-manifest.json"), "utf8"));
    const last = p.renders.filter((r) => r.seconds).at(-1);
    const factor = last ? last.seconds / p.config.duration : undefined;
    const vm = expandVariations(base, JSON.parse(readFileSync(flags.matrix, "utf8")), { outDir: join(dir, "variants"), lastRenderFactor: factor, voiceProvider: p.config.voiceProvider });
    S.logEvent(p, "factory", { outputs: vm.estimate.outputs });
    S.saveProject(p);
    const e = vm.estimate;
    out(flags, vm, `✓ ${e.outputs} variasi → variants/\n  Estimasi render: ${e.renderMinutes} menit · storage ±${e.storageMB} MB · API TTS: ${e.apiCharacters ? e.apiCharacters + " karakter (BERBAYAR)" : "tidak ada"}\n  Minta persetujuan sebelum: ml render-variants ${p.id} --approved`);
  },

  "render-variants"({ pos, flags }) {
    const p = need(pos[0]);
    const dir = S.projectDir(p.id);
    if (!flags.approved) die("Batch render butuh persetujuan eksplisit user: tambahkan --approved setelah user setuju dengan estimasi", 3);
    const vdir = join(dir, "variants");
    const vm = JSON.parse(readFileSync(join(vdir, "variation-manifest.json"), "utf8"));
    const only = flags.only ? String(flags.only).split(",") : null;
    const results = [];
    for (const v of vm.variants) {
      if (only && !only.includes(v.id)) continue;
      const vd = join(vdir, v.id);
      const m = JSON.parse(readFileSync(join(vd, "production-manifest.json"), "utf8"));
      try {
        compileManifest(m, join(vd, "composition"), { assetsDir: join(dir, "assets"), gsapLocal: join(dataDir(), "vendor", "gsap.min.js"), clean: true, version: VERSION });
        const f = join(dir, "exports", "variants", `${v.id}.mp4`);
        mkdirSync(dirname(f), { recursive: true });
        const r = hfRender(join(vd, "composition"), f, flags.quality || DEFAULTS.render.finalQuality);
        const ver = verifyVideo(f, { width: m.output.width, height: m.output.height, fps: m.output.fps, duration: m.output.duration });
        results.push({ id: v.id, ok: ver.ok, seconds: r.seconds, file: relative(dir, f) });
        console.error(`${ver.ok ? "✓" : "✗"} ${v.id} (${r.seconds.toFixed(1)}s)`);
      } catch (e) {
        results.push({ id: v.id, ok: false, error: e.message.slice(0, 500) });
        console.error(`✗ ${v.id}: ${e.message.split("\n")[0]}`);
      }
    }
    writeFileSync(join(dir, "reports", "variants-render.json"), JSON.stringify(results, null, 2) + "\n");
    S.logEvent(p, "render-variants", { ok: results.filter((r) => r.ok).length, total: results.length });
    S.saveProject(p);
    out(flags, results, `${results.filter((r) => r.ok).length}/${results.length} variasi berhasil · reports/variants-render.json`);
  },
};

const [cmd, ...rest] = process.argv.slice(2);
const args = parseArgs(rest);
if (!cmd || !cmds[cmd]) {
  cmds.help();
  if (cmd) process.exit(1);
} else {
  try {
    await cmds[cmd](args);
  } catch (e) {
    die(e.message);
  }
}
