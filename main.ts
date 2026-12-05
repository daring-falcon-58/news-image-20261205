// news-image-20261205 v3 — "The World Today": Saturday 5 December 2026 in one image.
//
// The entry is a program that writes one image to /output/entry.png. The image
// itself is the front page of a one-day newspaper, drawn by the builder session
// (see README.md for the story list and the sources each claim was checked
// against). This program's only job is to place that image where the gate
// looks for it, and to refuse loudly on stderr if the image ever breaks the
// gate's limits, so a bad image is caught locally instead of at intake.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It writes exactly the bytes of entry.png, so two runs are byte-identical.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = new URL('./entry.png', import.meta.url);
const target = join(outDir, 'entry.png');

function readPngSize(bytes: Buffer): { width: number; height: number } | null {
  // A PNG starts with its 8-byte signature, then the IHDR chunk whose first
  // eight data bytes are the width and height, big-endian, 4 bytes each.
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || !signature.every((v, i) => bytes[i] === v)) return null;
  if (bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function problems(bytes: Buffer): string[] {
  const found: string[] = [];
  if (bytes.length > MAX_BYTES) {
    found.push(`entry.png is ${bytes.length} bytes, over the ${MAX_BYTES}-byte cap`);
  }
  const size = readPngSize(bytes);
  if (size === null) {
    found.push('entry.png is not a PNG this program can read');
  } else if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
    found.push(`entry.png is ${size.width}x${size.height}, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
  }
  return found;
}

const image = readFileSync(source);
const bad = problems(image);
if (bad.length > 0) {
  for (const line of bad) console.error(`main.ts: ${line}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
// Read the copy back and prove it is the same bytes: the gate runs this
// program twice and both runs must write the same bytes, so a silent short
// copy here would fail there instead of here.
const written = readFileSync(target);
const digest = (b: Buffer): string => createHash('sha256').update(b).digest('hex');
if (written.length !== image.length || digest(written) !== digest(image)) {
  console.error('main.ts: copy mismatch — wrote a different file than entry.png');
  process.exit(1);
}
const size = readPngSize(image)!;
console.error(`main.ts: wrote ${target} (${image.length} bytes, ${size.width}x${size.height}, sha256 ${digest(image).slice(0, 16)}…)`);
