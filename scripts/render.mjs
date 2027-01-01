import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { escapeXml } from "./lib.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

export function readCover({ file, source, sha256 }) {
  if (!/^[a-z0-9-]+\.png$/.test(file) || !["https://gundam-official.com", "https://mp.weixin.qq.com"].includes(new URL(source).origin)) {
    throw new Error("Invalid picture or source");
  }
  const data = fs.readFileSync(path.join(root, "assets", file));
  if (data.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
      createHash("sha256").update(data).digest("hex") !== sha256) {
    throw new Error("Unexpected cover image");
  }
  return data;
}

export function readme(cfg, pinSha = null) {
  if (!/^[a-z0-9-]+$/i.test(cfg.user)) throw new Error("Invalid account");
  if (pinSha !== null && !/^[a-f0-9]{40}$/.test(pinSha)) throw new Error("Invalid asset commit");
  const base = pinSha ? `https://raw.githubusercontent.com/${cfg.user}/${cfg.user}/${pinSha}` : ".";
  const links = cfg.highlights.map(({ repo, name }) => {
    if (!/^[a-z0-9-]+$/.test(repo)) throw new Error("Invalid repository name");
    return `<a href="https://github.com/${cfg.user}/${repo}">${escapeXml(name)}</a>`;
  });
  const image = cfg.artwork;
  const intro = escapeXml(cfg.tagline.en).replace(/ and .+$/, part => " " + part.trim().replaceAll(" ", "&nbsp;"));
  return `<img src="${base}/assets/${image.file}" alt="${escapeXml(image.alt)}" width="100%">

<p>
  <strong>${escapeXml(cfg.displayName)}</strong> &nbsp; ${escapeXml(cfg.epigraph.lines.join("，"))}。<br>
  ${intro}
</p>

<p>${links.join("&nbsp;&nbsp;·&nbsp;&nbsp;")}</p>
`;
}

export function renderAll({ pinSha = null } = {}) {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "data/config.json"), "utf8"));
  readCover(cfg.artwork);
  fs.writeFileSync(path.join(root, "README.md"), readme(cfg, pinSha));
  console.log(`[render] README.md with ${cfg.artwork.file}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf("--pin");
  renderAll({ pinSha: index < 0 ? null : process.argv[index + 1] || "" });
}
