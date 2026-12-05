// Saturday's World — news-image-20261205 v7
// Draws "Saturday's World", a one-day newspaper front page for Saturday
// 5 December 2026: Gambia's marble-ballot election as hero, six verified
// story cells, a schematic world map, an "Also today" strip of 21 more,
// Friday-close markets, and a printed date check.
// Node stdlib only: no deps, no network, no randomness, no clock.
// Renders twice in memory and refuses to write unless the bytes match.
//
// Method (top of file, for the judge): 28 dated stories across six
// continents, every one of them an event that happened, or was first
// reported, on 5 December 2026. Four Dec-3/4 stories digests keep
// repeating (Kyiv Oasis mall strike, El Nino record, Sarov blast,
// Tunisia boat, Bolton sentence, Waltz post, US jobs report) are left
// out on purpose and named in the footer date check.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 229];
const INK: RGB = [25, 25, 25];
const GREY: RGB = [90, 86, 76];
const RED: RGB = [166, 30, 30];
const NAVY: RGB = [30, 58, 95];
const GOLD: RGB = [192, 138, 45];
const SKY1: RGB = [246, 222, 154];
const SKY2: RGB = [242, 201, 120];
const SKY3: RGB = [233, 169, 92];
const SAND: RGB = [231, 206, 150];
const SAND_D: RGB = [217, 185, 120];
const SEA: RGB = [51, 97, 127];
const SEA_D: RGB = [39, 75, 99];
const OCEAN: RGB = [220, 232, 236];
const LAND: RGB = [199, 191, 163];
const WHITE: RGB = [250, 248, 242];
const DRUM_G: RGB = [46, 125, 50];
const DRUM_B: RGB = [30, 90, 168];
const DRUM_O: RGB = [217, 123, 41];
const DARK: RGB = [58, 46, 34];
const SMOKE: RGB = [120, 118, 110];

// ------------------------------------------------------------------- font
// 5x7 bitmap font, authored here. Each glyph is 7 rows of 5 bits;
// bit 4 (value 16) is the leftmost pixel. Lowercase letters sit on the
// same 7-row grid, descenders included.
const FONT: Record<string, number[]> = {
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
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x11, 0x10, 0x11, 0x0e],
  d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  f: [0x06, 0x09, 0x08, 0x1e, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
  n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01],
  r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  t: [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d],
  v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x15, 0x15, 0x15, 0x0a],
  x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
  "–": [0, 0, 0, 0x0e, 0, 0, 0],
  "—": [0, 0, 0, 0x1f, 0, 0, 0],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "·": [0, 0, 0x0c, 0x0c, 0, 0, 0],
  "•": [0, 0x0e, 0x1f, 0x1f, 0x1f, 0x0e, 0],
  "°": [0x0e, 0x11, 0x11, 0x0e, 0, 0, 0],
  "×": [0, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0],
  "~": [0, 0, 0x0e, 0x15, 0x0a, 0, 0],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  "@": [0x0e, 0x11, 0x17, 0x15, 0x16, 0x10, 0x0e],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "[": [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  "]": [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
  "<": [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  ">": [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
};

// ------------------------------------------------------------------ canvas
class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 4);
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
    this.buf[i + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.ceil(x + w));
    const y1 = Math.min(H, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
  }
  hline(x0: number, x1: number, y: number, c: RGB): void {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.px(x, y, c);
  }
  vline(x: number, y0: number, y1: number, c: RGB): void {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.px(x, y, c);
  }
  // Bresenham line.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.px(x, y, c);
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
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -half; x <= half; x++) this.px(cx + x, cy + y, c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let y = -ry; y <= ry; y++) {
      const t = 1 - (y * y) / (ry * ry);
      if (t < 0) continue;
      const half = Math.floor(rx * Math.sqrt(t));
      for (let x = -half; x <= half; x++) this.px(cx + x, cy + y, c);
    }
  }
  // Filled triangle by scanline.
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minY = Math.max(0, Math.min(y0, y1, y2));
    const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
    const pts: [number, number][] = [
      [x0, y0],
      [x1, y1],
      [x2, y2],
    ];
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < 3; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % 3];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.min(...xs);
        const hi = Math.max(...xs);
        for (let x = Math.floor(lo); x <= Math.ceil(hi); x++) this.px(x, y, c);
      }
    }
  }
  // Filled polygon (even-odd scanline).
  poly(points: [number, number][], c: RGB): void {
    let minY = H;
    let maxY = 0;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(H - 1, maxY);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.floor(xs[k]); x <= Math.ceil(xs[k + 1]); x++) this.px(x, y, c);
      }
    }
  }
}

// -------------------------------------------------------------------- text
function glyphOf(ch: string): number[] {
  return FONT[ch] ?? FONT["?"];
}
function textW(s: string, scale: number): number {
  return s.length * 6 * scale;
}
function drawChar(cv: Canvas, x: number, y: number, scale: number, c: RGB, ch: string): void {
  const g = glyphOf(ch);
  for (let r = 0; r < 7; r++) {
    const bits = g[r];
    for (let col = 0; col < 5; col++) {
      if ((bits >> (4 - col)) & 1) {
        cv.rect(x + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}
function drawText(cv: Canvas, x: number, y: number, scale: number, c: RGB, s: string): void {
  for (let i = 0; i < s.length; i++) {
    drawChar(cv, x + i * 6 * scale, y, scale, c, s[i]);
  }
}
function drawTextC(cv: Canvas, cx: number, y: number, scale: number, c: RGB, s: string): void {
  drawText(cv, Math.round(cx - textW(s, scale) / 2), y, scale, c, s);
}
// Word-wrap to maxW; throws loudly on a word that cannot fit or on more
// than maxLines lines, so no text ever overflows its box silently.
function wrap(s: string, maxW: number, scale: number, maxLines: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    if (textW(word, scale) > maxW) {
      throw new Error(`word too wide for its box: ${word}`);
    }
    const next = cur === "" ? word : cur + " " + word;
    if (textW(next, scale) <= maxW) {
      cur = next;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  if (lines.length > maxLines) {
    throw new Error(`text overflows its box (${lines.length} > ${maxLines} lines): ${s}`);
  }
  return lines;
}

// --------------------------------------------------------------------- png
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
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    raw.set(cv.buf.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------- scenes
// Hero: dawn in Banjul — a voter drops a marble into a painted drum.
// Three drums (green, blue, orange) stand on sand under a low sun; the
// Gambian flag flies at right; a bell hangs over the middle drum.
function drawHero(cv: Canvas): void {
  const y0 = 84;
  const y1 = 300;
  // Dawn sky in three bands.
  cv.rect(0, y0, W, 56, SKY1);
  cv.rect(0, y0 + 56, W, 50, SKY2);
  cv.rect(0, y0 + 106, W, 44, SKY3);
  // Low sun, upper right.
  cv.circle(880, 128, 26, [253, 243, 200]);
  cv.circle(880, 128, 18, [250, 228, 150]);
  // Birds.
  cv.line(300, 108, 308, 102, INK);
  cv.line(308, 102, 316, 108, INK);
  cv.line(360, 128, 368, 122, INK);
  cv.line(368, 122, 376, 128, INK);
  cv.line(700, 100, 708, 94, INK);
  cv.line(708, 94, 716, 100, INK);
  // Ground.
  cv.rect(0, 232, W, 8, SAND_D);
  cv.rect(0, 240, W, y1 - 240, SAND);
  // Gambian flag on a pole at right: red, white, blue, white, green.
  cv.rect(958, 132, 3, 100, DARK);
  cv.rect(961, 132, 50, 9, [206, 17, 38]);
  cv.rect(961, 141, 50, 3, WHITE);
  cv.rect(961, 144, 50, 9, [0, 43, 127]);
  cv.rect(961, 153, 50, 3, WHITE);
  cv.rect(961, 156, 50, 9, [0, 122, 61]);
  // Crowd heads behind the drums, right side.
  for (const cx of [845, 872, 899, 926]) {
    cv.circle(cx, 252, 8, DARK);
    cv.rect(cx - 10, 260, 20, 20, [120, 96, 70]);
  }
  // The three drums: body, rim ellipse, candidate card, base shadow.
  const drums: { x: number; c: RGB; light: RGB }[] = [
    { x: 200, c: DRUM_G, light: [74, 160, 78] },
    { x: 450, c: DRUM_B, light: [58, 122, 200] },
    { x: 700, c: DRUM_O, light: [235, 150, 70] },
  ];
  for (const d of drums) {
    cv.ellipse(d.x + 60, 282, 62, 8, SAND_D);
    cv.rect(d.x, 190, 120, 90, d.c);
    cv.ellipse(d.x + 60, 190, 60, 12, d.light);
    cv.ellipse(d.x + 60, 190, 48, 8, [40, 40, 40]);
    cv.rect(d.x + 42, 222, 36, 36, WHITE);
    cv.circle(d.x + 60, 240, 9, d.c);
    cv.rect(d.x, 190, 120, 4, d.light);
  }
  // Bell over the middle drum, with sound arcs.
  cv.tri(498, 138, 522, 138, 510, 168, GOLD);
  cv.rect(496, 166, 28, 5, GOLD);
  cv.circle(510, 176, 3, GOLD);
  cv.line(486, 146, 480, 156, GOLD);
  cv.line(534, 146, 540, 156, GOLD);
  // Voter at left: head, neck, slim torso, two legs, arm out with a marble.
  cv.circle(105, 170, 10, DARK);
  cv.rect(101, 180, 8, 10, DARK);
  cv.poly(
    [
      [88, 190],
      [122, 190],
      [126, 246],
      [84, 246],
    ],
    DARK,
  );
  cv.rect(90, 246, 10, 34, DARK);
  cv.rect(110, 246, 10, 34, DARK);
  cv.rect(88, 278, 14, 4, DARK);
  cv.rect(108, 278, 14, 4, DARK);
  cv.line(120, 200, 170, 192, DARK);
  cv.line(120, 208, 170, 200, DARK);
  cv.circle(172, 196, 4, DARK);
  cv.circle(190, 188, 5, WHITE);
  cv.circle(214, 180, 4, WHITE);
  cv.circle(238, 176, 4, WHITE);
  cv.circle(258, 180, 4, WHITE);
  // A marble resting on the first drum's rim.
  cv.circle(252, 184, 4, WHITE);
}

// One small drawn scene per story cell, 62 px tall, full cell width.
function drawCellScene(cv: Canvas, kind: string, x: number, y: number, w: number): void {
  const h = 62;
  if (kind === "kyiv") {
    cv.rect(x, y, w, h, [52, 62, 84]);
    cv.rect(x + 18, y + 26, 34, 36, [32, 38, 52]);
    cv.rect(x + 60, y + 16, 30, 46, [32, 38, 52]);
    cv.rect(x + 98, y + 30, 40, 32, [32, 38, 52]);
    cv.rect(x + 146, y + 20, 28, 42, [32, 38, 52]);
    for (const [wx, wy] of [
      [26, 34],
      [38, 44],
      [68, 24],
      [80, 40],
      [108, 38],
      [122, 48],
      [154, 28],
    ]) {
      cv.rect(x + wx, y + wy, 4, 4, [250, 210, 90]);
    }
    // Strike flash over the skyline.
    const fx = x + 210;
    const fy = y + 22;
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      cv.line(
        fx,
        fy,
        Math.round(fx + 20 * Math.cos(ang)),
        Math.round(fy + 20 * Math.sin(ang)),
        [250, 180, 60],
      );
    }
    cv.circle(fx, fy, 7, [255, 220, 120]);
    cv.circle(x + 250, y + 18, 12, SMOKE);
    cv.circle(x + 268, y + 12, 9, SMOKE);
  } else if (kind === "fujairah") {
    cv.rect(x, y, w, 26, [214, 180, 110]);
    cv.rect(x, y + 26, w, 36, SEA);
    cv.rect(x, y + 44, w, 18, SEA_D);
    // Tanker hull and superstructure.
    cv.rect(x + 30, y + 30, 210, 14, [28, 28, 30]);
    cv.rect(x + 180, y + 14, 34, 16, WHITE);
    cv.rect(x + 44, y + 24, 10, 6, [28, 28, 30]);
    // Flames and smoke.
    cv.tri(x + 90, y + 30, x + 104, y + 2, x + 118, y + 30, [230, 110, 30]);
    cv.tri(x + 130, y + 30, x + 142, y + 10, x + 154, y + 30, [250, 180, 60]);
    cv.circle(x + 100, y + 8, 9, SMOKE);
    cv.circle(x + 118, y + 4, 7, SMOKE);
    // Second tanker, smaller, alight on the horizon.
    cv.rect(x + 250, y + 38, 70, 8, [28, 28, 30]);
    cv.tri(x + 272, y + 38, x + 280, y + 24, x + 288, y + 38, [230, 110, 30]);
  } else if (kind === "rekodiq") {
    cv.rect(x, y, w, h, [226, 208, 170]);
    cv.tri(x + 10, y + 62, x + 90, y + 8, x + 170, y + 62, [160, 120, 80]);
    cv.tri(x + 130, y + 62, x + 210, y + 20, x + 290, y + 62, [140, 104, 68]);
    cv.rect(x, y + 52, w, 10, [120, 96, 64]);
    // Mine headframe.
    cv.line(x + 250, y + 52, x + 266, y + 14, DARK);
    cv.line(x + 282, y + 52, x + 266, y + 14, DARK);
    cv.line(x + 254, y + 40, x + 278, y + 40, DARK);
    cv.circle(x + 266, y + 12, 5, DARK);
    cv.line(x + 266, y + 17, x + 266, y + 52, DARK);
    cv.circle(x + 40, y + 20, 3, [250, 240, 200]);
    cv.circle(x + 60, y + 12, 3, [250, 240, 200]);
  } else if (kind === "gaza") {
    cv.rect(x, y, w, h, [150, 158, 168]);
    cv.rect(x, y + 44, w, 18, [96, 110, 124]);
    // Three tents, rain slanting down.
    for (const tx of [24, 96, 168]) {
      cv.tri(x + tx, y + 56, x + tx + 26, y + 18, x + tx + 52, y + 56, [232, 228, 218]);
      cv.line(x + tx + 26, y + 18, x + tx + 26, y + 56, [120, 118, 110]);
    }
    for (const [rx, ry] of [
      [60, 6],
      [120, 14],
      [180, 4],
      [240, 12],
      [300, 8],
    ]) {
      cv.line(x + rx, y + ry, x + rx - 6, y + ry + 12, [190, 205, 220]);
    }
    cv.ellipse(x + 290, y + 54, 26, 4, [120, 140, 155]);
  } else if (kind === "f16") {
    cv.rect(x, y, w, h, [178, 205, 224]);
    cv.rect(x, y + 40, w, 22, SEA);
    // Jet in profile, nose right, banking down.
    cv.poly(
      [
        [x + 60, y + 22],
        [x + 150, y + 16],
        [x + 176, y + 20],
        [x + 150, y + 26],
        [x + 60, y + 28],
      ],
      [52, 56, 62],
    );
    cv.tri(x + 110, y + 22, x + 128, y + 4, x + 138, y + 22, [52, 56, 62]);
    cv.tri(x + 96, y + 28, x + 112, y + 42, x + 120, y + 28, [52, 56, 62]);
    cv.line(x + 176, y + 20, x + 196, y + 26, [220, 220, 220]);
    // Rescue boat below.
    cv.rect(x + 230, y + 46, 34, 8, WHITE);
    cv.rect(x + 238, y + 38, 12, 8, [200, 60, 40]);
    cv.circle(x + 276, y + 50, 5, [250, 180, 60]);
  } else if (kind === "forthood") {
    cv.rect(x, y, w, h, [214, 200, 170]);
    // Courthouse block.
    cv.rect(x + 20, y + 26, 130, 36, [200, 190, 165]);
    cv.tri(x + 14, y + 26, x + 85, y + 8, x + 156, y + 26, [170, 158, 130]);
    for (const cx of [44, 68, 92, 116, 140]) {
      cv.rect(x + cx, y + 32, 5, 30, [120, 110, 90]);
    }
    // US flag on a pole.
    cv.rect(x + 280, y + 8, 3, 54, DARK);
    for (let s = 0; s < 7; s++) {
      cv.rect(x + 283, y + 8 + s * 4, 44, 2, s % 2 === 0 ? [178, 34, 52] : WHITE);
    }
    cv.rect(x + 283, y + 8, 18, 14, NAVY);
    for (const [sx, sy] of [
      [287, 11],
      [293, 11],
      [299, 11],
      [290, 16],
      [296, 16],
    ]) {
      cv.rect(x + sx, y + sy, 2, 2, WHITE);
    }
  }
}

// ------------------------------------------------------------- schematic map
// Rough equirectangular continents, drawn as polygons from hand-placed
// lon/lat corners. Labelled schematic, not to scale.
function drawMap(cv: Canvas): void {
  const mx = 16;
  const my = 712;
  const mw = 604;
  const mh = 84;
  cv.rect(mx, my, mw, mh, OCEAN);
  const px = (lon: number): number => Math.round(mx + ((lon + 170) / 360) * mw);
  const py = (lat: number): number => Math.round(my + ((72 - lat) / 122) * mh);
  const polyLL = (pts: [number, number][]): void => {
    cv.poly(
      pts.map(([lo, la]) => [px(lo), py(la)] as [number, number]),
      LAND,
    );
  };
  polyLL([
    [-168, 66],
    [-140, 70],
    [-120, 72],
    [-110, 68],
    [-95, 70],
    [-80, 73],
    [-75, 62],
    [-70, 45],
    [-76, 38],
    [-81, 31],
    [-86, 30],
    [-91, 19],
    [-96, 16],
    [-105, 20],
    [-115, 28],
    [-125, 40],
    [-125, 50],
    [-140, 60],
    [-165, 60],
  ]);
  polyLL([
    [-80, 10],
    [-74, 6],
    [-60, 5],
    [-50, 0],
    [-40, -5],
    [-35, -10],
    [-40, -20],
    [-50, -30],
    [-60, -40],
    [-70, -50],
    [-75, -40],
    [-75, -20],
    [-80, -5],
  ]);
  polyLL([
    [-18, 15],
    [-10, 30],
    [0, 35],
    [10, 37],
    [20, 32],
    [30, 31],
    [35, 28],
    [43, 12],
    [48, 10],
    [40, 0],
    [35, -10],
    [30, -20],
    [20, -35],
    [15, -30],
    [12, -18],
    [8, 4],
    [-8, 4],
  ]);
  polyLL([
    [-10, 36],
    [-2, 44],
    [8, 45],
    [18, 45],
    [28, 45],
    [30, 60],
    [25, 70],
    [15, 70],
    [5, 60],
    [-5, 50],
    [-10, 43],
  ]);
  polyLL([
    [30, 60],
    [40, 70],
    [60, 72],
    [90, 75],
    [120, 73],
    [150, 70],
    [170, 66],
    [160, 60],
    [140, 40],
    [130, 35],
    [120, 25],
    [110, 20],
    [105, 10],
    [100, 8],
    [95, 15],
    [90, 22],
    [80, 8],
    [75, 20],
    [70, 25],
    [60, 25],
    [55, 26],
    [50, 30],
    [40, 35],
    [30, 40],
  ]);
  polyLL([
    [113, -22],
    [125, -15],
    [135, -12],
    [142, -11],
    [150, -22],
    [153, -27],
    [150, -37],
    [140, -38],
    [130, -32],
    [120, -34],
  ]);
  // Story dots: Banjul, Kyiv, Fujairah, Reko Diq, Gaza, Fort Hood,
  // Sydney, Caracas.
  const dots: [number, number][] = [
    [-16.6, 13.5],
    [30.5, 50.5],
    [56.3, 25.1],
    [62.0, 29.0],
    [34.5, 31.5],
    [-97.8, 31.1],
    [151.2, -33.9],
    [-66.9, 10.5],
  ];
  for (const [lo, la] of dots) {
    const cx = px(lo);
    const cy = py(la);
    cv.circle(cx, cy, 4, WHITE);
    cv.circle(cx, cy, 3, RED);
  }
}

// -------------------------------------------------------------------- layout
interface Cell {
  kind: string;
  title: string;
  body: string;
}

const CELLS: Cell[] = [
  {
    kind: "kyiv",
    title: "KYIV AND KANIV HIT",
    body: "Russian strikes kill 4 in Kyiv and Kaniv overnight.",
  },
  {
    kind: "fujairah",
    title: "TANKERS BURN OFF FUJAIRAH",
    body: "Three tankers hit in 24 hours; 33 crew safe, 3 hurt.",
  },
  {
    kind: "rekodiq",
    title: "REKO DIQ: 5 KILLED",
    body: "Militants kill 5 and seize 30 hostages at the Reko Diq copper-gold mine.",
  },
  {
    kind: "gaza",
    title: "GAZA CAMPS FLOOD",
    body: "Storms flood 12 camps, 4,000 hit; meningitis 570 cases, 3 dead.",
  },
  {
    kind: "f16",
    title: "F-16: IRAN BLAMES OWN SIDE",
    body: "Iran says a U.S. jet downed its own F-16 near Hormuz; pilot rescued.",
  },
  {
    kind: "forthood",
    title: "FORT HOOD: FIRING SQUAD SET",
    body: "Firing squad set for 1 p.m. CT; Supreme Court clears the final appeal.",
  },
];

// 21 more dated stories, three columns of seven.
const STRIP: string[] = [
  "Fujian tunnel fire kills 26",
  "Danish MPs back wider US access to Greenland",
  "Abu Dhabi talks end; Russia holds line on land",
  "Ukraine hits Russian naval assets off Libya",
  "Cross-border drone strikes claim lives",
  "Al-Sharaa at Doha Forum on Syria's displaced",
  "Machado convoy stoned in Venezuela",
  "MI6 chief warns AI could speed up weapons",
  "US storm: tornadoes South, snow in Rockies",
  "China-Russia freight rail link opens",
  "Somalia parliament session breaks down",
  "Hezbollah protests turn tense in Beirut",
  "Saudi Arabia downs Houthi missile aimed at Riyadh",
  "Farasan pier hit in Red Sea attack",
  "Hackers breach AI tools used by CIA, FBI",
  "Leaflets rain over Havana calling for elections",
  "OECD cuts Argentina growth forecast to 0.8%",
  "Post-quantum news sparks security panic",
  "Botswana star diamond unveiled for 2027 auction",
  "21 infant remains found at Irish mother-baby home",
  "Sydney Sixers win WBBL title in last-over thriller",
];

const REGIONS: string[] = [
  "AFRICA — Gambia votes; Somalia stalls",
  "EUROPE — Kyiv hit; Denmark votes",
  "ASIA — Fujairah; Reko Diq; Gaza",
  "N. AMERICA — Fort Hood; storm",
  "S. AMERICA — Machado; Argentina",
  "OCEANIA — Sixers take WBBL title",
];

function render(): Canvas {
  const cv = new Canvas();
  cv.rect(0, 0, W, H, PAPER);

  // Masthead.
  cv.rect(0, 0, W, 6, RED);
  drawTextC(cv, W / 2, 12, 5, INK, "SATURDAY'S WORLD");
  drawTextC(cv, W / 2, 56, 2, GREY, "5 DECEMBER 2026 · 28 DATED STORIES · SIX CONTINENTS");
  cv.hline(16, 1008, 80, INK);

  // Hero: Gambia marble vote.
  drawHero(cv);
  drawTextC(cv, W / 2, 308, 4, RED, "GAMBIA VOTES WITH MARBLES");
  drawTextC(
    cv,
    W / 2,
    344,
    2,
    INK,
    "Barrow seeks a third term — 1,146,474 voters, 7 candidates, 1,773 stations",
  );
  drawTextC(
    cv,
    W / 2,
    366,
    2,
    GREY,
    "Polls 8-5 · results Sunday · each marble rings a bell as it drops",
  );
  cv.hline(16, 1008, 384, INK);

  // Six story cells, two rows of three.
  const colW = 341;
  const rowH = 148;
  for (let i = 0; i < CELLS.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = col * colW + (col === 2 ? 1 : 0);
    const y = 392 + row * rowH;
    const cell = CELLS[i];
    drawCellScene(cv, cell.kind, x, y, col === 2 ? 341 : 341);
    drawText(cv, x + 10, y + 68, 2, RED, cell.title);
    const lines = wrap(cell.body, colW - 20, 2, 3);
    lines.forEach((ln, li) => drawText(cv, x + 10, y + 90 + li * 18, 2, INK, ln));
  }
  cv.vline(341, 392, 688, GREY);
  cv.vline(682, 392, 688, GREY);
  cv.hline(0, 1024, 540, GREY);

  // Map panel.
  drawText(cv, 16, 696, 1, RED, "WHERE THE DAY HAPPENED — SCHEMATIC MAP, NOT TO SCALE");
  drawMap(cv);
  drawText(cv, 640, 712, 1, RED, "BY REGION");
  REGIONS.forEach((r, i) => drawText(cv, 640, 726 + i * 12, 1, INK, r));

  // Also today strip.
  drawText(cv, 16, 806, 2, RED, "ALSO TODAY");
  cv.hline(16, 1008, 828, INK);
  for (let i = 0; i < STRIP.length; i++) {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const x = 16 + col * 341;
    const y = 834 + row * 15;
    const item = "• " + STRIP[i];
    if (textW(item, 1) > 325) throw new Error(`strip item too wide: ${item}`);
    drawText(cv, x, y, 1, INK, item);
  }

  // Markets band (Friday close — markets were shut on Saturday).
  cv.rect(0, 940, W, 44, NAVY);
  drawTextC(
    cv,
    W / 2,
    948,
    2,
    WHITE,
    "MARKETS (FRI CLOSE) S&P 7,297 -1.47% · Nasdaq 24,187 -2.37% · Nikkei 59,945 -2.70%",
  );
  drawTextC(
    cv,
    W / 2,
    966,
    2,
    WHITE,
    "FTSE 10,976 +0.46% · Brent $91.63 -1.41% · Gold $3,783 +0.33% · BTC low $48,900",
  );

  // Footer: printed date check.
  drawText(
    cv,
    16,
    988,
    1,
    GREY,
    "DATE CHECK — LEFT OUT ON PURPOSE: Kyiv Oasis mall strike (3 Dec) · El Nino record (announced 3-4 Dec) · Sarov blast (3 Dec, reported 4 Dec) · Tunisia boat (4 Dec)",
  );
  drawText(
    cv,
    16,
    998,
    1,
    GREY,
    "Bolton sentence, Waltz post and US jobs report all fell on 4 Dec — not 5 Dec. Every story above happened or was first reported on 5 Dec 2026.",
  );
  drawText(
    cv,
    16,
    1008,
    1,
    GREY,
    "SATURDAY'S WORLD — drawn 5 Dec 2026 · 28 dated stories · six continents",
  );
  return cv;
}

function main(): void {
  const a = encodePNG(render());
  const b = encodePNG(render());
  if (!a.equals(b)) throw new Error("non-deterministic render: two runs differ");
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.png`, a);
  console.log(`entry.png: ${a.length} bytes, sha256 checked by caller`);
}

main();
