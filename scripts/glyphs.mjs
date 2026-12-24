import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import { SOLAR_TERMS, SHICHEN, MOON_PHASES } from "./solar.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CACHE_DIR = path.join(ROOT, ".cache", "fonts");
const CONFIG_PATH = path.join(ROOT, "data", "config.json");
const STATS_PATH = path.join(ROOT, "data", "stats.json");
const OUT_PATH = path.join(ROOT, "data", "glyphs.json");

const FONT_SOURCES = {
  latin: {
    file: "EBGaramond.ttf",
    url: "https://raw.githubusercontent.com/google/fonts/f8c1d3d6cc75e30d77130bdcbfbff27e3b6233fe/ofl/ebgaramond/EBGaramond%5Bwght%5D.ttf"
  },
  italic: {
    file: "EBGaramond-Italic.ttf",
    url: "https://raw.githubusercontent.com/google/fonts/f8c1d3d6cc75e30d77130bdcbfbff27e3b6233fe/ofl/ebgaramond/EBGaramond-Italic%5Bwght%5D.ttf"
  },
  kai: {
    file: "LXGWWenKai-Regular.ttf",
    url: "https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf"
  }
};

const NORMALIZED_UPM = 1000;

function collectStrings(obj, acc = []) {
  if (typeof obj === "string") {
    acc.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, acc);
  } else if (obj && typeof obj === "object") {
    for (const val of Object.values(obj)) collectStrings(val, acc);
  }
  return acc;
}

function buildRequiredCharsets() {
  const ascii = [];
  for (let code = 0x20; code <= 0x7e; code += 1) {
    ascii.push(String.fromCharCode(code));
  }
  const latinExtra = "·—–…•°×→←“”‘’";
  const latinSet = new Set([...ascii, ...latinExtra]);

  const kaiBase = [
    "最近在打磨精选作品这一年一共次贡献开坑作者玉",
    "年月日报初十廿全天活跃峰值近况岁时记无更新于北京",
    "器录开卷岁计笔静玉",
    "甲乙丙丁戊己庚辛壬癸",
    "子丑寅卯辰巳午未申酉戌亥",
    "孟仲季春夏秋冬后一二三四五日",
    "壹贰叁肆伍陆柒捌玖拾",
    "苏轼送参寥师静故了群动空纳万境",
    "，。、；：？！「」『』（）—…·《》“”‘’",
    "0123456789 "
  ].join("");
  const kaiSet = new Set([...kaiBase]);

  for (const t of SOLAR_TERMS) {
    for (const ch of t.zh) kaiSet.add(ch);
    for (const ch of t.en) latinSet.add(ch);
  }
  for (const s of SHICHEN) {
    for (const ch of s.label) kaiSet.add(ch);
    for (const ch of s.en) latinSet.add(ch);
  }
  for (const m of MOON_PHASES) {
    for (const ch of m.zh) kaiSet.add(ch);
    for (const ch of m.en) latinSet.add(ch);
  }

  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  for (const str of collectStrings(cfg)) {
    for (const ch of str) {
      if (ch.codePointAt(0) > 0x7f) {
        kaiSet.add(ch);
      } else {
        latinSet.add(ch);
      }
    }
  }

  if (fs.existsSync(STATS_PATH)) {
    try {
      const stats = JSON.parse(fs.readFileSync(STATS_PATH, "utf8"));
      for (const str of collectStrings(stats)) {
        for (const ch of str) {
          if (ch.codePointAt(0) > 0x7f) kaiSet.add(ch);
        }
      }
    } catch {
      // Ignore malformed stats cache during glyph compilation
    }
  }

  // Also add printable ASCII into kaiSet for smooth mixed CJK+ASCII lines if needed
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:-/· ()&+") {
    kaiSet.add(ch);
  }

  return {
    latin: [...latinSet].sort(),
    italic: [...latinSet].sort(),
    kai: [...kaiSet].sort()
  };
}

function hasAllGlyphs(existing, required) {
  if (!existing || existing.upm !== NORMALIZED_UPM || !existing.fonts) return false;
  for (const [fontName, chars] of Object.entries(required)) {
    const table = existing.fonts[fontName]?.glyphs;
    if (!table) return false;
    for (const ch of chars) {
      if (!(ch in table)) return false;
    }
  }
  return true;
}

async function downloadFont(key, { file, url }) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const dest = path.join(CACHE_DIR, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 10000) {
    return dest;
  }
  console.log(`[glyphs] Downloading ${key} (${file})...`);
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`Failed to download ${key} from ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 10000) {
    throw new Error(`Downloaded font ${file} looks truncated (${buf.length} bytes)`);
  }
  fs.writeFileSync(dest, buf);
  console.log(`[glyphs] Cached ${file} (${(buf.length / 1024).toFixed(0)} KB)`);
  return dest;
}

function compileFont(fontPath, chars) {
  const font = opentype.loadSync(fontPath);
  const scale = NORMALIZED_UPM / font.unitsPerEm;
  const ascender = Math.round(font.ascender * scale);
  const descender = Math.round(font.descender * scale);
  const glyphs = {};
  let missing = 0;

  for (const ch of chars) {
    const glyph = font.charToGlyph(ch);
    if (!glyph || (glyph.index === 0 && ch !== " ")) {
      missing += 1;
      continue;
    }
    const advance = Math.round((glyph.advanceWidth || 0) * scale);
    const p = glyph.getPath(0, 0, NORMALIZED_UPM);
    const d = p.toPathData(1);
    glyphs[ch] = d ? { w: advance, d } : { w: advance };
  }

  return { ascender, descender, count: Object.keys(glyphs).length, missing, glyphs };
}

export async function buildGlyphs({ force = false } = {}) {
  const required = buildRequiredCharsets();

  if (!force && fs.existsSync(OUT_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(OUT_PATH, "utf8"));
      if (hasAllGlyphs(existing, required)) {
        console.log("[glyphs] data/glyphs.json is already up to date.");
        return existing;
      }
    } catch {
      // Recompile if corrupted
    }
  }

  const fontsOut = {};
  for (const [key, spec] of Object.entries(FONT_SOURCES)) {
    const fontPath = await downloadFont(key, spec);
    const compiled = compileFont(fontPath, required[key]);
    fontsOut[key] = {
      ascender: compiled.ascender,
      descender: compiled.descender,
      glyphs: compiled.glyphs
    };
    console.log(`[glyphs] Compiled ${key}: ${compiled.count} glyphs (missing: ${compiled.missing})`);
  }

  const payload = {
    version: 1,
    upm: NORMALIZED_UPM,
    fonts: fontsOut
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload), "utf8");
  const kb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`[glyphs] Wrote data/glyphs.json (${kb} KB)`);
  return payload;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const force = process.argv.includes("--force");
  buildGlyphs({ force }).catch((err) => {
    console.error(`[glyphs] Error: ${err.message}`);
    process.exit(1);
  });
}
