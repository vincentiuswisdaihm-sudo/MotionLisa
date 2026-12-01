// Production Compiler: MotionLisa production-manifest.json -> HyperFrames project.
// Output follows the HyperFrames composition contract (skills/hyperframes/SKILL.md,
// references/format.md): root index.html mounts one sub-composition per scene from
// compositions/, every timed element is a .clip with data-start/data-duration,
// one paused GSAP timeline per composition registered on window.__timelines.

import { mkdirSync, writeFileSync, existsSync, cpSync, readFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { presetCode, exitCode, transitionCode } from "./presets.mjs";
import { validate, loadSchema } from "./schema.mjs";
import { probe } from "./media.mjs";

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const GSAP_VERSION = "3.15.0";
export const GSAP_CDN = `https://cdn.jsdelivr.net/npm/gsap@${GSAP_VERSION}/dist/gsap.min.js`;
export const BUNDLED_FONTS = [
  "Inter", "Montserrat", "Outfit", "Nunito", "Oswald", "League Gothic", "Archivo Black", "Space Mono",
  "IBM Plex Mono", "JetBrains Mono", "EB Garamond", "Playfair Display", "Source Code Pro", "Noto Sans JP",
  "Roboto", "Open Sans", "Lato", "Poppins",
];
const ROLE = {
  display: { size: 0.085, weight: 900, lh: 1.0, font: "display" },
  headline: { size: 0.062, weight: 800, lh: 1.05, font: "display" },
  body: { size: 0.036, weight: 500, lh: 1.3, font: "body" },
  caption: { size: 0.03, weight: 700, lh: 1.25, font: "body" },
  label: { size: 0.026, weight: 700, lh: 1.2, font: "body" },
};

// WCAG relative luminance / contrast, used to pick readable ink on coloured fills.
function lum(hex) {
  let h = String(hex).replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  if (!/^#[0-9a-f]{3,6}$/i.test(a) || !/^#[0-9a-f]{3,6}$/i.test(b)) return 21;
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export function readableOn(bg, palette) {
  return contrast(palette.ink, bg) >= contrast(palette.ground, bg) ? palette.ink : palette.ground;
}

// Platform UI-safe bands for vertical video, from HyperFrames core/src/safeAreas.ts
// (TikTok stepped right edge, Meta Reels, YouTube Shorts), in % of the frame: [top, bottom, left, right].
export const VERTICAL_SAFE_BANDS = {
  tiktok: [[12.5, 43.75, 11.1, 88.9], [43.75, 65.6, 11.1, 72.2]],
  reels: [[14, 65, 6, 94]],
  shorts: [[15, 65, 4.4, 82.2]],
};
function inBands(box, bands) {
  const [x, y, w, h] = box;
  const top = y, bottom = y + h, left = x, right = x + w;
  // every vertical slice of the box must sit inside a band that covers it
  for (let t = top; t < bottom - 1e-6; ) {
    const b = bands.find((bd) => t >= bd[0] - 1e-6 && t < bd[1]);
    if (!b || left < b[2] - 1e-6 || right > b[3] + 1e-6) return false;
    t = b[1];
  }
  return true;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r3 = (v) => Number(Number(v).toFixed(3));

export function loadStyles() {
  return JSON.parse(readFileSync(join(PLUGIN_ROOT, "libraries", "visual-styles", "styles.json"), "utf8")).styles;
}

export function resolveStyle(manifestStyle) {
  const base = loadStyles().find((s) => s.id === manifestStyle.id);
  if (!base && !manifestStyle.palette) throw new Error(`Unknown style "${manifestStyle.id}" and no palette given`);
  return {
    id: manifestStyle.id,
    palette: { ...(base?.palette || {}), ...(manifestStyle.palette || {}) },
    fonts: { ...(base?.fonts || { display: "Inter", body: "Inter" }), ...(manifestStyle.fonts || {}) },
    fontFaces: manifestStyle.fontFaces || [],
    radius: manifestStyle.radius ?? base?.radius ?? 12,
    motion: base?.motion || { ease: "power3.out", preset: "fade", transition: "cut" },
    texture: base?.texture || "none",
  };
}

function color(v, palette, fallback) {
  if (!v) return fallback;
  if (palette[v]) return palette[v];
  return v;
}

function substitute(text, vars) {
  return String(text ?? "").replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function boxFor(layer, format) {
  return (format && layer.boxByFormat?.[format]) || layer.box || [0, 0, 100, 100];
}

function textHtml(text, highlight = [], split) {
  const hl = new Set(highlight.map((w) => w.toLowerCase()));
  const lines = String(text).split("\n");
  return lines
    .map((line) =>
      line
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => {
          const bare = w.replace(/[.,!?;:"'()]/g, "").toLowerCase();
          const cls = [split ? "w" : "", hl.has(bare) ? "hl" : ""].filter(Boolean).join(" ");
          return cls ? `<span class="${cls}">${esc(w)}</span>` : esc(w);
        })
        .join(" "),
    )
    .join("<br/>");
}

function texturePattern(kind, ink) {
  switch (kind) {
    case "grid":
      return `background-image: linear-gradient(${ink}14 1px, transparent 1px), linear-gradient(90deg, ${ink}14 1px, transparent 1px); background-size: 72px 72px;`;
    case "dots":
      return `background-image: radial-gradient(${ink}22 2px, transparent 2.5px); background-size: 36px 36px;`;
    case "grain":
      return `background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7'/></filter><rect width='200' height='200' filter='url(%23n)' opacity='0.08'/></svg>");`;
    default:
      return "";
  }
}

// Greedy Studio-lane assignment: clips that never overlap share a lane.
function assignLanes(items, base = 1) {
  const lanes = [];
  for (const it of [...items].sort((a, b) => a.start - b.start)) {
    let i = lanes.findIndex((end) => end <= it.start + 1e-6);
    if (i === -1) {
      lanes.push(0);
      i = lanes.length - 1;
    }
    lanes[i] = it.start + it.duration;
    it.lane = base + i;
  }
  return items;
}

function layerMarkup(L, ctx) {
  const { W, H, style, format, vars, sceneId } = ctx;
  const [bx, by, bw, bh] = boxFor(L, format);
  const left = r3((bx / 100) * W), top = r3((by / 100) * H), width = r3((bw / 100) * W), height = r3((bh / 100) * H);
  const just = { start: "flex-start", center: "center", end: "flex-end" };
  const align = L.align || "center", valign = L.valign || "center";
  const short = Math.min(W, H);
  const pal = style.palette;
  const preset = L.motion?.preset;
  const id = L.id;
  const timing = `data-start="${r3(L.start)}" data-duration="${r3(L.duration)}" data-track-index="${L.lane}"`;
  const wrapStyle = [
    `left:${left}px`, `top:${top}px`, `width:${width}px`, `height:${height}px`,
    `justify-content:${just[align]}`, `align-items:${just[valign]}`, `text-align:${align === "center" ? "center" : align === "end" ? "right" : "left"}`,
    `z-index:${L.z ?? ctx.zi}`, preset === "rotate-3d" ? "perspective:1400px" : "",
  ].filter(Boolean).join(";");
  const extras = [];
  if (preset === "ui-interaction") extras.push(`<div id="${id}-ring" class="ml-ring" style="border-color:${pal.accent}"></div>`);
  // decorative shapes that bleed off-canvas on purpose opt out of the overflow audit (HyperFrames format.md)
  const bleed = L.type === "shape" && (bx < 0 || by < 0 || bx + bw > 100 || by + bh > 100) ? " data-layout-allow-overflow" : "";
  const open = (inner, innerStyle = "", innerClass = "") =>
    `<div id="${id}" class="clip ml-layer" ${timing}${bleed} style="${wrapStyle}">\n        <div id="${id}-in" class="ml-in ${innerClass}" style="${innerStyle}">${inner}</div>${extras.join("")}\n      </div>`;

  switch (L.type) {
    case "text": {
      const role = ROLE[L.role || "headline"];
      const size = L.size || Math.round(role.size * short);
      const font = style.fonts[role.font];
      const s = [
        `font-family:'${font}'`, `font-size:${size}px`, `font-weight:${L.weight || role.weight}`, `line-height:${role.lh}`,
        `color:${color(L.color, pal, pal.ink)}`, L.background ? `background:${color(L.background, pal)};padding:0.25em 0.45em;border-radius:${style.radius}px` : "",
        L.uppercase ? "text-transform:uppercase" : "", "letter-spacing:-0.01em",
      ].filter(Boolean).join(";");
      return open(textHtml(substitute(L.text, vars), L.highlight, preset === "kinetic-type"), s, "ml-text");
    }
    case "image": {
      const fit = L.fit || "contain";
      if (preset === "scroll-simulation")
        return open(`<img class="scroll" src="${esc(L.src)}" alt="" style="width:100%;height:auto;display:block"/>`, `width:100%;height:100%;overflow:hidden;border-radius:${L.radius ?? style.radius}px;${L.shadow ? "box-shadow:0 30px 60px rgba(0,0,0,0.25)" : ""}`);
      const shine = preset === "logo-reveal" ? `<div id="${id}-shine" class="ml-shine"></div>` : "";
      return open(`<img src="${esc(L.src)}" alt="" style="width:100%;height:100%;object-fit:${fit};display:block"/>${shine}`, `width:100%;height:100%;position:relative;overflow:hidden;border-radius:${L.radius ?? 0}px;${L.shadow ? "box-shadow:0 30px 60px rgba(0,0,0,0.25)" : ""}`);
    }
    case "video":
      // The <video> itself is the timed element (contract rule 7/8); only opacity may animate.
      return `<video id="${id}" class="clip" ${timing} muted playsinline src="${esc(L.src)}" style="position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;object-fit:${L.fit || "cover"};z-index:${L.z ?? ctx.zi};border-radius:${L.radius ?? 0}px"></video>`;
    case "shape": {
      const shape = L.shape || "rect";
      const radius = shape === "circle" ? "50%" : `${L.radius ?? style.radius}px`;
      return open("", `width:100%;height:${shape === "line" ? "6px" : "100%"};background:${color(L.fill, pal, pal.accent)};border-radius:${radius}`);
    }
    case "counter": {
      const size = L.size || Math.round(ROLE.display.size * 1.6 * short);
      return open(`<span class="num"></span>`, `font-family:'${style.fonts.display}';font-size:${size}px;font-weight:900;line-height:1;color:${color(L.color, pal, pal.accent)};font-variant-numeric:tabular-nums;white-space:nowrap`, "ml-text");
    }
    case "chart": {
      const data = L.data || [];
      const max = Math.max(...data.map((d) => d.value), 1);
      const lab = Math.round(0.026 * short);
      const cols = data
        .map(
          (d) => `<div class="col"><div class="bar-val" style="font-size:${lab}px">${esc(d.value.toLocaleString("id-ID"))}</div><div class="bar" style="height:${r3((d.value / max) * 78)}%;background:${color(d.color, pal, pal.accent)};border-radius:${style.radius}px ${style.radius}px 0 0"></div><div class="bar-label" style="font-size:${lab}px">${esc(d.label)}</div></div>`,
        )
        .join("");
      return open(cols, `width:100%;height:100%;display:flex;align-items:flex-end;gap:4%;font-family:'${style.fonts.body}';color:${pal.ink}`, "ml-chart");
    }
    case "list": {
      const size = L.size || Math.round(ROLE.body.size * short);
      const icon = L.icon || "✓";
      const items = (L.items || [])
        .map((t) => `<div class="item"><span class="ico" style="background:${pal.accent};color:${readableOn(pal.accent, pal)}">${esc(icon)}</span><span>${esc(substitute(t, vars))}</span></div>`)
        .join("");
      return open(items, `display:flex;flex-direction:column;gap:${Math.round(size * 0.6)}px;font-family:'${style.fonts.body}';font-size:${size}px;font-weight:600;color:${color(L.color, pal, pal.ink)};text-align:left`, "ml-list");
    }
    case "cta": {
      const size = L.size || Math.round(0.045 * short);
      const sub = L.sub ? `<div class="cta-sub" style="font-size:${Math.max(Math.round(size * 0.6), Math.ceil(0.027 * short))}px;font-weight:700;color:${readableOn(ctx.sceneBg || pal.ground, pal)}">${esc(substitute(L.sub, vars))}</div>` : "";
      return open(`<div class="cta-btn" style="background:${color(L.background, pal, pal.accent)};color:${color(L.color, pal, pal.ground)};font-size:${size}px;border-radius:${Math.max(style.radius, 12)}px">${esc(substitute(L.text, vars))}</div>${sub}`, `display:flex;flex-direction:column;align-items:center;gap:16px;font-family:'${style.fonts.display}'`, "ml-cta");
    }
    case "cursor":
      return `<div id="${id}" class="clip ml-layer" ${timing} style="left:0;top:0;width:${W}px;height:${H}px;z-index:${L.z ?? 900};pointer-events:none" data-layout-ignore>
        <div id="${id}-in" class="ml-cursor"><div class="click" style="border-color:${pal.accent}"></div><svg class="cur" width="${Math.round(short * 0.05)}" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.6L20 11z" fill="${pal.ink}" stroke="${pal.ground}" stroke-width="1.5" stroke-linejoin="round"/></svg></div>
      </div>`;
    case "html":
      return open(substitute(L.html, vars), "width:100%;height:100%");
    default:
      throw new Error(`Unknown layer type ${L.type}`);
  }
}

function sceneFile(scene, ctx) {
  const { W, H, style, format } = ctx;
  const pal = style.palette;
  const sid = scene.id;
  const bg = scene.background || {};
  const ground = bg.gradient || color(bg.color, pal, pal.ground);
  const layers = scene.layers.map((L) => {
    const start = L.start ?? 0;
    const duration = L.duration ?? Math.max(0.1, scene.duration - start);
    if (start + duration > scene.duration + 1e-6) throw new Error(`Layer ${L.id} ends after scene ${sid} (${start + duration}s > ${scene.duration}s)`);
    return { ...L, start, duration };
  });
  assignLanes(layers, 1);
  const markup = [];
  const code = [];
  let zi = 1;
  if (bg.image) {
    markup.push(`<img id="${sid}-bgimg" class="clip" data-start="0" data-duration="${r3(scene.duration)}" data-track-index="0" src="${esc(bg.image)}" alt="" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover;z-index:0"/>`);
  }
  for (const L of layers) {
    markup.push(layerMarkup(L, { ...ctx, zi: zi++, sceneId: sid, sceneBg: bg.gradient ? pal.ground : ground }));
    const preset = L.motion?.preset || (L.type === "video" ? "fade" : style.motion.preset);
    const effective = L.type === "video" && preset !== "none" ? "fade" : preset;
    const sel = L.type === "video" ? `#${L.id}` : `#${L.id}-in`;
    const origin = { start: "0% 50%", end: "100% 50%" }[L.align] || "50% 50%";
    const c = presetCode(effective, { sel, id: L.id, start: L.start, layerDur: L.duration, motion: L.motion, ease: style.motion.ease, layer: L, W, H, origin });
    if (c) code.push(c);
    const ex = L.motion?.exit;
    if (ex && ex !== "none") code.push(exitCode(ex, { sel, start: L.start, layerDur: L.duration }));
  }
  const tr = scene.transition?.in || "cut";
  const trCode = transitionCode(tr, `#${sid}-stage`, scene.transition?.duration, pal.ground);
  if (trCode) code.unshift(trCode);
  if (scene.camera && scene.camera.preset !== "none") {
    code.push(presetCode(scene.camera.preset, { sel: `#${sid}-cam`, id: `${sid}-cam`, start: 0, layerDur: scene.duration, motion: scene.camera, ease: style.motion.ease, layer: {}, W, H }));
  }
  const texture = texturePattern(bg.texture || style.texture, pal.ink);
  return `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: ${ground}; }
    #${sid}-stage, #${sid}-cam { position: absolute; inset: 0; }
    #${sid}-tex { position: absolute; inset: 0; pointer-events: none; ${texture} }
    .ml-layer { position: absolute; display: flex; box-sizing: border-box; }
    .ml-in { position: relative; box-sizing: border-box; }
    .ml-text .w, .ml-text .hl { display: inline-block; }
    .ml-text .hl { color: ${pal.accent}; }
    .ml-list .item { display: flex; align-items: center; gap: 0.6em; }
    .ml-list .ico { display: inline-flex; align-items: center; justify-content: center; width: 1.5em; height: 1.5em; border-radius: 50%; font-size: 0.8em; flex: none; }
    .ml-chart .col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch; text-align: center; }
    .ml-chart .bar-val { font-weight: 800; margin-bottom: 8px; }
    .ml-chart .bar-label { margin-top: 10px; font-weight: 600; opacity: 0.8; }
    .ml-cta .cta-btn { padding: 0.55em 1.3em; font-weight: 900; box-shadow: 0 18px 40px rgba(0,0,0,0.18); }
    .ml-ring { position: absolute; inset: -6%; border: 6px solid; border-radius: 999px; opacity: 0; pointer-events: none; }
    .ml-shine { position: absolute; top: 0; bottom: 0; left: 0; width: 35%; mix-blend-mode: soft-light; background: linear-gradient(100deg, transparent, rgba(255,255,255,0.55), transparent); }
    .ml-cursor { position: absolute; left: 0; top: 0; }
    .ml-cursor .cur { display: block; }
    .ml-cursor .click { position: absolute; left: -40px; top: -40px; width: 80px; height: 80px; border: 5px solid; border-radius: 50%; opacity: 0; }
  </style>
  <div id="root" data-composition-id="${sid}" data-width="${W}" data-height="${H}">
    <div id="${sid}-stage">
      <div id="${sid}-tex"></div>
      <div id="${sid}-cam">
      ${markup.join("\n      ")}
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${code.join("\n    ")}
    window.__timelines["${sid}"] = tl;
  </script>
</template>
`;
}

function captionsFile(captions, ctx) {
  const { W, H, style } = ctx;
  const pal = style.palette;
  const short = Math.min(W, H);
  const size = Math.max(Math.round(0.034 * short), 30);
  const top = r3(((captions.position ?? (H > W ? 66 : 80)) / 100) * H);
  const cues = (captions.cues || []).map((c, i) => ({ ...c, id: `cap-${String(i + 1).padStart(3, "0")}`, start: c.start, duration: Math.max(0.2, c.end - c.start) }));
  assignLanes(cues, 1);
  const barStyle = captions.style === "plain" ? `color:${pal.ink};text-shadow:0 2px 10px rgba(0,0,0,0.35)` : `background:${pal.ink};color:${pal.ground};padding:0.25em 0.6em;border-radius:${Math.max(style.radius, 10)}px`;
  const markup = cues
    .map((c) => `<div id="${c.id}" class="clip cap" data-start="${r3(c.start)}" data-duration="${r3(c.duration)}" data-track-index="${c.lane}"><span id="${c.id}-in" class="cap-in" style="${barStyle}">${esc(c.text)}</span></div>`)
    .join("\n    ");
  const code = cues.map((c) => `tl.fromTo("#${c.id}-in", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, ${r3(c.start)});`).join("\n    ");
  return `<template>
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: ${r3(W * 0.1)}px; width: ${r3(W * 0.8)}px; top: ${top}px; display: flex; justify-content: center; text-align: center; }
    .cap-in { display: inline-block; font-family: '${style.fonts.body}'; font-weight: 800; font-size: ${size}px; line-height: 1.25; }
  </style>
  <div id="root" data-composition-id="captions" data-width="${W}" data-height="${H}" data-layout-allow-caption-zone>
    ${markup}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${code}
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
}

export function toSrt(cues = []) {
  const ts = (s) => {
    const ms = Math.round(s * 1000);
    const h = String(Math.floor(ms / 3600000)).padStart(2, "0");
    const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0");
    const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
    return `${h}:${m}:${sec},${String(ms % 1000).padStart(3, "0")}`;
  };
  return cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join("\n");
}

// Static checks the compiler can do before HyperFrames' own `check`.
export function lintManifest(m) {
  const warnings = [];
  const W = m.output.width, H = m.output.height, short = Math.min(W, H);
  const style = resolveStyle(m.style);
  for (const f of [style.fonts.display, style.fonts.body]) {
    if (!BUNDLED_FONTS.includes(f) && !style.fontFaces.some((x) => x.family === f)) warnings.push(`Font "${f}" bukan font bundled HyperFrames; tambahkan style.fontFaces`);
  }
  let prevEnd = 0;
  const sorted = [...m.scenes].sort((a, b) => a.start - b.start);
  for (const s of sorted) {
    if (s.start > prevEnd + 1e-6) warnings.push(`Celah kosong ${r3(prevEnd)}s–${r3(s.start)}s sebelum scene ${s.id}`);
    if (s.start < prevEnd - 1e-6) warnings.push(`Scene ${s.id} tumpang tindih dengan scene sebelumnya`);
    prevEnd = Math.max(prevEnd, s.start + s.duration);
    for (const L of s.layers) {
      const [x, y, w, h] = boxFor(L, m.format);
      const isText = ["text", "cta", "list", "counter"].includes(L.type);
      if (isText && L.type === "text") {
        const bgRaw = s.background?.gradient ? null : color(s.background?.color, style.palette, style.palette.ground);
        const fg = color(L.color, style.palette, style.palette.ink);
        const large = (L.size || ROLE[L.role || "headline"].size * short) >= 0.022 * short * 1.5;
        const min = large ? 3 : 4.5;
        if (bgRaw && contrast(fg, bgRaw) < min) warnings.push(`[contrast] ${s.id}/${L.id} teks ${fg} di atas ${bgRaw} kontras ${contrast(fg, bgRaw).toFixed(2)} < ${min}`);
        if (bgRaw && L.highlight?.length && contrast(style.palette.accent, bgRaw) < 3) warnings.push(`[contrast] ${s.id}/${L.id} highlight aksen ${style.palette.accent} di atas ${bgRaw} kontras ${contrast(style.palette.accent, bgRaw).toFixed(2)} < 3`);
      }
      if (isText) {
        if (x < 10 - 1e-6 || y < 10 - 1e-6 || x + w > 90 + 1e-6 || y + h > 90 + 1e-6) warnings.push(`[safe-area] ${s.id}/${L.id} keluar dari title-safe 80%`);
        if (H > W) {
          const bad = (m.platforms || ["reels", "tiktok", "shorts"]).filter((pf) => VERTICAL_SAFE_BANDS[pf] && !inBands([x, y, w, h], VERTICAL_SAFE_BANDS[pf]));
          if (bad.length) warnings.push(`[platform-ui] ${s.id}/${L.id} [${[x, y, w, h].join(",")}] keluar zona aman ${bad.join("/")} (UI tombol/caption platform)`);
        }
        const role = ROLE[L.role || "headline"];
        const size = L.size || role.size * short;
        if (size < 0.026 * short) warnings.push(`[readability] ${s.id}/${L.id} font ${Math.round(size)}px < ${Math.round(0.026 * short)}px`);
        if (L.text) {
          const words = substitute(L.text, {}).split(/\s+/).filter(Boolean).length;
          const need = 0.5 + 0.3 * words;
          const dur = L.duration ?? s.duration - (L.start ?? 0);
          if (dur < need) warnings.push(`[reading-time] ${s.id}/${L.id} tampil ${r3(dur)}s, butuh ≥${r3(need)}s untuk ${words} kata`);
        }
      }
    }
  }
  const first = sorted[0];
  const hidden = new Set(["text-reveal", "kinetic-type", "staggered-entry", "product-reveal", "fade", "number-counter", "chart-bars", "ui-interaction", "morph", "logo-reveal", "rotate-3d", "cta-pulse", "cursor-move"]);
  if (first && first.start === 0 && !first.layers.some((L) => (L.start ?? 0) === 0 && !hidden.has(L.motion?.preset || style.motion.preset))) {
    warnings.push(`[first-frame] Frame 0 hanya latar: tampilkan judul/visual kunci di 0s (thumbnail di feed sosial)`);
  }
  const total = m.output.duration ?? prevEnd;
  if (prevEnd < total - 1e-6) warnings.push(`Scene berakhir ${r3(prevEnd)}s, sebelum durasi ${total}s (frame terakhir ditahan)`);
  if (prevEnd > total + 1e-6) warnings.push(`Scene melewati durasi output ${total}s dan akan terpotong`);
  for (const a of m.audio || []) if (!(m.assets || []).some((x) => x.path === a.src)) warnings.push(`[license] audio ${a.src} tidak tercatat di assets[] (lisensi)`);
  return warnings;
}

export function compileManifest(manifest, outDir, opts = {}) {
  const { valid, errors } = validate(manifest, loadSchema("production-manifest"));
  if (!valid) throw new Error(`Manifest tidak valid:\n  ${errors.slice(0, 30).join("\n  ")}`);
  const m = manifest;
  const W = m.output.width, H = m.output.height;
  const style = resolveStyle(m.style);
  const vars = Object.fromEntries((m.variables || []).map((v) => [v.id, v.default]));
  Object.assign(vars, opts.vars || {});
  const total = m.output.duration ?? Math.max(...m.scenes.map((s) => s.start + s.duration));
  const ctx = { W, H, style, format: m.format, vars };

  if (opts.clean && existsSync(join(outDir, "compositions"))) rmSync(join(outDir, "compositions"), { recursive: true });
  mkdirSync(join(outDir, "compositions"), { recursive: true });
  if (opts.assetsDir && existsSync(opts.assetsDir)) cpSync(opts.assetsDir, join(outDir, "assets"), { recursive: true });
  else mkdirSync(join(outDir, "assets"), { recursive: true });

  for (const s of m.scenes) writeFileSync(join(outDir, "compositions", `${s.id}.html`), sceneFile(s, ctx));
  const capOn = m.captions?.enabled && (m.captions.cues || []).length;
  if (capOn) writeFileSync(join(outDir, "compositions", "captions.html"), captionsFile(m.captions, ctx));

  let gsapSrc = GSAP_CDN;
  if (opts.gsapLocal && existsSync(opts.gsapLocal)) {
    mkdirSync(join(outDir, "lib"), { recursive: true });
    cpSync(opts.gsapLocal, join(outDir, "lib", "gsap.min.js"));
    gsapSrc = "lib/gsap.min.js";
  }

  const hosts = m.scenes
    .map((s) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r3(s.start)}" data-duration="${r3(s.duration)}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:1"></div>`)
    .join("\n");
  const capHost = capOn
    ? `\n      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${r3(total)}" data-track-index="2" data-track-kind="captions" data-width="${W}" data-height="${H}" style="z-index:50"></div>`
    : "";
  // Audio clips: explicit duration (from the file when omitted, clamped to the film) and greedy lanes per role
  // so overlapping sounds never share a Studio track (HyperFrames lint duplicate_audio_track).
  const laneBase = { voice: 10, music: 20, ambience: 30, sfx: 40, "sfx-generated": 50 };
  const projectDir = opts.assetsDir ? dirname(opts.assetsDir) : null;
  const tracks = (m.audio || []).map((a) => {
    let dur = a.duration;
    if (!dur && projectDir && existsSync(join(projectDir, a.src))) {
      try {
        dur = Number(probe(join(projectDir, a.src)).format.duration) - (a.mediaStart || 0);
      } catch {}
    }
    const start = a.start ?? 0;
    dur = dur ? Math.max(0.05, Math.min(dur, total - start)) : total - start;
    return { ...a, start, duration: r3(dur) };
  });
  for (const role of Object.keys(laneBase)) assignLanes(tracks.filter((t) => t.role === role), laneBase[role]);
  const audio = tracks
    .map((a) => {
      const attrs = [
        `id="${a.id}"`, `class="clip"`, `data-start="${r3(a.start)}"`, `data-duration="${r3(a.duration)}"`,
        a.mediaStart ? `data-media-start="${r3(a.mediaStart)}"` : "", `data-volume="${r3(a.volume ?? (a.role === "music" ? 0.35 : 1))}"`,
        a.fadeIn ? `data-fade-in="${r3(a.fadeIn)}"` : "", a.fadeOut ? `data-fade-out="${r3(a.fadeOut)}"` : "",
        `data-track-index="${a.lane}"`, a.role === "music" ? `data-timeline-role="music"` : "", `data-ml-role="${a.role}"`, `src="${esc(a.src)}"`,
      ].filter(Boolean).join(" ");
      return `      <audio ${attrs}></audio>`;
    })
    .join("\n");
  const fontFaces = style.fontFaces.map((f) => `@font-face { font-family: '${f.family}'; src: url('${f.src}'); font-weight: ${f.weight || "normal"}; }`).join("\n      ");
  const varsAttr = esc(JSON.stringify((m.variables || []).map((v) => ({ id: v.id, type: v.type, label: v.label, default: v.default }))));
  const index = `<!doctype html>
<html lang="${opts.lang || "id"}" data-composition-variables="${varsAttr}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <meta name="generator" content="MotionLisa ${opts.version || "1.0.0"} (Katalisa Labs)" />
    <script src="${gsapSrc}"></script>
    <style>
      ${fontFaces}
      :root { --ground: ${style.palette.ground}; --ink: ${style.palette.ink}; --accent: ${style.palette.accent}; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ground); }
      #root { position: relative; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${r3(total)}" data-width="${W}" data-height="${H}" data-fps="${m.output.fps}">
${hosts}${capHost}
${audio}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
  writeFileSync(join(outDir, "index.html"), index);
  writeFileSync(
    join(outDir, "hyperframes.json"),
    JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true } }, null, 2) + "\n",
  );
  const srt = capOn ? toSrt(m.captions.cues) : "";
  return { total, scenes: m.scenes.length, captions: capOn ? m.captions.cues.length : 0, audio: (m.audio || []).length, warnings: lintManifest(m), srt };
}
