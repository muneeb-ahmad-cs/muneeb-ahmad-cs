import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const AVATAR_PATH = path.join(__dirname, "avatar.png");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT_DIR, "README.md");

const FONT_400_PATH = path.join(
  ROOT_DIR,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_700_PATH = path.join(
  ROOT_DIR,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);

// Build icon lookup by slug once
const ICON_BY_SLUG = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === "object" && "slug" in val && "path" in val) {
    ICON_BY_SLUG.set(val.slug, val);
  }
}

// Custom authentic multi-color official brand icons
const CUSTOM_ICONS = {
  python: {
    raw: true,
    markup:
      `<path fill="#3776AB" d="M11.914 0C5.82 0 6.2 2.656 6.2 2.656l.007 2.752h5.814v.826H3.9S0 5.789 0 11.969c0 6.18 3.403 5.96 3.403 5.96h2.03v-2.867s-.109-3.42 3.35-3.42h5.766s3.24.052 3.24-3.148V3.202S18.28 0 11.914 0zM8.708 1.85c.578 0 1.046.47 1.046 1.052 0 .581-.468 1.051-1.046 1.051-.579 0-1.046-.47-1.046-1.051 0-.582.467-1.052 1.046-1.052z"/>` +
      `<path fill="#FFD43B" d="M12.087 24c6.093 0 5.713-2.656 5.713-2.656l-.007-2.752h-5.814v-.826h8.121S24 18.211 24 12.031c0-6.18-3.403-5.96-3.403-5.96h-2.03v2.867s.109 3.42-3.35 3.42H9.451s-3.24-.052-3.24 3.148v5.292S5.72 24 12.087 24zm3.206-1.85c-.579 0-1.046-.47-1.046-1.052 0-.581.467-1.051 1.046-1.051.578 0 1.046.47 1.046 1.051 0 .582-.468 1.052-1.046 1.052z"/>`,
  },
  flutter: {
    raw: true,
    markup:
      `<path fill="#54C5F8" d="M14.314 0L2.3 12 6 15.7 21.684.013h-7.357zm.014 11.072L7.857 17.53l6.47 6.47H21.7l-6.46-6.468 6.46-6.46h-7.37z"/>` +
      `<path fill="#01579B" d="M14.314 24l7.37-.002-6.458-6.468-3.68 3.684L14.314 24z"/>` +
      `<path fill="#29B6F6" d="M7.857 17.53l3.69 3.684 3.68-3.684-3.68-3.683-3.69 3.683z"/>`,
  },
  kotlin: {
    raw: true,
    markup:
      `<defs><linearGradient id="kt-grad" x1="0%" y1="100%" x2="100%" y2="0%">` +
      `<stop offset="0%" stop-color="#E44857"/><stop offset="50%" stop-color="#C711E1"/><stop offset="100%" stop-color="#7F52FF"/>` +
      `</linearGradient></defs>` +
      `<path fill="url(#kt-grad)" d="M22.5 22.5H1.5V1.5h21L12 12l10.5 10.5z"/>`,
  },
  jetpackcompose: {
    raw: true,
    markup:
      `<path fill="#4285F4" d="M12 1.2L2.6 6.6v10.8L12 22.8l9.4-5.4V6.6L12 1.2zm0 2.55l7.2 4.15v8.2L12 20.25 4.8 16.1V7.9L12 3.75z"/>` +
      `<path fill="#3DDC84" d="M12 5.4L6.25 8.7v6.6L12 18.6l5.75-3.3V8.7L12 5.4zm0 2.3l3.75 2.15v4.3L12 16.3l-3.75-2.15v-4.3L12 7.7z"/>` +
      `<path fill="#073042" d="M12 8.7L9.15 10.35v3.3L12 15.3l2.85-1.65v-3.3L12 8.7z"/>` +
      `<path fill="#3DDC84" d="M12 1.2L2.6 6.6 12 12l9.4-5.4L12 1.2z" opacity="0.22"/>`,
  },
  googlegemini: {
    raw: true,
    markup:
      `<defs><linearGradient id="gm-grad" x1="0%" y1="100%" x2="100%" y2="0%">` +
      `<stop offset="0%" stop-color="#4285F4"/><stop offset="52%" stop-color="#9B72CB"/><stop offset="100%" stop-color="#D96570"/>` +
      `</linearGradient></defs>` +
      `<path fill="url(#gm-grad)" d="M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z"/>`,
  },
  n8n: {
    raw: true,
    markup:
      `<path fill="none" stroke="#EA4B71" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M5.4 12h4.2l2.1-3.2h3.4M9.6 12l2.1 3.2h3.4"/>` +
      `<circle cx="3.2" cy="12" r="2.2" fill="none" stroke="#EA4B71" stroke-width="1.9"/>` +
      `<circle cx="17.6" cy="8.8" r="2.2" fill="none" stroke="#EA4B71" stroke-width="1.9"/>` +
      `<circle cx="17.6" cy="15.2" r="2.2" fill="none" stroke="#EA4B71" stroke-width="1.9"/>` +
      `<circle cx="21.4" cy="8.8" r="1.4" fill="#EA4B71"/>` +
      `<circle cx="21.4" cy="15.2" r="1.4" fill="#EA4B71"/>`,
  },
  dbt: {
    hex: "FF694B",
    path: "M12 2L14.8 7.6L20.4 4.8L17.6 10.4L23.2 12L17.6 13.6L20.4 19.2L14.8 16.4L12 22L9.2 16.4L3.6 19.2L6.4 13.6L0.8 12L6.4 10.4L3.6 4.8L9.2 7.6L12 2ZM12 8.2L8.2 12L12 15.8L15.8 12L12 8.2Z",
  },
  linkedin: {
    hex: "0A66C2",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  portfolio: {
    hex: "1A1818",
    raw: true,
    markup:
      `<rect width="24" height="24" rx="5.25" fill="#1A1818" stroke="BORDER" stroke-width="0.6"/>` +
      `<path d="M4.875 17.25V6.75h2.7l3.4875 6.6L14.55 6.75h2.7v10.5h-2.4V10.65L11.775 16.5h-1.425L7.275 10.65V17.25H4.875Z" fill="#E8E4E0"/>` +
      `<circle cx="19.3125" cy="15.9375" r="1.5" fill="#C4B0B0"/>`,
  },
  globe: {
    hex: "3FB950",
    stroke: true,
    markup:
      `<circle cx="12" cy="12" r="9.2" fill="none" stroke="COLOR" stroke-width="1.8"/>` +
      `<ellipse cx="12" cy="12" rx="4.2" ry="9.2" fill="none" stroke="COLOR" stroke-width="1.6"/>` +
      `<path d="M3.2 9.2h17.6M3.2 14.8h17.6" fill="none" stroke="COLOR" stroke-width="1.6"/>`,
  },
};

// 5x7 crisp pixel font for header name
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
};

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function formatShortDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m - 1) % 12]} ${d}, ${y}`;
}

function formatShortMonthDay(iso) {
  if (!iso) return "—";
  const [, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m - 1) % 12]} ${d}`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  const consumed = lines.join(" ").split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumed).join(" ");
  if (lines.length < maxLines && remaining) {
    if (remaining.length > maxChars) {
      lines.push(remaining.slice(0, maxChars - 1).trimEnd() + "…");
    } else {
      lines.push(remaining);
    }
  }
  return lines;
}

function iconColorForMode(hex, mode) {
  const clean = (hex || "3FB950").replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (mode === "dark" && lum < 0.22) return "#ECF7EE";
  if (mode === "light" && lum > 0.85) return "#1B2E21";
  // Slightly deepen yellow on light mode for crisp readability
  if (mode === "light" && clean.toUpperCase() === "F7DF1E") return "#1A1A1A";
  return `#${clean}`;
}

function renderIconMarkup(item, size, mode, fallbackColor) {
  const slug = item.slug;
  const custom = CUSTOM_ICONS[item.icon || slug];
  if (custom) {
    const s = size / 24;
    const col = iconColorForMode(custom.hex, mode) || fallbackColor;
    if (custom.raw) {
      const borderCol = mode === "dark" ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.08)";
      return `<g transform="scale(${s.toFixed(4)})">${custom.markup.replaceAll("BORDER", borderCol)}</g>`;
    }
    if (custom.stroke) {
      return `<g transform="scale(${s.toFixed(4)})">${custom.markup.replaceAll("COLOR", col)}</g>`;
    }
    if ((item.icon || slug) === "linkedin") {
      return (
        `<rect x="1.5" y="1.5" width="${size - 3}" height="${size - 3}" rx="4" fill="#FFFFFF"/>` +
        `<g transform="scale(${s.toFixed(4)})"><path d="${custom.path}" fill="#0A66C2"/></g>`
      );
    }
    return `<g transform="scale(${s.toFixed(4)})"><path d="${custom.path}" fill="${col}"/></g>`;
  }
  if (slug && ICON_BY_SLUG.has(slug)) {
    const icon = ICON_BY_SLUG.get(slug);
    const fill = iconColorForMode(icon.hex, mode);
    const s = size / 24;
    if (mode === "light" && slug === "javascript") {
      return (
        `<rect x="0" y="0" width="${size}" height="${size}" rx="4" fill="#1B2E21"/>` +
        `<g transform="scale(${s.toFixed(4)})"><path d="${icon.path}" fill="#F7DF1E"/></g>`
      );
    }
    return `<g transform="scale(${s.toFixed(4)})"><path d="${icon.path}" fill="${fill}"/></g>`;
  }
  // Minimal geometric fallback
  return (
    `<rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="6" fill="none" stroke="${fallbackColor}" stroke-width="2"/>` +
    `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 6}" fill="${fallbackColor}"/>`
  );
}

// Color luminance helper
function hexToRgb(hex) {
  const c = hex.replace("#", "");
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function rgbToHex(r, g, b) {
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${cl(r)}${cl(g)}${cl(b)}`;
}

function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function buildFontFaceCss(font400Buf, font700Buf, charsUsed, needBold = true) {
  const uniqueChars = [...new Set([" ", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ...charsUsed])].join("");
  return Promise.all([
    subsetFont(font400Buf, uniqueChars, { targetFormat: "woff2" }),
    needBold ? subsetFont(font700Buf, uniqueChars, { targetFormat: "woff2" }) : Promise.resolve(null),
  ]).then(([b400, b700]) => {
    let css = `@font-face{font-family:'JBMono';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${b400.toString("base64")}) format('woff2');}`;
    if (b700) {
      css += `@font-face{font-family:'JBMono';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${b700.toString("base64")}) format('woff2');}`;
    }
    return css;
  });
}

function svgShell({ width, height, title, css, body, fontCss, themeColors, radius = 14 }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    text { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important; }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="${radius}" fill="${themeColors.card}" stroke="${themeColors.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

function cardHeaderMarkup({ x = 28, y = 38, title, meta, colors, sample = false, width = 1280 }) {
  let out =
    `<rect x="${x}" y="${y - 10}" width="10" height="10" rx="2.2" fill="${colors.accent}"/>` +
    `<text x="${x + 19}" y="${y}" font-size="16" font-weight="700" fill="${colors.text}">${esc(title)}</text>`;
  const metaX = x + 19 + title.length * 10.6 + 14;
  if (meta) {
    out += `<text x="${metaX}" y="${y}" font-size="13" font-weight="400" fill="${colors.muted}">${esc(meta)}</text>`;
  }
  if (sample) {
    const badgeW = 94;
    const bx = width - 28 - badgeW;
    out +=
      `<rect x="${bx}" y="${y - 16}" width="${badgeW}" height="21" rx="10.5" fill="${colors.tile}" stroke="${colors.border}" stroke-width="1"/>` +
      `<text x="${bx + badgeW / 2}" y="${y - 1.5}" text-anchor="middle" font-size="10.5" font-weight="400" fill="${colors.muted}">Sample data</text>`;
  }
  return out;
}

// Compute crisp 44x44 portrait matrix directly from transparent PNG alpha
async function loadPortraitGrid() {
  const N = 44;
  try {
    const { data, info } = await sharp(AVATAR_PATH)
      .sharpen({ sigma: 1.0 })
      .resize(N, N, { fit: "cover", position: "centre", kernel: "lanczos3" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const lum = new Float32Array(N * N);
    const bg = new Uint8Array(N * N);
    const hasRealAlpha = (() => {
      for (let i = 0; i < N * N; i++) {
        if (data[i * info.channels + 3] < 200) return true;
      }
      return false;
    })();

    for (let i = 0; i < N * N; i++) {
      const r = data[i * info.channels];
      const g = data[i * info.channels + 1];
      const b = data[i * info.channels + 2];
      const a = data[i * info.channels + 3];
      lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      if (hasRealAlpha) {
        if (a < 110) bg[i] = 1;
      } else if (r > 242 && g > 242 && b > 242) {
        bg[i] = 1;
      }
    }

    // Collect foreground luminance values for crisp percentile contrast stretching
    const fgVals = [];
    for (let i = 0; i < N * N; i++) {
      if (!bg[i]) fgVals.push(lum[i]);
    }
    fgVals.sort((a, b) => a - b);
    const lo = fgVals[Math.floor(fgVals.length * 0.03)] ?? 10;
    const hi = fgVals[Math.floor(fgVals.length * 0.97)] ?? 240;
    const span = Math.max(1, hi - lo);

    // Subtle S-curve gamma so eyes, glasses rim, beard, collar & tie separate cleanly
    const levels = new Int8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (bg[i]) {
        levels[i] = -1;
      } else {
        const linear = Math.max(0, Math.min(1, (lum[i] - lo) / span));
        const curved = Math.pow(linear, 0.92);
        levels[i] = Math.min(6, Math.floor(curved * 7));
      }
    }
    return { size: N, levels };
  } catch {
    return null;
  }
}

function buildSampleData() {
  const weeks = [];
  const today = new Date("2026-12-20T00:00:00Z");
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());
  const rand = seededRand(42);
  let total = 0;
  let longest = { count: 0, start: "", end: "" };
  let run = 0;
  let runStart = "";
  const cur = new Date(start);
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      if (cur > today) break;
      const iso = cur.toISOString().slice(0, 10);
      const r = rand();
      const count = r < 0.28 ? 0 : r < 0.62 ? 1 + Math.floor(rand() * 3) : r < 0.88 ? 4 + Math.floor(rand() * 5) : 9 + Math.floor(rand() * 8);
      total += count;
      if (count > 0) {
        if (!run) runStart = iso;
        run++;
        if (run >= longest.count) longest = { count: run, start: runStart, end: iso };
      } else {
        run = 0;
      }
      days.push({ date: iso, count, weekday: d });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    weeks.push(days);
  }
  return {
    fetchedAt: null,
    sample: true,
    login: "sample",
    followers: 12,
    stats: { contributions: total, commits: 148, restricted: 0, prs: 14, issues: 8, stars: 26, repos: 7 },
    streaks: { current: { count: 5, start: "2026-12-16", end: "2026-12-20" }, longest },
    languages: [
      { name: "Kotlin", color: "#A97BFF", size: 40, percent: 40 },
      { name: "Dart", color: "#00B4AB", size: 30, percent: 30 },
      { name: "Python", color: "#3572A5", size: 15, percent: 15 },
      { name: "JavaScript", color: "#F1E05A", size: 10, percent: 10 },
      { name: "Jupyter", color: "#DA5B0B", size: 5, percent: 5 },
    ],
    weeks,
  };
}

// ---------- CARD 1: HEADER (1280 x 380, full-width MUNEEB contribution-square banner) ----------
async function renderHeaderCard(config, colors, mode, _portrait, fonts) {
  const W = 1280;
  const H = 380;
  const padX = 48;
  const gridTop = 42;

  // Name pixel grid spanning the full card width cleanly
  const name = config.displayName.toUpperCase().replace(/[^A-Z0-9 .-]/g, "");
  const charCols = name.split("").map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[" "]);
  const textCols = charCols.reduce((acc, rows, i) => acc + rows[0].length + (i < charCols.length - 1 ? 1 : 0), 0);
  const cols = Math.max(textCols + 10, 49);
  const rows = 9;
  const startCol = Math.floor((cols - textCols) / 2);
  const startRow = 1;

  const active = Array.from({ length: rows }, () => new Uint8Array(cols));
  let curCol = startCol;
  for (let i = 0; i < charCols.length; i++) {
    const glyph = charCols[i];
    const gw = glyph[0].length;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < gw; c++) {
        if (glyph[r][c] === "1") {
          active[startRow + r][curCol + c] = 1;
        }
      }
    }
    curCol += gw + 1;
  }

  const areaW = W - padX * 2;
  const nGap = 4.5;
  const nCell = (areaW - (cols - 1) * nGap) / cols;
  const gridW = cols * nCell + (cols - 1) * nGap;
  const gridH = rows * nCell + (rows - 1) * nGap;
  const gridX = (W - gridW) / 2;
  const gridY = gridTop;
  const rand = seededRand(2026);

  const litColor = mode === "dark" ? "#39D353" : "#1F883D";
  const sweepColor = mode === "dark" ? "#89F29B" : "#40C463";
  const emptyCol = colors.squares[0];

  let nameGridSvg = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = gridX + c * (nCell + nGap);
      const py = gridY + r * (nCell + nGap);
      if (active[r][c] === 1) {
        nameGridSvg += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${nCell.toFixed(1)}" height="${nCell.toFixed(1)}" rx="4" fill="${litColor}"/>`;
      } else {
        const faint = rand() < 0.08 ? colors.squares[1] : emptyCol;
        const op = rand() < 0.08 ? (mode === "dark" ? "0.28" : "0.35") : mode === "dark" ? "0.52" : "0.68";
        nameGridSvg += `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${nCell.toFixed(1)}" height="${nCell.toFixed(1)}" rx="4" fill="${faint}" opacity="${op}"/>`;
      }
    }
  }

  // Smooth green shimmer band across MUNEEB
  const clipId = `nameClip-${mode}`;
  nameGridSvg +=
    `<defs><clipPath id="${clipId}"><rect x="${gridX.toFixed(1)}" y="${gridY}" width="${gridW.toFixed(1)}" height="${gridH.toFixed(1)}" rx="4"/></clipPath>` +
    `<linearGradient id="sweep-${mode}" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>` +
    `<stop offset="50%" stop-color="${sweepColor}" stop-opacity="${mode === "dark" ? "0.34" : "0.24"}"/>` +
    `<stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/></linearGradient></defs>` +
    `<g clip-path="url(#${clipId})"><rect class="sweep" x="${(gridX - 220).toFixed(1)}" y="${gridY}" width="220" height="${gridH.toFixed(1)}" fill="url(#sweep-${mode})"/></g>`;

  // Clean divider + role + location/handle row
  const divY = gridY + gridH + 26;
  const textY = divY + 34;
  const roleSvg =
    `<line x1="${padX}" y1="${divY.toFixed(1)}" x2="${W - padX}" y2="${divY.toFixed(1)}" stroke="${colors.border}" stroke-width="1"/>` +
    `<text x="${padX}" y="${textY.toFixed(1)}" font-size="22" font-weight="700" fill="${colors.text}">${esc(config.role)}</text>` +
    `<rect x="${padX}" y="${(textY + 20).toFixed(1)}" width="10" height="10" rx="2.2" fill="${colors.accent}"/>` +
    `<text x="${padX + 20}" y="${(textY + 30).toFixed(1)}" font-size="15.5" font-weight="400" fill="${colors.muted}">${esc(config.location)}</text>` +
    `<text x="${W - padX}" y="${(textY + 14).toFixed(1)}" text-anchor="end" font-size="15" font-weight="400" fill="${colors.muted}">@${esc(config.username)}</text>`;

  // Only one lightweight GPU transform shimmer across MUNEEB
  const css =
    `@keyframes sweepAnim{0%{transform:translateX(0);opacity:0} 12%{opacity:1} 45%{transform:translateX(${(gridW + 260).toFixed(0)}px);opacity:0} 100%{transform:translateX(${(gridW + 260).toFixed(0)}px);opacity:0}} ` +
    `.sweep{animation:sweepAnim 7s ease-in-out infinite;}`;

  const chars = config.role + config.location + "@" + config.username;
  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);

  return svgShell({
    width: W,
    height: H,
    title: `${config.displayName} — ${config.role}`,
    css,
    body: nameGridSvg + roleSvg,
    fontCss,
    themeColors: colors,
  });
}

function formatActivityDate(iso, referenceIso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const ref = referenceIso ? new Date(referenceIso) : new Date();
  const dDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const rDay = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const diffDays = Math.round((rDay - dDay) / 86400000);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "yesterday";
  if (diffDays > 1 && diffDays < 7) return `${diffDays}d ago`;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

// ---------- CARD 2: ABOUT (Hybrid live git log --graph, 1280 wide) ----------
async function renderAboutCard(config, data, colors, mode, fonts) {
  const W = 1280;
  const liveRows = Array.isArray(data?.recentActivity)
    ? data.recentActivity.slice(0, 2).map((act, idx) => ({
        message: act.message,
        date: formatActivityDate(act.pushedAt, data.fetchedAt),
        head: idx === 0,
        isLive: true,
        isPrivate: Boolean(act.isPrivate),
      }))
    : [];
  const commits = [...liveRows, ...config.about];
  const rowH = 46;
  const startY = 82;
  const H = startY + commits.length * rowH + 22;
  const lineX = 42;
  const hashX = 68;
  const msgX = 160;
  const rightX = W - 34;

  const lineLen = (commits.length - 1) * rowH;
  const headerMeta = liveRows.length > 0 ? "git log --graph · live + milestones" : "git log --graph";
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "about",
    meta: headerMeta,
    colors,
    width: W,
  });

  // Subtle background guide rail + solid green branch line
  body += `<line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + lineLen}" stroke="${colors.border}" stroke-width="2.2"/>`;
  body += `<line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + lineLen}" stroke="${colors.accent}" stroke-width="2.6" stroke-linecap="round"/>`;

  let chars = `about ${headerMeta} (HEAD -> main) `;
  const css = "";

  commits.forEach((item, i) => {
    const cy = startY + i * rowH;
    const h = shortHash(`${item.message}:${item.date}`);
    const isHead = Boolean(item.head || i === 0);
    const headTag = isHead ? "(HEAD -> main) " : "";
    chars += h + item.message + item.date + headTag;

    const headColor = mode === "dark" ? "#3FB950" : "#1A7F37";
    const hashColor = mode === "dark" ? "#56D364" : "#216E39";

    body += `<g>`;
    body += `<circle cx="${lineX}" cy="${cy - 4}" r="${isHead ? 6 : 5}" fill="${colors.accent}" stroke="${colors.card}" stroke-width="2"/>`;
    if (isHead) {
      body += `<circle cx="${lineX}" cy="${cy - 4}" r="10" fill="none" stroke="${colors.accent}" stroke-width="1.4" opacity="0.45"/>`;
    }
    body += `<text x="${hashX}" y="${cy + 1}" font-size="14.5" font-weight="400" fill="${hashColor}">${esc(h)}</text>`;
    if (isHead) {
      body +=
        `<text x="${msgX}" y="${cy + 1}" font-size="15.5" font-weight="400">` +
        `<tspan fill="${headColor}" font-weight="700">(HEAD -&gt; main)</tspan>` +
        `<tspan dx="10" fill="${colors.text}">${esc(item.message)}</tspan></text>`;
    } else {
      body += `<text x="${msgX}" y="${cy + 1}" font-size="15.5" font-weight="400" fill="${colors.text}">${esc(item.message)}</text>`;
    }
    body += `<text x="${rightX}" y="${cy + 1}" text-anchor="end" font-size="14" font-weight="400" fill="${colors.muted}">${esc(item.date)}</text>`;
    body += `</g>`;
  });

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "About — git log --graph",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 3: STACK (1280 wide, 8 tiles per row) ----------
async function renderStackCard(config, colors, mode, fonts) {
  const W = 1280;
  const cols = 8;
  const items = config.stack.slice(0, 16);
  const numRows = Math.ceil(items.length / cols);
  const padX = 28;
  const gap = 14;
  const tileW = (W - padX * 2 - gap * (cols - 1)) / cols;
  const tileH = 126;
  const startY = 66;
  const H = startY + numRows * tileH + (numRows - 1) * gap + 28;

  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "stack",
    meta: `ls ~/stack | wc -l  ${items.length}`,
    colors,
    width: W,
  });

  let chars = `stack ls ~/stack | wc -l ${items.length} `;
  let css = "";

  items.forEach((item, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const tx = padX + c * (tileW + gap);
    const ty = startY + r * (tileH + gap);
    const cx = tx + tileW / 2;
    const iconSize = 44;
    chars += item.name;

    const iconMarkup = renderIconMarkup(item, iconSize, mode, colors.accent);
    body +=
      `<g>` +
      `<rect x="${tx.toFixed(1)}" y="${ty}" width="${tileW.toFixed(1)}" height="${tileH}" rx="12" fill="${colors.tile}" stroke="${colors.border}" stroke-width="1"/>` +
      `<g transform="translate(${(cx - iconSize / 2).toFixed(1)}, ${(ty + 26).toFixed(1)})">${iconMarkup}</g>` +
      `<text x="${cx.toFixed(1)}" y="${ty + 101}" text-anchor="middle" font-size="13" font-weight="400" fill="${colors.text}">${esc(item.name)}</text>` +
      `</g>`;
  });

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "Tech Stack",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 4: STATS (630 x 350, half-width) ----------
async function renderStatsCard(data, colors, mode, fonts) {
  const W = 630;
  const H = 350;
  const meta = data.sample
    ? ""
    : data.includesPrivateRepos || data.stats.restricted > 0
      ? "public + private"
      : "public activity";
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "stats",
    meta,
    colors,
    sample: data.sample,
    width: W,
  });

  const items = [
    { label: "Contribs", value: data.stats.contributions },
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxLog = Math.max(1, ...items.map((it) => Math.log10(it.value + 1)));
  const maxBlocks = 10;
  const blockW = 54;
  const blockH = 14;
  const blockGap = 5;
  const baseY = 294;
  const colSpan = (W - 76) / items.length;
  const startX = 38;

  let chars = `stats ${meta} Sample data `;
  let css = "";

  // Subtle baseline
  body += `<line x1="28" y1="${baseY + 8}" x2="${W - 28}" y2="${baseY + 8}" stroke="${colors.border}" stroke-width="1"/>`;

  items.forEach((it, colIdx) => {
    const numStr = formatNum(it.value);
    chars += it.label + numStr;
    const cx = startX + colIdx * colSpan + colSpan / 2;
    const bx = cx - blockW / 2;

    const blocks = it.value === 0 ? 0 : Math.max(1, Math.round((Math.log10(it.value + 1) / maxLog) * maxBlocks));

    // Faint ghost slot grid behind each tower for visual symmetry
    for (let b = 0; b < maxBlocks; b++) {
      const by = baseY - blockH - b * (blockH + blockGap);
      body += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${colors.squares[0]}" opacity="${mode === "dark" ? "0.35" : "0.52"}"/>`;
    }

    for (let b = 0; b < blocks; b++) {
      const by = baseY - blockH - b * (blockH + blockGap);
      const frac = blocks === 1 ? 1 : b / (blocks - 1);
      const sqIdx = Math.min(4, Math.max(1, 1 + Math.round(frac * 3)));
      const fill = colors.squares[sqIdx];
      body += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}"/>`;
    }

    const labelTopY = baseY - (blocks > 0 ? blocks : 1) * (blockH + blockGap) - 8;

    body += `<text x="${cx}" y="${labelTopY}" text-anchor="middle" font-size="16" font-weight="700" fill="${colors.text}">${esc(numStr)}</text>`;
    body += `<text x="${cx}" y="${baseY + 30}" text-anchor="middle" font-size="13" font-weight="400" fill="${colors.muted}">${esc(it.label)}</text>`;
  });

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "GitHub Stats",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 5: LANGUAGES (630 x 350, half-width) ----------
function allocate100Squares(langs, mode = "dark") {
  if (!langs.length) return [];
  const top = langs.slice(0, 5);
  const restPct = langs.slice(5).reduce((s, l) => s + l.percent, 0);
  const colorOverride = (name, fallback) => {
    // Distinct warm Python gold/amber so it stands out from TypeScript blue (#3178C6) & JS yellow (#F1E05A)
    if (name === "Python") return mode === "dark" ? "#F59E0B" : "#D97706";
    return fallback || "#3FB950";
  };
  const buckets = top.map((l) => ({
    name: l.name === "Jupyter Notebook" ? "Jupyter" : l.name,
    color: colorOverride(l.name, l.color),
    exact: l.percent,
  }));
  if (restPct >= 0.4) {
    buckets.push({ name: "Other", color: "#6E7F73", exact: restPct });
  }
  const sum = buckets.reduce((s, b) => s + b.exact, 0);
  const scaled = buckets.map((b) => {
    const raw = (b.exact / sum) * 100;
    return { ...b, count: Math.floor(raw), rem: raw - Math.floor(raw), displayPct: (b.exact / sum) * 100 };
  });
  let left = 100 - scaled.reduce((s, b) => s + b.count, 0);
  const order = [...scaled].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < left; i++) {
    order[i % order.length].count += 1;
  }
  return scaled.filter((b) => b.count > 0);
}

async function renderLanguagesCard(data, colors, mode, fonts) {
  const W = 630;
  const H = 350;
  const meta = data.sample ? "" : data.includesPrivateRepos ? "public + private" : "public repos";
  const caption = data.includesPrivateRepos ? "1 square = 1% (by repo)" : "1 square = 1% (public)";
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "languages",
    meta,
    colors,
    sample: data.sample,
    width: W,
  });

  const buckets = allocate100Squares(data.languages, mode);
  const gridCells = [];
  for (const b of buckets) {
    for (let i = 0; i < b.count; i++) {
      gridCells.push({ color: b.color });
    }
  }
  while (gridCells.length < 100) gridCells.push({ color: colors.squares[0] });

  const gx = 32;
  const gy = 74;
  const sz = 20;
  const gap = 4.5;
  const css = "";

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * (sz + gap);
    const y = gy + r * (sz + gap);
    body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="4" fill="${gridCells[i].color}"/>`;
  }

  let chars = `languages ${meta} ${caption} Sample data `;
  const lx = 314;
  const lyStart = 104;
  const rowGap = 34;

  buckets.forEach((b, i) => {
    const y = lyStart + i * rowGap;
    const pctStr = `${b.count}%`;
    chars += b.name + pctStr;
    body +=
      `<g>` +
      `<rect x="${lx}" y="${y - 12}" width="14" height="14" rx="3.5" fill="${b.color}"/>` +
      `<text x="${lx + 24}" y="${y}" font-size="14.5" font-weight="400" fill="${colors.text}">${esc(b.name)}</text>` +
      `<text x="${W - 34}" y="${y}" text-anchor="end" font-size="14.5" font-weight="700" fill="${colors.text}">${esc(pctStr)}</text>` +
      `</g>`;
  });

  body += `<text x="${lx}" y="${gy + 10 * (sz + gap) - 10}" font-size="12" font-weight="400" fill="${colors.muted}">${esc(caption)}</text>`;

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "Languages",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 6: STREAK (1280 x 360, full-width) ----------
async function renderStreakCard(data, colors, mode, fonts) {
  const W = 1280;
  const H = 360;
  const weeks = data.weeks;
  const meta = data.sample ? "" : `${weeks.length} weeks · contributions`;
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "streak",
    meta,
    colors,
    sample: data.sample,
    width: W,
  });

  const gx = 32;
  const gy = 86;
  const sz = 14.5;
  const gap = 3.5;
  const step = sz + gap;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const allCounts = weeks.flatMap((w) => w.map((d) => d.count)).filter((c) => c > 0).sort((a, b) => a - b);
  const q1 = allCounts[Math.floor(allCounts.length * 0.25)] || 1;
  const q2 = allCounts[Math.floor(allCounts.length * 0.5)] || 3;
  const q3 = allCounts[Math.floor(allCounts.length * 0.75)] || 6;

  function levelForCount(c) {
    if (c <= 0) return 0;
    if (c <= q1) return 1;
    if (c <= q2) return 2;
    if (c <= q3) return 3;
    return 4;
  }

  const longestStart = data.streaks.longest.start;
  const longestEnd = data.streaks.longest.end;

  let chars = `streak ${meta} Less More Sample data Total contributions Current streak Longest streak days day `;
  months.forEach((m) => (chars += m));

  // Month labels
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    if (!w.length) return;
    const m = Number(w[0].date.split("-")[1]) - 1;
    if (m !== lastMonth && wi > 0 && wi < weeks.length - 1) {
      lastMonth = m;
      body += `<text x="${gx + wi * step}" y="${gy - 10}" font-size="11.5" font-weight="400" fill="${colors.muted}">${months[m]}</text>`;
    } else if (wi === 0) {
      lastMonth = m;
    }
  });

  // Collect longest streak days so we can light them up subtly
  const streakCoords = [];

  // Static zero-lag heatmap; crisp outline highlights the longest streak cleanly
  const css = "";

  weeks.forEach((week, wi) => {
    week.forEach((day) => {
      const lv = levelForCount(day.count);
      const x = gx + wi * step;
      const y = gy + day.weekday * step;
      const inLongest = longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd && day.count > 0;
      body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="3" fill="${colors.squares[lv]}"/>`;
      if (inLongest) {
        streakCoords.push({ x, y, date: day.date });
      }
    });
  });

  // Static crisp highlight outline on longest streak days (zero repaint/scroll lag)
  const hlColor = mode === "dark" ? "#A7F3B5" : "#0D4420";
  streakCoords.forEach((sc) => {
    body += `<rect x="${(sc.x - 0.6).toFixed(1)}" y="${(sc.y - 0.6).toFixed(1)}" width="${(sz + 1.2).toFixed(1)}" height="${(sz + 1.2).toFixed(1)}" rx="3.2" fill="none" stroke="${hlColor}" stroke-width="1.6"/>`;
  });

  // Legend below heatmap
  const legY = gy + 7 * step + 16;
  const legRight = gx + weeks.length * step - gap;
  body += `<rect x="${gx}" y="${legY - 9}" width="11" height="11" rx="2.5" fill="none" stroke="${hlColor}" stroke-width="1.6"/>`;
  body += `<text x="${gx + 18}" y="${legY}" font-size="11.5" font-weight="400" fill="${colors.muted}">Longest streak highlight</text>`;

  body += `<text x="${legRight - 146}" y="${legY}" text-anchor="end" font-size="11.5" font-weight="400" fill="${colors.muted}">Less</text>`;
  for (let s = 0; s < 5; s++) {
    body += `<rect x="${legRight - 134 + s * 16}" y="${legY - 10}" width="11.5" height="11.5" rx="2.5" fill="${colors.squares[s]}"/>`;
  }
  body += `<text x="${legRight}" y="${legY}" text-anchor="end" font-size="11.5" font-weight="400" fill="${colors.muted}">More</text>`;

  // Right-side summary metrics panel
  const px = 1012;
  const pw = W - px - 28;
  body += `<line x1="${px - 18}" y1="68" x2="${px - 18}" y2="${H - 34}" stroke="${colors.border}" stroke-width="1"/>`;

  const firstDate = weeks[0]?.[0]?.date || "";
  const lastWeek = weeks[weeks.length - 1] || [];
  const lastDate = lastWeek[lastWeek.length - 1]?.date || "";
  const totalRange = `${formatShortDate(firstDate)} – ${formatShortDate(lastDate)}`;
  const curRange =
    data.streaks.current.count > 0
      ? `${formatShortMonthDay(data.streaks.current.start)} – ${formatShortMonthDay(data.streaks.current.end)}`
      : "No active streak";
  const longRange =
    data.streaks.longest.count > 0
      ? `${formatShortMonthDay(data.streaks.longest.start)} – ${formatShortMonthDay(data.streaks.longest.end)}`
      : "—";

  const metrics = [
    {
      label: "TOTAL CONTRIBUTIONS",
      value: formatNum(data.stats.contributions),
      sub: totalRange,
      accent: false,
    },
    {
      label: "CURRENT STREAK",
      value: `${data.streaks.current.count} ${data.streaks.current.count === 1 ? "day" : "days"}`,
      sub: curRange,
      accent: false,
    },
    {
      label: "LONGEST STREAK",
      value: `${data.streaks.longest.count} ${data.streaks.longest.count === 1 ? "day" : "days"}`,
      sub: longRange,
      accent: true,
    },
  ];

  metrics.forEach((m, i) => {
    const my = 92 + i * 86;
    chars += m.label + m.value + m.sub;
    body +=
      `<g>` +
      `<text x="${px}" y="${my}" font-size="11" font-weight="400" letter-spacing="0.8" fill="${colors.muted}">${esc(m.label)}</text>` +
      `<text x="${px}" y="${my + 30}" font-size="27" font-weight="700" fill="${m.accent ? colors.accent : colors.text}">${esc(m.value)}</text>` +
      `<text x="${px}" y="${my + 50}" font-size="12" font-weight="400" fill="${colors.muted}">${esc(m.sub)}</text>` +
      `</g>`;
    if (i < 2) {
      body += `<line x1="${px}" y1="${my + 66}" x2="${px + pw}" y2="${my + 66}" stroke="${colors.border}" stroke-width="1"/>`;
    }
  });

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "Contribution Streak",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 7a: PROJECTS HEADING (1280 x 68) ----------
async function renderProjectsHeading(config, colors, _mode, fonts) {
  const W = 1280;
  const H = 68;
  const meta = `${config.projects.length} featured · click any card to open`;
  const body = cardHeaderMarkup({ x: 28, y: 40, title: "projects", meta, colors, width: W });
  const chars = `projects ${meta}`;
  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "Featured Projects",
    css: "",
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 7b: PROJECT CARD (630 x 192, half-width) ----------
async function renderProjectCard(project, index, colors, mode, fonts) {
  const W = 630;
  const H = 192;
  const descLines = wrapText(project.description, 56, 2);
  let chars = `${project.name} ${project.description} ${project.language} ${project.tags.join(" ")} ↗`;

  const css = "";
  let body = `<g>`;
  // Top accent strip of 4 tiny contribution squares
  for (let s = 0; s < 4; s++) {
    body += `<rect x="${28 + s * 11}" y="27" width="8" height="8" rx="2" fill="${colors.squares[Math.min(4, s + 1)]}"/>`;
  }
  body += `<text x="80" y="37" font-size="18.5" font-weight="700" fill="${colors.text}">${esc(project.name)}</text>`;
  body +=
    `<g transform="translate(${W - 41}, 25)" fill="none" stroke="${colors.muted}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M1.5 11.5L11.5 1.5M4 1.5h7.5v7.5"/>` +
    `</g>`;

  descLines.forEach((line, li) => {
    body += `<text x="28" y="${78 + li * 26}" font-size="14.5" font-weight="400" fill="${colors.muted}">${esc(line)}</text>`;
  });

  // Language dot + tags row
  const footY = H - 30;
  body += `<circle cx="34" cy="${footY - 4.5}" r="5.5" fill="${project.languageColor || colors.accent}"/>`;
  body += `<text x="48" y="${footY}" font-size="13.5" font-weight="700" fill="${colors.text}">${esc(project.language)}</text>`;

  // Right-aligned clean tag chips
  let tx = W - 28;
  const tagsReversed = [...(project.tags || []).slice(0, 3)].reverse();
  tagsReversed.forEach((tag) => {
    const tw = Math.round(tag.length * 7.6 + 20);
    tx -= tw;
    body +=
      `<rect x="${tx}" y="${footY - 17}" width="${tw}" height="24" rx="6" fill="${colors.tile}" stroke="${colors.border}" stroke-width="1"/>` +
      `<text x="${tx + tw / 2}" y="${footY - 0.5}" text-anchor="middle" font-size="11.5" font-weight="400" fill="${mode === "dark" ? colors.text : colors.muted}">${esc(tag)}</text>`;
    tx -= 8;
  });

  body += `</g>`;

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 8: LINK BUTTON (306 x 92, quarter-width) ----------
async function renderLinkCard(link, index, colors, mode, fonts) {
  const W = 306;
  const H = 92;
  const chars = link.label + link.handle + "↗";
  const css = "";

  const iconMarkup = renderIconMarkup(link, 44, mode, colors.accent);
  const body =
    `<g>` +
    `<g transform="translate(24, 24)">${iconMarkup}</g>` +
    `<text x="84" y="43" font-size="16" font-weight="700" fill="${colors.text}">${esc(link.label)}</text>` +
    `<text x="84" y="64" font-size="12" font-weight="400" fill="${colors.muted}">${esc(link.handle)}</text>` +
    `<g transform="translate(${W - 35}, 30)" fill="none" stroke="${colors.muted}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M1.5 10.5L10.5 1.5M3.5 1.5h7v7"/>` +
    `</g>` +
    `</g>`;

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: `${link.label} — ${link.handle}`,
    css,
    body,
    fontCss,
    themeColors: colors,
    radius: 12,
  });
}

// ---------- CARD 9: FOOTER (1280 x 84, full-width) ----------
async function renderFooterCard(_config, colors, mode, fonts) {
  const W = 1280;
  const H = 84;
  const cmdText = "git push origin main";
  const doneText = "Everything up-to-date";
  const chars = `$ ${cmdText} ${doneText}`;

  const barX = 296;
  const barY = 33;
  const blocks = 30;
  const bSize = 18;
  const bGap = 5.5;
  const barW = blocks * (bSize + bGap) - bGap;
  const barSweepCol = mode === "dark" ? "#A7F3B5" : "#FFFFFF";
  const css =
    `@keyframes barSweep{0%{transform:translateX(0);opacity:0} 15%{opacity:1} 55%{transform:translateX(${(barW + 120).toFixed(0)}px);opacity:0} 100%{transform:translateX(${(barW + 120).toFixed(0)}px);opacity:0}} ` +
    `.bar-sweep{animation:barSweep 6s ease-in-out infinite;}`;

  let body =
    `<text x="34" y="48" font-size="16.5" font-weight="700" fill="${colors.accent}">$</text>` +
    `<text x="58" y="48" font-size="16.5" font-weight="400" fill="${colors.text}">${esc(cmdText)}</text>` +
    `<defs><clipPath id="fclip-${mode}"><rect x="${barX}" y="${barY}" width="${barW.toFixed(1)}" height="${bSize}" rx="4"/></clipPath>` +
    `<linearGradient id="fsweep-${mode}" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${barSweepCol}" stop-opacity="0"/>` +
    `<stop offset="50%" stop-color="${barSweepCol}" stop-opacity="${mode === "dark" ? "0.45" : "0.38"}"/>` +
    `<stop offset="100%" stop-color="${barSweepCol}" stop-opacity="0"/></linearGradient></defs>`;

  for (let i = 0; i < blocks; i++) {
    const x = barX + i * (bSize + bGap);
    const fillIdx = Math.min(4, Math.max(1, 1 + Math.floor((i / blocks) * 3.8)));
    body += `<rect x="${x.toFixed(1)}" y="${barY}" width="${bSize}" height="${bSize}" rx="4" fill="${colors.squares[fillIdx]}"/>`;
  }

  body += `<g clip-path="url(#fclip-${mode})"><rect class="bar-sweep" x="${barX - 100}" y="${barY}" width="100" height="${bSize}" fill="url(#fsweep-${mode})"/></g>`;
  body += `<text x="${W - 34}" y="48" text-anchor="end" font-size="15.5" font-weight="700" fill="${colors.accent}">${esc(doneText)}</text>`;

  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);
  return svgShell({
    width: W,
    height: H,
    title: "git push origin main — Everything up-to-date",
    css,
    body,
    fontCss,
    themeColors: colors,
  });
}

function pictureTag(name, alt, width) {
  return (
    `<picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">` +
    `<source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">` +
    `<img alt="${esc(alt)}" src="./profile/cards/${name}-dark.svg" width="${width}">` +
    `</picture>`
  );
}

function generateReadme(config) {
  const p = config.projects;
  const l = config.links;

  return `<p align="center">
  ${pictureTag("header", `${config.displayName} — ${config.role}`, "100%")}
</p>

<p align="center">
  ${pictureTag("about", "About — git log --graph", "100%")}
</p>

<p align="center">
  ${pictureTag("stack", "Tech stack", "100%")}
</p>

<p align="center">
  ${pictureTag("stats", "GitHub stats", "49%")}
  ${pictureTag("languages", "Top languages", "49%")}
</p>

<p align="center">
  ${pictureTag("streak", "GitHub contribution streak", "100%")}
</p>

<p align="center">
  ${pictureTag("projects-heading", "Featured projects", "100%")}
</p>

<p align="center">
  <a href="${esc(p[0].url)}">${pictureTag("project-0", `${p[0].name}: ${p[0].description}`, "49%")}</a>
  <a href="${esc(p[1].url)}">${pictureTag("project-1", `${p[1].name}: ${p[1].description}`, "49%")}</a>
</p>

<p align="center">
  <a href="${esc(p[2].url)}">${pictureTag("project-2", `${p[2].name}: ${p[2].description}`, "49%")}</a>
  <a href="${esc(p[3].url)}">${pictureTag("project-3", `${p[3].name}: ${p[3].description}`, "49%")}</a>
</p>

<p align="center">
  <a href="${esc(l[0].url)}">${pictureTag("link-0", l[0].label, "23.5%")}</a>
  <a href="${esc(l[1].url)}">${pictureTag("link-1", l[1].label, "23.5%")}</a>
  <a href="${esc(l[2].url)}">${pictureTag("link-2", l[2].label, "23.5%")}</a>
  <a href="${esc(l[3].url)}">${pictureTag("link-3", l[3].label, "23.5%")}</a>
</p>

<p align="center">
  ${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}
</p>
`;
}

function generatePreviewHtml(config) {
  const renderSection = (mode) => {
    const bg = mode === "dark" ? "#0D1117" : "#FFFFFF";
    const border = mode === "dark" ? "#30363D" : "#D0D7DE";
    const fg = mode === "dark" ? "#E6EDF3" : "#1F2328";
    const p = config.projects;
    const l = config.links;
    return `
    <section class="pane" style="background:${bg};border-color:${border};color:${fg};">
      <h2>${mode === "dark" ? "Dark Mode" : "Light Mode"} — GitHub README Width (896px)</h2>
      <div class="readme">
        <img src="./profile/cards/header-${mode}.svg" style="width:100%;" alt="header">
        <img src="./profile/cards/about-${mode}.svg" style="width:100%;" alt="about">
        <img src="./profile/cards/stack-${mode}.svg" style="width:100%;" alt="stack">
        <div class="row2">
          <img src="./profile/cards/stats-${mode}.svg" alt="stats">
          <img src="./profile/cards/languages-${mode}.svg" alt="languages">
        </div>
        <img src="./profile/cards/streak-${mode}.svg" style="width:100%;" alt="streak">
        <img src="./profile/cards/projects-heading-${mode}.svg" style="width:100%;" alt="projects heading">
        <div class="row2">
          <a href="${esc(p[0].url)}"><img src="./profile/cards/project-0-${mode}.svg" alt="p0"></a>
          <a href="${esc(p[1].url)}"><img src="./profile/cards/project-1-${mode}.svg" alt="p1"></a>
        </div>
        <div class="row2">
          <a href="${esc(p[2].url)}"><img src="./profile/cards/project-2-${mode}.svg" alt="p2"></a>
          <a href="${esc(p[3].url)}"><img src="./profile/cards/project-3-${mode}.svg" alt="p3"></a>
        </div>
        <div class="row4">
          <a href="${esc(l[0].url)}"><img src="./profile/cards/link-0-${mode}.svg" alt="l0"></a>
          <a href="${esc(l[1].url)}"><img src="./profile/cards/link-1-${mode}.svg" alt="l1"></a>
          <a href="${esc(l[2].url)}"><img src="./profile/cards/link-2-${mode}.svg" alt="l2"></a>
          <a href="${esc(l[3].url)}"><img src="./profile/cards/link-3-${mode}.svg" alt="l3"></a>
        </div>
        <img src="./profile/cards/footer-${mode}.svg" style="width:100%;" alt="footer">
      </div>
    </section>`;
  };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(config.displayName)} — Profile README Preview</title>
<style>
  body{margin:0;padding:24px;background:#010409;font-family:system-ui,sans-serif;display:flex;flex-direction:column;gap:28px;align-items:center;}
  .pane{width:960px;max-width:95vw;padding:28px;border-radius:16px;border:1px solid;box-sizing:border-box;}
  h2{margin:0 0 18px;font-size:14px;font-weight:600;opacity:0.75;}
  .readme{width:896px;max-width:100%;margin:0 auto;display:flex;flex-direction:column;gap:12px;}
  .readme img{display:block;width:100%;height:auto;}
  .row2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
  .row4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
</style>
</head>
<body>
${renderSection("dark")}
${renderSection("light")}
</body>
</html>`;
}

async function main() {
  const writePreview = process.argv.includes("--preview");
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, "utf8"));
  } catch {
    console.log("No profile/data/github.json found — rendering with labeled sample data.");
    data = buildSampleData();
  }

  const [f400, f700, portrait] = await Promise.all([
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH),
    loadPortraitGrid(),
  ]);
  const fonts = { f400, f700 };

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const colors = config.theme[mode];
    outputs.push([`header-${mode}.svg`, await renderHeaderCard(config, colors, mode, portrait, fonts)]);
    outputs.push([`about-${mode}.svg`, await renderAboutCard(config, data, colors, mode, fonts)]);
    outputs.push([`stack-${mode}.svg`, await renderStackCard(config, colors, mode, fonts)]);
    outputs.push([`stats-${mode}.svg`, await renderStatsCard(data, colors, mode, fonts)]);
    outputs.push([`languages-${mode}.svg`, await renderLanguagesCard(data, colors, mode, fonts)]);
    outputs.push([`streak-${mode}.svg`, await renderStreakCard(data, colors, mode, fonts)]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeading(config, colors, mode, fonts)]);
    for (let i = 0; i < config.projects.length; i++) {
      outputs.push([`project-${i}-${mode}.svg`, await renderProjectCard(config.projects[i], i, colors, mode, fonts)]);
    }
    for (let i = 0; i < config.links.length; i++) {
      outputs.push([`link-${i}-${mode}.svg`, await renderLinkCard(config.links[i], i, colors, mode, fonts)]);
    }
    outputs.push([`footer-${mode}.svg`, await renderFooterCard(config, colors, mode, fonts)]);
  }

  await Promise.all(
    outputs.map(([file, content]) => fs.writeFile(path.join(CARDS_DIR, file), content, "utf8"))
  );
  await fs.writeFile(README_PATH, generateReadme(config), "utf8");
  if (writePreview) {
    await fs.writeFile(path.join(ROOT_DIR, "preview.html"), generatePreviewHtml(config), "utf8");
  }

  const totalKb = (outputs.reduce((s, [, c]) => s + Buffer.byteLength(c, "utf8"), 0) / 1024).toFixed(1);
  console.log(
    `Rendered ${outputs.length} SVG cards (${totalKb} KB total) + README.md${writePreview ? " + preview.html" : ""} ` +
      `[mode: ${data.sample ? "SAMPLE DATA" : "REAL GITHUB DATA"}].`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
