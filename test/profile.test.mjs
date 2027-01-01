import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { readme, readCover } from "../scripts/render.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (dir, file) => readFileSync(join(dir, file), "utf8");
const cfg = JSON.parse(read(root, "data/config.json"));
const sha = "ac140d439e01162820cf56a23cad5fd9f224231c";

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "stilljade-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const dir of ["data", "scripts", "assets"]) {
    cpSync(join(root, dir), join(cwd, dir), { recursive: true });
  }
  return {
    cwd,
    run: (script, ...args) => execFileSync(process.execPath, ["scripts/" + script + ".mjs", ...args], {
      cwd, encoding: "utf8", stdio: "pipe"
    })
  };
}

test("README links three projects, all text is native", () => {
  const text = read(root, "README.md");
  assert.equal(text.replaceAll(/https:\/\/raw\.githubusercontent\.com\/stilljade\/stilljade\/[0-9a-f]{40}\//g, "./"), readme(cfg));
  assert.match(text, /GN-001 Gundam Exia/);
  assert.match(text, /如切如磋，如琢如磨。/);
  assert.match(text.replaceAll("&nbsp;", " "), /I build tools to review code and coordinate AI agents\./);
  assert.doesNotMatch(text, /丙午仲冬|西湖|Hangzhou|\.svg|<script|<details/);
  assert.deepEqual([...text.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [
    "https://github.com/stilljade/cowork-compendium",
    "https://github.com/stilljade/kwcr",
    "https://github.com/stilljade/bug-verdict"
  ]);
});

test("only the selected space banner is rendered", () => {
  const text = readme(cfg);
  assert.deepEqual([...text.matchAll(/<img src="([^"]+)"/g)].map(m => m[1]), ["./assets/exia-gn.png"]);
  assert.doesNotMatch(text, /<picture|<source|srcset|prefers-color-scheme/);
  const bytes = readCover(cfg.artwork);
  assert.equal(bytes.toString("ascii", 12, 16), "IHDR");
  assert.equal(bytes.readUInt32BE(16), 2172);
  assert.equal(bytes.readUInt32BE(20), 724);
  assert.equal(bytes.subarray(-8, -4).toString("ascii"), "IEND");
});

test("offline builds and pinned builds show the same banner in the standalone preview", t => {
  const { cwd, run } = fixture(t);
  assert.match(run("build", "--offline"), /\[sanitize\] PASS/);
  const local = read(cwd, "README.md");
  assert.equal(local, readme(cfg));
  run("preview");
  const reference = read(cwd, "preview.html");
  run("render", "--pin", sha);
  assert.equal(read(cwd, "README.md"), local.replaceAll("./assets/", `https://raw.githubusercontent.com/stilljade/stilljade/${sha}/assets/`));
  run("preview");
  assert.equal(read(cwd, "preview.html"), reference);
  const image = reference.match(/src="data:image\/png;base64,([^"]+)"/);
  assert.ok(image);
  assert.deepEqual(Buffer.from(image[1], "base64"), readCover(cfg.artwork));
  assert.equal(reference.match(/data:image\/png;base64,/g).length, 1);
  assert.match(reference, /color-scheme:dark/);
  assert.doesNotMatch(reference, /<source|srcset|<button|<nav|<script|prefers-color-scheme|\.svg|src="https?:|src="\.\//);
});

test("a missing or altered file and incomplete pin cannot replace the README", t => {
  const { cwd, run } = fixture(t);
  run("render");
  const original = read(cwd, "README.md");
  assert.throws(() => run("render", "--pin"), /Invalid asset commit/);
  assert.throws(() => run("build", "--offline", "--pin", sha.slice(0, 8)), /Invalid asset commit/);
  const path = join(cwd, "assets", cfg.artwork.file);
  writeFileSync(path, readCover(cfg.artwork).subarray(0, 100));
  assert.throws(() => run("render"), /Unexpected cover image/);
  rmSync(path);
  assert.throws(() => run("render"), /ENOENT/);
  assert.equal(read(cwd, "README.md"), original);
});

test("artwork and project paths cannot escape their directories", () => {
  assert.throws(() => readCover({...cfg.artwork, file:"../exia-gn.png"}), /Invalid picture/);
  assert.throws(() => readCover({...cfg.artwork, source:"https://example.org"}), /Invalid picture/);
  assert.throws(() => readme({...cfg, highlights:[{repo:"../example"}]}), /Invalid repository/);
});
