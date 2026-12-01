// Project state, lifecycle, approval gates and downstream invalidation.
// Projects live in the user's working folder (never in the plugin cache):
//   <MOTIONLISA_HOME or ./motionlisa>/projects/<id>/project.json

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { validate, loadSchema } from "./schema.mjs";

export const PHASES = [
  "DRAFT", "RESEARCH", "STRATEGY", "SCRIPT", "STORYBOARD", "PRODUCTION",
  "PREVIEW", "REVIEW", "FINAL_RENDER", "COMPLETED", "BLOCKED", "FAILED", "REVISION_REQUIRED",
];

export const PROJECT_DIRS = [
  "brief", "strategy", "scripts", "storyboard", "assets", "audio", "composition",
  "previews", "reports", "exports", "exports/audio-stems",
];

// name -> file (relative to project dir), upstream deps, schema (optional)
export const ARTIFACTS = {
  brief: { path: "brief/creative-brief.json", deps: [], schema: "creative-brief" },
  strategy: { path: "strategy/creative-strategy.md", deps: ["brief"] },
  masterScript: { path: "scripts/master-script.json", deps: ["strategy"], schema: "master-script" },
  avScript: { path: "scripts/av-script.json", deps: ["masterScript"], schema: "av-script" },
  designBible: { path: "storyboard/design-bible.md", deps: ["avScript"] },
  storyboard: { path: "storyboard/storyboard.md", deps: ["avScript"] },
  audioPlan: { path: "audio/audio-plan.json", deps: ["masterScript"] },
  manifest: { path: "scripts/production-manifest.json", deps: ["avScript", "designBible", "audioPlan"], schema: "production-manifest" },
  composition: { path: "composition/.ml-build.json", deps: ["manifest"] },
  preview: { path: "previews/preview.mp4", deps: ["composition"] },
  final: { path: "exports/final-video.mp4", deps: ["composition"] },
};

export const GATES = {
  1: { name: "Creative Strategy", covers: ["brief", "strategy"] },
  2: { name: "Master Script", covers: ["masterScript"] },
  3: { name: "Audiovisual Direction", covers: ["avScript", "storyboard", "designBible"] },
  4: { name: "Preview", covers: ["preview"] },
};

export const FORMATS = {
  "9:16": [1080, 1920],
  "1:1": [1080, 1080],
  "16:9": [1920, 1080],
  "4:5": [1080, 1350],
};

const now = () => new Date().toISOString();

export function homeDir() {
  return resolve(process.env.MOTIONLISA_HOME || join(process.cwd(), "motionlisa"));
}

export function projectDir(id) {
  return join(homeDir(), "projects", id);
}

export function sha256File(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16);
}

function slug(s) {
  return String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "project";
}

export function loadProject(id) {
  const file = join(projectDir(id), "project.json");
  if (!existsSync(file)) throw new Error(`Project "${id}" not found at ${file}`);
  return JSON.parse(readFileSync(file, "utf8"));
}

export function saveProject(p) {
  p.updatedAt = now();
  const { valid, errors } = validate(p, loadSchema("project"));
  if (!valid) throw new Error(`project.json invalid:\n  ${errors.join("\n  ")}`);
  const file = join(projectDir(p.id), "project.json");
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(p, null, 2) + "\n");
  renameSync(tmp, file); // atomic replace
  return p;
}

export function logEvent(p, type, detail = {}) {
  p.history.push({ at: now(), type, ...detail });
}

export function createProject(opts = {}) {
  const format = opts.format || "9:16";
  if (!FORMATS[format]) throw new Error(`Unknown format ${format}`);
  const [width, height] = FORMATS[format];
  const date = now().slice(0, 10).replace(/-/g, "");
  let id = `${date}-${slug(opts.name || "project")}`;
  let n = 2;
  while (existsSync(projectDir(id))) id = `${date}-${slug(opts.name || "project")}-${n++}`;
  const dir = projectDir(id);
  for (const d of PROJECT_DIRS) mkdirSync(join(dir, d), { recursive: true });
  const p = {
    id,
    name: opts.name || id,
    createdAt: now(),
    phase: "DRAFT",
    config: {
      duration: Number(opts.duration || 30),
      format,
      width,
      height,
      fps: Number(opts.fps || 30),
      modes: opts.modes || ["motion-ads"],
      scriptMode: opts.scriptMode || "collaborative",
      workflow: opts.workflow || (opts.voiceProvider && opts.voiceProvider !== "none" ? "audio-first" : "visual-first"),
      visualStyle: opts.visualStyle || "modern-dr-ads",
      voiceProvider: opts.voiceProvider || "none",
      voiceProfile: opts.voiceProfile || "",
      language: opts.language || "id-ID",
      platform: opts.platform || "meta-ads",
      objective: opts.objective || "conversion",
      skipGates: [],
    },
    gates: Object.fromEntries(Object.keys(GATES).map((g) => [g, { status: "pending" }])),
    artifacts: {},
    approvals: { paidApi: [], externalActions: [] },
    assets: [],
    errors: [],
    renders: [],
    history: [],
  };
  if (p.config.scriptMode === "autonomous") p.config.skipGates = [1, 2, 3];
  logEvent(p, "created", { config: p.config });
  writeFileSync(join(dir, "project.json"), "{}");
  return saveProject(p);
}

export function listProjects() {
  const root = join(homeDir(), "projects");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((d) => existsSync(join(root, d, "project.json")))
    .map((d) => {
      const p = JSON.parse(readFileSync(join(root, d, "project.json"), "utf8"));
      return { id: p.id, name: p.name, phase: p.phase, updatedAt: p.updatedAt };
    })
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export function recordArtifact(p, name) {
  const def = ARTIFACTS[name];
  if (!def) throw new Error(`Unknown artifact "${name}". Known: ${Object.keys(ARTIFACTS).join(", ")}`);
  const file = join(projectDir(p.id), def.path);
  if (!existsSync(file)) throw new Error(`Artifact file missing: ${def.path}`);
  if (def.schema) {
    const { valid, errors } = validate(JSON.parse(readFileSync(file, "utf8")), loadSchema(def.schema));
    if (!valid) throw new Error(`${def.path} fails ${def.schema} schema:\n  ${errors.slice(0, 25).join("\n  ")}`);
  }
  const upstream = {};
  for (const d of def.deps) if (p.artifacts[d]) upstream[d] = p.artifacts[d].hash;
  const prev = p.artifacts[name];
  const hash = sha256File(file);
  p.artifacts[name] = { path: def.path, hash, recordedAt: now(), upstream, version: (prev?.version || 0) + (prev?.hash === hash ? 0 : 1) };
  logEvent(p, "artifact", { name, hash, changed: prev?.hash !== hash });
  return p.artifacts[name];
}

// Returns { name: reason } for every artifact that is out of date.
export function staleArtifacts(p) {
  const stale = {};
  const dir = projectDir(p.id);
  const changedOnDisk = (name) => {
    const a = p.artifacts[name];
    if (!a) return false;
    const file = join(dir, a.path);
    return !existsSync(file) || sha256File(file) !== a.hash;
  };
  const visit = (name, seen = new Set()) => {
    if (name in stale) return Boolean(stale[name]);
    if (seen.has(name)) return false;
    seen.add(name);
    const a = p.artifacts[name];
    if (!a) return false;
    if (changedOnDisk(name)) {
      stale[name] = "file changed since it was recorded";
      return true;
    }
    for (const d of ARTIFACTS[name].deps) {
      const up = p.artifacts[d];
      if (!up) continue;
      if (visit(d, seen) || a.upstream[d] !== up.hash) {
        stale[name] = `upstream "${d}" changed`;
        return true;
      }
    }
    stale[name] = null;
    return false;
  };
  for (const name of Object.keys(ARTIFACTS)) visit(name);
  return Object.fromEntries(Object.entries(stale).filter(([, v]) => v));
}

export function gateState(p, n) {
  const g = p.gates[n];
  if (p.config.skipGates?.includes(Number(n))) return { ...g, effective: "skipped" };
  if (g.status !== "approved") return { ...g, effective: g.status };
  const stale = staleArtifacts(p);
  for (const name of GATES[n].covers) {
    const a = p.artifacts[name];
    if (a && g.hashes?.[name] && (g.hashes[name] !== a.hash || stale[name])) {
      return { ...g, effective: "invalidated", reason: `${name} changed after approval` };
    }
  }
  return { ...g, effective: "approved" };
}

export function setGate(p, n, action, note = "") {
  if (!GATES[n]) throw new Error(`Gate must be 1-4`);
  const map = { approve: "approved", revise: "revision-requested", reject: "rejected", request: "awaiting-approval" };
  const status = map[action];
  if (!status) throw new Error(`Gate action must be one of ${Object.keys(map).join(", ")}`);
  const g = { status, at: now(), note };
  if (status === "approved") {
    // previous gates must be satisfied first
    for (let i = 1; i < Number(n); i++) {
      const prev = gateState(p, i).effective;
      if (!["approved", "skipped"].includes(prev)) throw new Error(`Gate ${i} (${GATES[i].name}) is ${prev}; approve it before gate ${n}`);
    }
    const missing = GATES[n].covers.filter((a) => !p.artifacts[a]);
    if (missing.length) throw new Error(`Cannot approve gate ${n}: artifacts not recorded: ${missing.join(", ")}`);
    g.hashes = Object.fromEntries(GATES[n].covers.map((a) => [a, p.artifacts[a].hash]));
  }
  p.gates[n] = g;
  if (status === "revision-requested" || status === "rejected") p.phase = "REVISION_REQUIRED";
  logEvent(p, "gate", { gate: Number(n), status, note });
  return g;
}

export function canFinalRender(p) {
  const blockers = [];
  for (const n of Object.keys(GATES)) {
    const s = gateState(p, n).effective;
    if (!["approved", "skipped"].includes(s)) blockers.push(`Gate ${n} (${GATES[n].name}): ${s}`);
  }
  const stale = staleArtifacts(p);
  for (const a of ["manifest", "composition"]) if (stale[a]) blockers.push(`${a} is stale: ${stale[a]}`);
  return { ok: blockers.length === 0, blockers };
}

export function nextStep(p) {
  const order = [
    ["brief", "strategy", "/motionlisa:strategy — buat creative brief & strategy"],
    ["masterScript", "script", "/motionlisa:script — tulis master script"],
    ["avScript", "script", "/motionlisa:script — susun audiovisual script"],
    ["storyboard", "storyboard", "/motionlisa:storyboard — storyboard & design bible"],
    ["manifest", "storyboard", "/motionlisa:storyboard — production manifest"],
    ["composition", "produce", "/motionlisa:produce — compile ke HyperFrames"],
    ["preview", "preview", "/motionlisa:preview — draft render untuk Gate 4"],
    ["final", "render", "/motionlisa:render — final render"],
  ];
  // gate that must be passed before an artifact may be produced
  const gateBefore = { masterScript: 1, avScript: 2, manifest: 3, composition: 3, final: 4 };
  const stale = staleArtifacts(p);
  for (const [name, , text] of order) {
    if (!p.artifacts[name] || stale[name]) {
      const g = gateBefore[name];
      if (g) {
        const s = gateState(p, g).effective;
        if (!["approved", "skipped"].includes(s)) return `Menunggu Gate ${g} (${GATES[g].name}) — status: ${s}`;
      }
      return text;
    }
  }
  return p.phase === "COMPLETED" ? "Selesai. /motionlisa:revise untuk revisi." : "/motionlisa:review — jalankan QC";
}

export function recordPaidApproval(p, { provider, estimate, note }) {
  const entry = { at: now(), provider, estimate, note };
  p.approvals.paidApi.push(entry);
  logEvent(p, "paid-api-approved", entry);
  return entry;
}

export function hasPaidApproval(p, provider) {
  return p.approvals.paidApi.some((a) => a.provider === provider);
}

export function logError(p, step, message) {
  const e = { at: now(), step, message: String(message).slice(0, 2000) };
  p.errors.push(e);
  logEvent(p, "error", { step });
  return e;
}
