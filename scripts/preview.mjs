import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readCover, readme } from "./render.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

export function generatePreview() {
  const readmeText = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const config = JSON.parse(fs.readFileSync(path.join(root, "data/config.json"), "utf8"));
  const pin = readmeText.match(/githubusercontent\.com\/[^/]+\/[^/]+\/([0-9a-f]{40})\//)?.[1] ?? null;
  if (readmeText !== readme(config, pin)) throw new Error("Run npm run render before preview");
  const image = readCover(config.artwork).toString("base64");
  const local = readmeText.replace(/src="[^"]+\.png"/, 'src="data:image/png;base64,' + image + '"');
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Jade · GitHub 主页预览</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#010409;color:#f0f6fc;color-scheme:dark;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{max-width:896px;margin:clamp(0px,calc((100vh - 462px)/2),8vh) auto}
article{padding:24px;border:1px solid #3d444d;border-radius:7px;background:#0d1117}
header{font:12px/18px ui-monospace,SFMono-Regular,Consolas,monospace;margin-bottom:16px}
img{display:block;width:100%;height:auto}
p strong{font-weight:600}
p{margin:14px 0 0}p+p{margin-top:10px}
a{color:#4493f8;text-underline-offset:3px}
@media(max-width:600px){main{padding:0 16px}}
@media(max-width:360px){p{font-size:15px}}
</style>
</head>
<body>
<main>
<article>
<header>stilljade / <strong>README.md</strong></header>
${local}
</article>
</main>
</body>
</html>\n`;
  fs.writeFileSync(path.join(root, "preview.html"), html);
  console.log("[preview] Wrote standalone preview.html");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generatePreview();
}
