import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "data", "config.json");
const ASSETS_DIR = path.join(ROOT, "assets");
const OUT_PATH = path.join(ROOT, "preview.html");

function readSvg(name) {
  const file = path.join(ASSETS_DIR, name);
  if (!fs.existsSync(file)) return `<!-- missing ${name} -->`;
  return fs.readFileSync(file, "utf8");
}

function buildProfileHtml(cfg, variant) {
  const items = [
    { name: `banner-${variant}.svg`, href: null },
    { name: `hero-${variant}.svg`, href: null },
    { name: `label-works-${variant}.svg`, href: null },
    ...cfg.works.map((w) => ({
      name: `work-${w.slug}-${variant}.svg`,
      href: `https://github.com/${w.repo}`
    })),
    { name: `label-year-${variant}.svg`, href: null },
    { name: `year-${variant}.svg`, href: null },
    { name: `footer-${variant}.svg`, href: null }
  ];

  return items.map((item) => {
    const svg = readSvg(item.name);
    const block = `<div class="svg-block">${svg}</div>`;
    return item.href
      ? `<a class="work-link" href="${item.href}" target="_blank" rel="noopener noreferrer">${block}</a>`
      : block;
  }).join("\n");
}

function fileToDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
}

/**
 * Automatically discovers paired *-day.png / *-night.png scroll paintings inside data/scrolls/.
 */
const SCROLL_LABELS = {
  "nizan-01-bamboo-rock": "① 竹石远沙",
  "nizan-02-withered-tree": "② 枯木竹石（默认）",
  "nizan-03-quiet-shore": "③ 冷石疏竹"
};

function loadScrollPairs() {
  const dir = path.join(ROOT, "data", "scrolls");
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir)
    .filter((f) => /\.(?:png|webp|jpg|jpeg)$/i.test(f))
    .sort();

  const pairs = new Map();
  for (const f of files) {
    const m = f.match(/^(.+)-(day|night)\.(?:png|webp|jpg|jpeg)$/i);
    if (!m) continue;
    const id = m[1];
    const kind = m[2].toLowerCase();
    if (!pairs.has(id)) pairs.set(id, { id, label: SCROLL_LABELS[id] || id, day: null, night: null });
    pairs.get(id)[kind] = fileToDataUri(path.join(dir, f));
  }

  return [...pairs.values()].filter((p) => p.day || p.night);
}

export function generatePreview() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  const lightHtml = buildProfileHtml(cfg, "light");
  const darkHtml = buildProfileHtml(cfg, "dark");
  const narrowHtml = buildProfileHtml(cfg, "narrow");

  const scrollPairs = loadScrollPairs();
  const defaultScrollId = scrollPairs.some((p) => p.id === "nizan-02-withered-tree")
    ? "nizan-02-withered-tree"
    : (scrollPairs[0]?.id || "");
  const scrollButtonsHtml = scrollPairs.length > 0
    ? `<div class="scroll-bar"><span class="scroll-label">画心：</span>${scrollPairs.map((p) => `<button type="button" data-scroll="${p.id}" class="${p.id === defaultScrollId ? "active" : ""}">${p.label}</button>`).join("")}</div>`
    : "";
  const scrollMapJson = JSON.stringify(Object.fromEntries(scrollPairs.map((p) => [p.id, { day: p.day, night: p.night }])));

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${cfg.displayName} (${cfg.handle}) · Song-Yuan Ink Scroll Preview</title>
<style>
  :root {
    --page-bg: #f6f8fa;
    --card-bg: #ffffff;
    --border: #d0d7de;
    --text: #1a1e20;
    --sub: #4a5458;
    --accent: #246458;
    --bar-bg: rgba(255, 255, 255, 0.92);
  }
  body.theme-dark {
    --page-bg: #010409;
    --card-bg: #0d1117;
    --border: #2d3538;
    --text: #e4eae8;
    --sub: #96a3a0;
    --accent: #63cbb0;
    --bar-bg: rgba(13, 17, 23, 0.92);
  }
  body.theme-dimmed {
    --page-bg: #1c2128;
    --card-bg: #22272e;
    --border: #444c56;
    --text: #e4eae8;
    --sub: #96a3a0;
    --accent: #63cbb0;
    --bar-bg: rgba(34, 39, 46, 0.92);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--page-bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    transition: background 0.2s ease, color 0.2s ease;
  }
  .toolbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px 24px;
    background: var(--bar-bg);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border);
  }
  .brand {
    font-size: 13px;
    color: var(--sub);
    letter-spacing: 0.02em;
  }
  .brand strong {
    color: var(--text);
    font-weight: 600;
  }
  .switches, .scroll-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .scroll-label {
    font-size: 12px;
    color: var(--sub);
    margin-right: 2px;
  }
  button {
    appearance: none;
    border: 1px solid var(--border);
    background: transparent;
    color: var(--text);
    font-size: 12.5px;
    padding: 6px 13px;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  button:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
  button.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  body.theme-dark button.active,
  body.theme-dimmed button.active {
    color: #0d1117;
    font-weight: 600;
  }
  .stage {
    display: flex;
    justify-content: center;
    padding: 28px 16px 64px;
  }
  .gh-card {
    width: 100%;
    max-width: 896px;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
    transition: max-width 0.2s ease, background 0.2s ease, border-color 0.2s ease;
  }
  .gh-card.mobile {
    max-width: 452px;
    border-radius: 18px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
  }
  .gh-card-header {
    padding: 10px 16px;
    font-size: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--sub);
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
  }
  .gh-card-body {
    padding: 24px 28px 32px;
  }
  .gh-card.mobile .gh-card-body {
    padding: 16px 16px 24px;
  }
  .view { display: none; }
  .view.active { display: block; }
  .svg-block {
    margin: 0 0 10px 0;
    line-height: 0;
  }
  .svg-block svg {
    width: 100%;
    height: auto;
    display: block;
    background: transparent;
  }
  .work-link {
    display: block;
    text-decoration: none;
    transition: opacity 0.15s ease;
  }
  .work-link:hover {
    opacity: 0.85;
  }
  .mobile-note {
    display: none;
    margin: 0 0 14px;
    font-size: 11.5px;
    color: var(--sub);
    text-align: center;
  }
  .gh-card.mobile .mobile-note {
    display: block;
  }
</style>
</head>
<body>
  <header class="toolbar">
    <div class="brand"><strong>${cfg.displayName}</strong> · ${cfg.handle} · 水墨手卷 v2 Preview</div>
    <div class="switches">
      <button type="button" data-view="light" class="active">GitHub Light</button>
      <button type="button" data-view="dark">GitHub Dark</button>
      <button type="button" data-view="dimmed">Dark Dimmed</button>
      <button type="button" data-view="mobile">Mobile 420px</button>
    </div>
    ${scrollButtonsHtml}
  </header>
  <main class="stage">
    <section class="gh-card" id="card">
      <div class="gh-card-header">
        <span>${cfg.user} / README.md</span>
        <span id="dim-label">896px container · #ffffff · transparent SVGs</span>
      </div>
      <div class="gh-card-body">
        <p class="mobile-note">Adaptive transparent narrow SVG (follows OS prefers-color-scheme)</p>
        <div class="view active" id="view-light">${lightHtml}</div>
        <div class="view" id="view-dark">${darkHtml}</div>
        <div class="view" id="view-mobile">${narrowHtml}</div>
      </div>
    </section>
  </main>
<script>
  const card = document.getElementById('card');
  const dimLabel = document.getElementById('dim-label');
  const buttons = document.querySelectorAll('.switches button');
  const views = {
    light: document.getElementById('view-light'),
    dark: document.getElementById('view-dark'),
    mobile: document.getElementById('view-mobile')
  };

  function setView(mode) {
    buttons.forEach((b) => b.classList.toggle('active', b.dataset.view === mode));
    const activeView = mode === 'dimmed' ? 'dark' : mode;
    Object.entries(views).forEach(([k, el]) => el.classList.toggle('active', k === activeView));

    const osDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.classList.remove('theme-dark', 'theme-dimmed');
    if (mode === 'dark' || (mode === 'mobile' && osDark)) {
      document.body.classList.add('theme-dark');
    } else if (mode === 'dimmed') {
      document.body.classList.add('theme-dimmed');
    }

    const isMobile = mode === 'mobile';
    card.classList.toggle('mobile', isMobile);
    if (mode === 'light') dimLabel.textContent = '896px container · #ffffff · transparent SVGs';
    else if (mode === 'dark') dimLabel.textContent = '896px container · #0d1117 · transparent SVGs';
    else if (mode === 'dimmed') dimLabel.textContent = '896px container · #22272e · transparent SVGs';
    else dimLabel.textContent = '420px mobile · adaptive transparent narrow SVG';
  }

  buttons.forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));

  const scrollMap = ${scrollMapJson};
  const scrollBtns = document.querySelectorAll('[data-scroll]');
  scrollBtns.forEach((btn) => btn.addEventListener('click', () => {
    const pair = scrollMap[btn.dataset.scroll];
    if (!pair) return;
    scrollBtns.forEach((b) => b.classList.toggle('active', b === btn));
    if (pair.day) {
      document.querySelectorAll('image.scroll-day, image.scroll-day-only').forEach((img) => img.setAttribute('href', pair.day));
    }
    if (pair.night) {
      document.querySelectorAll('image.scroll-night, image.scroll-night-only').forEach((img) => img.setAttribute('href', pair.night));
    }
  }));
</script>
</body>
</html>
`;

  fs.writeFileSync(OUT_PATH, html, "utf8");
  console.log(`[preview] Wrote preview.html (${(fs.statSync(OUT_PATH).size / 1024).toFixed(1)} KB, ${scrollPairs.length} paired scroll(s))`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generatePreview();
}
