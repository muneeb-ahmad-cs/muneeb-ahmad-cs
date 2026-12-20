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
const AVATAR_PATH = path.join(__dirname, "avatar.jpg");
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

// Custom minimal vector icons for logos missing from simple-icons
const CUSTOM_ICONS = {
  dbt: {
    hex: "FF694B",
    path: "M12 2L14.8 7.6L20.4 4.8L17.6 10.4L23.2 12L17.6 13.6L20.4 19.2L14.8 16.4L12 22L9.2 16.4L3.6 19.2L6.4 13.6L0.8 12L6.4 10.4L3.6 4.8L9.2 7.6L12 2ZM12 8.2L8.2 12L12 15.8L15.8 12L12 8.2Z",
  },
  linkedin: {
    hex: "0A66C2",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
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
  if (custom) {
    const s = size / 24;
    const col = iconColorForMode(custom.hex, mode) || fallbackColor;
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

// Compute 40x40 portrait matrix with flood-filled exterior background
async function loadPortraitGrid() {
  const N = 40;
  try {
    const { data, info } = await sharp(AVATAR_PATH)
      .resize(N, N, { fit: "cover", position: "top" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const lum = new Float32Array(N * N);
    const isWhite = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      const r = data[i * info.channels];
      const g = data[i * info.channels + 1];
      const b = data[i * info.channels + 2];
      const a = data[i * info.channels + 3];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      lum[i] = l;
      if (a < 120 || (r > 240 && g > 240 && b > 240)) {
        isWhite[i] = 1;
      }
    }

    // Flood-fill white background from all 4 edges
    const bg = new Uint8Array(N * N);
    const queue = [];
    for (let x = 0; x < N; x++) {
      for (const y of [0, N - 1]) {
        const idx = y * N + x;
        if (isWhite[idx] && !bg[idx]) {
          bg[idx] = 1;
          queue.push(idx);
        }
      }
    }
    for (let y = 0; y < N; y++) {
      for (const x of [0, N - 1]) {
        const idx = y * N + x;
        if (isWhite[idx] && !bg[idx]) {
          bg[idx] = 1;
          queue.push(idx);
        }
      }
    }
    while (queue.length) {
      const idx = queue.pop();
      const x = idx % N;
      const y = (idx - x) / N;
      const dirs = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ];
      for (const [nx, ny] of dirs) {
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const nidx = ny * N + nx;
        if (isWhite[nidx] && !bg[nidx]) {
          bg[nidx] = 1;
          queue.push(nidx);
        }
      }
    }

    // Collect foreground luminance values for contrast percentile stretching
    const fgVals = [];
    for (let i = 0; i < N * N; i++) {
      if (!bg[i]) fgVals.push(lum[i]);
    }
    fgVals.sort((a, b) => a - b);
    const lo = fgVals[Math.floor(fgVals.length * 0.04)] ?? 15;
    const hi = fgVals[Math.floor(fgVals.length * 0.96)] ?? 235;
    const span = Math.max(1, hi - lo);

    // Return -1 for background, or 0..6 (0 = darkest hair/eyes, 6 = brightest skin/shirt)
    const levels = new Int8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (bg[i]) {
        levels[i] = -1;
      } else {
        const norm = Math.max(0, Math.min(1, (lum[i] - lo) / span));
        levels[i] = Math.min(6, Math.floor(norm * 7));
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

// ---------- CARD 1: HEADER (1280 x 420) ----------
async function renderHeaderCard(config, colors, mode, portrait, fonts) {
  const W = 1280;
  const H = 420;
  const pad = 34;

  // Portrait panel on left (40x40 grid)
  const pBoxSize = 352;
  const pCell = 8;
  const pGap = 0.65;
  const pGridSize = 40 * pCell - pGap;
  const pOffsetX = pad + (pBoxSize - pGridSize) / 2;
  const pOffsetY = pad + (pBoxSize - pGridSize) / 2;

  let portraitSvg = `<rect x="${pad}" y="${pad}" width="${pBoxSize}" height="${pBoxSize}" rx="12" fill="${colors.tile}" stroke="${colors.border}" stroke-width="1"/>`;
  if (portrait) {
    const N = portrait.size;
    // Light mode: dark hair (level 0) -> darkest green (index 6); light skin (level 6) -> lightest green (index 0)
    // Dark mode: dark hair (level 0) -> deepest forest green (index 0); bright skin (level 6) -> glowing green (index 6)
    const emptySq = colors.squares[0];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const lv = portrait.levels[idx];
        const rx = (pOffsetX + x * pCell).toFixed(1);
        const ry = (pOffsetY + y * pCell).toFixed(1);
        const sz = (pCell - pGap).toFixed(1);
        if (lv < 0) {
          portraitSvg += `<rect x="${rx}" y="${ry}" width="${sz}" height="${sz}" rx="1.5" fill="${emptySq}" opacity="${mode === "dark" ? "0.42" : "0.62"}"/>`;
        } else {
          const rampIdx = mode === "dark" ? lv : 6 - lv;
          const col = colors.portraitRamp[rampIdx];
          const band = Math.floor((x + y) / 10);
          portraitSvg += `<rect class="p${band}" x="${rx}" y="${ry}" width="${sz}" height="${sz}" rx="1.5" fill="${col}"/>`;
        }
      }
    }
  }

  // Name pixel grid on right
  const name = config.displayName.toUpperCase().replace(/[^A-Z0-9 .-]/g, "");
  const charCols = name.split("").map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[" "]);
  const textCols = charCols.reduce((acc, rows, i) => acc + rows[0].length + (i < charCols.length - 1 ? 1 : 0), 0);
  const cols = Math.max(textCols + 2, 37);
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

  const areaX = pad + pBoxSize + 44;
  const areaW = W - areaX - pad;
  const nGap = 4;
  const nCell = (areaW - (cols - 1) * nGap) / cols;
  const gridW = cols * nCell + (cols - 1) * nGap;
  const gridH = rows * nCell + (rows - 1) * nGap;
  const gridX = areaX;
  const gridY = 66;
  const rand = seededRand(2026);

  let nameGridSvg = "";
  const litColor = mode === "dark" ? "#39D353" : "#1F883D";
  const sweepColor = mode === "dark" ? "#89F29B" : "#40C463";

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = gridX + c * (nCell + nGap);
      const py = gridY + r * (nCell + nGap);
      const isLit = active[r][c] === 1;
      const noiseLvl = rand() < 0.45 ? 0 : rand() < 0.72 ? 1 : rand() < 0.9 ? 2 : 3;
      const noiseCol = colors.squares[noiseLvl];
      const emptyCol = colors.squares[0];
      const colBucket = Math.min(12, Math.floor((c / cols) * 13));

      if (isLit) {
        nameGridSvg +=
          `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${nCell.toFixed(1)}" height="${nCell.toFixed(1)}" rx="4" fill="${noiseCol}" opacity="${mode === "dark" ? "0.55" : "0.7"}"/>` +
          `<rect class="n${colBucket}" x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${nCell.toFixed(1)}" height="${nCell.toFixed(1)}" rx="4" fill="${litColor}"/>`;
      } else {
        nameGridSvg += `<rect class="bg${colBucket % 4}" x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${nCell.toFixed(1)}" height="${nCell.toFixed(1)}" rx="4" fill="${emptyCol}" opacity="${mode === "dark" ? "0.62" : "0.72"}"/>`;
      }
    }
  }

  // Subtle green shimmer band across the name grid
  const clipId = `nameClip-${mode}`;
  nameGridSvg +=
    `<defs><clipPath id="${clipId}"><rect x="${gridX}" y="${gridY}" width="${gridW}" height="${gridH}" rx="4"/></clipPath>` +
    `<linearGradient id="sweep-${mode}" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>` +
    `<stop offset="50%" stop-color="${sweepColor}" stop-opacity="${mode === "dark" ? "0.35" : "0.24"}"/>` +
    `<stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/></linearGradient></defs>` +
    `<g clip-path="url(#${clipId})"><rect class="sweep" x="${gridX - 180}" y="${gridY}" width="180" height="${gridH}" fill="url(#sweep-${mode})"/></g>`;

  // Role & location below the name grid
  const textY = gridY + gridH + 58;
  const roleSvg =
    `<text x="${gridX}" y="${textY}" font-size="22" font-weight="700" fill="${colors.text}" class="meta">${esc(config.role)}</text>` +
    `<rect x="${gridX}" y="${textY + 23}" width="10" height="10" rx="2.2" fill="${colors.accent}" class="meta"/>` +
    `<text x="${gridX + 20}" y="${textY + 33}" font-size="16" font-weight="400" fill="${colors.muted}" class="meta">${esc(config.location)}</text>`;

  // Subtle status row on far right bottom matching minimal aesthetic
  const subInfo = `${config.username}`;
  const subSvg = `<text x="${gridX + gridW}" y="${textY + 33}" text-anchor="end" font-size="13.5" font-weight="400" fill="${colors.muted}" class="meta">${esc(subInfo)}</text>`;

  let css = "";
  for (let b = 0; b <= 8; b++) {
    const t0 = (b * 1.4).toFixed(1);
    const t1 = (t0 * 1 + 4.5).toFixed(1);
    css += `@keyframes pBand${b}{0%,${t0}%{opacity:0.12} ${t1}%,86%{opacity:1} 96%,100%{opacity:0.12}} .p${b}{animation:pBand${b} 12s ease-in-out infinite;}`;
  }
  for (let c = 0; c <= 12; c++) {
    const t0 = (2 + c * 1.1).toFixed(1);
    const t1 = (parseFloat(t0) + 4.2).toFixed(1);
    css += `@keyframes nCol${c}{0%,${t0}%{opacity:0} ${t1}%,86%{opacity:1} 95%,100%{opacity:0}} .n${c}{animation:nCol${c} 12s cubic-bezier(.2,.8,.2,1) infinite;}`;
  }
  css += `@keyframes bgDim{0%,6%{opacity:0.95} 20%,86%{opacity:${mode === "dark" ? "0.52" : "0.66"}} 96%,100%{opacity:0.95}} .bg0,.bg2{animation:bgDim 12s ease-in-out infinite;} .bg1,.bg3{animation:bgDim 12s ease-in-out infinite reverse;}`;
  css += `@keyframes sweepAnim{0%,22%{transform:translateX(0);opacity:0} 26%{opacity:1} 42%{transform:translateX(${gridW + 220}px);opacity:0} 100%{transform:translateX(${gridW + 220}px);opacity:0}} .sweep{animation:sweepAnim 12s ease-in-out infinite;}`;
  css += `@keyframes metaFade{0%,8%{opacity:0;transform:translateY(6px)} 18%,88%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0;transform:translateY(4px)}} .meta{animation:metaFade 12s ease-out infinite;}`;

  const chars = config.role + config.location + config.username;
  const fontCss = await buildFontFaceCss(fonts.f400, fonts.f700, chars, true);

  return svgShell({
    width: W,
    height: H,
    title: `${config.displayName} — ${config.role}`,
    css,
    body: portraitSvg + nameGridSvg + roleSvg + subSvg,
    fontCss,
    themeColors: colors,
  });
}

// ---------- CARD 2: ABOUT (git log --graph, 1280 wide) ----------
async function renderAboutCard(config, colors, mode, fonts) {
  const W = 1280;
  const commits = config.about;
  const rowH = 46;
  const startY = 82;
  const H = startY + commits.length * rowH + 22;
  const lineX = 42;
  const hashX = 68;
  const msgX = 160;
  const rightX = W - 34;

  const lineLen = (commits.length - 1) * rowH;
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "about",
    meta: "git log --graph",
    colors,
    width: W,
  });

  // Subtle background guide rail + animated green branch line
  body += `<line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + lineLen}" stroke="${colors.border}" stroke-width="2.2"/>`;
  body += `<line class="branch" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + lineLen}" stroke="${colors.accent}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${lineLen}" stroke-dashoffset="0"/>`;

  let chars = "about git log --graph (HEAD -> main) ";
  let css = `@keyframes drawBranch{0%{stroke-dashoffset:${lineLen}} 26%,87%{stroke-dashoffset:0} 96%,100%{stroke-dashoffset:${lineLen}}} .branch{animation:drawBranch 12s cubic-bezier(.3,.7,.2,1) infinite;}`;

  commits.forEach((item, i) => {
    const cy = startY + i * rowH;
    const h = shortHash(`${item.message}:${item.date}`);
    const isHead = Boolean(item.head || i === 0);
    const headTag = isHead ? "(HEAD -> main) " : "";
    chars += h + item.message + item.date + headTag;

    const t0 = (i * 3.4).toFixed(1);
    const t1 = (parseFloat(t0) + 5).toFixed(1);
    css += `@keyframes cRow${i}{0%,${t0}%{opacity:0;transform:translateX(-8px)} ${t1}%,87%{opacity:1;transform:translateX(0)} 96%,100%{opacity:0;transform:translateX(-4px)}} .cr${i}{animation:cRow${i} 12s ease-out infinite;}`;

    const headColor = mode === "dark" ? "#3FB950" : "#1A7F37";
    const hashColor = mode === "dark" ? "#56D364" : "#216E39";

    body += `<g class="cr${i}">`;
    body += `<circle cx="${lineX}" cy="${cy - 4}" r="${isHead ? 6 : 5}" fill="${colors.accent}" stroke="${colors.card}" stroke-width="2"/>`;
    if (isHead) {
      body += `<circle cx="${lineX}" cy="${cy - 4}" r="9.5" fill="none" stroke="${colors.accent}" stroke-width="1.2" opacity="0.4"/>`;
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
    const cy = ty + tileH / 2;
    const iconSize = 44;
    chars += item.name;

    const t0 = (i * 1.4).toFixed(1);
    const t1 = (parseFloat(t0) + 4.5).toFixed(1);
    css += `@keyframes tile${i}{0%,${t0}%{opacity:0;transform:scale(0.82)} ${t1}%,87%{opacity:1;transform:scale(1)} 96%,100%{opacity:0;transform:scale(0.92)}} .st${i}{transform-box:fill-box;transform-origin:center;animation:tile${i} 12s cubic-bezier(.2,.8,.2,1) infinite;}`;

    const iconMarkup = renderIconMarkup(item, iconSize, mode, colors.accent);
    body +=
      `<g class="st${i}">` +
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
  const meta = data.sample ? "" : data.stats.restricted > 0 ? "public + private" : "public activity";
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
      const delay = (colIdx * 3.2 + b * 1.1).toFixed(1);
      const arrive = (parseFloat(delay) + 4.0).toFixed(1);
      css += `@keyframes drop${colIdx}_${b}{0%,${delay}%{opacity:0;transform:translateY(-24px)} ${arrive}%,87%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0;transform:translateY(6px)}} .db${colIdx}_${b}{animation:drop${colIdx}_${b} 12s cubic-bezier(.22,1,.36,1) infinite;}`;
      body += `<rect class="db${colIdx}_${b}" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}"/>`;
    }

    const labelTopY = baseY - (blocks > 0 ? blocks : 1) * (blockH + blockGap) - 8;
    const numDelay = (colIdx * 3.2 + Math.max(1, blocks) * 1.1).toFixed(1);
    const numArrive = (parseFloat(numDelay) + 4.0).toFixed(1);
    css += `@keyframes num${colIdx}{0%,${numDelay}%{opacity:0;transform:translateY(-6px)} ${numArrive}%,87%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0}} .nm${colIdx}{animation:num${colIdx} 12s ease-out infinite;}`;

    body += `<text class="nm${colIdx}" x="${cx}" y="${labelTopY}" text-anchor="middle" font-size="16" font-weight="700" fill="${colors.text}">${esc(numStr)}</text>`;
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
function allocate100Squares(langs) {
  if (!langs.length) return [];
  const top = langs.slice(0, 5);
  const restPct = langs.slice(5).reduce((s, l) => s + l.percent, 0);
  const buckets = top.map((l) => ({
    name: l.name === "Jupyter Notebook" ? "Jupyter" : l.name,
    color: l.color || "#3FB950",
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
  const meta = data.sample ? "" : "public repos";
  let body = cardHeaderMarkup({
    x: 28,
    y: 40,
    title: "languages",
    meta,
    colors,
    sample: data.sample,
    width: W,
  });

  const buckets = allocate100Squares(data.languages);
  // Harmonious green-first palette when needed? Keep real GitHub language colors so Kotlin/Dart/Python pop crisply!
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
  let css = "";

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * (sz + gap);
    const y = gy + r * (sz + gap);
    const band = Math.floor(i / 5);
    if (!css.includes(`@keyframes lg${band}`)) {
      const t0 = (band * 1.1).toFixed(1);
      const t1 = (parseFloat(t0) + 3.5).toFixed(1);
      css += `@keyframes lg${band}{0%,${t0}%{opacity:0.12;transform:scale(0.75)} ${t1}%,87%{opacity:1;transform:scale(1)} 96%,100%{opacity:0.12;transform:scale(0.85)}} .lg${band}{transform-box:fill-box;transform-origin:center;animation:lg${band} 12s ease-out infinite;}`;
    }
    body += `<rect class="lg${band}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="4" fill="${gridCells[i].color}"/>`;
  }

  let chars = `languages ${meta} 1 square = 1% Sample data `;
  const lx = 314;
  const lyStart = 104;
  const rowGap = 34;

  buckets.forEach((b, i) => {
    const y = lyStart + i * rowGap;
    const pctStr = `${b.count}%`;
    chars += b.name + pctStr;
    const t0 = (i * 2.4).toFixed(1);
    const t1 = (parseFloat(t0) + 5.0).toFixed(1);
    css += `@keyframes lr${i}{0%,${t0}%{opacity:0;transform:translateX(8px)} ${t1}%,87%{opacity:1;transform:translateX(0)} 96%,100%{opacity:0}} .lr${i}{animation:lr${i} 12s ease-out infinite;}`;
    body +=
      `<g class="lr${i}">` +
      `<rect x="${lx}" y="${y - 12}" width="14" height="14" rx="3.5" fill="${b.color}"/>` +
      `<text x="${lx + 24}" y="${y}" font-size="14.5" font-weight="400" fill="${colors.text}">${esc(b.name)}</text>` +
      `<text x="${W - 34}" y="${y}" text-anchor="end" font-size="14.5" font-weight="700" fill="${colors.text}">${esc(pctStr)}</text>` +
      `</g>`;
  });

  body += `<text x="${lx}" y="${gy + 10 * (sz + gap) - 10}" font-size="12" font-weight="400" fill="${colors.muted}">1 square = 1% of public code</text>`;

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

  // Collect longest streak days so we can light them up sequentially
  const streakCoords = [];
  let css = "";

  // Build week animation buckets
  const weekBuckets = 14;
  for (let b = 0; b < weekBuckets; b++) {
    const t0 = (b * 1.1).toFixed(1);
    const t1 = (parseFloat(t0) + 3.0).toFixed(1);
    css += `@keyframes wk${b}{0%,${t0}%{opacity:0.15} ${t1}%,88%{opacity:1} 96%,100%{opacity:0.15}} .wk${b}{animation:wk${b} 12s ease-out infinite;}`;
  }

  weeks.forEach((week, wi) => {
    const bucket = Math.min(weekBuckets - 1, Math.floor((wi / weeks.length) * weekBuckets));
    week.forEach((day) => {
      const lv = levelForCount(day.count);
      const x = gx + wi * step;
      const y = gy + day.weekday * step;
      const inLongest = longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd && day.count > 0;
      body += `<rect class="wk${bucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sz}" height="${sz}" rx="3" fill="${colors.squares[lv]}"/>`;
      if (inLongest) {
        streakCoords.push({ x, y, date: day.date });
      }
    });
  });

  // Overlay highlight ring on longest streak squares, rippling day by day
  const hlColor = mode === "dark" ? "#A7F3B5" : "#0D4420";
  const maxAnim = Math.min(streakCoords.length, 40);
  const hlGroupCount = Math.max(1, maxAnim);
  for (let k = 0; k < hlGroupCount; k++) {
    const t0 = (18 + (k / hlGroupCount) * 20).toFixed(1);
    const t1 = (parseFloat(t0) + 2.4).toFixed(1);
    css += `@keyframes sk${k}{0%,${t0}%{opacity:0} ${t1}%,86%{opacity:1} 95%,100%{opacity:0}} .sk${k}{animation:sk${k} 12s ease-out infinite;}`;
  }
  streakCoords.forEach((sc, idx) => {
    const k = Math.min(hlGroupCount - 1, Math.floor((idx / Math.max(1, streakCoords.length)) * hlGroupCount));
    body += `<rect class="sk${k}" x="${(sc.x - 0.6).toFixed(1)}" y="${(sc.y - 0.6).toFixed(1)}" width="${(sz + 1.2).toFixed(1)}" height="${(sz + 1.2).toFixed(1)}" rx="3.2" fill="none" stroke="${hlColor}" stroke-width="1.6"/>`;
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
    const t0 = (12 + i * 6).toFixed(1);
    const t1 = (parseFloat(t0) + 6).toFixed(1);
    css += `@keyframes sm${i}{0%,${t0}%{opacity:0;transform:translateY(6px)} ${t1}%,88%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0}} .sm${i}{animation:sm${i} 12s ease-out infinite;}`;
    body +=
      `<g class="sm${i}">` +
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

  // Subtle corner square indicator animation
  const delay = (index * 4).toFixed(1);
  const css =
    `@keyframes pcPulse${index}{0%,${delay}%{opacity:0.35} ${parseFloat(delay) + 8}%,86%{opacity:1} 96%,100%{opacity:0.35}} ` +
    `.pbar${index}{animation:pcPulse${index} 12s ease-in-out infinite;}` +
    `@keyframes pcIn${index}{0%,${delay}%{opacity:0.25;transform:translateY(5px)} ${parseFloat(delay) + 6}%,87%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0.25}} ` +
    `.pin${index}{animation:pcIn${index} 12s ease-out infinite;}`;

  let body = `<g class="pin${index}">`;
  // Top accent strip of 4 tiny contribution squares
  for (let s = 0; s < 4; s++) {
    body += `<rect class="pbar${index}" x="${28 + s * 11}" y="27" width="8" height="8" rx="2" fill="${colors.squares[Math.min(4, s + 1)]}"/>`;
  }
  body += `<text x="80" y="37" font-size="18.5" font-weight="700" fill="${colors.text}">${esc(project.name)}</text>`;
  body += `<text x="${W - 28}" y="37" text-anchor="end" font-size="17" font-weight="400" fill="${colors.muted}">↗</text>`;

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
  const delay = (index * 3.5).toFixed(1);
  const css =
    `@keyframes lk${index}{0%,${delay}%{opacity:0.2;transform:translateY(4px)} ${parseFloat(delay) + 5}%,88%{opacity:1;transform:translateY(0)} 96%,100%{opacity:0.2}} ` +
    `.lki${index}{animation:lk${index} 12s ease-out infinite;}`;

  const iconMarkup = renderIconMarkup(link, 26, mode, colors.accent);
  const body =
    `<g class="lki${index}">` +
    `<rect x="20" y="21" width="50" height="50" rx="11" fill="${colors.tile}" stroke="${colors.border}" stroke-width="1"/>` +
    `<g transform="translate(32, 33)">${iconMarkup}</g>` +
    `<text x="84" y="43" font-size="16" font-weight="700" fill="${colors.text}">${esc(link.label)}</text>` +
    `<text x="84" y="64" font-size="12" font-weight="400" fill="${colors.muted}">${esc(link.handle)}</text>` +
    `<text x="${W - 22}" y="42" text-anchor="end" font-size="15" font-weight="400" fill="${colors.muted}">↗</text>` +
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
  let css = "";

  let body =
    `<text x="34" y="48" font-size="16.5" font-weight="700" fill="${colors.accent}">$</text>` +
    `<text x="58" y="48" font-size="16.5" font-weight="400" fill="${colors.text}">${esc(cmdText)}</text>`;

  for (let i = 0; i < blocks; i++) {
    const x = barX + i * (bSize + bGap);
    const fillIdx = Math.min(4, Math.max(1, 1 + Math.floor((i / blocks) * 3.8)));
    const t0 = (2 + i * 0.9).toFixed(1);
    const t1 = (parseFloat(t0) + 2.2).toFixed(1);
    css += `@keyframes fb${i}{0%,${t0}%{opacity:0} ${t1}%,86%{opacity:1} 95%,100%{opacity:0}} .fb${i}{animation:fb${i} 12s ease-out infinite;}`;
    body += `<rect x="${x.toFixed(1)}" y="${barY}" width="${bSize}" height="${bSize}" rx="4" fill="${colors.squares[0]}" opacity="${mode === "dark" ? "0.55" : "0.75"}"/>`;
    body += `<rect class="fb${i}" x="${x.toFixed(1)}" y="${barY}" width="${bSize}" height="${bSize}" rx="4" fill="${colors.squares[fillIdx]}"/>`;
  }

  css += `@keyframes fdone{0%,28%{opacity:0;transform:translateX(-6px)} 36%,86%{opacity:1;transform:translateX(0)} 95%,100%{opacity:0}} .fdone{animation:fdone 12s ease-out infinite;}`;
  body += `<text class="fdone" x="${W - 34}" y="48" text-anchor="end" font-size="15.5" font-weight="700" fill="${colors.accent}">${esc(doneText)}</text>`;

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
    outputs.push([`about-${mode}.svg`, await renderAboutCard(config, colors, mode, fonts)]);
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
