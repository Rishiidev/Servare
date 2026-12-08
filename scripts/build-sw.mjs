// Runs after `next build`: lists every file in ./out and writes out/sw.js with that precache list.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative } from "node:path";

const OUT = "out";
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else files.push("/" + relative(OUT, p).split("\\").join("/"));
  }
})(OUT);

const skip = (f) => f === "/sw.js" || f.endsWith(".map") || f === "/404.html";
const urls = files.filter((f) => !skip(f)).map((f) => (f.endsWith("/index.html") ? f.slice(0, -"index.html".length) : f));
const hash = createHash("sha256");
for (const f of files.sort()) if (f !== "/sw.js") hash.update(f).update(readFileSync(join(OUT, f)));
const version = hash.digest("hex").slice(0, 12);
const tpl = readFileSync("public/sw.template.js", "utf8");
writeFileSync(join(OUT, "sw.js"), tpl.replace("__VERSION__", () => version).replace("__PRECACHE__", () => JSON.stringify([...new Set(urls)])));
console.log(`sw.js: ${urls.length} files precached (version ${version})`);

// Guard: fail the build if a placeholder was left behind.
if (/__(PRECACHE|VERSION)__/.test(readFileSync(join(OUT, "sw.js"), "utf8"))) { console.error("sw.js still has unresolved placeholders"); process.exit(1); }
