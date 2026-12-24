import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const GLYPHS_PATH = path.join(ROOT, "data", "glyphs.json");

// Song-Yuan ink 5-color system (true transparent paper blending; zero opaque background rects).
export const THEMES = {
  light: {
    name: "light",
    text: "#1a1e20",
    sub: "#4a5458",
    muted: "#6b777b",
    line: "#dce2e0",
    accent: "#246458",
    accentLight: "#72a398",
    seal: "#a83b32",
    bg: "#ffffff"
  },
  dark: {
    name: "dark",
    text: "#e4eae8",
    sub: "#96a3a0",
    muted: "#8b9996",
    line: "#2d3538",
    accent: "#63cbb0",
    accentLight: "#397c6d",
    seal: "#d46a59",
    bg: "#0d1117"
  }
};

export const LANG_COLORS = {
  Python: { light: "#2f6b8a", dark: "#64a8cc" },
  TypeScript: { light: "#2d6298", dark: "#5fa0df" },
  JavaScript: { light: "#9a7b2c", dark: "#d4b45c" },
  Markdown: { light: "#246458", dark: "#63cbb0" },
  Swift: { light: "#b4583c", dark: "#dc7e62" },
  Rust: { light: "#9c563a", dark: "#cc8466" },
  Go: { light: "#297884", dark: "#5eb8c4" },
  HTML: { light: "#a84e3b", dark: "#d67764" },
  CSS: { light: "#5b4e8c", dark: "#9a8ed0" },
  Code: { light: "#4a5458", dark: "#96a3a0" }
};

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function fmt(n) {
  if (!Number.isFinite(n)) {
    throw new Error(`Invalid numeric SVG coordinate: ${n}`);
  }
  return Number(n.toFixed(2)).toString();
}

let cachedGlyphs = null;
export function loadGlyphs() {
  if (!cachedGlyphs) {
    cachedGlyphs = JSON.parse(fs.readFileSync(GLYPHS_PATH, "utf8"));
  }
  return cachedGlyphs;
}

function pickGlyph(glyphsData, fontName, ch) {
  const primary = glyphsData.fonts[fontName]?.glyphs;
  if (primary && ch in primary) {
    return { glyph: primary[ch], font: fontName };
  }
  const fallbackOrder = fontName === "kai" ? ["latin", "italic"] : ["kai", "latin", "italic"];
  for (const fb of fallbackOrder) {
    const tbl = glyphsData.fonts[fb]?.glyphs;
    if (tbl && ch in tbl) {
      return { glyph: tbl[ch], font: fb };
    }
  }
  return null;
}

export function measureText(str, { size = 14, font = "latin", spacing = 0 } = {}) {
  const glyphsData = loadGlyphs();
  const upm = glyphsData.upm || 1000;
  const scale = size / upm;
  const chars = [...String(str)];
  let width = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const found = pickGlyph(glyphsData, font, ch);
    const adv = found ? found.glyph.w * scale : (ch.codePointAt(0) > 0x7f ? size : size * 0.55);
    width += adv;
    if (i < chars.length - 1) width += spacing;
  }
  return width;
}

export function wrapText(str, maxWidth, { size = 14, font = "latin", spacing = 0, maxLines = 3 } = {}) {
  const text = String(str || "").trim();
  if (!text) return [];
  if (measureText(text, { size, font, spacing }) <= maxWidth) return [text];

  const isCjk = /[\u3400-\u9fff]/.test(text);
  const lines = [];

  if (isCjk) {
    const chars = [...text];
    let cur = "";
    for (const ch of chars) {
      const candidate = cur + ch;
      if (cur && measureText(candidate, { size, font, spacing }) > maxWidth) {
        lines.push(cur.trim());
        cur = ch;
      } else {
        cur = candidate;
      }
    }
    if (cur.trim()) lines.push(cur.trim());
  } else {
    const words = text.split(/\s+/);
    let cur = "";
    for (const word of words) {
      const candidate = cur ? `${cur} ${word}` : word;
      if (cur && measureText(candidate, { size, font, spacing }) > maxWidth) {
        lines.push(cur);
        cur = word;
      } else {
        cur = candidate;
      }
    }
    if (cur) lines.push(cur);
  }

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && measureText(`${last}…`, { size, font, spacing }) > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/**
 * Renders a horizontal string into SVG glyph <path> nodes (with clean <text> fallback only for missing glyphs).
 */
export function typePath(x, y, str, {
  size = 14,
  font = "latin",
  spacing = 0,
  anchor = "start",
  fill = "#1a1e20",
  fillClass = "",
  opacity = null
} = {}) {
  const text = String(str ?? "");
  if (!text) return "";
  const glyphsData = loadGlyphs();
  const upm = glyphsData.upm || 1000;
  const scale = size / upm;
  const totalW = measureText(text, { size, font, spacing });

  let startX = x;
  if (anchor === "end") startX = x - totalW;
  else if (anchor === "middle") startX = x - totalW / 2;

  const parts = [];
  let cursorX = startX;
  const chars = [...text];
  const fallbackFont = font === "kai"
    ? "'LXGW WenKai', 'Songti SC', serif"
    : "'EB Garamond', Georgia, serif";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const found = pickGlyph(glyphsData, font, ch);
    if (found) {
      if (found.glyph.d) {
        parts.push(`<path d="${found.glyph.d}" transform="translate(${fmt(cursorX)},${fmt(y)}) scale(${fmt(scale)})"/>`);
      }
      cursorX += found.glyph.w * scale + (i < chars.length - 1 ? spacing : 0);
    } else {
      const fallbackStyle = font === "italic" ? ' font-style="italic"' : "";
      parts.push(`<text x="${fmt(cursorX)}" y="${fmt(y)}" font-family="${fallbackFont}" font-size="${fmt(size)}"${fallbackStyle}>${escapeXml(ch)}</text>`);
      cursorX += (ch.codePointAt(0) > 0x7f ? size : size * 0.55) + (i < chars.length - 1 ? spacing : 0);
    }
  }

  const colorAttr = fillClass ? `class="${fillClass}"` : `fill="${fill}"`;
  const opAttr = opacity !== null && opacity !== 1 ? ` opacity="${fmt(opacity)}"` : "";
  return `<g ${colorAttr}${opAttr}>${parts.join("")}</g>`;
}

const VERT_PUNCT_SHIFT = new Set(["，", "。", "、", "；", "："]);
const VERT_MID_DOT = new Set(["·", "•"]);

/**
 * True vertical calligraphy typesetting (top-to-bottom), centered around column center x.
 * Handles Chinese punctuation gently nudged upper-right with breathing room.
 */
export function typeVertical(x, y, text, {
  size = 14,
  font = "kai",
  lineStep = null,
  fill = "#1a1e20",
  fillClass = "",
  opacity = null
} = {}) {
  const str = String(text ?? "");
  if (!str) return "";
  const glyphsData = loadGlyphs();
  const upm = glyphsData.upm || 1000;
  const scale = size / upm;
  const step = lineStep ?? size * 1.28;
  const chars = [...str];
  const parts = [];
  let cursorY = y;

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === " ") {
      cursorY += step * 0.42;
      continue;
    }

    const found = pickGlyph(glyphsData, font, ch);
    const advW = found ? found.glyph.w * scale : (ch.codePointAt(0) > 0x7f ? size : size * 0.55);
    let drawX = x - advW / 2;
    let drawY = cursorY;
    let advanceY = step;

    if (VERT_PUNCT_SHIFT.has(ch)) {
      // Shift Chinese comma / period slightly upper-right in classical vertical style
      drawX = x - advW * 0.14;
      drawY = cursorY - size * 0.34;
      advanceY = step * 0.72;
    } else if (VERT_MID_DOT.has(ch)) {
      drawX = x - advW / 2;
      drawY = cursorY - size * 0.12;
      advanceY = step * 0.78;
    }

    if (found) {
      if (found.glyph.d) {
        parts.push(`<path d="${found.glyph.d}" transform="translate(${fmt(drawX)},${fmt(drawY)}) scale(${fmt(scale)})"/>`);
      }
    } else {
      parts.push(`<text x="${fmt(drawX)}" y="${fmt(drawY)}" font-family="'LXGW WenKai', 'Songti SC', serif" font-size="${fmt(size)}">${escapeXml(ch)}</text>`);
    }
    cursorY += advanceY;
  }

  const colorAttr = fillClass ? `class="${fillClass}"` : `fill="${fill}"`;
  const opAttr = opacity !== null && opacity !== 1 ? ` opacity="${fmt(opacity)}"` : "";
  return `<g ${colorAttr}${opAttr}>${parts.join("")}</g>`;
}

/**
 * Renders multiple vertical columns flowing right-to-left starting at rightX.
 * Each column entry can be a string or an object { text, x, y, topOffset, size, font, lineStep, fill, fillClass, opacity }.
 */
export function typeVerticalColumns(rightX, topY, columns, defaults = {}) {
  const {
    size = 14,
    font = "kai",
    colGap = 32,
    charStep = null,
    lineStep = null,
    fill = "#1a1e20",
    fillClass = "",
    opacity = null
  } = defaults;

  const out = [];
  let cursorX = rightX;
  for (let i = 0; i < columns.length; i += 1) {
    const raw = columns[i];
    const col = typeof raw === "string" ? { text: raw } : raw;
    const cx = col.x ?? cursorX;
    const cy = col.y ?? (topY + (col.topOffset ?? 0));
    const colSize = col.size ?? size;
    const colStep = col.lineStep ?? col.charStep ?? lineStep ?? charStep ?? colSize * 1.28;
    out.push(typeVertical(cx, cy, col.text, {
      size: colSize,
      font: col.font ?? font,
      lineStep: colStep,
      fill: col.fill ?? fill,
      fillClass: col.fillClass ?? fillClass,
      opacity: col.opacity ?? opacity
    }));
    cursorX = cx - (col.gapAfter ?? colGap);
  }
  return out.join("\n");
}

/**
 * Returns CSS color/theme helpers for the given rendering mode ('light' | 'dark' | 'narrow').
 * In 'narrow' mode, SVG classes switch automatically via prefers-color-scheme.
 */
export function makePalette(mode) {
  const isNarrow = mode === "narrow";
  const t = isNarrow ? THEMES.light : THEMES[mode];
  return {
    mode,
    isNarrow,
    t,
    fill(role) {
      return isNarrow ? { fillClass: `f-${role}` } : { fill: t[role] };
    },
    stroke(role) {
      return isNarrow ? `class="s-${role}"` : `stroke="${t[role]}"`;
    },
    fillAttr(role) {
      return isNarrow ? `class="f-${role}"` : `fill="${t[role]}"`;
    },
    fillAndStroke(fillRole, strokeRole) {
      return isNarrow
        ? `class="f-${fillRole} s-${strokeRole}"`
        : `fill="${t[fillRole]}" stroke="${t[strokeRole]}"`;
    },
    stopClass(role) {
      return isNarrow ? `class="st-${role}"` : `stop-color="${t[role]}"`;
    },
    langDotAttr(lang) {
      const pair = LANG_COLORS[lang] || LANG_COLORS.Code;
      if (isNarrow) {
        const key = (lang || "Code").toLowerCase().replace(/[^a-z]/g, "") || "code";
        return `class="lang-${key}"`;
      }
      return `fill="${pair[mode] || pair.light}"`;
    }
  };
}

export function narrowAdaptiveStyle(extra = "") {
  const L = THEMES.light;
  const D = THEMES.dark;
  const langRulesLight = Object.entries(LANG_COLORS)
    .map(([k, v]) => `.lang-${k.toLowerCase()}{fill:${v.light}}`)
    .join("");
  const langRulesDark = Object.entries(LANG_COLORS)
    .map(([k, v]) => `.lang-${k.toLowerCase()}{fill:${v.dark}}`)
    .join("");

  return `<style>
.f-text{fill:${L.text}}.f-sub{fill:${L.sub}}.f-muted{fill:${L.muted}}.f-line{fill:${L.line}}.f-accent{fill:${L.accent}}.f-accentLight{fill:${L.accentLight}}.f-seal{fill:${L.seal}}.f-bg{fill:${L.bg}}
.s-text{stroke:${L.text}}.s-sub{stroke:${L.sub}}.s-muted{stroke:${L.muted}}.s-line{stroke:${L.line}}.s-accent{stroke:${L.accent}}.s-accentLight{stroke:${L.accentLight}}.s-seal{stroke:${L.seal}}
.st-text{stop-color:${L.text}}.st-sub{stop-color:${L.sub}}.st-muted{stop-color:${L.muted}}.st-line{stop-color:${L.line}}.st-accent{stop-color:${L.accent}}.st-accentLight{stop-color:${L.accentLight}}
.scroll-day{display:inline}.scroll-night{display:none}
${langRulesLight}
${extra}
@media(prefers-color-scheme:dark){
.f-text{fill:${D.text}}.f-sub{fill:${D.sub}}.f-muted{fill:${D.muted}}.f-line{fill:${D.line}}.f-accent{fill:${D.accent}}.f-accentLight{fill:${D.accentLight}}.f-seal{fill:${D.seal}}.f-bg{fill:${D.bg}}
.s-text{stroke:${D.text}}.s-sub{stroke:${D.sub}}.s-muted{stroke:${D.muted}}.s-line{stroke:${D.line}}.s-accent{stroke:${D.accent}}.s-accentLight{stroke:${D.accentLight}}.s-seal{stroke:${D.seal}}
.st-text{stop-color:${D.text}}.st-sub{stop-color:${D.sub}}.st-muted{stop-color:${D.muted}}.st-line{stop-color:${D.line}}.st-accent{stop-color:${D.accent}}.st-accentLight{stop-color:${D.accentLight}}
.scroll-day{display:none}.scroll-night{display:inline}
${langRulesDark}
}
</style>`;
}

/**
 * Renders a delicate ink-silk horizontal rule whose ends fade gracefully into the paper.
 */
export function renderFadeRule(x1, y, x2, id, pal, { opacity = 0.85, strokeWidth = 0.85, role = "line" } = {}) {
  const stopAttr = pal.stopClass(role);
  const defs = `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" ${stopAttr} stop-opacity="0"/><stop offset="14%" ${stopAttr} stop-opacity="${fmt(opacity)}"/><stop offset="86%" ${stopAttr} stop-opacity="${fmt(opacity)}"/><stop offset="100%" ${stopAttr} stop-opacity="0"/></linearGradient>`;
  const line = `<line x1="${fmt(x1)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y)}" stroke="url(#${id})" stroke-width="${fmt(strokeWidth)}"/>`;
  return { defs, line };
}

/**
 * Handwritten calligraphic cursive "Jade" vector signature with gentle stroke-dashoffset draw-in.
 * Coordinate box roughly 120 x 44, baseline near y=31.
 */
export function renderSignature(x, y, scale, pal) {
  const mainStroke = [
    "M 15 11 C 24 8 33 7 39 9",
    "M 29 9 C 26 21 22 33 17 38 C 12 43 6 40 9 34 C 12 28 24 27 36 25",
    "C 41 24 44 19 49 19 C 53 19 54 23 52 26 C 49 29 43 29 43 25 C 43 21 48 19 52 21",
    "C 53 24 53 28 57 28 C 61 28 65 24 69 21",
    "C 73 19 77 20 77 24 C 76 28 70 29 69 25 C 68 21 73 19 77 21",
    "C 80 15 84 6 86 4 C 87 3 88 6 85 14 C 82 21 79 27 83 28",
    "C 88 29 94 25 99 22 C 103 20 105 21 103 24 C 100 26 95 26 94 24",
    "C 93 27 97 29 104 28 C 110 27 116 24 121 22"
  ].join(" ");

  const flourish = "M 34 34 C 58 32 88 31 114 33";
  const mainColorAttr = pal.isNarrow ? `class="s-accent sig-main"` : `stroke="${pal.t.accent}" class="sig-main"`;
  const flourishColorAttr = pal.isNarrow ? `class="s-accent sig-flourish"` : `stroke="${pal.t.accent}" class="sig-flourish"`;

  return `<g transform="translate(${fmt(x)},${fmt(y)}) scale(${fmt(scale)})" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="${mainStroke}" ${mainColorAttr} stroke-width="1.6"/>
  <path d="${flourish}" ${flourishColorAttr} stroke-width="0.8" opacity="0.48"/>
</g>`;
}

export const SIGNATURE_ANIM_CSS = `
.sig-main{stroke-dasharray:340;stroke-dashoffset:340;animation:sigDraw 1.8s cubic-bezier(0.22,1,0.36,1) 0.15s forwards}
.sig-flourish{stroke-dasharray:95;stroke-dashoffset:95;animation:sigDraw 0.9s ease-out 1.25s forwards}
@keyframes sigDraw{to{stroke-dashoffset:0}}
@media(prefers-reduced-motion:reduce){.sig-main,.sig-flourish{stroke-dashoffset:0;animation:none}}
`;

/**
 * The sole cinnabar vermilion square chop seal ("玉") — 24x24 scholarly Zhuwen stamp.
 */
export function renderSeal(x, y, size, char, pal) {
  const r = size * 0.13;
  const strokeAttr = pal.stroke("seal");
  const glyphSize = size * 0.64;
  const cx = x + size / 2;
  const baselineY = y + size * 0.74;
  const glyph = typePath(cx, baselineY, char, {
    size: glyphSize,
    font: "kai",
    anchor: "middle",
    ...pal.fill("seal")
  });

  return `<g>
  <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(size)}" height="${fmt(size)}" rx="${fmt(r)}" fill="none" ${strokeAttr} stroke-width="1.2" opacity="0.92"/>
  <rect x="${fmt(x + 2.1)}" y="${fmt(y + 2.1)}" width="${fmt(size - 4.2)}" height="${fmt(size - 4.2)}" rx="${fmt(Math.max(0.8, r - 1.1))}" fill="none" ${strokeAttr} stroke-width="0.45" opacity="0.42"/>
  ${glyph}
</g>`;
}
