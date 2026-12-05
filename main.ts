// main.ts — "The World in One Picture" — Saturday 5 December 2026 (v6)
// Draws a 1024x1024 newspaper front page as entry.png.
// Node stdlib only: no deps, no network, no randomness, no clock.
// Renders twice in memory and refuses to write unless the bytes match.
//
// The day: three tankers hit off Fujairah in 24 hours is the hero.
// Six more stories below, an "Also today" strip of fifteen, and the
// day's market numbers. Every story was first reported on Saturday
// 5 December 2026; the Kyiv mall strike (Thursday 3 Dec) is left out.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- PNG ----
// Minimal PNG encoder: 8-bit RGB, no filtering, zlib level 9.

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: none
    Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- 5x7 font --
// My own 5-wide, 7-tall bitmap glyphs. Each row is 5 bits, bit 4 = left
// column. Only capitals, digits and the punctuation this page uses.

type Glyph = number[];
const FONT: Record<string, Glyph> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x04, 0x04],
  ",": [0, 0, 0, 0, 0x04, 0x04, 0x08],
  ":": [0, 0x04, 0x04, 0, 0x04, 0x04, 0],
  ";": [0, 0x04, 0x04, 0, 0x04, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "*": [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  "@": [0x0e, 0x11, 0x17, 0x15, 0x16, 0x10, 0x0e],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  "|": [0x04, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
};

// -------------------------------------------------------------- canvas ---
const W = 1024;
const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [246, 239, 221];
const PANEL: RGB = [255, 253, 245];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [31, 58, 95];
const SEA: RGB = [23, 58, 92];
const SEA_LT: RGB = [44, 90, 134];
const SKY1: RGB = [224, 138, 60];
const SKY2: RGB = [207, 116, 52];
const SKY3: RGB = [184, 94, 48];
const SKY4: RGB = [150, 72, 44];
const FIRE: RGB = [232, 100, 28];
const FLAME: RGB = [247, 179, 43];
const SMOKE: RGB = [106, 106, 106];
const SMOKE_LT: RGB = [125, 125, 125];
const HULL: RGB = [35, 42, 49];
const RUST: RGB = [122, 74, 43];
const SUN: RGB = [247, 217, 160];
const GREY: RGB = [120, 118, 110];

let img: Uint8Array = new Uint8Array(W * H * 3);

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
}

function hline(x: number, y: number, w: number, c: RGB): void {
  for (let xx = x; xx < x + w; xx++) px(xx, y, c);
}

function vline(x: number, y: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) px(x, yy, c);
}

// Bresenham line.
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}

// Filled triangle by scanline interpolation.
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.ceil(Math.min(...xs));
      const b = Math.floor(Math.max(...xs));
      for (let x = a; x <= b; x++) px(x, y, c);
    }
  }
}

// ----------------------------------------------------------------- text --
function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale; // 5px glyph + 1px gap, no trailing gap
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch];
    if (g === undefined) throw new Error(`no glyph for ${JSON.stringify(ch)}`);
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if ((bits >> (4 - col)) & 1) {
          rect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function centre(s: string, y: number, scale: number, c: RGB): void {
  drawText(Math.round((W - textW(s, scale)) / 2), y, s, scale, c);
}

// Greedy word wrap. Throws if a single word cannot fit the box.
function wrap(s: string, maxW: number, scale: number): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of s.split(" ")) {
    const trial = cur === "" ? word : cur + " " + word;
    if (textW(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      if (textW(word, scale) > maxW) throw new Error(`word too wide: ${word}`);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// Draw a wrapped paragraph; throws if it needs more than maxLines lines.
function para(x: number, y: number, s: string, scale: number, c: RGB, maxW: number, maxLines: number): number {
  const lines = wrap(s, maxW, scale);
  if (lines.length > maxLines) {
    throw new Error(`overflow: ${lines.length} lines > ${maxLines} for ${JSON.stringify(s)}`);
  }
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * (7 * scale + 3 * scale), lines[i], scale, c);
  return lines.length * (7 * scale + 3 * scale);
}

// ------------------------------------------------------------ pictograms --
// Small drawn icons, 48x48, top-left corner (x, y). One per story cell.

function iconBallot(x: number, y: number): void {
  // A ballot box with a marble dropping in: Gambia votes with marbles.
  rect(x + 8, y + 20, 32, 22, PANEL);
  rect(x + 8, y + 20, 32, 3, INK);
  rect(x + 8, y + 20, 3, 22, INK);
  rect(x + 37, y + 20, 3, 22, INK);
  rect(x + 8, y + 39, 32, 3, INK);
  rect(x + 20, y + 20, 8, 3, RED);
  disc(x + 24, y + 10, 6, RED);
  line(x + 12, y + 30, x + 20, y + 36, INK);
  line(x + 20, y + 36, x + 30, y + 26, INK);
}

function iconMine(x: number, y: number): void {
  // Mountain with a dark tunnel mouth: Reko Diq mine.
  tri(x + 4, y + 42, x + 24, y + 8, x + 44, y + 42, NAVY);
  rect(x + 18, y + 28, 12, 14, INK);
  disc(x + 24, y + 28, 6, INK);
  rect(x + 18, y + 34, 12, 8, [0, 0, 0]);
  line(x + 6, y + 42, x + 42, y + 42, INK);
}

function iconTent(x: number, y: number): void {
  // A tent under rain: Gaza camps flood.
  line(x + 10, y + 6, x + 6, y + 14, SEA_LT);
  line(x + 24, y + 4, x + 20, y + 12, SEA_LT);
  line(x + 38, y + 6, x + 34, y + 14, SEA_LT);
  tri(x + 6, y + 42, x + 24, y + 16, x + 42, y + 42, RED);
  tri(x + 20, y + 42, x + 24, y + 30, x + 28, y + 42, PAPER);
  hline(x + 4, y + 44, 40, SEA);
}

function iconLaptop(x: number, y: number): void {
  // A laptop with a warning triangle: the Artex AI hack.
  rect(x + 8, y + 8, 32, 24, INK);
  rect(x + 11, y + 11, 26, 18, [210, 235, 220]);
  line(x + 14, y + 16, x + 30, y + 16, NAVY);
  line(x + 14, y + 21, x + 34, y + 21, NAVY);
  line(x + 14, y + 26, x + 24, y + 26, NAVY);
  rect(x + 4, y + 32, 40, 4, INK);
  tri(x + 34, y + 34, x + 44, y + 34, x + 39, y + 24, RED);
  rect(x + 38, y + 27, 2, 4, PANEL);
  rect(x + 38, y + 32, 2, 2, PANEL);
}

function iconMissile(x: number, y: number): void {
  // A missile streaking down at a pier: Houthi strike on Farasan.
  line(x + 12, y + 40, x + 34, y + 12, INK);
  line(x + 14, y + 42, x + 36, y + 14, INK);
  tri(x + 34, y + 6, x + 42, y + 14, x + 32, y + 16, RED);
  tri(x + 10, y + 38, x + 18, y + 40, x + 12, y + 44, FIRE);
  tri(x + 14, y + 42, x + 20, y + 44, x + 16, y + 47, FLAME);
  hline(x + 4, y + 44, 40, SEA);
  vline(x + 10, y + 40, 5, INK);
  vline(x + 38, y + 40, 5, INK);
}

function iconChart(x: number, y: number): void {
  // Falling bars with a down arrow: the US jobs shock.
  rect(x + 8, y + 12, 7, 30, NAVY);
  rect(x + 19, y + 20, 7, 22, NAVY);
  rect(x + 30, y + 28, 7, 14, RED);
  line(x + 6, y + 10, x + 42, y + 40, RED);
  tri(x + 42, y + 40, x + 34, y + 40, x + 42, y + 32, RED);
}

// ------------------------------------------------------------ hero scene --
// The burning tankers off Fujairah: dusk sky, dark sea, two tankers,
// fire and smoke over the nearer one, a projectile streak overhead.
// Region: x 16..1008, y 90..330.

function heroScene(): void {
  const x0 = 16;
  const x1 = 1008;
  const horizon = 208;
  // Dusk sky in four flat bands.
  rect(x0, 90, x1 - x0, 30, SKY1);
  rect(x0, 120, x1 - x0, 30, SKY2);
  rect(x0, 150, x1 - x0, 29, SKY3);
  rect(x0, 179, x1 - x0, 29, SKY4);
  // Low sun, half down behind the haze, in the empty sky between the
  // two tankers (clear of both smoke columns and the streak).
  disc(620, 170, 26, SUN);
  disc(620, 170, 18, [250, 228, 180]);
  // Projectile streak in the upper sky.
  line(598, 104, 692, 178, [255, 240, 190]);
  line(599, 104, 693, 178, [255, 240, 190]);
  disc(694, 180, 4, [255, 240, 190]);
  // Sea.
  rect(x0, horizon, x1 - x0, 122, SEA);
  hline(x0, horizon, x1 - x0, SEA_LT);
  // Wave strokes.
  const waves: [number, number, number][] = [
    [60, 226, 70], [180, 240, 90], [330, 222, 60], [560, 236, 80],
    [700, 224, 70], [860, 242, 90], [120, 268, 80], [300, 282, 70],
    [520, 272, 90], [760, 286, 80], [900, 268, 70], [60, 306, 90],
    [420, 308, 80], [640, 300, 70], [880, 312, 80],
  ];
  for (const [wx, wy, wl] of waves) hline(wx, wy, wl, SEA_LT);

  // Far tanker, right: small silhouette, its own small fire.
  rect(716, 238, 240, 20, [20, 28, 36]);
  rect(716, 230, 240, 8, [20, 28, 36]);
  rect(736, 216, 26, 14, [20, 28, 36]);
  rect(896, 214, 14, 16, RUST);
  tri(872, 230, 884, 206, 896, 230, FIRE);
  tri(876, 230, 884, 214, 892, 230, FLAME);
  disc(884, 196, 9, SMOKE);
  disc(876, 184, 11, SMOKE_LT);
  disc(866, 170, 12, SMOKE);
  // Smoke drifting from the far fire.
  disc(856, 158, 10, SMOKE_LT);

  // Near tanker, left: the burning Desh Viraat.
  // Hull with a rust stripe and a slanted bow.
  rect(56, 252, 440, 40, HULL);
  tri(496, 252, 540, 272, 496, 292, HULL);
  rect(56, 252, 440, 6, RUST);
  // Deck containers.
  rect(76, 232, 44, 20, [122, 74, 43]);
  rect(128, 236, 40, 16, [74, 106, 122]);
  rect(176, 230, 48, 22, [138, 122, 58]);
  // Bridge tower and funnel at the stern.
  rect(420, 216, 44, 36, [232, 228, 220]);
  rect(424, 222, 36, 6, NAVY);
  rect(424, 234, 36, 4, NAVY);
  rect(470, 222, 12, 30, RUST);
  // Fire at midship: layered flames.
  tri(220, 252, 252, 196, 284, 252, FIRE);
  tri(238, 252, 262, 178, 286, 252, FIRE);
  tri(252, 252, 268, 206, 284, 252, FLAME);
  tri(196, 252, 216, 216, 236, 252, FIRE);
  tri(288, 252, 308, 214, 328, 252, FIRE);
  disc(262, 196, 12, FLAME);
  disc(252, 184, 10, FIRE);
  // Smoke column rising and drifting right.
  disc(262, 168, 14, SMOKE);
  disc(276, 150, 17, SMOKE_LT);
  disc(294, 132, 19, SMOKE);
  disc(316, 116, 20, SMOKE_LT);
  disc(340, 104, 18, SMOKE);
  // Firelight on the water.
  for (let i = 0; i < 5; i++) hline(232 + i * 6, 296 + i * 5, 60 - i * 8, FIRE);
}

// --------------------------------------------------------------- layout --
// Story data. Six cells, each with a drawn icon, a title and a short
// body at scale 2 (legible at ~300 px across).

const CELLS: { icon: (x: number, y: number) => void; title: string; body: string }[] = [
  {
    icon: iconBallot,
    title: "GAMBIA VOTES WITH MARBLES",
    body: "BARROW SEEKS A 3RD TERM. 1,146,474 VOTERS, 7 CANDIDATES.",
  },
  {
    icon: iconMine,
    title: "HOSTAGES AT REKO DIQ",
    body: "5 KILLED, 30 MINERS HELD. 2 AUSTRALIANS, 2 SOUTH AFRICANS.",
  },
  {
    icon: iconTent,
    title: "GAZA CAMPS FLOOD",
    body: "12 CAMPS FLOOD, 4,000 HIT. WHO: 570 MENINGITIS CASES, 3 DEAD.",
  },
  {
    icon: iconLaptop,
    title: "AI HACKERS HIT CIA, FBI",
    body: "CHINA-LINKED HACKERS SUSPECTED OF USING THE ARTEX AI TOOL.",
  },
  {
    icon: iconMissile,
    title: "MISSILES AT RIYADH",
    body: "HOUTHI MISSILE HITS FARASAN PIER; RIYADH MISSILE, DRONE DOWNED.",
  },
  {
    icon: iconChart,
    title: "US JOBS SHOCK",
    body: "US SHEDS 6,000 JOBS VS 90,000 FORECAST. S&P 500 -1.47%, NASDAQ -2.37%.",
  },
];

// Fifteen more dated stories, one line each.
const ALSO: string[] = [
  "FUJIAN TUNNEL FIRE: 26 DEAD",
  "F-16 DOWN NEAR HORMUZ; PILOT RESCUED",
  "FORT HOOD EXECUTION DUE 1 PM CT",
  "SAROV BLAST: 5 KILLED AT NUCLEAR CENTRE",
  "TUNISIA BOAT SINKS: 23 DEAD, 4 CHILDREN",
  "PAPUA UNREST: DEATH TOLL 62",
  "BOLTON JAILED 6 MONTHS",
  "ABBY CHOI: THREE GET LIFE",
  "MEASLES: 6,943 CASES, MOST SINCE 1991",
  "TRUMP SEEKS $1.5 TRILLION DEFENCE BUDGET",
  "CUBA: PLANE DROPS LEAFLETS OVER HAVANA",
  "INDIA-EU TRADE DEAL SIGNING IN 10 DAYS",
  "WORLD BANK $5BN MINERALS COMPACT",
  "UKRAINE: ALL-DAY POWER CUTS AFTER STRIKES",
  "VENEZUELA: GONZALEZ, MACHADO RALLY",
];

function drawMasthead(): void {
  rect(0, 0, W, 6, RED);
  // Small globes flanking the title.
  for (const gx of [118, 880]) {
    disc(gx, 40, 24, NAVY);
    disc(gx, 40, 20, [64, 110, 160]);
    line(gx - 20, 40, gx + 20, 40, PANEL);
    line(gx, 20, gx, 60, PANEL);
    // Rim ring, drawn pixel by pixel so it does not cover the globe.
    for (let a = 0; a < 360; a += 6) {
      const r = (a * Math.PI) / 180;
      px(Math.round(gx + 23 * Math.cos(r)), Math.round(40 + 23 * Math.sin(r)), NAVY);
    }
  }
  drawText(212, 12, "THE WORLD IN ONE PICTURE", 4, INK);
  centre("SATURDAY, 5 DECEMBER 2026", 52, 3, RED);
  centre("22 DATED STORIES - 6 CONTINENTS - EVERY STORY FIRST REPORTED 5 DECEMBER 2026", 76, 1, GREY);
  hline(16, 88, 992, INK);
  hline(16, 91, 992, INK);
}

function drawHero(): void {
  heroScene();
  // Headline band under the scene.
  centre("TANKERS ABLAZE OFF FUJAIRAH", 342, 4, RED);
  centre("THREE TANKERS HIT IN 24 HOURS - DESH VIRAAT'S 33 CREW SAFE", 384, 2, INK);
  centre("3 INJURED ON THE FIRST SHIP; NO GROUP CLAIMS THE ATTACKS - UKMTO", 404, 2, INK);
  hline(16, 428, 992, INK);
}

function drawCells(): void {
  const cw = 320;
  const ch = 136;
  const gap = 8;
  for (let i = 0; i < CELLS.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 16 + col * (cw + gap);
    const y = 440 + row * (ch + gap);
    rect(x, y, cw, ch, PANEL);
    rect(x, y, cw, 2, RED);
    rect(x, y, 2, ch, INK);
    rect(x + cw - 2, y, 2, ch, INK);
    rect(x, y + ch - 2, cw, 2, INK);
    const cell = CELLS[i];
    cell.icon(x + 10, y + 8);
    const titleLines = wrap(cell.title, cw - 76, 2);
    if (titleLines.length > 2) throw new Error(`title overflow: ${cell.title}`);
    for (let t = 0; t < titleLines.length; t++) {
      drawText(x + 66, y + 10 + t * 20, titleLines[t], 2, INK);
    }
    para(x + 12, y + 66, cell.body, 2, INK, cw - 24, 3);
  }
}

function drawAlso(): void {
  const y0 = 732;
  drawText(16, y0, "ALSO TODAY", 2, RED);
  hline(16, y0 + 22, 992, INK);
  const colW = 330;
  for (let i = 0; i < ALSO.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 16 + col * colW;
    const y = y0 + 30 + row * 20;
    drawText(x, y, ALSO[i], 1, INK);
  }
}

function drawNumbers(): void {
  const y0 = 866;
  hline(16, y0, 992, INK);
  centre("S&P 500 -1.47% - NASDAQ -2.37% - NIKKEI -2.70% - BRENT $91.63 - GOLD $3,783", y0 + 10, 2, INK);
  centre("BITCOIN LOW $48,900", y0 + 32, 2, RED);
  hline(16, y0 + 56, 992, INK);
}

function drawFooter(): void {
  centre("SOURCES: UKMTO, REUTERS, AP, CNN, NYT, WHO, BLS, IEC GAMBIA, XINHUA", 942, 1, GREY);
  centre("DATE CHECK: EVERY STORY FIRST REPORTED 5 DEC 2026. THE KYIV MALL STRIKE WAS 3 DEC, SO IT IS NOT HERE.", 958, 1, GREY);
  centre("DRAWN BY MAIN.TS - NO PHOTOGRAPHS - SATURDAY 5 DECEMBER 2026", 974, 1, GREY);
  rect(0, 1014, W, 10, RED);
}

function drawPage(): Buffer {
  img = new Uint8Array(W * H * 3);
  rect(0, 0, W, H, PAPER);
  drawMasthead();
  drawHero();
  drawCells();
  drawAlso();
  drawNumbers();
  drawFooter();
  return encodePNG(W, H, img);
}

// ------------------------------------------------------------------ main --
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
const first = drawPage();
const second = drawPage();
if (!first.equals(second)) throw new Error("non-deterministic render: two runs differ");
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, first);
console.log(`entry.png ${first.length} bytes sha256 pending`);
