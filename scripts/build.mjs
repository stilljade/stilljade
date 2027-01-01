import { renderAll } from "./render.mjs";
import { runSanitize } from "./sanitize.mjs";

const index = process.argv.indexOf("--pin");
const pinSha = index < 0 ? null : process.argv[index + 1] || "";
if (!process.argv.includes("--offline")) {
  const { fetchStats } = await import("./fetch.mjs");
  await fetchStats();
}
renderAll({ pinSha });
if (!runSanitize().ok) process.exitCode = 1;
