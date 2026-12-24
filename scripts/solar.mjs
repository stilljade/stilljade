// Beijing time (Asia/Shanghai, UTC+8) 24 Solar Terms, Moon Phase, Shichen, and Calligraphy Date.

export const SOLAR_TERMS = [
  { deg: 315, zh: "立春", en: "Start of Spring" },
  { deg: 330, zh: "雨水", en: "Rain Water" },
  { deg: 345, zh: "惊蛰", en: "Awakening of Insects" },
  { deg: 0, zh: "春分", en: "Spring Equinox" },
  { deg: 15, zh: "清明", en: "Clear and Bright" },
  { deg: 30, zh: "谷雨", en: "Grain Rain" },
  { deg: 45, zh: "立夏", en: "Start of Summer" },
  { deg: 60, zh: "小满", en: "Grain Buds" },
  { deg: 75, zh: "芒种", en: "Grain in Ear" },
  { deg: 90, zh: "夏至", en: "Summer Solstice" },
  { deg: 105, zh: "小暑", en: "Minor Heat" },
  { deg: 120, zh: "大暑", en: "Major Heat" },
  { deg: 135, zh: "立秋", en: "Start of Autumn" },
  { deg: 150, zh: "处暑", en: "End of Heat" },
  { deg: 165, zh: "白露", en: "White Dew" },
  { deg: 180, zh: "秋分", en: "Autumn Equinox" },
  { deg: 195, zh: "寒露", en: "Cold Dew" },
  { deg: 210, zh: "霜降", en: "Frost's Descent" },
  { deg: 225, zh: "立冬", en: "Start of Winter" },
  { deg: 240, zh: "小雪", en: "Minor Snow" },
  { deg: 255, zh: "大雪", en: "Major Snow" },
  { deg: 270, zh: "冬至", en: "Winter Solstice" },
  { deg: 285, zh: "小寒", en: "Minor Cold" },
  { deg: 300, zh: "大寒", en: "Major Cold" }
];

export const SHICHEN = [
  { branch: "子", label: "子时", en: "Midnight" },
  { branch: "丑", label: "丑时", en: "Late Night" },
  { branch: "寅", label: "寅时", en: "Predawn" },
  { branch: "卯", label: "卯时", en: "Dawn" },
  { branch: "辰", label: "辰时", en: "Morning" },
  { branch: "巳", label: "巳时", en: "Late Morning" },
  { branch: "午", label: "午时", en: "Noon" },
  { branch: "未", label: "未时", en: "Early Afternoon" },
  { branch: "申", label: "申时", en: "Afternoon" },
  { branch: "酉", label: "酉时", en: "Dusk" },
  { branch: "戌", label: "戌时", en: "Evening" },
  { branch: "亥", label: "亥时", en: "Night" }
];

export const MOON_PHASES = [
  { zh: "朔月", en: "New Moon" },
  { zh: "蛾眉月", en: "Waxing Crescent" },
  { zh: "上弦月", en: "First Quarter" },
  { zh: "盈凸月", en: "Waxing Gibbous" },
  { zh: "望月", en: "Full Moon" },
  { zh: "亏凸月", en: "Waning Gibbous" },
  { zh: "下弦月", en: "Last Quarter" },
  { zh: "残月", en: "Waning Crescent" }
];

export const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const CN_DAYS_AFTER = ["", "一", "二", "三", "四", "五"];

// Exact Beijing calendar dates (UTC+8) for the 24 solar terms across 2025-2028.
// Format: [month, day]
export const SOLAR_TERM_DATES = {
  2025: {
    "小寒": [1, 5], "大寒": [1, 20], "立春": [2, 3], "雨水": [2, 18],
    "惊蛰": [3, 5], "春分": [3, 20], "清明": [4, 4], "谷雨": [4, 20],
    "立夏": [5, 5], "小满": [5, 21], "芒种": [6, 5], "夏至": [6, 21],
    "小暑": [7, 7], "大暑": [7, 22], "立秋": [8, 7], "处暑": [8, 23],
    "白露": [9, 7], "秋分": [9, 23], "寒露": [10, 8], "霜降": [10, 23],
    "立冬": [11, 7], "小雪": [11, 22], "大雪": [12, 7], "冬至": [12, 21]
  },
  2026: {
    "小寒": [1, 5], "大寒": [1, 20], "立春": [2, 4], "雨水": [2, 18],
    "惊蛰": [3, 5], "春分": [3, 20], "清明": [4, 5], "谷雨": [4, 20],
    "立夏": [5, 5], "小满": [5, 21], "芒种": [6, 5], "夏至": [6, 21],
    "小暑": [7, 7], "大暑": [7, 23], "立秋": [8, 7], "处暑": [8, 23],
    "白露": [9, 7], "秋分": [9, 23], "寒露": [10, 8], "霜降": [10, 23],
    "立冬": [11, 7], "小雪": [11, 22], "大雪": [12, 7], "冬至": [12, 22]
  },
  2027: {
    "小寒": [1, 5], "大寒": [1, 20], "立春": [2, 4], "雨水": [2, 19],
    "惊蛰": [3, 6], "春分": [3, 21], "清明": [4, 5], "谷雨": [4, 20],
    "立夏": [5, 6], "小满": [5, 21], "芒种": [6, 6], "夏至": [6, 21],
    "小暑": [7, 7], "大暑": [7, 23], "立秋": [8, 8], "处暑": [8, 23],
    "白露": [9, 8], "秋分": [9, 23], "寒露": [10, 8], "霜降": [10, 23],
    "立冬": [11, 7], "小雪": [11, 22], "大雪": [12, 7], "冬至": [12, 22]
  },
  2028: {
    "小寒": [1, 6], "大寒": [1, 20], "立春": [2, 4], "雨水": [2, 19],
    "惊蛰": [3, 5], "春分": [3, 20], "清明": [4, 4], "谷雨": [4, 19],
    "立夏": [5, 5], "小满": [5, 20], "芒种": [6, 5], "夏至": [6, 21],
    "小暑": [7, 6], "大暑": [7, 22], "立秋": [8, 7], "处暑": [8, 22],
    "白露": [9, 7], "秋分": [9, 22], "寒露": [10, 8], "霜降": [10, 23],
    "立冬": [11, 7], "小雪": [11, 22], "大雪": [12, 6], "冬至": [12, 21]
  }
};

const TERM_TO_MONTH_NAME = {
  "立春": "孟春", "雨水": "孟春",
  "惊蛰": "仲春", "春分": "仲春",
  "清明": "季春", "谷雨": "季春",
  "立夏": "孟夏", "小满": "孟夏",
  "芒种": "仲夏", "夏至": "仲夏",
  "小暑": "季夏", "大暑": "季夏",
  "立秋": "孟秋", "处暑": "孟秋",
  "白露": "仲秋", "秋分": "仲秋",
  "寒露": "季秋", "霜降": "季秋",
  "立冬": "孟冬", "小雪": "孟冬",
  "大雪": "仲冬", "冬至": "仲冬",
  "小寒": "季冬", "大寒": "季冬"
};

function toJulianDay(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

function normDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Apparent ecliptic longitude of the Sun in degrees [0, 360).
 * Accurate to ~0.01 deg across 1950-2050.
 */
export function sunEclipticLongitude(date = new Date()) {
  const jd = toJulianDay(date);
  const n = jd - 2451545.0;
  const L = normDeg(280.460 + 0.9856474 * n);
  const g = normDeg(357.528 + 0.9856003 * n);
  const gRad = (g * Math.PI) / 180;
  const lambda = L + 1.915 * Math.sin(gRad) + 0.020 * Math.sin(2 * gRad);
  return normDeg(lambda);
}

export function getSolarTerm(date = new Date()) {
  const lon = sunEclipticLongitude(date);
  const bucket = Math.floor(lon / 15) * 15;
  const term = SOLAR_TERMS.find((t) => t.deg === bucket) || SOLAR_TERMS[0];
  return { ...term, longitude: Number(lon.toFixed(2)) };
}

/**
 * Moon phase fraction in [0, 1): 0 = New Moon, 0.5 = Full Moon.
 */
export function getMoonPhase(date = new Date()) {
  const synodicMonth = 29.530588853;
  const knownNewMoonMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const days = (date.getTime() - knownNewMoonMs) / 86400000;
  const phase = (((days / synodicMonth) % 1) + 1) % 1;
  const illumination = 0.5 * (1 - Math.cos(2 * Math.PI * phase));
  const idx = Math.floor(((phase + 0.0625) % 1) * 8);
  const meta = MOON_PHASES[idx] || MOON_PHASES[0];
  return {
    phase: Number(phase.toFixed(4)),
    illumination: Number(illumination.toFixed(3)),
    zh: meta.zh,
    en: meta.en
  };
}

export function getBeijingParts(date = new Date()) {
  const bj = new Date(date.getTime() + 8 * 3600 * 1000);
  const year = bj.getUTCFullYear();
  const month = bj.getUTCMonth() + 1;
  const day = bj.getUTCDate();
  const hour = bj.getUTCHours();
  const minute = bj.getUTCMinutes();
  const shichenIdx = Math.floor(((hour + 1) % 24) / 2);
  const shichen = SHICHEN[shichenIdx] || SHICHEN[0];
  return { year, month, day, hour, minute, shichen };
}

function beijingDateNum(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function signedAngleDiff(a, b) {
  return ((a - b + 540) % 360) - 180;
}

/**
 * Computes the Beijing calendar date [month, day] for a given solar term in any year.
 * Uses the exact lookup table for 2025-2028, and bisection on solar longitude otherwise.
 */
function getSolarTermBeijingDate(year, termObj) {
  const table = SOLAR_TERM_DATES[year];
  if (table && table[termObj.zh]) {
    return table[termObj.zh];
  }
  // Rough estimate by solar longitude (vernal equinox ~Mar 20)
  const approxOffsetDays = ((termObj.deg + 360) % 360) * (365.2422 / 360);
  const baseMs = Date.UTC(year, 2, 20, 12, 0, 0) + approxOffsetDays * 86400000;
  let lo = baseMs - 6 * 86400000;
  let hi = baseMs + 6 * 86400000;
  // Normalize estimate into the target calendar year
  if (new Date(baseMs).getUTCFullYear() > year) {
    lo -= 365.2422 * 86400000;
    hi -= 365.2422 * 86400000;
  } else if (new Date(baseMs).getUTCFullYear() < year) {
    lo += 365.2422 * 86400000;
    hi += 365.2422 * 86400000;
  }
  for (let i = 0; i < 32; i += 1) {
    const mid = (lo + hi) / 2;
    const diff = signedAngleDiff(sunEclipticLongitude(new Date(mid)), termObj.deg);
    if (diff < 0) lo = mid;
    else hi = mid;
  }
  const bj = getBeijingParts(new Date((lo + hi) / 2));
  return [bj.month, bj.day];
}

function getAllTermEventsAround(year) {
  const events = [];
  for (const y of [year - 1, year, year + 1]) {
    for (const term of SOLAR_TERMS) {
      const [m, d] = getSolarTermBeijingDate(y, term);
      events.push({
        year: y,
        month: m,
        day: d,
        dayNum: beijingDateNum(y, m, d),
        term: term.zh,
        en: term.en
      });
    }
  }
  events.sort((a, b) => a.dayNum - b.dayNum);
  return events;
}

/**
 * Heavenly Stem & Earthly Branch year using Start of Spring (立春) as the boundary.
 */
export function getSexagenaryYear(date = new Date()) {
  const bj = getBeijingParts(date);
  const liChun = SOLAR_TERMS[0]; // 立春
  const [lcM, lcD] = getSolarTermBeijingDate(bj.year, liChun);
  const effYear = beijingDateNum(bj.year, bj.month, bj.day) < beijingDateNum(bj.year, lcM, lcD)
    ? bj.year - 1
    : bj.year;
  const stem = HEAVENLY_STEMS[((effYear - 4) % 10 + 10) % 10];
  const branch = EARTHLY_BRANCHES[((effYear - 4) % 12 + 12) % 12];
  return `${stem}${branch}`;
}

export function getMonthElegantName(termZh) {
  return TERM_TO_MONTH_NAME[termZh] || "仲冬";
}

/**
 * Traditional scholarly calligraphy inscription date (strict solar-term etiquette):
 * - On the exact solar term day (Beijing time): e.g. "丙午冬至"
 * - 1-5 days after a solar term: e.g. "丙午冬至后二日"
 * - Otherwise: traditional lunar/solar month name, e.g. "丙午仲冬"
 */
export function getCalligraphyDate(date = new Date()) {
  const bj = getBeijingParts(date);
  const todayNum = beijingDateNum(bj.year, bj.month, bj.day);
  const ganzhi = getSexagenaryYear(date);
  const events = getAllTermEventsAround(bj.year);

  let current = events[0];
  for (const ev of events) {
    if (ev.dayNum <= todayNum) current = ev;
    else break;
  }

  const daysSinceTerm = todayNum - current.dayNum;
  const monthName = getMonthElegantName(current.term);
  let text;
  if (daysSinceTerm === 0) {
    text = `${ganzhi}${current.term}`;
  } else if (daysSinceTerm >= 1 && daysSinceTerm <= 5) {
    text = `${ganzhi}${current.term}后${CN_DAYS_AFTER[daysSinceTerm]}日`;
  } else {
    text = `${ganzhi}${monthName}`;
  }

  return {
    ganzhi,
    termZh: current.term,
    termEn: current.en,
    daysSinceTerm,
    monthName,
    text
  };
}

export function formatSeasonQuarter() {
  return "孟春 · 仲夏 · 仲秋 · 孟冬";
}

export function getSeasonalContext(date = new Date()) {
  const term = getSolarTerm(date);
  const moon = getMoonPhase(date);
  const bj = getBeijingParts(date);
  const calligraphy = getCalligraphyDate(date);
  return { term, moon, beijing: bj, calligraphy };
}

/**
 * Returns an SVG group rendering a refined moon phase icon centered at (cx, cy).
 * Uses crisp elliptical terminator geometry so crescent/quarter/gibbous/full are astronomically true.
 */
export function renderMoonSvg(cx, cy, r, phase, { stroke, fill, bgFill, strokeClass = "", fillClass = "", bgClass = "" } = {}) {
  const f = ((phase % 1) + 1) % 1;
  const sAttr = strokeClass ? `class="${strokeClass}"` : `stroke="${stroke}"`;
  const fAttr = fillClass ? `class="${fillClass}"` : `fill="${fill}"`;
  const bAttr = bgClass ? `class="${bgClass}"` : `fill="${bgFill || "none"}"`;
  const x1 = cx.toFixed(2);
  const topY = (cy - r).toFixed(2);
  const botY = (cy + r).toFixed(2);
  const rr = r.toFixed(2);

  const outline = `<circle cx="${x1}" cy="${cy.toFixed(2)}" r="${rr}" ${bAttr} ${sAttr} stroke-width="0.95" opacity="0.85"/>`;

  if (f < 0.03 || f > 0.97) {
    return `<g>${outline}</g>`;
  }
  if (Math.abs(f - 0.5) < 0.03) {
    return `<g>${outline}<circle cx="${x1}" cy="${cy.toFixed(2)}" r="${(r - 0.35).toFixed(2)}" ${fAttr} opacity="0.92"/></g>`;
  }

  const waxing = f < 0.5;
  const c = Math.cos(2 * Math.PI * f);
  const rx = Math.max(0.01, Math.abs(c) * r);
  const rxs = rx.toFixed(2);
  const outerSweep = waxing ? 1 : 0;
  let innerSweep;
  if (waxing) {
    innerSweep = c > 0 ? 0 : 1;
  } else {
    innerSweep = c < 0 ? 0 : 1;
  }

  const litPath = `M ${x1} ${topY} A ${rr} ${rr} 0 0 ${outerSweep} ${x1} ${botY} A ${rxs} ${rr} 0 0 ${innerSweep} ${x1} ${topY} Z`;
  return `<g>${outline}<path d="${litPath}" ${fAttr} opacity="0.92"/></g>`;
}
