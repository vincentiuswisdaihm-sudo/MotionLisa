// FFprobe/FFmpeg helpers: output verification, loudness, blank-frame detection,
// thumbnails and contact sheets. Requires ffmpeg + ffprobe on PATH.

import { spawnSync } from "node:child_process";

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  return { code: r.status ?? (r.error ? 127 : 1), stdout: r.stdout || "", stderr: r.stderr || "", error: r.error };
}

export function probe(file) {
  const r = run("ffprobe", ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]);
  if (r.code !== 0) throw new Error(`ffprobe gagal: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout);
}

const fpsOf = (s) => {
  const [a, b] = String(s || "0/1").split("/").map(Number);
  return b ? a / b : a;
};

// expected: { width, height, fps, duration, audio: bool }
export function verifyVideo(file, expected = {}) {
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  const duration = Number(p.format.duration);
  const checks = [];
  const add = (id, ok, detail, critical = true) => checks.push({ id, status: ok ? "PASS" : critical ? "FAIL" : "WARNING", critical, detail });
  add("file-integrity", Boolean(v), v ? `video stream ${v.codec_name}` : "tidak ada video stream");
  if (v) {
    if (expected.width) add("resolution", v.width === expected.width && v.height === expected.height, `${v.width}x${v.height} (harus ${expected.width}x${expected.height})`);
    if (expected.fps) add("frame-rate", Math.abs(fpsOf(v.r_frame_rate) - expected.fps) < 0.01, `${fpsOf(v.r_frame_rate)} fps (harus ${expected.fps})`);
    add("codec", ["h264", "hevc", "vp9", "prores"].includes(v.codec_name), `${v.codec_name} / ${v.pix_fmt}`);
    add("pixel-format", ["yuv420p", "yuvj420p"].includes(v.pix_fmt), `${v.pix_fmt} (yuv420p paling kompatibel untuk Meta)`, false);
  }
  if (expected.duration) add("duration", Math.abs(duration - expected.duration) <= 0.1, `${duration.toFixed(3)}s (harus ${expected.duration}s ±0.1)`);
  if (expected.audio != null) add("audio-track", expected.audio ? Boolean(a) : true, a ? `audio ${a.codec_name} ${a.sample_rate} Hz` : expected.audio ? "audio hilang" : "tanpa audio (sesuai rencana)");
  return {
    file,
    summary: { width: v?.width, height: v?.height, fps: v ? fpsOf(v.r_frame_rate) : null, codec: v?.codec_name, pixFmt: v?.pix_fmt, duration, sizeBytes: Number(p.format.size), bitRate: Number(p.format.bit_rate), audio: a ? { codec: a.codec_name, sampleRate: Number(a.sample_rate), channels: a.channels } : null },
    checks,
    ok: checks.every((c) => c.status !== "FAIL"),
  };
}

export function loudness(file) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const txt = r.stderr;
  const summary = txt.slice(txt.lastIndexOf("Summary:"));
  const num = (re) => {
    const m = summary.match(re);
    return m ? Number(m[1]) : null;
  };
  return { integratedLUFS: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), truePeakDBFS: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}

export function blankSegments(file, minDur = 0.5) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", `blackdetect=d=${minDur}:pix_th=0.05`, "-an", "-f", "null", "-"]);
  return [...r.stderr.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => ({ start: Number(m[1]), end: Number(m[2]) }));
}

export function frozenSegments(file, minDur = 2.5) {
  const r = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vf", `freezedetect=n=0.001:d=${minDur}`, "-an", "-f", "null", "-"]);
  const starts = [...r.stderr.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...r.stderr.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((s, i) => ({ start: s, end: ends[i] ?? null }));
}

export function thumbnail(file, at, out) {
  const r = run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(at), "-i", file, "-frames:v", "1", out]);
  if (r.code !== 0) throw new Error(`thumbnail gagal: ${r.stderr}`);
  return out;
}

export function contactSheet(file, out, { every = 1, cols = 5, width = 216 } = {}) {
  const p = probe(file);
  const dur = Number(p.format.duration);
  const n = Math.max(1, Math.ceil(dur / every));
  const rows = Math.ceil(n / cols);
  const r = run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", file, "-vf", `fps=1/${every},scale=${width}:-1,drawtext=text='%{pts\\:hms}':x=6:y=6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}:padding=4:color=white`, "-frames:v", "1", out]);
  if (r.code !== 0) {
    // drawtext needs fontconfig; retry without timestamps
    const r2 = run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", file, "-vf", `fps=1/${every},scale=${width}:-1,tile=${cols}x${rows}:padding=4:color=white`, "-frames:v", "1", out]);
    if (r2.code !== 0) throw new Error(`contact sheet gagal: ${r2.stderr}`);
  }
  return out;
}

export function extractStem(file, out) {
  const r = run("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", file, "-vn", "-acodec", "pcm_s16le", out]);
  return r.code === 0;
}
