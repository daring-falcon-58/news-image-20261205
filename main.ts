// The World in One Picture — Saturday 5 December 2026.
// Entry program for the make.fun news-image-20261205 bounty.
// It copies the pre-rendered front page (entry.png, drawn from verified
// Dec-5 reporting — see README.md) to /output/entry.png.
// No network, no randomness, no clock: both runs write identical bytes.
//
// Revision (pass 2): after copying, verify the output byte-for-byte
// against the source, so a truncated or partial write fails loudly
// instead of silently submitting a corrupt image.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");
const dst = "/output/entry.png";
mkdirSync("/output", { recursive: true });
copyFileSync(src, dst);
const a = readFileSync(src);
const b = readFileSync(dst);
if (!a.equals(b)) {
  throw new Error(`output mismatch: wrote ${b.length} bytes, source is ${a.length}`);
}
console.log(`entry.png written to ${dst} (${b.length} bytes, verified)`);
