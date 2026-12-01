// Doctor + setup for MotionLisa integrations. Installs only into the MotionLisa
// data dir (MOTIONLISA_DATA, default ~/.motionlisa). Never global, never sudo.

import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, cpSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { run } from "./media.mjs";

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DEFAULTS = JSON.parse(readFileSync(join(PLUGIN_ROOT, "config", "defaults.json"), "utf8"));
export const REGISTRY = JSON.parse(readFileSync(join(PLUGIN_ROOT, "config", "integrations.json"), "utf8")).integrations;

export function dataDir() {
  const d = process.env.MOTIONLISA_DATA || join(homedir(), ".motionlisa");
  mkdirSync(d, { recursive: true });
  return d;
}

const firstLine = (s) => String(s).trim().split("\n")[0];

function hfCmd(args) {
  return ["--yes", `hyperframes@${DEFAULTS.hyperframesVersion}`, ...args];
}

export function hyperframes(args, cwd) {
  return run("npx", hfCmd(args), { cwd, env: { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" } });
}

function statusOf(i, d) {
  const has = (p) => existsSync(join(d, p));
  switch (i.kind) {
    case "binary":
    case "cli": {
      const [cmd, ...args] = i.check.split(" ");
      const r = run(cmd, args);
      return r.code === 0 ? { status: "VERIFIED", detail: firstLine(r.stdout || r.stderr) } : { status: i.required ? "NEEDS_INSTALLATION" : "OPTIONAL", detail: "tidak ditemukan" };
    }
    case "api": {
      const key = (i.env || []).find((k) => process.env[k]);
      if (!i.env) return { status: "AVAILABLE", detail: `lewat ${i.via}` };
      return key ? { status: "AVAILABLE", detail: `${key} terpasang (nilai disembunyikan) · ${i.paid ? "BERBAYAR, butuh approval per project" : ""}` } : { status: "NEEDS_CONFIGURATION", detail: `set ${i.env.join(" atau ")} di environment` };
    }
    case "vendor":
      return has(i.dest) ? { status: "INSTALLED", detail: i.dest } : { status: "OPTIONAL", detail: "CDN dipakai; `setup gsap` untuk render offline" };
    case "python":
      return has(i.bin) ? { status: "INSTALLED", detail: i.bin } : { status: i.required ? "NEEDS_INSTALLATION" : "OPTIONAL", detail: `ml setup ${i.id}` };
    default: {
      if (!has(i.entry)) return { status: i.required ? "NEEDS_INSTALLATION" : "OPTIONAL", detail: `ml setup ${i.id}` };
      if (i.python && !has(join(i.python.venv, "bin", "python"))) return { status: "NEEDS_INSTALLATION", detail: "venv Python belum dibuat" };
      if (i.id === "real-sfx") {
        const cfg = join(d, i.dest, "skills/real-sfx/config.json");
        const libs = existsSync(cfg) ? JSON.parse(readFileSync(cfg, "utf8")).libraries || [] : [];
        return { status: libs.length ? "INSTALLED" : "NEEDS_CONFIGURATION", detail: libs.length ? `${libs.length} library` : "terpasang; hanya uisfx CC0 (belum ada library SFX pribadi)" };
      }
      return { status: "INSTALLED", detail: i.entry };
    }
  }
}

export function doctor({ deep = false } = {}) {
  const d = dataDir();
  const rows = [];
  const node = process.versions.node.split(".").map(Number);
  rows.push({ id: "node", required: true, status: node[0] > 22 || (node[0] === 22 && node[1] >= 19) ? "VERIFIED" : "INCOMPATIBLE", detail: `v${process.versions.node} (butuh ≥22.19)` });
  const py = run("python3", ["--version"]);
  rows.push({ id: "python3", required: false, status: py.code === 0 ? "VERIFIED" : "OPTIONAL", detail: firstLine(py.stdout || py.stderr) || "tidak ada" });
  for (const i of REGISTRY) rows.push({ id: i.id, required: Boolean(i.required), ...statusOf(i, d) });
  let hfDoctor = null;
  if (deep) {
    const r = hyperframes(["doctor"], d);
    hfDoctor = (r.stdout + r.stderr).split("\n").filter((l) => /[✓✗]/.test(l)).map((l) => l.trim());
    const chrome = hfDoctor.find((l) => /Chrome/.test(l));
    rows.push({ id: "chrome (hyperframes)", required: true, status: chrome?.startsWith("✓") ? "VERIFIED" : "NEEDS_INSTALLATION", detail: chrome || "jalankan `npx hyperframes browser ensure`" });
  }
  const blocked = rows.filter((r) => r.required && !["VERIFIED", "INSTALLED", "AVAILABLE"].includes(r.status));
  return { dataDir: d, rows, hyperframesDoctor: hfDoctor, ready: blocked.length === 0, blocked: blocked.map((b) => b.id) };
}

function gitFetch(i, d) {
  const dest = join(d, i.dest);
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  const steps = [
    ["git", ["init", "-q"]],
    ["git", ["remote", "add", "origin", i.repo]],
  ];
  if (i.sparse) steps.push(["git", ["sparse-checkout", "set", "--no-cone", ...i.sparse.map((s) => `/${s}/`)]]);
  steps.push(["git", ["fetch", "-q", "--depth", "1", "origin", i.ref]]);
  for (const [c, a] of steps) {
    const r = run(c, a, { cwd: dest });
    if (r.code !== 0) {
      // short SHAs can't be fetched directly from GitHub: fall back to a shallow clone of the default branch
      if (a[0] === "fetch") {
        rmSync(dest, { recursive: true, force: true });
        const c2 = run("git", ["clone", "-q", "--depth", "50", ...(i.sparse ? ["--filter=blob:none", "--sparse"] : []), i.repo, dest]);
        if (c2.code !== 0) throw new Error(`git clone ${i.repo} gagal: ${c2.stderr}`);
        if (i.sparse) run("git", ["sparse-checkout", "set", "--no-cone", ...i.sparse.map((s) => `/${s}/`)], { cwd: dest });
        const co = run("git", ["checkout", "-q", i.ref], { cwd: dest });
        if (co.code !== 0) throw new Error(`commit ${i.ref} tidak ditemukan di ${i.repo}: ${co.stderr}`);
        return run("git", ["rev-parse", "--short", "HEAD"], { cwd: dest }).stdout.trim();
      }
      throw new Error(`${c} ${a.join(" ")} gagal: ${r.stderr}`);
    }
  }
  run("git", ["checkout", "-q", "FETCH_HEAD"], { cwd: dest });
  return run("git", ["rev-parse", "--short", "HEAD"], { cwd: dest }).stdout.trim();
}

function venv(d, rel, pkgs) {
  const v = join(d, rel);
  if (!existsSync(join(v, "bin", "python"))) {
    const r = run("python3", ["-m", "venv", v]);
    if (r.code !== 0) throw new Error(`python3 -m venv gagal: ${r.stderr}`);
  }
  const pip = join(v, "bin", "pip");
  run(pip, ["install", "-q", "--upgrade", "pip"]);
  const r = run(pip, ["install", "-q", ...pkgs]);
  if (r.code !== 0) throw new Error(`pip install gagal: ${r.stderr.slice(-1500)}`);
  return v;
}

export function setup(id) {
  const d = dataDir();
  const i = REGISTRY.find((x) => x.id === id);
  if (!i) throw new Error(`Integrasi tidak dikenal: ${id}. Pilihan: ${REGISTRY.map((x) => x.id).join(", ")}`);
  const log = [];
  if (i.id === "hyperframes-cli") {
    const r = hyperframes(["--version"], d);
    if (r.code !== 0) throw new Error(r.stderr);
    log.push(`hyperframes ${r.stdout.trim()} (npx cache)`);
    return { id, log };
  }
  if (i.kind === "vendor" && i.id === "gsap") {
    const tmp = join(d, "tmp-gsap");
    mkdirSync(tmp, { recursive: true });
    const r = run("npm", ["pack", `gsap@${i.version}`, "--silent"], { cwd: tmp });
    if (r.code !== 0) throw new Error(`npm pack gsap gagal: ${r.stderr}`);
    const tgz = r.stdout.trim().split("\n").pop();
    run("tar", ["-xzf", tgz], { cwd: tmp });
    mkdirSync(join(d, "vendor"), { recursive: true });
    cpSync(join(tmp, "package", "dist", "gsap.min.js"), join(d, i.dest));
    const pkg = JSON.parse(readFileSync(join(tmp, "package", "package.json"), "utf8"));
    rmSync(tmp, { recursive: true, force: true });
    log.push(`gsap ${pkg.version} → ${i.dest} (license: ${pkg.license || "lihat package"})`);
    return { id, log };
  }
  if (i.kind === "api" || i.kind === "binary") {
    log.push(i.kind === "api" ? `Tidak perlu install. ${i.env ? `Set ${i.env.join(" / ")} di environment.` : ""}` : `Pasang ${i.id} lewat package manager OS (butuh izin Anda).`);
    return { id, log };
  }
  if (i.repo) log.push(`${i.repo} @ ${gitFetch(i, d)} → ${i.dest}`);
  if (i.python?.requirements) log.push(`venv ${venv(d, i.python.venv, ["-r", join(d, i.python.requirements)])}`);
  if (i.python?.pip) log.push(`venv ${venv(d, i.python.venv, [i.python.pip])}`);
  if (i.postInstall) {
    const r = run(i.postInstall[0], i.postInstall.slice(1), { cwd: join(d, i.dest) });
    log.push(`${i.postInstall.join(" ")} → exit ${r.code}`);
    if (r.code !== 0) throw new Error(r.stderr.slice(-1500));
  }
  if (i.postInstallPython) {
    const r = run("python3", i.postInstallPython, { cwd: join(d, i.dest) });
    log.push(`python3 ${i.postInstallPython.join(" ")} → exit ${r.code}`);
    if (r.code !== 0) log.push(r.stderr.slice(-800));
  }
  const lock = join(d, "integrations.lock.json");
  const locked = existsSync(lock) ? JSON.parse(readFileSync(lock, "utf8")) : {};
  locked[id] = { at: new Date().toISOString(), log };
  writeFileSync(lock, JSON.stringify(locked, null, 2) + "\n");
  return { id, log };
}

export function entryPath(id) {
  const i = REGISTRY.find((x) => x.id === id);
  if (!i?.entry) return null;
  const p = join(dataDir(), i.entry);
  return existsSync(p) ? p : null;
}

export function listSkillsUnder(id) {
  const i = REGISTRY.find((x) => x.id === id);
  const base = join(dataDir(), i.dest);
  const out = [];
  const walk = (dir, depth) => {
    if (depth > 6 || !existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name.startsWith(".git")) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (e.name === "SKILL.md") out.push(p);
    }
  };
  walk(base, 0);
  return out;
}
