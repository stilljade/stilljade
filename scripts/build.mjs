import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGlyphs } from "./glyphs.mjs";
import { fetchStats } from "./fetch.mjs";
import { renderAll } from "./render.mjs";
import { runSanitize } from "./sanitize.mjs";

async function main() {
  const pinIdx = process.argv.indexOf("--pin");
  const pinSha = pinIdx >= 0 ? process.argv[pinIdx + 1] : null;
  const forceGlyphs = process.argv.includes("--force-glyphs");

  console.log("=== stilljade-profile build ===");
  await buildGlyphs({ force: forceGlyphs });
  await fetchStats();
  // Re-verify glyphs in case fetched metadata introduced new characters (no-op if covered)
  await buildGlyphs({ force: false });
  renderAll({ pinSha });
  const res = runSanitize();
  if (!res.ok) {
    process.exit(1);
  }
  console.log("=== build complete ===");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`[build] Fatal: ${err.message}`);
    process.exit(1);
  });
}
