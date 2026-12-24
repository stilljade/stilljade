import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const RULES = [
  {
    name: "local-unix-home-path",
    regex: /\/(?:Users|home)\/[A-Za-z0-9._-]+\//g
  },
  {
    name: "local-windows-path",
    regex: /[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\/g
  },
  {
    name: "file-uri",
    regex: /file:\/\/\//gi
  },
  {
    name: "private-email",
    regex: /\b[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g
  },
  {
    name: "credential-token",
    regex: /\b(?:ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g
  },
  {
    name: "private-network-or-workspace",
    regex: /(?:127\.0\.0\.1|192\.168\.\d+\.\d+|localhost:\d+|The Co-Work Compendium|\.internal\b)/gi
  }
];

function loadExtraRules() {
  const extra = [];
  const envRaw = (process.env.SANITIZE_DENY_PATTERNS || "").trim();
  if (envRaw) {
    for (const token of envRaw.split(",").map((s) => s.trim()).filter(Boolean)) {
      extra.push({
        name: `env-deny(${token.length}c)`,
        regex: new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
      });
    }
  }
  const localDenyFile = path.join(ROOT, ".sanitize-denylist");
  if (fs.existsSync(localDenyFile)) {
    const lines = fs.readFileSync(localDenyFile, "utf8")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("#"));
    for (let i = 0; i < lines.length; i += 1) {
      extra.push({
        name: `local-denylist-#${i + 1}`,
        regex: new RegExp(lines[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
      });
    }
  }
  return extra;
}

function verifySvgWellFormed(relPath, content) {
  const errors = [];
  if (!content.trim()) errors.push("empty SVG file");
  if (!content.trimStart().startsWith("<svg ") || !content.trimEnd().endsWith("</svg>")) {
    errors.push("missing root <svg>...</svg> envelope");
  }
  const noDataUri = content.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g, "data:image/REDACTED");
  if (/\bNaN\b|\bundefined\b/.test(noDataUri)) {
    errors.push("contains NaN or undefined");
  }
  // Strip comments and style blocks, then verify tag balance
  const stripped = content
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "");
  const stack = [];
  const tagRe = /<(\/?)([A-Za-z][A-Za-z0-9:_-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = tagRe.exec(stripped)) !== null) {
    const [, closing, tagName, attrs, selfClosing] = m;
    if (closing !== "/" && attrs) {
      const seenAttrs = new Set();
      const attrRe = /([A-Za-z_:][A-Za-z0-9:._-]*)\s*=/g;
      let am;
      while ((am = attrRe.exec(attrs)) !== null) {
        if (seenAttrs.has(am[1])) {
          errors.push(`duplicate attribute "${am[1]}" on <${tagName}>`);
          break;
        }
        seenAttrs.add(am[1]);
      }
    }
    if (selfClosing === "/") continue;
    if (closing === "/") {
      const top = stack.pop();
      if (top !== tagName) {
        errors.push(`mismatched closing tag </${tagName}> (expected </${top || "NONE"}>)`);
        break;
      }
    } else {
      stack.push(tagName);
    }
  }
  if (stack.length > 0) {
    errors.push(`unclosed XML tag(s): ${stack.join(", ")}`);
  }
  return errors.map((msg) => ({ file: relPath, rule: "svg-integrity", snippet: msg }));
}

export function runSanitize() {
  const targets = [
    path.join(ROOT, "data", "config.json"),
    path.join(ROOT, "data", "stats.json"),
    path.join(ROOT, "data", "glyphs.json"),
    path.join(ROOT, "README.md")
  ];

  const assetsDir = path.join(ROOT, "assets");
  if (fs.existsSync(assetsDir)) {
    const svgs = fs.readdirSync(assetsDir)
      .filter((f) => f.endsWith(".svg"))
      .sort()
      .map((f) => path.join(assetsDir, f));
    targets.push(...svgs);
  }

  const allRules = [...RULES, ...loadExtraRules()];
  const violations = [];

  for (const fullPath of targets) {
    const rel = path.relative(ROOT, fullPath);
    if (!fs.existsSync(fullPath)) {
      violations.push({ file: rel, rule: "missing-target", snippet: "file does not exist" });
      continue;
    }
    const content = fs.readFileSync(fullPath, "utf8");
    // Skip base64 image payloads when scanning for accidental patterns
    const scannable = content.replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, "data:image/REDACTED");

    for (const rule of allRules) {
      rule.regex.lastIndex = 0;
      const match = rule.regex.exec(scannable);
      if (match) {
        violations.push({
          file: rel,
          rule: rule.name,
          snippet: match[0].slice(0, 80)
        });
      }
    }

    if (fullPath.endsWith(".svg")) {
      violations.push(...verifySvgWellFormed(rel, content));
    }
  }

  if (violations.length > 0) {
    console.error(`[sanitize] FAILED (${violations.length} issue(s)):`);
    for (const v of violations) {
      console.error(`  - [${v.rule}] ${v.file}: ${v.snippet}`);
    }
    return { ok: false, scanned: targets.length, violations };
  }

  console.log(`[sanitize] PASS: ${targets.length} files verified clean and well-formed.`);
  return { ok: true, scanned: targets.length, violations: [] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = runSanitize();
  if (!result.ok) process.exit(1);
}
