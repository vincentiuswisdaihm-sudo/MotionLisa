// Motion presets: each returns deterministic GSAP code placed at absolute scene
// seconds. Rules followed (HyperFrames contract): fromTo only, finite repeats,
// never tween display/visibility on a .clip (we animate the "-in" child),
// no CSS transforms on tweened elements, no timers / Date / Math.random.

const n = (v) => Number(Number(v).toFixed(3));
const q = (s) => JSON.stringify(s);

const DEFAULT_DUR = {
  fade: 0.5, "text-reveal": 0.6, "kinetic-type": 0.5, "staggered-entry": 0.55, "product-reveal": 0.9,
  "number-counter": 1.4, "chart-bars": 0.9, "ui-interaction": 0.35, morph: 0.8, "logo-reveal": 0.9,
  "rotate-3d": 0.9, "cta-pulse": 0.5,
};

export const PRESET_INFO = {
  none: "Tanpa animasi masuk",
  fade: "Fade sederhana",
  "text-reveal": "Teks muncul dari mask bawah (clip-path) + naik",
  "kinetic-type": "Kata demi kata, stagger, naik dari mask",
  "staggered-entry": "Item list/elemen masuk berurutan",
  "product-reveal": "Produk scale-down dari 1.15 + mask, terasa premium",
  "smooth-zoom": "Zoom pelan selama durasi layer (Ken Burns)",
  "number-counter": "Angka menghitung dari `from` ke `to`",
  "chart-bars": "Bar chart tumbuh dari bawah, stagger",
  "ui-interaction": "Tombol/elemen ditekan (scale press + ring)",
  "scroll-simulation": "Screenshot panjang di-scroll (y) di dalam frame",
  "cursor-move": "Kursor bergerak lewat titik path + klik",
  morph: "Reveal lingkaran (clip-path circle) / morph bentuk",
  "logo-reveal": "Logo scale + rotasi kecil + back ease",
  "cinematic-camera": "Push-in kamera pada stage scene + drift",
  "rotate-3d": "Rotasi 3D Y dengan perspektif",
  "cta-pulse": "CTA pop masuk lalu pulse berulang terbatas",
};

export function presetCode(preset, ctx) {
  const { sel, id, start, layerDur } = ctx;
  const m = ctx.motion || {};
  const at = n(start + (m.at || 0));
  const dur = n(m.duration || DEFAULT_DUR[preset] || 0.6);
  const ease = q(m.ease || ctx.ease || "power3.out");
  const dist = m.distance ?? 60;
  const dir = m.direction || "up";
  const axis = dir === "left" || dir === "right" ? "x" : "y";
  const sign = dir === "down" || dir === "right" ? -1 : 1;
  const off = `${axis}: ${n(sign * dist)}`;

  switch (preset) {
    case "none":
      return "";
    case "fade":
      return `tl.fromTo(${q(sel)}, { opacity: 0 }, { opacity: 1, duration: ${dur}, ease: ${ease} }, ${at});`;
    case "text-reveal":
      return `tl.fromTo(${q(sel)}, { opacity: 0, ${off}, clipPath: "inset(0% 0% 100% 0%)" }, { opacity: 1, ${axis}: 0, clipPath: "inset(0% 0% 0% 0%)", duration: ${dur}, ease: ${ease} }, ${at});`;
    case "kinetic-type": {
      const st = n(m.stagger ?? 0.08);
      return `tl.fromTo(${q(sel + " .w")}, { opacity: 0, yPercent: 110, rotate: 3 }, { opacity: 1, yPercent: 0, rotate: 0, duration: ${dur}, ease: ${ease}, stagger: ${st} }, ${at});`;
    }
    case "staggered-entry": {
      const st = n(m.stagger ?? 0.12);
      return `tl.fromTo(${q(sel + " .item")}, { opacity: 0, ${off} }, { opacity: 1, ${axis}: 0, duration: ${dur}, ease: ${ease}, stagger: ${st} }, ${at});`;
    }
    case "product-reveal":
      return `tl.fromTo(${q(sel)}, { opacity: 0, scale: ${n(m.scale ?? 1.15)}, clipPath: "inset(12% 12% 12% 12% round 24px)" }, { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 0px)", duration: ${dur}, ease: ${q(m.ease || "power4.out")} }, ${at});`;
    case "smooth-zoom": {
      const d = n(m.duration || Math.max(0.5, layerDur - (m.at || 0)));
      return `tl.fromTo(${q(sel)}, { scale: 1 }, { scale: ${n(m.scale ?? 1.08)}, transformOrigin: ${q(ctx.origin || "50% 50%")}, duration: ${d}, ease: ${q(m.ease || "sine.inOut")} }, ${at});`;
    }
    case "number-counter": {
      const L = ctx.layer;
      const from = L.from ?? 0;
      const to = L.to ?? 100;
      const dec = L.decimals ?? 0;
      return [
        `{ const el = document.querySelector(${q(sel + " .num")}); const o = { v: ${from} };`,
        `  const fmt = (v) => ${q(L.prefix || "")} + Number(v).toLocaleString("id-ID", { minimumFractionDigits: ${dec}, maximumFractionDigits: ${dec} }) + ${q(L.suffix || "")};`,
        `  el.textContent = fmt(${from});`,
        `  tl.fromTo(${q(sel)}, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${at});`,
        `  tl.fromTo(o, { v: ${from} }, { v: ${to}, duration: ${dur}, ease: ${q(m.ease || "power2.out")}, onUpdate: () => { el.textContent = fmt(o.v); } }, ${at}); }`,
      ].join("\n");
    }
    case "chart-bars": {
      const st = n(m.stagger ?? 0.12);
      return [
        `tl.fromTo(${q(sel + " .bar")}, { scaleY: 0 }, { scaleY: 1, transformOrigin: "50% 100%", duration: ${dur}, ease: ${ease}, stagger: ${st} }, ${at});`,
        `tl.fromTo(${q(sel + " .bar-val")}, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: ${st} }, ${n(at + dur * 0.6)});`,
      ].join("\n");
    }
    case "ui-interaction": {
      const press = n(start + (m.pressAt ?? (m.at || 0) + 0.6));
      return [
        `tl.fromTo(${q(sel)}, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4, ease: ${ease} }, ${at});`,
        `tl.fromTo(${q(sel)}, { scale: 1 }, { scale: 0.94, duration: 0.12, ease: "power2.in", immediateRender: false }, ${press});`,
        `tl.fromTo(${q(sel)}, { scale: 0.94 }, { scale: 1, duration: 0.3, ease: "back.out(2.2)", immediateRender: false }, ${n(press + 0.12)});`,
        `tl.fromTo(${q(`#${id}-ring`)}, { opacity: 0.8, scale: 0.9 }, { opacity: 0, scale: 1.35, duration: 0.5, ease: "power2.out" }, ${press});`,
      ].join("\n");
    }
    case "scroll-simulation": {
      const d = n(m.duration || Math.max(0.5, layerDur - (m.at || 0) - 0.3));
      return `tl.fromTo(${q(sel + " .scroll")}, { y: 0 }, { y: ${n(-(m.distance ?? 800))}, duration: ${d}, ease: ${q(m.ease || "power2.inOut")} }, ${at});`;
    }
    case "cursor-move": {
      const pts = ctx.layer.path || [];
      const out = [`tl.fromTo(${q(sel)}, { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${at});`];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const prev = pts[i - 1] || p;
        const t0 = n(start + (prev.t ?? 0));
        const t1 = n(start + p.t);
        const x0 = n((prev.x / 100) * ctx.W), y0 = n((prev.y / 100) * ctx.H);
        const x1 = n((p.x / 100) * ctx.W), y1 = n((p.y / 100) * ctx.H);
        if (i === 0) out.push(`tl.fromTo(${q(sel)}, { x: ${x1}, y: ${y1} }, { x: ${x1}, y: ${y1}, duration: 0.01, immediateRender: i === 0 }, ${t1});`);
        else out.push(`tl.fromTo(${q(sel)}, { x: ${x0}, y: ${y0} }, { x: ${x1}, y: ${y1}, duration: ${n(Math.max(0.05, t1 - t0 - 0.05))}, ease: "power2.inOut", immediateRender: false }, ${t0});`);
        if (p.click) {
          out.push(`tl.fromTo(${q(sel + " .cur")}, { scale: 1 }, { scale: 0.8, duration: 0.08, ease: "power2.in", immediateRender: false }, ${t1});`);
          out.push(`tl.fromTo(${q(sel + " .cur")}, { scale: 0.8 }, { scale: 1, duration: 0.18, ease: "back.out(2)", immediateRender: false }, ${n(t1 + 0.08)});`);
          out.push(`tl.fromTo(${q(sel + " .click")}, { opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 1.4, duration: 0.45, ease: "power2.out", immediateRender: false }, ${t1});`);
        }
      }
      return out.join("\n");
    }
    case "morph":
      return `tl.fromTo(${q(sel)}, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)", duration: ${dur}, ease: ${q(m.ease || "power3.inOut")} }, ${at});`;
    case "logo-reveal":
      return [
        `tl.fromTo(${q(sel)}, { opacity: 0, scale: ${n(m.scale ?? 0.6)}, rotate: -8 }, { opacity: 1, scale: 1, rotate: 0, duration: ${dur}, ease: ${q(m.ease || "back.out(1.7)")} }, ${at});`,
        // shine is 35% wide starting at left:0, so it must travel past 100/35 ≈ 2.9 widths to leave the logo
        `tl.fromTo(${q(`#${id}-shine`)}, { xPercent: -120, opacity: 1 }, { xPercent: 330, opacity: 1, duration: 0.8, ease: "power2.inOut" }, ${n(at + dur * 0.7)});`,
        `tl.fromTo(${q(`#${id}-shine`)}, { opacity: 1 }, { opacity: 0, duration: 0.01, immediateRender: false }, ${n(at + dur * 0.7 + 0.8)});`,
      ].join("\n");
    case "cinematic-camera": {
      const d = n(m.duration || Math.max(0.5, layerDur - (m.at || 0)));
      return `tl.fromTo(${q(sel)}, { scale: 1, x: 0 }, { scale: ${n(m.scale ?? 1.06)}, x: ${n(m.distance ?? -20)}, duration: ${d}, ease: ${q(m.ease || "sine.inOut")} }, ${at});`;
    }
    case "rotate-3d":
      return `tl.fromTo(${q(sel)}, { opacity: 0, rotationY: -70, z: -200 }, { opacity: 1, rotationY: 0, z: 0, duration: ${dur}, ease: ${q(m.ease || "power3.out")} }, ${at});`;
    case "cta-pulse": {
      const pulses = m.pulses ?? Math.max(0, Math.floor((layerDur - (m.at || 0) - dur - 0.2) / 1.2));
      const out = [`tl.fromTo(${q(sel)}, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: ${dur}, ease: ${q(m.ease || "back.out(1.8)")} }, ${at});`];
      if (pulses > 0) {
        out.push(`tl.fromTo(${q(sel)}, { scale: 1 }, { scale: 1.06, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: ${pulses * 2 - 1}, immediateRender: false }, ${n(at + dur + 0.1)});`);
      }
      return out.join("\n");
    }
    default:
      throw new Error(`Unknown motion preset "${preset}"`);
  }
}

export function exitCode(kind, ctx) {
  const { sel, start, layerDur } = ctx;
  const d = 0.3;
  const at = n(start + layerDur - d - 0.04); // land just before the clip ends
  switch (kind) {
    case "fade":
      return `tl.to(${q(sel)}, { opacity: 0, duration: ${d}, ease: "power2.in" }, ${at});`;
    case "slide":
      return `tl.to(${q(sel)}, { opacity: 0, y: -40, duration: ${d}, ease: "power2.in" }, ${at});`;
    case "scale":
      return `tl.to(${q(sel)}, { opacity: 0, scale: 0.92, duration: ${d}, ease: "power2.in" }, ${at});`;
    default:
      return "";
  }
}

export function transitionCode(kind, sel, dur, ground) {
  const d = n(dur ?? 0.35);
  switch (kind) {
    case "fade":
      return `tl.fromTo(${q(sel)}, { opacity: 0 }, { opacity: 1, duration: ${d}, ease: "power2.out" }, 0);`;
    case "slide-up":
      return `tl.fromTo(${q(sel)}, { yPercent: 8, opacity: 0 }, { yPercent: 0, opacity: 1, duration: ${d}, ease: "expo.out" }, 0);`;
    case "slide-left":
      return `tl.fromTo(${q(sel)}, { xPercent: 10, opacity: 0 }, { xPercent: 0, opacity: 1, duration: ${d}, ease: "expo.out" }, 0);`;
    case "wipe":
      return `tl.fromTo(${q(sel)}, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: ${d}, ease: "power3.inOut" }, 0);`;
    case "zoom":
      return `tl.fromTo(${q(sel)}, { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: ${d}, ease: "power3.out" }, 0);`;
    default:
      return "";
  }
}
