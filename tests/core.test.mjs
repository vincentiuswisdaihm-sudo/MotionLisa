// Functional tests for MotionLisa core (node --test). No network, no rendering.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
process.env.MOTIONLISA_HOME = mkdtempSync(join(tmpdir(), "ml-test-"));
process.env.MOTIONLISA_DATA = mkdtempSync(join(tmpdir(), "ml-data-"));

const S = await import("../scripts/lib/state.mjs");
const { validate, loadSchema } = await import("../scripts/lib/schema.mjs");
const { compileManifest, lintManifest, toSrt, contrast } = await import("../scripts/lib/compiler.mjs");
const { expandVariations } = await import("../scripts/lib/factory.mjs");
const EXAMPLE = JSON.parse(readFileSync(join(ROOT, "examples/test-a-kinetic/production-manifest.json"), "utf8"));

test("schema validator: types, required, enum, pattern, $ref", () => {
  const schema = loadSchema("production-manifest");
  assert.equal(validate(EXAMPLE, schema).valid, true);
  const bad = structuredClone(EXAMPLE);
  bad.scenes[0].id = "Bad Id";
  bad.scenes[0].layers[0].motion.preset = "explode";
  delete bad.output.fps;
  const r = validate(bad, schema);
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.includes("fps")));
  assert.ok(r.errors.some((e) => e.includes("pattern") || e.includes("match")));
  assert.ok(r.errors.some((e) => e.includes("one of")));
});

test("project lifecycle: create, gates in order, record, invalidation", () => {
  const p = S.createProject({ name: "Unit Test", duration: 15 });
  assert.equal(p.phase, "DRAFT");
  assert.equal(p.config.width, 1080);
  const dir = S.projectDir(p.id);
  for (const d of S.PROJECT_DIRS) assert.ok(existsSync(join(dir, d)), d);

  // gate 2 cannot be approved before gate 1
  writeFileSync(join(dir, "scripts/master-script.json"), JSON.stringify({ projectId: p.id, framework: "PAS", language: "id-ID", beats: [{ id: "b1", role: "hook", vo: "Halo" }], cta: "Beli", claims: [] }));
  S.recordArtifact(p, "masterScript");
  assert.throws(() => S.setGate(p, 2, "approve"), /Gate 1/);

  // gate 1 needs recorded brief + strategy
  assert.throws(() => S.setGate(p, 1, "approve"), /not recorded/);
  writeFileSync(join(dir, "brief/creative-brief.json"), JSON.stringify({ projectId: p.id, product: { name: "X" }, objective: "conversion", audience: { who: "guru", awareness: "problem-aware" }, platform: "meta", angle: "a", facts: { verified: [], assumptions: [], suggestions: [] } }));
  writeFileSync(join(dir, "strategy/creative-strategy.md"), "# v1");
  S.recordArtifact(p, "brief");
  S.recordArtifact(p, "strategy");
  S.setGate(p, 1, "approve", "ok");
  assert.equal(S.gateState(p, 1).effective, "approved");

  // masterScript recorded before strategy existed -> now its upstream changed => stale
  S.recordArtifact(p, "masterScript");
  assert.deepEqual(Object.keys(S.staleArtifacts(p)), []);

  // editing the strategy invalidates gate 1 and makes the master script stale
  writeFileSync(join(dir, "strategy/creative-strategy.md"), "# v2");
  assert.equal(S.gateState(p, 1).effective, "invalidated");
  S.recordArtifact(p, "strategy");
  assert.ok(S.staleArtifacts(p).masterScript);
  assert.equal(S.canFinalRender(p).ok, false);
  S.saveProject(p);
});

test("invalid artifact is rejected by schema on record", () => {
  const p = S.createProject({ name: "Schema Reject" });
  writeFileSync(join(S.projectDir(p.id), "scripts/av-script.json"), JSON.stringify({ projectId: p.id, workflow: "sideways", scenes: [] }));
  assert.throws(() => S.recordArtifact(p, "avScript"), /schema/);
});

test("compiler: HyperFrames contract essentials", () => {
  const out = mkdtempSync(join(tmpdir(), "ml-comp-"));
  const res = compileManifest(EXAMPLE, out, {});
  assert.equal(res.scenes, EXAMPLE.scenes.length);
  const index = readFileSync(join(out, "index.html"), "utf8");
  assert.match(index, /data-composition-id="main"/);
  assert.match(index, /window\.__timelines\["main"\]/);
  for (const s of EXAMPLE.scenes) {
    const f = readFileSync(join(out, "compositions", `${s.id}.html`), "utf8");
    assert.match(f, /^<template>/);
    assert.match(f, new RegExp(`data-composition-id="${s.id}"`));
    assert.match(f, new RegExp(`window\\.__timelines\\["${s.id}"\\] = tl;`));
    assert.match(index, new RegExp(`id="${s.id}" data-composition-id="${s.id}"`));
    assert.doesNotMatch(f, /Math\.random|Date\.now|setTimeout|setInterval|repeat: -1|\.play\(\)/);
    assert.doesNotMatch(f, /tl\.from\(/);
  }
  assert.match(index, /\{\{|MotionLisa/); // variable substituted somewhere
  const s03 = readFileSync(join(out, "compositions", "s03-solution.html"), "utf8");
  assert.match(s03, /MotionLisa/);
  assert.doesNotMatch(s03, /\{\{brand\}\}/);
});

test("compiler lint: safe areas, reading time, first frame, contrast", () => {
  const m = structuredClone(EXAMPLE);
  m.scenes[0].layers.push({ id: "s01-bad", type: "text", role: "body", text: "kata kata kata kata kata kata kata kata", box: [2, 85, 96, 10], start: 2.5, duration: 0.4, color: "#EEEEEE" });
  m.scenes[0].layers.forEach((l) => (l.motion = { preset: "fade" }));
  const w = lintManifest(m).join("\n");
  assert.match(w, /safe-area/);
  assert.match(w, /platform-ui/);
  assert.match(w, /reading-time/);
  assert.match(w, /first-frame/);
  assert.match(w, /contrast/);
  assert.ok(contrast("#000000", "#FFFFFF") > 20);
});

test("srt formatting", () => {
  assert.equal(toSrt([{ start: 0, end: 1.5, text: "Halo" }, { start: 61.25, end: 3725.5, text: "Dua" }]), "1\n00:00:00,000 --> 00:00:01,500\nHalo\n\n2\n00:01:01,250 --> 01:02:05,500\nDua\n");
});

test("creative factory: 3 hooks x 2 bodies x 2 CTA x 2 formats = 24", () => {
  const out = mkdtempSync(join(tmpdir(), "ml-fac-"));
  const mk = (p, n) => Array.from({ length: n }, (_, i) => ({ id: `${p}${i + 1}`, values: { [p === "h" ? "brand" : p === "b" ? "body" : "cta"]: `${p}${i + 1}` } }));
  const vm = expandVariations(EXAMPLE, { dimensions: { hook: mk("h", 3), body: mk("b", 2), cta: mk("c", 2) }, formats: ["9:16", "1:1"] }, { outDir: out });
  assert.equal(vm.estimate.outputs, 24);
  assert.equal(readdirSync(out).filter((d) => d !== "variation-manifest.json").length, 24);
  const sq = JSON.parse(readFileSync(join(out, "h1_b1_c1_1x1", "production-manifest.json"), "utf8"));
  assert.equal(sq.output.height, 1080);
  assert.equal(sq.variables.find((v) => v.id === "cta").default, "c1");
  assert.throws(() => expandVariations(EXAMPLE, { dimensions: { hook: mk("h", 3) }, maxOutputs: 2 }, {}), /maxOutputs/);
});

test("CLI: final render is blocked until gates pass", () => {
  const ml = (...a) => spawnSync("node", [join(ROOT, "scripts/ml.mjs"), ...a], { encoding: "utf8", env: process.env });
  const init = ml("init", "--name", "CLI Gate", "--json");
  assert.equal(init.status, 0, init.stderr);
  const id = JSON.parse(init.stdout).id;
  const r = ml("render", id);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /diblokir/);
  const c = ml("compile", id);
  assert.equal(c.status, 3);
  assert.match(c.stderr, /Gate 3/);
  const st = ml("status", id, "--json");
  assert.equal(JSON.parse(st.stdout).phase, "DRAFT");
});
