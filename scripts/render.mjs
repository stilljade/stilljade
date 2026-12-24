import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSeasonalContext, formatSeasonQuarter } from "./solar.mjs";
import {
  THEMES,
  escapeXml,
  fmt,
  makePalette,
  measureText,
  narrowAdaptiveStyle,
  renderFadeRule,
  renderSeal,
  renderSignature,
  SIGNATURE_ANIM_CSS,
  typePath,
  typeVerticalColumns,
  wrapText
} from "./lib.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "data", "config.json");
const STATS_PATH = path.join(ROOT, "data", "stats.json");
const ASSETS_DIR = path.join(ROOT, "assets");
const README_PATH = path.join(ROOT, "README.md");

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SEASON_MARKS = ["孟春", "仲夏", "仲秋", "孟冬"];

// All 30 SVGs stay strictly transparent (fillBg = false) so Light, Dark (#0d1117),
// and Dark Dimmed (#22272e) all blend naturally into the paper.
function svgWrap(width, height, body, { mode, extraCss = "" } = {}) {
  const parts = [];
  if (mode === "narrow") {
    parts.push(narrowAdaptiveStyle(extraCss));
  } else if (extraCss) {
    parts.push(`<style>${extraCss}</style>`);
  }
  parts.push(body);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">\n${parts.join("\n")}\n</svg>\n`;
}

function readImageDataUri(filePath) {
  if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  const b64 = fs.readFileSync(filePath).toString("base64");
  return { file: filePath, mime, dataUri: `data:${mime};base64,${b64}` };
}

function resolveScrollAssets() {
  const dayCandidates = [
    process.env.PROFILE_SCROLL_DAY ? path.resolve(ROOT, process.env.PROFILE_SCROLL_DAY) : null,
    path.join(ROOT, "data", "scroll-day.png")
  ].filter(Boolean);
  const nightCandidates = [
    process.env.PROFILE_SCROLL_NIGHT ? path.resolve(ROOT, process.env.PROFILE_SCROLL_NIGHT) : null,
    path.join(ROOT, "data", "scroll-night.png")
  ].filter(Boolean);

  let day = null;
  for (const f of dayCandidates) {
    day = readImageDataUri(f);
    if (day) break;
  }
  let night = null;
  for (const f of nightCandidates) {
    night = readImageDataUri(f);
    if (night) break;
  }
  return { day, night };
}

/**
 * Pure vector frameless Ni Zan 「一河两岸·枯木竹石」 ink drawing fallback.
 * Used gracefully when data/scroll-{day,night}.png are not present.
 * Leaves the right side wide open for vertical Su Shi calligraphy.
 */
function renderNiZanFallback(W, H, pal) {
  const sx = (p) => fmt(W * p);
  const sy = (p) => fmt(H * p);
  const isNarrow = pal.isNarrow;

  const textStroke = pal.stroke("text");
  const subStroke = pal.stroke("sub");
  const mutedStroke = pal.stroke("muted");
  const accentStroke = pal.stroke("accent");
  const accentFill = pal.fillAttr("accent");
  const mutedFill = pal.fillAttr("muted");
  const subFill = pal.fillAttr("sub");

  const gradId = `niz-wash-${pal.mode}`;
  const farGradId = `niz-far-${pal.mode}`;
  const stopMuted = pal.stopClass("muted");
  const stopAccent = pal.stopClass("accent");

  // Distant flat sandbank across the river (一河两岸 · 远岸平沙一痕)
  const farBankFill = `M ${sx(0.03)} ${sy(0.36)} C ${sx(0.11)} ${sy(0.30)} ${sx(0.20)} ${sy(0.28)} ${sx(0.29)} ${sy(0.31)} C ${sx(0.37)} ${sy(0.34)} ${sx(0.45)} ${sy(0.27)} ${sx(0.55)} ${sy(0.33)} C ${sx(0.60)} ${sy(0.36)} ${sx(0.63)} ${sy(0.38)} ${sx(0.66)} ${sy(0.385)} L ${sx(0.66)} ${sy(0.405)} L ${sx(0.03)} ${sy(0.405)} Z`;
  const farBankLine = `M ${sx(0.03)} ${sy(0.36)} C ${sx(0.11)} ${sy(0.30)} ${sx(0.20)} ${sy(0.28)} ${sx(0.29)} ${sy(0.31)} C ${sx(0.37)} ${sy(0.34)} ${sx(0.45)} ${sy(0.27)} ${sx(0.55)} ${sy(0.33)} C ${sx(0.60)} ${sy(0.36)} ${sx(0.63)} ${sy(0.38)} ${sx(0.66)} ${sy(0.385)}`;
  const farShoreLine = `M ${sx(0.08)} ${sy(0.42)} Q ${sx(0.28)} ${sy(0.415)} ${sx(0.50)} ${sy(0.422)}`;

  // Near-shore low sandbank & scholarly rock (近岸坡石)
  const nearSlope = `M ${sx(0.01)} ${sy(0.84)} C ${sx(0.08)} ${sy(0.75)} ${sx(0.16)} ${sy(0.73)} ${sx(0.26)} ${sy(0.77)} C ${sx(0.34)} ${sy(0.80)} ${sx(0.40)} ${sy(0.79)} ${sx(0.46)} ${sy(0.84)} C ${sx(0.34)} ${sy(0.88)} ${sx(0.14)} ${sy(0.89)} ${sx(0.01)} ${sy(0.84)} Z`;
  const rockMain = `M ${sx(0.11)} ${sy(0.79)} C ${sx(0.12)} ${sy(0.71)} ${sx(0.16)} ${sy(0.67)} ${sx(0.21)} ${sy(0.68)} C ${sx(0.25)} ${sy(0.69)} ${sx(0.27)} ${sy(0.73)} ${sx(0.25)} ${sy(0.79)}`;
  const rockInner = `M ${sx(0.14)} ${sy(0.77)} C ${sx(0.16)} ${sy(0.72)} ${sx(0.20)} ${sy(0.71)} ${sx(0.22)} ${sy(0.73)}`;
  const rockSmall = `M ${sx(0.26)} ${sy(0.80)} C ${sx(0.27)} ${sy(0.75)} ${sx(0.31)} ${sy(0.74)} ${sx(0.33)} ${sy(0.795)}`;

  // Delicate twisted dry tree (枯木) rising from left bank rock
  const trunk = `M ${sx(0.175)} ${sy(0.71)} C ${sx(0.170)} ${sy(0.58)} ${sx(0.152)} ${sy(0.47)} ${sx(0.166)} ${sy(0.36)} C ${sx(0.178)} ${sy(0.27)} ${sx(0.194)} ${sy(0.20)} ${sx(0.212)} ${sy(0.14)}`;
  const branchR = `M ${sx(0.168)} ${sy(0.39)} C ${sx(0.206)} ${sy(0.34)} ${sx(0.244)} ${sy(0.31)} ${sx(0.285)} ${sy(0.29)}`;
  const branchR2 = `M ${sx(0.236)} ${sy(0.315)} C ${sx(0.252)} ${sy(0.27)} ${sx(0.266)} ${sy(0.24)} ${sx(0.278)} ${sy(0.215)}`;
  const branchL = `M ${sx(0.164)} ${sy(0.46)} C ${sx(0.132)} ${sy(0.42)} ${sx(0.104)} ${sy(0.39)} ${sx(0.082)} ${sy(0.35)}`;
  const branchTop = `M ${sx(0.192)} ${sy(0.23)} C ${sx(0.225)} ${sy(0.20)} ${sx(0.255)} ${sy(0.18)} ${sx(0.284)} ${sy(0.155)}`;
  const twig = `M ${sx(0.212)} ${sy(0.14)} C ${sx(0.228)} ${sy(0.12)} ${sx(0.244)} ${sy(0.11)} ${sx(0.256)} ${sy(0.10)}`;

  // Sparse ink bamboo (疏竹) beside the rock
  const bam1 = `M ${sx(0.225)} ${sy(0.73)} C ${sx(0.232)} ${sy(0.60)} ${sx(0.248)} ${sy(0.48)} ${sx(0.268)} ${sy(0.35)}`;
  const bam2 = `M ${sx(0.242)} ${sy(0.75)} C ${sx(0.256)} ${sy(0.63)} ${sx(0.276)} ${sy(0.52)} ${sx(0.298)} ${sy(0.41)}`;

  // Minimalist bamboo leaves (介/个字竹叶)
  const leaf = (x, y, dx, dy, w, attr, op) => {
    const cx = W * x;
    const cy = H * y;
    const ex = cx + W * dx;
    const ey = cy + H * dy;
    const mx = (cx + ex) / 2;
    const my = (cy + ey) / 2;
    return `<path d="M ${fmt(cx)} ${fmt(cy)} Q ${fmt(mx - w * 0.6)} ${fmt(my - w)} ${fmt(ex)} ${fmt(ey)} Q ${fmt(mx + w * 0.4)} ${fmt(my + w * 0.4)} ${fmt(cx)} ${fmt(cy)} Z" ${attr} opacity="${op}"/>`;
  };
  const lw = isNarrow ? 2.4 : 3.2;
  const leaves = [
    leaf(0.268, 0.35, 0.032, -0.025, lw, accentFill, "0.62"),
    leaf(0.268, 0.35, 0.040, 0.015, lw * 0.9, accentFill, "0.52"),
    leaf(0.268, 0.35, -0.028, 0.010, lw * 0.85, accentFill, "0.48"),
    leaf(0.256, 0.43, 0.036, 0.010, lw * 0.9, accentFill, "0.50"),
    leaf(0.256, 0.43, -0.030, 0.022, lw * 0.85, subFill, "0.38"),
    leaf(0.298, 0.41, 0.030, -0.018, lw * 0.8, accentFill, "0.46"),
    leaf(0.298, 0.41, 0.034, 0.022, lw * 0.85, accentFill, "0.42"),
    leaf(0.280, 0.50, 0.028, 0.020, lw * 0.78, subFill, "0.36"),
    // A couple of quiet reeds near rock base
    leaf(0.105, 0.78, -0.022, -0.035, lw * 0.65, mutedFill, "0.36"),
    leaf(0.325, 0.79, 0.024, -0.030, lw * 0.65, mutedFill, "0.34")
  ].join("\n");

  // Quiet water shimmer strokes across the river emptiness
  const waterLines = [
    `<line x1="${sx(0.06)}" y1="${sy(0.56)}" x2="${sx(0.22)}" y2="${sy(0.56)}" ${mutedStroke} stroke-width="0.6" opacity="0.22"/>`,
    `<line x1="${sx(0.33)}" y1="${sy(0.52)}" x2="${sx(0.54)}" y2="${sy(0.52)}" ${mutedStroke} stroke-width="0.55" opacity="0.18"/>`,
    `<line x1="${sx(0.39)}" y1="${sy(0.65)}" x2="${sx(0.58)}" y2="${sy(0.65)}" ${accentStroke} stroke-width="0.55" opacity="0.18"/>`,
    `<line x1="${sx(0.12)}" y1="${sy(0.90)}" x2="${sx(0.36)}" y2="${sy(0.90)}" ${mutedStroke} stroke-width="0.55" opacity="0.22"/>`
  ].join("\n");

  return `<defs>
  <linearGradient id="${farGradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" ${stopMuted} stop-opacity="0.16"/><stop offset="100%" ${stopMuted} stop-opacity="0"/></linearGradient>
  <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" ${stopAccent} stop-opacity="0.12"/><stop offset="100%" ${stopAccent} stop-opacity="0"/></linearGradient>
</defs>
<path d="${farBankFill}" fill="url(#${farGradId})"/>
<path d="${farBankLine}" fill="none" ${mutedStroke} stroke-width="0.9" opacity="0.45"/>
<path d="${farShoreLine}" fill="none" ${mutedStroke} stroke-width="0.55" opacity="0.28"/>
${waterLines}
<path d="${nearSlope}" fill="url(#${gradId})"/>
<path d="${rockMain}" fill="none" ${subStroke} stroke-width="${isNarrow ? "1.1" : "1.35"}" stroke-linecap="round" opacity="0.65"/>
<path d="${rockInner}" fill="none" ${mutedStroke} stroke-width="0.7" stroke-linecap="round" opacity="0.45"/>
<path d="${rockSmall}" fill="none" ${subStroke} stroke-width="0.95" stroke-linecap="round" opacity="0.5"/>
<path d="${trunk}" fill="none" ${textStroke} stroke-width="${isNarrow ? "1.5" : "1.95"}" stroke-linecap="round" opacity="0.76"/>
<path d="${branchR}" fill="none" ${textStroke} stroke-width="${isNarrow ? "0.95" : "1.15"}" stroke-linecap="round" opacity="0.62"/>
<path d="${branchR2}" fill="none" ${subStroke} stroke-width="0.75" stroke-linecap="round" opacity="0.52"/>
<path d="${branchL}" fill="none" ${textStroke} stroke-width="${isNarrow ? "0.9" : "1.1"}" stroke-linecap="round" opacity="0.58"/>
<path d="${branchTop}" fill="none" ${subStroke} stroke-width="0.75" stroke-linecap="round" opacity="0.5"/>
<path d="${twig}" fill="none" ${mutedStroke} stroke-width="0.65" stroke-linecap="round" opacity="0.46"/>
<path d="${bam1}" fill="none" ${accentStroke} stroke-width="${isNarrow ? "0.85" : "1.05"}" stroke-linecap="round" opacity="0.64"/>
<path d="${bam2}" fill="none" ${accentStroke} stroke-width="${isNarrow ? "0.7" : "0.85"}" stroke-linecap="round" opacity="0.52"/>
${leaves}`;
}

function renderBanner(cfg, seasonal, scrolls, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? cfg.visual.bannerHeightNarrow : cfg.visual.bannerHeightWide;

  let scene;
  if (mode === "narrow") {
    if (scrolls.day && scrolls.night) {
      scene = `<image class="scroll-day" href="${scrolls.day.dataUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMinYMid meet"/>
<image class="scroll-night" href="${scrolls.night.dataUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMinYMid meet"/>`;
    } else if (scrolls.day || scrolls.night) {
      const only = scrolls.day || scrolls.night;
      scene = `<image class="${scrolls.day ? "scroll-day" : "scroll-night"}" href="${only.dataUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMinYMid meet"/>`;
    } else {
      scene = renderNiZanFallback(W, H, pal);
    }
  } else {
    const active = mode === "dark" ? (scrolls.night || scrolls.day) : (scrolls.day || scrolls.night);
    if (active) {
      const cls = mode === "dark" ? "scroll-night-only" : "scroll-day-only";
      scene = `<image class="${cls}" href="${active.dataUri}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMinYMid meet"/>`;
    } else {
      scene = renderNiZanFallback(W, H, pal);
    }
  }

  // Vertical Su Shi epigraph + dynamic calligraphy date in right-hand breathing space
  const epigraph = cfg.epigraph || {};
  const lines = epigraph.lines || ["静故了群动，", "空故纳万境。"];
  const source = epigraph.source || "苏轼 · 送参寥师";
  const author = epigraph.author || "静玉";
  const dateColophon = `${seasonal.calligraphy.text} · ${author}`;

  let poemEl;
  if (!pal.isNarrow) {
    poemEl = typeVerticalColumns(782, 42, [
      { text: lines[0], x: 782, y: 42, size: 19, lineStep: 27, ...pal.fill("text") },
      { text: lines[1], x: 746, y: 42, size: 19, lineStep: 27, ...pal.fill("text") },
      { text: source, x: 706, y: 74, size: 11.5, lineStep: 17.5, ...pal.fill("muted") },
      { text: dateColophon, x: 678, y: 108, size: 11.5, lineStep: 16.5, ...pal.fill("accent") }
    ]);
  } else {
    const shortLine1 = lines[0].replace(/[，。]/g, "");
    const shortLine2 = lines[1].replace(/[，。]/g, "");
    poemEl = [
      typeVerticalColumns(390, 26, [
        { text: shortLine1, x: 390, y: 26, size: 14.5, lineStep: 20, ...pal.fill("text") },
        { text: shortLine2, x: 364, y: 26, size: 14.5, lineStep: 20, ...pal.fill("text") }
      ]),
      typePath(W - 14, H - 14, dateColophon, {
        size: 10.5,
        font: "kai",
        anchor: "end",
        spacing: 0.4,
        ...pal.fill("muted")
      })
    ].join("\n");
  }

  const body = `${scene}\n${poemEl}`;
  return svgWrap(W, H, body, { mode });
}

function renderHero(cfg, stats, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? 176 : 142;

  const sinceYear = stats.user?.since || cfg.since || 2016;
  const publicRepos = stats.user?.publicRepos ?? 0;
  const totalContrib = stats.contributions?.total ?? 0;
  const latelyRepo = stats.lately?.repo || cfg.lately?.fallback || "cowork-compendium";

  const nameSize = pal.isNarrow ? 34 : 40;
  const nameY = pal.isNarrow ? 38 : 44;
  const nameX = 0;
  const nameW = measureText(cfg.displayName, { size: nameSize, font: "latin" });

  const sigScale = pal.isNarrow ? 0.58 : 0.70;
  const sigX = nameX + nameW + (pal.isNarrow ? 8 : 12);
  const sigY = nameY - (pal.isNarrow ? 21 : 25);

  const handleSize = pal.isNarrow ? 12.5 : 13.5;
  const handleX = sigX + 122 * sigScale + (pal.isNarrow ? 5 : 8);
  const handleEl = typePath(handleX, nameY - 2, cfg.handle, {
    size: handleSize,
    font: "italic",
    ...pal.fill("muted")
  });

  const zhSize = pal.isNarrow ? 14.5 : 16;
  const enSize = pal.isNarrow ? 12.5 : 13.8;
  const zhY = pal.isNarrow ? 68 : 74;
  const enY = pal.isNarrow ? 90 : 96;

  const taglineZhEl = typePath(0, zhY, cfg.tagline.zh, {
    size: zhSize,
    font: "kai",
    spacing: 0.4,
    ...pal.fill("text")
  });
  const taglineEnEl = typePath(0, enY, cfg.tagline.en, {
    size: enSize,
    font: "italic",
    ...pal.fill("sub")
  });

  // Right-aligned 3-line micro-metrics on wide; compact inline row on narrow
  let metricsEl = "";
  if (!pal.isNarrow) {
    const mSize = 12;
    const rows = [
      { num: String(sinceYear), label: "since ", numFirst: false },
      { num: String(publicRepos), label: " public repos", numFirst: true },
      { num: totalContrib.toLocaleString("en-US"), label: " contributions", numFirst: true }
    ];
    const rowYs = [32, 54, 76];
    metricsEl = rows.map((row, idx) => {
      const y = rowYs[idx];
      if (row.numFirst) {
        const lblW = measureText(row.label, { size: mSize, font: "italic" });
        return [
          typePath(W - lblW, y, row.num, { size: mSize + 0.5, font: "latin", anchor: "end", ...pal.fill("accent") }),
          typePath(W, y, row.label, { size: mSize, font: "italic", anchor: "end", ...pal.fill("muted") })
        ].join("\n");
      }
      const numW = measureText(row.num, { size: mSize + 0.5, font: "latin" });
      return [
        typePath(W - numW, y, row.label, { size: mSize, font: "italic", anchor: "end", ...pal.fill("muted") }),
        typePath(W, y, row.num, { size: mSize + 0.5, font: "latin", anchor: "end", ...pal.fill("accent") })
      ].join("\n");
    }).join("\n");
  } else {
    const mSize = 11.2;
    const my = 118;
    const segments = [
      { text: "since ", font: "italic", role: "muted" },
      { text: String(sinceYear), font: "latin", role: "accent" },
      { text: "  ·  ", font: "latin", role: "line" },
      { text: String(publicRepos), font: "latin", role: "accent" },
      { text: " repos", font: "italic", role: "muted" },
      { text: "  ·  ", font: "latin", role: "line" },
      { text: totalContrib.toLocaleString("en-US"), font: "latin", role: "accent" },
      { text: " contributions", font: "italic", role: "muted" }
    ];
    let cx = 0;
    const parts = [];
    for (const seg of segments) {
      parts.push(typePath(cx, my, seg.text, { size: mSize, font: seg.font, ...pal.fill(seg.role) }));
      cx += measureText(seg.text, { size: mSize, font: seg.font });
    }
    metricsEl = parts.join("\n");
  }

  // Fading ink-silk rule + Lately line (NO duplicate solar term / month inscription here!)
  const ruleY = pal.isNarrow ? 136 : 112;
  const footY = pal.isNarrow ? 160 : 133;
  const footSize = pal.isNarrow ? 11.5 : 12.2;
  const rule = renderFadeRule(0, ruleY, W, `hero-rule-${mode}`, pal, { opacity: 0.9, strokeWidth: 0.8 });

  let latelyEl = "";
  if (!pal.isNarrow) {
    const p1 = `${cfg.lately.prefixZh} `;
    const p2 = latelyRepo;
    const p3 = `  ·  ${cfg.lately.prefixEn} `;
    const p4 = latelyRepo;
    let cx = 0;
    const l1 = typePath(cx, footY, p1, { size: footSize, font: "kai", ...pal.fill("sub") });
    cx += measureText(p1, { size: footSize, font: "kai" });
    const l2 = typePath(cx, footY, p2, { size: footSize, font: "latin", ...pal.fill("accent") });
    cx += measureText(p2, { size: footSize, font: "latin" });
    const l3 = typePath(cx, footY, p3, { size: footSize, font: "italic", ...pal.fill("muted") });
    cx += measureText(p3, { size: footSize, font: "italic" });
    const l4 = typePath(cx, footY, p4, { size: footSize, font: "italic", ...pal.fill("sub") });
    latelyEl = [l1, l2, l3, l4].join("\n");
  } else {
    const p1 = `${cfg.lately.prefixZh} `;
    const w1 = measureText(p1, { size: footSize, font: "kai" });
    latelyEl = [
      typePath(0, footY, p1, { size: footSize, font: "kai", ...pal.fill("sub") }),
      typePath(w1, footY, latelyRepo, { size: footSize, font: "latin", ...pal.fill("accent") })
    ].join("\n");
  }

  const body = `<defs>${rule.defs}</defs>
${typePath(nameX, nameY, cfg.displayName, { size: nameSize, font: "latin", ...pal.fill("text") })}
${renderSignature(sigX, sigY, sigScale, pal)}
${handleEl}
${taglineZhEl}
${taglineEnEl}
${metricsEl}
${rule.line}
${latelyEl}`;

  return svgWrap(W, H, body, { mode, extraCss: SIGNATURE_ANIM_CSS });
}

function renderSectionLabel(section, cfg, key, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? 42 : 46;
  const y = pal.isNarrow ? 28 : 31;
  const zhSize = pal.isNarrow ? 14 : 15;
  const enSize = pal.isNarrow ? 12.2 : 13.2;

  const zhW = measureText(section.zh, { size: zhSize, font: "kai", spacing: 0.6 });
  const sep = " · ";
  const sepW = measureText(sep, { size: enSize, font: "latin" });
  const enW = measureText(section.en, { size: enSize, font: "italic" });
  const lineStart = zhW + sepW + enW + 14;
  const lineY = y - 4.5;
  const rule = renderFadeRule(lineStart, lineY, W, `sec-rule-${key}-${mode}`, pal, { opacity: 0.78, strokeWidth: 0.75 });

  const body = `<defs>${rule.defs}</defs>
${typePath(0, y, section.zh, { size: zhSize, font: "kai", spacing: 0.6, ...pal.fill("text") })}
${typePath(zhW, y, sep, { size: enSize, font: "latin", ...pal.fill("muted") })}
${typePath(zhW + sepW, y, section.en, { size: enSize, font: "italic", ...pal.fill("accent") })}
${rule.line}`;

  return svgWrap(W, H, body, { mode });
}

function renderStarIcon(cx, cy, r, pal) {
  const pts = [];
  const inner = r * 0.44;
  for (let i = 0; i < 10; i += 1) {
    const rad = (-Math.PI / 2) + (i * Math.PI) / 5;
    const dist = i % 2 === 0 ? r : inner;
    pts.push(`${fmt(cx + Math.cos(rad) * dist)},${fmt(cy + Math.sin(rad) * dist)}`);
  }
  return `<polygon points="${pts.join(" ")}" ${pal.fillAttr("accent")}/>`;
}

function renderWorkCard(work, stats, cfg, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? 114 : 88;
  const meta = stats.works?.[work.repo] || {};
  const lang = meta.language || work.fallbackLanguage || "Code";
  const stars = Number(meta.stars) || 0;
  const createdYear = meta.createdAt ? new Date(meta.createdAt).getUTCFullYear() : new Date().getUTCFullYear();

  const metaSize = pal.isNarrow ? 11.5 : 12;
  const langW = measureText(lang, { size: metaSize, font: "latin" });
  const dotR = 3.1;
  const starR = 4.3;
  const starNumStr = String(stars);
  const starNumW = measureText(starNumStr, { size: metaSize, font: "latin" });
  const yearTailStr = `  ·  ${createdYear}`;
  const yearTailW = measureText(yearTailStr, { size: metaSize, font: "latin" });

  const tailTotalW = stars > 0 ? (11 + starR * 2 + 4 + starNumW) : yearTailW;
  const metaRightX = W;
  const langX = metaRightX - tailTotalW;
  const dotCx = langX - langW - 7 - dotR;

  const indexX = 0;
  const contentX = pal.isNarrow ? 30 : 40;
  const titleY = pal.isNarrow ? 26 : 28;
  const titleSize = pal.isNarrow ? 16 : 18;

  let titleText = work.name;
  const maxTitleW = pal.isNarrow ? W - contentX - 10 : dotCx - contentX - 18;
  if (measureText(titleText, { size: titleSize, font: "latin" }) > maxTitleW) {
    while (titleText.length > 6 && measureText(`${titleText}…`, { size: titleSize, font: "latin" }) > maxTitleW) {
      titleText = titleText.slice(0, -1);
    }
    titleText = `${titleText}…`;
  }

  // Classical kai numerals 壹 贰 叁 肆 in jade accent
  const idxEl = typePath(indexX, titleY, work.index, {
    size: pal.isNarrow ? 14 : 15,
    font: "kai",
    ...pal.fill("accent")
  });
  const titleEl = typePath(contentX, titleY, titleText, {
    size: titleSize,
    font: "latin",
    ...pal.fill("text")
  });

  let metaEl;
  let descStartY;
  if (!pal.isNarrow) {
    const tailEl = stars > 0
      ? [
        renderStarIcon(metaRightX - starNumW - 4 - starR, titleY - 4.2, starR, pal),
        typePath(metaRightX, titleY, starNumStr, { size: metaSize, font: "latin", anchor: "end", ...pal.fill("accent") })
      ].join("\n")
      : typePath(metaRightX, titleY, yearTailStr, { size: metaSize, font: "latin", anchor: "end", ...pal.fill("muted") });
    metaEl = [
      `<circle cx="${fmt(dotCx)}" cy="${fmt(titleY - 4)}" r="${dotR}" ${pal.langDotAttr(lang)}/>`,
      typePath(langX, titleY, lang, { size: metaSize, font: "latin", anchor: "end", ...pal.fill("sub") }),
      tailEl
    ].join("\n");
    descStartY = 51;
  } else {
    const mY = 44;
    const afterLangX = contentX + dotR * 2 + 6 + langW;
    const tailEl = stars > 0
      ? [
        renderStarIcon(afterLangX + 10 + starR, mY - 3.8, starR, pal),
        typePath(afterLangX + 10 + starR * 2 + 4, mY, starNumStr, { size: metaSize, font: "latin", ...pal.fill("accent") })
      ].join("\n")
      : typePath(afterLangX, mY, yearTailStr, { size: metaSize, font: "latin", ...pal.fill("muted") });
    metaEl = [
      `<circle cx="${fmt(contentX + dotR)}" cy="${fmt(mY - 3.6)}" r="${dotR}" ${pal.langDotAttr(lang)}/>`,
      typePath(contentX + dotR * 2 + 6, mY, lang, { size: metaSize, font: "latin", ...pal.fill("sub") }),
      tailEl
    ].join("\n");
    descStartY = 66;
  }

  const maxDescW = W - contentX - 4;
  const zhSize = pal.isNarrow ? 12.5 : 13;
  const enSize = pal.isNarrow ? 11.5 : 12.2;
  const zhLines = wrapText(work.zh, maxDescW, { size: zhSize, font: "kai", spacing: 0.25, maxLines: pal.isNarrow ? 2 : 1 });
  const enLines = wrapText(work.en, maxDescW, { size: enSize, font: "italic", maxLines: 1 });

  const descEls = [];
  let curY = descStartY;
  for (const line of zhLines) {
    descEls.push(typePath(contentX, curY, line, { size: zhSize, font: "kai", spacing: 0.25, ...pal.fill("sub") }));
    curY += pal.isNarrow ? 18 : 20;
  }
  for (const line of enLines) {
    descEls.push(typePath(contentX, curY, line, { size: enSize, font: "italic", ...pal.fill("muted") }));
    curY += 16;
  }

  const rule = renderFadeRule(0, H - 0.6, W, `work-rule-${work.slug}-${mode}`, pal, { opacity: 0.72, strokeWidth: 0.7 });

  const body = `<defs>${rule.defs}</defs>
${idxEl}
${titleEl}
${metaEl}
${descEls.join("\n")}
${rule.line}`;

  return svgWrap(W, H, body, { mode });
}

function aggregateWeekly(days) {
  if (!Array.isArray(days) || days.length === 0) return [];
  const sorted = [...days].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const weeks = [];
  for (let i = 0; i < sorted.length; i += 7) {
    const slice = sorted.slice(i, i + 7);
    const total = slice.reduce((s, d) => s + (Number(d.count) || 0), 0);
    const mid = slice[Math.floor(slice.length / 2)];
    weeks.push({
      start: slice[0].date,
      end: slice[slice.length - 1].date,
      midDate: mid.date,
      count: total
    });
  }
  return weeks;
}

/**
 * 5-week Gaussian smoothing kernel for the distant ink ridge silhouette.
 */
function smoothGaussian5(values) {
  const kernel = [0.08, 0.22, 0.40, 0.22, 0.08];
  const n = values.length;
  return values.map((_, i) => {
    let sum = 0;
    let wSum = 0;
    for (let k = -2; k <= 2; k += 1) {
      const idx = i + k;
      if (idx >= 0 && idx < n) {
        const w = kernel[k + 2];
        sum += values[idx] * w;
        wSum += w;
      }
    }
    return wSum > 0 ? sum / wSum : values[i];
  });
}

/**
 * Monotone cubic Hermite / Fritsch-Carlson spline path strictly clamped to baseY.
 */
function buildSmoothRidgePath(points, baseY) {
  if (points.length === 0) return { line: "", area: "" };
  if (points.length === 1) {
    const p = points[0];
    return {
      line: `M ${fmt(p.x)} ${fmt(p.y)}`,
      area: `M ${fmt(p.x)} ${fmt(baseY)} L ${fmt(p.x)} ${fmt(p.y)} L ${fmt(p.x)} ${fmt(baseY)} Z`
    };
  }

  const n = points.length;
  const dxs = [];
  const slopes = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = Math.max(0.001, points[i + 1].x - points[i].x);
    dxs.push(dx);
    slopes.push((points[i + 1].y - points[i].y) / dx);
  }

  const tangents = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) tangents[i] = 0;
    else tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
  }

  let line = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const dx = dxs[i];
    const cp1x = p0.x + dx / 3;
    const cp1y = Math.min(baseY, p0.y + (tangents[i] * dx) / 3);
    const cp2x = p1.x - dx / 3;
    const cp2y = Math.min(baseY, p1.y - (tangents[i + 1] * dx) / 3);
    line += ` C ${fmt(cp1x)} ${fmt(cp1y)} ${fmt(cp2x)} ${fmt(cp2y)} ${fmt(p1.x)} ${fmt(p1.y)}`;
  }
  const last = points[n - 1];
  const area = `${line} L ${fmt(last.x)} ${fmt(baseY)} L ${fmt(points[0].x)} ${fmt(baseY)} Z`;
  return { line, area };
}

function renderYear(cfg, stats, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? 220 : 250;

  const total = Number(stats.contributions?.total) || 0;
  const days = stats.contributions?.days || [];
  const weeks = aggregateWeekly(days);

  const padL = 2;
  const padR = 2;
  const plotW = W - padL - padR;
  const topY = pal.isNarrow ? 82 : 84;
  const baseY = pal.isNarrow ? 182 : 206;
  const chartH = baseY - topY;

  // Header line: 岁计 213 笔 · 213 contributions in all.
  const hY = 20;
  const totalStr = total.toLocaleString("en-US");
  const hZhA = "岁计 ";
  const hZhB = " 笔";
  const hSep = "  ·  ";
  const hEn = `${totalStr} contributions in all.`;
  const hSize = pal.isNarrow ? 12.2 : 13.2;

  let hx = 0;
  const headerParts = [];
  headerParts.push(typePath(hx, hY, hZhA, { size: hSize, font: "kai", ...pal.fill("sub") }));
  hx += measureText(hZhA, { size: hSize, font: "kai" });
  headerParts.push(typePath(hx, hY, totalStr, { size: hSize + 0.5, font: "latin", ...pal.fill("accent") }));
  hx += measureText(totalStr, { size: hSize + 0.5, font: "latin" });
  headerParts.push(typePath(hx, hY, hZhB, { size: hSize, font: "kai", ...pal.fill("sub") }));
  hx += measureText(hZhB, { size: hSize, font: "kai" });
  if (!pal.isNarrow) {
    headerParts.push(typePath(hx, hY, hSep, { size: hSize, font: "latin", ...pal.fill("muted") }));
    hx += measureText(hSep, { size: hSize, font: "latin" });
    headerParts.push(typePath(hx, hY, hEn, { size: hSize, font: "italic", ...pal.fill("muted") }));
  } else {
    headerParts.push(typePath(0, 38, hEn, { size: 11.2, font: "italic", ...pal.fill("muted") }));
  }

  // Layer 1: Distant ink mountain silhouette (5-week Gaussian smoothed, no stroke)
  const rawCounts = weeks.map((w) => w.count);
  const smoothed = smoothGaussian5(rawCounts);
  const maxWeek = Math.max(1, ...rawCounts);
  const maxSmooth = Math.max(1, ...smoothed);

  const farPoints = weeks.map((w, i) => {
    const t = weeks.length > 1 ? i / (weeks.length - 1) : 0.5;
    const x = padL + t * plotW;
    const ratio = smoothed[i] / maxSmooth;
    const visualRatio = 0.14 + 0.60 * Math.pow(ratio, 0.85);
    const y = baseY - visualRatio * chartH;
    return { x, y };
  });
  const farRidge = buildSmoothRidgePath(farPoints, baseY);

  // Layer 2: Real weekly contribution main jade mountain + top ink ridge stroke
  const points = weeks.map((w, i) => {
    const t = weeks.length > 1 ? i / (weeks.length - 1) : 0.5;
    const x = padL + t * plotW;
    const ratio = w.count / maxWeek;
    const visualRatio = w.count === 0 ? 0.02 : 0.10 + 0.90 * Math.pow(ratio, 0.78);
    const y = baseY - visualRatio * chartH;
    return { x, y, ...w };
  });
  const mainRidge = buildSmoothRidgePath(points, baseY);

  const farGradId = `far-grad-${mode}`;
  const mainGradId = `main-grad-${mode}`;
  const stopMuted = pal.stopClass("muted");
  const stopAccent = pal.stopClass("accent");
  const stopText = pal.stopClass("text");

  const farGradStops = `<stop offset="0%" ${stopMuted} stop-opacity="${mode === "dark" ? "0.22" : "0.18"}"/><stop offset="82%" ${stopMuted} stop-opacity="${mode === "dark" ? "0.06" : "0.05"}"/><stop offset="100%" ${stopMuted} stop-opacity="0"/>`;
  const mainGradStops = `<stop offset="0%" ${stopAccent} stop-opacity="${mode === "dark" ? "0.42" : "0.34"}"/><stop offset="68%" ${stopAccent} stop-opacity="${mode === "dark" ? "0.14" : "0.10"}"/><stop offset="100%" ${stopAccent} stop-opacity="0"/>`;

  // Layer 3: Soft mist shoreline fading at both edges (no rigid axis line!)
  const shoreRule = renderFadeRule(padL, baseY, W - padR, `shore-${mode}`, pal, { opacity: 0.45, strokeWidth: 0.7, role: "muted" });

  // Quiet month labels + subtle four-season mark along the misty foot
  const monthLabels = [];
  if (weeks.length > 0) {
    let lastMonth = -1;
    let lastLabelX = -100;
    const minGap = pal.isNarrow ? 66 : 112;
    for (let i = 0; i < weeks.length; i += 1) {
      const d = new Date(`${weeks[i].midDate}T00:00:00Z`);
      const m = d.getUTCMonth();
      if (m !== lastMonth) {
        lastMonth = m;
        const x = points[i].x;
        if (x - lastLabelX >= minGap && x > 18 && x < W - 26) {
          monthLabels.push(typePath(x, baseY + 18, MONTHS_SHORT[m], { size: 10.2, font: "italic", anchor: "middle", ...pal.fill("muted") }));
          lastLabelX = x;
        }
      }
    }
  }

  // Subtle four-season watermark marks (孟春 · 仲夏 · 仲秋 · 孟冬) below months on wide
  const seasonEl = pal.isNarrow
    ? typePath(W / 2, baseY + 33, formatSeasonQuarter(), { size: 9.5, font: "kai", anchor: "middle", spacing: 0.8, opacity: 0.55, ...pal.fill("muted") })
    : SEASON_MARKS.map((lbl, idx) => {
      const sx = padL + plotW * (0.14 + idx * 0.24);
      return typePath(sx, baseY + 35, lbl, { size: 10, font: "kai", anchor: "middle", spacing: 0.8, opacity: 0.52, ...pal.fill("muted") });
    }).join("\n");

  // Milestone calligraphy pins: 开卷 · <shortLabel> with automatic peak avoidance
  const milestoneEls = [];
  if (days.length > 1) {
    const firstMs = Date.parse(`${days[0].date}T00:00:00Z`);
    const lastMs = Date.parse(`${days[days.length - 1].date}T00:00:00Z`);
    const spanMs = Math.max(1, lastMs - firstMs);

    const candidates = [];
    for (const w of cfg.works) {
      const createdAt = stats.works?.[w.repo]?.createdAt;
      if (!createdAt) continue;
      const cMs = Date.parse(createdAt);
      if (!Number.isFinite(cMs) || cMs < firstMs || cMs > lastMs) continue;
      const t = (cMs - firstMs) / spanMs;
      const x = padL + t * plotW;
      const idxFloat = t * (points.length - 1);
      const i0 = Math.max(0, Math.min(points.length - 1, Math.floor(idxFloat)));
      const i1 = Math.max(0, Math.min(points.length - 1, Math.ceil(idxFloat)));
      const frac = idxFloat - i0;
      const y = points[i0].y * (1 - frac) + points[i1].y * frac;
      candidates.push({ x, y, label: w.shortLabel || w.slug, cMs });
    }

    candidates.sort((a, b) => a.x - b.x);
    const lblSize = pal.isNarrow ? 9.2 : 10.2;
    const placed = [];
    const laneOffsets = pal.isNarrow ? [16, 30, 44] : [18, 34, 50];

    for (const item of candidates) {
      const labelStr = `开卷 · ${item.label}`;
      const lw = measureText(labelStr, { size: lblSize, font: "kai" });
      let lx = item.x;
      const half = lw / 2;
      if (lx - half < 6) lx = half + 6;
      if (lx + half > W - 6) lx = W - 6 - half;
      const box = { x0: lx - half - 5, x1: lx + half + 5 };

      const localMinY = points
        .filter((p) => p.x >= box.x0 - 8 && p.x <= box.x1 + 8)
        .reduce((acc, p) => Math.min(acc, p.y), item.y);
      const anchorY = Math.min(item.y, localMinY);
      const minTopY = pal.isNarrow ? 50 : 44;

      let chosenLane = -1;
      for (let lane = 0; lane < laneOffsets.length; lane += 1) {
        const ly = Math.max(minTopY, anchorY - laneOffsets[lane]);
        const collides = placed.some((p) => Math.abs(p.ly - ly) < 14 && !(box.x1 < p.x0 || box.x0 > p.x1));
        if (!collides) {
          chosenLane = lane;
          placed.push({ ...box, lane, ly });
          break;
        }
      }

      milestoneEls.push(
        `<circle cx="${fmt(item.x)}" cy="${fmt(item.y)}" r="2.8" ${pal.fillAttr("accent")} opacity="0.92"/>`,
        `<circle cx="${fmt(item.x)}" cy="${fmt(item.y)}" r="5.0" fill="none" ${pal.stroke("accent")} stroke-width="0.65" opacity="0.45"/>`
      );

      if (chosenLane >= 0) {
        const ly = placed[placed.length - 1].ly;
        const leaderEndY = Math.min(item.y - 4.5, ly + 3.5);
        if (leaderEndY < item.y - 5) {
          milestoneEls.push(
            `<line x1="${fmt(item.x)}" y1="${fmt(item.y - 4.8)}" x2="${fmt(item.x)}" y2="${fmt(leaderEndY)}" ${pal.stroke("muted")} stroke-width="0.65" opacity="0.58"/>`
          );
        }
        milestoneEls.push(
          typePath(lx, ly, labelStr, { size: lblSize, font: "kai", anchor: "middle", ...pal.fill("sub") })
        );
      }
    }
  }

  const ridgeStrokeGradId = `ridge-ink-${mode}`;
  const ridgeStrokeGrad = `<linearGradient id="${ridgeStrokeGradId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" ${stopText} stop-opacity="0.18"/><stop offset="18%" ${stopAccent} stop-opacity="0.88"/><stop offset="82%" ${stopAccent} stop-opacity="0.88"/><stop offset="100%" ${stopText} stop-opacity="0.18"/></linearGradient>`;

  const body = `<defs>
  <linearGradient id="${farGradId}" x1="0" y1="0" x2="0" y2="1">${farGradStops}</linearGradient>
  <linearGradient id="${mainGradId}" x1="0" y1="0" x2="0" y2="1">${mainGradStops}</linearGradient>
  ${ridgeStrokeGrad}
  ${shoreRule.defs}
</defs>
${headerParts.join("\n")}
${farRidge.area ? `<path d="${farRidge.area}" fill="url(#${farGradId})"/>` : ""}
${mainRidge.area ? `<path d="${mainRidge.area}" fill="url(#${mainGradId})"/>` : ""}
${mainRidge.line ? `<path d="${mainRidge.line}" fill="none" stroke="url(#${ridgeStrokeGradId})" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
${shoreRule.line}
${monthLabels.join("\n")}
${seasonEl}
${milestoneEls.join("\n")}`;

  return svgWrap(W, H, body, { mode });
}

function renderFooter(cfg, seasonal, mode) {
  const pal = makePalette(mode);
  const W = pal.isNarrow ? cfg.visual.narrowWidth : cfg.visual.wideWidth;
  const H = pal.isNarrow ? 88 : 78;
  const year = seasonal.beijing.year;

  const sealSize = 24;
  const sealX = W - sealSize;
  const sealY = pal.isNarrow ? 30 : 28;
  const colophon = `${cfg.footer.colophon} · ${year}`;

  const rule = renderFadeRule(0, 0.8, W, `foot-rule-${mode}`, pal, { opacity: 0.78, strokeWidth: 0.75 });

  // The SOLE cinnabar vermilion square seal ("玉") on the entire page
  const body = `<defs>${rule.defs}</defs>
${rule.line}
${typePath(0, pal.isNarrow ? 36 : 36, cfg.footer.en, {
  size: pal.isNarrow ? 12 : 12.8,
  font: "italic",
  ...pal.fill("sub")
})}
${typePath(0, pal.isNarrow ? 56 : 56, colophon, {
  size: 10.5,
  font: "latin",
  spacing: 1.6,
  ...pal.fill("muted")
})}
${renderSeal(sealX, sealY, sealSize, cfg.footer.sealChar || "玉", pal)}`;

  return svgWrap(W, H, body, { mode });
}

function pictureBlock(baseName, alt, assetPrefix, href = null) {
  const narrow = `${assetPrefix}/${baseName}-narrow.svg`;
  const dark = `${assetPrefix}/${baseName}-dark.svg`;
  const light = `${assetPrefix}/${baseName}-light.svg`;
  const pic = `<picture>
  <source media="(max-width: 600px)" srcset="${narrow}">
  <source media="(prefers-color-scheme: dark)" srcset="${dark}">
  <source media="(prefers-color-scheme: light)" srcset="${light}">
  <img alt="${escapeXml(alt)}" src="${light}" width="100%">
</picture>`;
  if (href) {
    return `<a href="${escapeXml(href)}">
${pic}
</a>`;
  }
  return pic;
}

function buildReadme(cfg, pinSha) {
  const assetPrefix = pinSha
    ? `https://raw.githubusercontent.com/${cfg.user}/${cfg.user}/${pinSha}/assets`
    : "./assets";

  const blocks = [
    pictureBlock("banner", `${cfg.displayName} ink scroll banner`, assetPrefix),
    pictureBlock("hero", `${cfg.displayName} (${cfg.handle})`, assetPrefix),
    pictureBlock("label-works", "Selected works", assetPrefix),
    ...cfg.works.map((w) =>
      pictureBlock(`work-${w.slug}`, `${w.name} — ${w.en}`, assetPrefix, `https://github.com/${w.repo}`)
    ),
    pictureBlock("label-year", "The past year", assetPrefix),
    pictureBlock("year", "Contribution activity over the past year", assetPrefix),
    pictureBlock("footer", `${cfg.footer.en}`, assetPrefix)
  ];

  return `<div align="center">

${blocks.join("\n\n")}

</div>
`;
}

export function renderAll({ pinSha = null } = {}) {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  const stats = fs.existsSync(STATS_PATH)
    ? JSON.parse(fs.readFileSync(STATS_PATH, "utf8"))
    : { user: { publicRepos: 0, since: cfg.since }, lately: { repo: cfg.lately.fallback }, works: {}, contributions: { total: 0, days: [] } };

  const seasonal = getSeasonalContext(new Date());
  const scrolls = resolveScrollAssets();
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const modes = ["light", "dark", "narrow"];
  const written = [];

  const writeSvg = (filename, content) => {
    const stripped = content.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g, "data:image/BASE64_OMITTED");
    if (stripped.includes("NaN") || stripped.includes("undefined")) {
      throw new Error(`Invalid token (NaN/undefined) detected while rendering ${filename}`);
    }
    const out = path.join(ASSETS_DIR, filename);
    fs.writeFileSync(out, content, "utf8");
    written.push(filename);
  };

  for (const mode of modes) {
    writeSvg(`banner-${mode}.svg`, renderBanner(cfg, seasonal, scrolls, mode));
    writeSvg(`hero-${mode}.svg`, renderHero(cfg, stats, mode));
    writeSvg(`label-works-${mode}.svg`, renderSectionLabel(cfg.sections.works, cfg, "works", mode));
    for (const work of cfg.works) {
      writeSvg(`work-${work.slug}-${mode}.svg`, renderWorkCard(work, stats, cfg, mode));
    }
    writeSvg(`label-year-${mode}.svg`, renderSectionLabel(cfg.sections.year, cfg, "year", mode));
    writeSvg(`year-${mode}.svg`, renderYear(cfg, stats, mode));
    writeSvg(`footer-${mode}.svg`, renderFooter(cfg, seasonal, mode));
  }

  const readme = buildReadme(cfg, pinSha);
  fs.writeFileSync(README_PATH, readme, "utf8");

  const scrollSummary = (scrolls.day || scrolls.night)
    ? `embedded scrolls (day: ${scrolls.day ? path.basename(scrolls.day.file) : "none"}, night: ${scrolls.night ? path.basename(scrolls.night.file) : "none"})`
    : "vector Ni Zan ink fallback";
  console.log(`[render] Generated ${written.length} transparent SVGs (${scrollSummary}) + README.md${pinSha ? ` (pinned ${pinSha.slice(0, 7)})` : ""}`);
  console.log(`[render] Calligraphic date: ${seasonal.calligraphy.text} · ${seasonal.term.zh} (${seasonal.term.en}) · ${seasonal.moon.zh} · ${seasonal.beijing.shichen.label}`);
  return { written, seasonal, scrollDay: scrolls.day?.file || null, scrollNight: scrolls.night?.file || null };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pinIdx = process.argv.indexOf("--pin");
  const pinSha = pinIdx >= 0 ? process.argv[pinIdx + 1] : null;
  renderAll({ pinSha });
}
