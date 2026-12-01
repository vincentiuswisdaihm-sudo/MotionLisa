// Creative Factory: one approved manifest x variation matrix x formats -> N variant
// manifests + a variation manifest with resource estimates (shown before any batch render).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validate, loadSchema } from "./schema.mjs";
import { FORMATS } from "./state.mjs";

function cartesian(dims) {
  return Object.entries(dims).reduce(
    (acc, [dim, opts]) => acc.flatMap((combo) => opts.map((o) => [...combo, { dim, ...o }])),
    [[]],
  );
}

export function expandVariations(baseManifest, matrix, { outDir, lastRenderFactor, voiceProvider } = {}) {
  const v = validate(matrix, loadSchema("variations"));
  if (!v.valid) throw new Error(`variations.json tidak valid:\n  ${v.errors.join("\n  ")}`);
  const formats = matrix.formats?.length ? matrix.formats : [baseManifest.format || "9:16"];
  const combos = cartesian(matrix.dimensions);
  const total = combos.length * formats.length;
  if (matrix.maxOutputs && total > matrix.maxOutputs) throw new Error(`${total} output melebihi maxOutputs ${matrix.maxOutputs}`);
  const variants = [];
  const duration = baseManifest.output.duration ?? Math.max(...baseManifest.scenes.map((s) => s.start + s.duration));
  for (const combo of combos) {
    const values = Object.assign({}, ...combo.map((c) => c.values));
    const comboId = combo.map((c) => c.id).join("_");
    for (const fmt of formats) {
      const [width, height] = FORMATS[fmt];
      const id = `${comboId}_${fmt.replace(":", "x")}`;
      const m = structuredClone(baseManifest);
      m.format = fmt;
      m.output = { ...m.output, width, height };
      m.variables = (m.variables || []).map((x) => (x.id in values ? { ...x, default: values[x.id] } : x));
      for (const [k, val] of Object.entries(values)) if (!m.variables.some((x) => x.id === k)) m.variables.push({ id: k, type: typeof val === "number" ? "number" : "string", label: k, default: val });
      if (outDir) {
        mkdirSync(join(outDir, id), { recursive: true });
        writeFileSync(join(outDir, id, "production-manifest.json"), JSON.stringify(m, null, 2) + "\n");
      }
      const chars = Object.values(values).filter((x) => typeof x === "string").join(" ").length;
      variants.push({ id, format: fmt, values, voChars: chars });
    }
  }
  const factor = lastRenderFactor || 1.5; // render seconds per video second (measured on last render when known)
  const est = {
    outputs: total,
    renderMinutes: Math.round(((total * duration * factor) / 60) * 10) / 10,
    storageMB: Math.round(total * duration * (8 / 8) * 10) / 10, // ~8 Mbps delivery
    apiCharacters: voiceProvider && voiceProvider !== "none" ? variants.reduce((a, b) => a + b.voChars, 0) : 0,
    paidApi: Boolean(voiceProvider && voiceProvider !== "none"),
    note: "Estimasi kasar. Render lokal tidak berbiaya API; TTS dihitung per karakter oleh provider.",
  };
  const manifest = { createdAt: new Date().toISOString(), duration, formats, dimensions: Object.keys(matrix.dimensions), estimate: est, variants };
  if (outDir) writeFileSync(join(outDir, "variation-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return manifest;
}
