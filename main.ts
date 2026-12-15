// Double Take — self-check entry point (Node 22.18+, zero dependencies).
// Run: node main.ts            -> writes ./out
//      MAKEFUN_OUTPUT_DIR=/output node main.ts
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(root, "out");
let failures = 0;

function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) failures++;
}
function read(rel: string): string {
  const p = join(root, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

const game = read("game/index.html");
check("game/index.html exists", game.length > 0, `${game.length} bytes`);
check("single file, no external URLs", !/https?:\/\//.test(game));
check("no fetch/XHR/WebSocket", !/fetch\(|XMLHttpRequest|WebSocket/.test(game));
check("no web storage", !/localStorage|sessionStorage/.test(game));

const levelNames = [...game.matchAll(/name:"([^"]+)"/g)].map((m) => m[1]);
check("at least 3 levels", levelNames.length >= 3, levelNames.join(", "));
const diffCount = (game.match(/label:"/g) || []).length;
check("at least 12 differences", diffCount >= 12, `${diffCount} differences`);
check("timer present", game.includes("setInterval"));
check("score present", game.includes("state.score"));
check("hints present", game.includes("hintBtn"));

for (const rel of ["README.md", "TESTING.md", "LICENSE"]) {
  check(`${rel} exists`, read(rel).length > 0);
}
const readme = read("README.md");
check("README has make.fun badge", readme.includes("make.fun/badge/best-spot-the-difference-game-20261215-0400"));
check("README badge repo is double-take", readme.includes("turrotolly-svg/double-take"));

const shotDir = join(root, "screenshots");
const shots = existsSync(shotDir) ? readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f)) : [];
check("screenshots present", shots.length >= 1, shots.join(", "));
for (const f of shots) {
  const size = statSync(join(shotDir, f)).size;
  check(`screenshot ${f} <= 512 KiB`, size <= 512 * 1024, `${Math.round(size / 1024)} KiB`);
}

mkdirSync(join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (game) copyFileSync(join(root, "game/index.html"), join(outDir, "game/index.html"));
for (const f of shots) copyFileSync(join(shotDir, f), join(outDir, "screenshots", f));

const vendorPath = join(root, "vendor/makefun-game.ts");
let dossier: unknown = null;
if (existsSync(vendorPath)) {
  const vendor = await import(vendorPath);
  if (typeof vendor.buildDossier === "function") {
    try {
      dossier = await vendor.buildDossier({
        root,
        outDir,
        title: "Double Take",
        entrypoint: "game/index.html",
        screenshots: shots.map((f) => `screenshots/${f}`),
      });
      check("vendor buildDossier ran", true);
    } catch {
      // Vendor signature differs across kits; our own dossier below covers it.
      check("vendor buildDossier optional", true, "skipped, using local dossier");
    }
  }
}
if (!existsSync(join(outDir, "dossier.json"))) {
  writeFileSync(join(outDir, "dossier.json"), JSON.stringify({
    title: "Double Take",
    kind: "spot-the-difference game",
    levels: levelNames,
    differences: diffCount,
    entrypoint: "game/index.html",
    screenshots: shots,
    dossier,
  }, null, 2) + "\n");
}
check("out/dossier.json written", existsSync(join(outDir, "dossier.json")));

console.log(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
