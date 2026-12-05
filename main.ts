// news-image-20261205 — "THE WORLD IN ONE PICTURE / SATURDAY 5 DECEMBER 2026"
// A procedural front-page illustration, drawn fresh in this session.
// Node 22, stdlib only. No network, no files read, no randomness, no time.
// Renders at 2x (2048) and box-downsamples to 1024x1024, then writes a
// deterministic PNG to $MAKEFUN_OUTPUT_DIR/entry.png (default ./out).
// Stories: 13 verified Dec-5-2026 stories (7 drawn scenes + 6 ticker items).
// See NOTES.md for sources and the date-check (Dec-4 stories excluded).

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const SS = 2; // supersample factor
const IW = W * SS;
const IH = H * SS;
const buf = new Uint8Array(IW * IH * 3);

type RGB = [number, number, number];
const PAPER: RGB = [245, 239, 221];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [31, 58, 95];
const GOLD: RGB = [201, 162, 39];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];
const GREY: RGB = [120, 116, 104];
const SKY_DAWN: RGB = [232, 148, 80];
const SKY_NIGHT: RGB = [16, 24, 48];
const GREEN: RGB = [34, 120, 60];
const NVGREEN: RGB = [118, 185, 0];

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x * SS));
  const y0 = Math.max(0, Math.round(y * SS));
  const x1 = Math.min(IW, Math.round((x + w) * SS));
  const y1 = Math.min(IH, Math.round((y + h) * SS));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * IW + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      i += 3;
    }
  }
}

function hline(x: number, y: number, w: number, c: RGB): void {
  fillRect(x, y, w, 1, c);
}

// Bresenham line with a square brush of `thick` logical pixels.
function line(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB): void {
  let ax = Math.round(x0 * SS), ay = Math.round(y0 * SS);
  const bx = Math.round(x1 * SS), by = Math.round(y1 * SS);
  const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx + dy;
  const half = Math.max(1, Math.round((thick * SS) / 2));
  for (let guard = 0; guard < 20000; guard++) {
    fillRect(ax / SS - thick / 2, ay / SS - thick / 2, thick, thick, c);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; ax += sx; }
    if (e2 <= dx) { err += dx; ay += sy; }
  }
  void half;
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  const R = r * SS;
  const CX = cx * SS, CY = cy * SS;
  for (let dy = -Math.ceil(R); dy <= Math.ceil(R); dy++) {
    const dx = Math.floor(Math.sqrt(Math.max(0, R * R - dy * dy)));
    const y = Math.round(CY + dy);
    if (y < 0 || y >= IH) continue;
    let i = (y * IW + Math.max(0, Math.round(CX - dx))) * 3;
    const xEnd = Math.min(IW - 1, Math.round(CX + dx));
    for (let x = Math.max(0, Math.round(CX - dx)); x <= xEnd; x++) {
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      i += 3;
    }
  }
}

// Filled triangle (scanline interpolation, logical coords).
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const pts: Array<[number, number]> = [[x0, y0], [x1, y1], [x2, y2]].sort((a, b) => a[1] - b[1]);
  const [ax, ay] = pts[0], [bx, by] = pts[1], [cx, cy] = pts[2];
  const lerp = (y: number, xa: number, ya: number, xb: number, yb: number): number =>
    ya === yb ? xa : xa + ((xb - xa) * (y - ya)) / (yb - ya);
  for (let y = Math.ceil(ay); y <= Math.floor(cy); y++) {
    const xa = y <= by ? lerp(y, ax, ay, bx, by) : lerp(y, bx, by, cx, cy);
    const xb = lerp(y, ax, ay, cx, cy);
    const lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    if (hi - lo >= 0.5) fillRect(lo, y, hi - lo, 1, c);
  }
}

// ------------------------------------------------------------------- font
// Hand-authored 5x7 bitmap font. Each glyph: 7 rows of 5 bits ("#" = on).
const FONT: Record<string, string[]> = {
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "•": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB, align: "l" | "c" | "r" = "l"): void {
  // The bitmap font covers capitals, digits and punctuation only: fold to
  // upper case so no glyph ever falls back to "?".
  s = s.toUpperCase();
  const w = textWidth(s, scale);
  let px = align === "c" ? x - w / 2 : align === "r" ? x - w : x;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          fillRect(px + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    px += 6 * scale;
  }
}

// Word-wrap to at most `maxChars` per line; returns the lines.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ------------------------------------------------------------------ scenes
// Hero: dawn at Fort Hood — firing squad silhouettes before a wall.
function heroScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  // Dawn bands: deep navy -> orange -> pale gold, top to bottom.
  const bands: Array<[number, RGB]> = [
    [0.0, [24, 32, 66]], [0.28, [74, 62, 96]], [0.5, [176, 92, 66]],
    [0.68, SKY_DAWN], [0.84, [238, 196, 120]],
  ];
  for (let i = 0; i < bands.length; i++) {
    const y0 = y + bands[i][0] * h;
    const y1 = i + 1 < bands.length ? y + bands[i + 1][0] * h : y + h;
    fillRect(x, y0, w, y1 - y0, bands[i][1]);
  }
  // Low sun.
  circle(x + w * 0.5, y + h * 0.62, 26, [250, 214, 130]);
  // Distant hills.
  fillRect(x, y + h * 0.72, w, h * 0.28, [64, 52, 44]);
  triangle(x + w * 0.08, y + h * 0.72, x + w * 0.3, y + h * 0.5, x + w * 0.52, y + h * 0.72, [52, 44, 38]);
  // Brick wall across the lower third.
  const wy = y + h * 0.74;
  fillRect(x, wy, w, h * 0.26, [122, 74, 58]);
  for (let r = 0; r < 4; r++) {
    hline(x, wy + r * (h * 0.26) / 4, w, [96, 58, 46]);
  }
  // Wooden post (the execution post) centre-left, with a crossbar.
  fillRect(x + w * 0.30, y + h * 0.56, 12, h * 0.44, [58, 40, 28]);
  fillRect(x + w * 0.30 - 10, y + h * 0.56, 32, 8, [58, 40, 28]);
  // Five soldier silhouettes with rifles, standing in a row.
  for (let i = 0; i < 5; i++) {
    const sx = x + w * (0.52 + i * 0.075);
    const sy = y + h * 0.60;
    fillRect(sx, sy, 14, 26, BLACK); // torso
    circle(sx + 7, sy - 6, 7, BLACK); // head
    fillRect(sx + 2, sy + 26, 4, 26, BLACK); // leg L
    fillRect(sx + 8, sy + 26, 4, 26, BLACK); // leg R
    line(sx + 12, sy + 6, sx + 34, sy - 8, 3, BLACK); // rifle raised
  }
  // US flag on a pole at the right.
  const fx = x + w * 0.88, fy = y + h * 0.10;
  fillRect(fx, fy, 4, h * 0.62, [210, 210, 200]);
  for (let s = 0; s < 7; s++) {
    fillRect(fx + 4, fy + 4 + s * 7, 66, 3.5, s % 2 === 0 ? RED : WHITE);
  }
  fillRect(fx + 4, fy + 4, 28, 21, NAVY);
  for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 4; c2++) {
    fillRect(fx + 7 + c2 * 6, fy + 7 + r * 6, 2, 2, WHITE);
  }
}

// Browser window + cracked padlock: the web drops P-256.
function browserScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [214, 226, 240]);
  fillRect(x + 14, y + 16, w - 28, h - 32, WHITE);
  fillRect(x + 14, y + 16, w - 28, 22, NAVY);
  circle(x + 28, y + 27, 4, RED);
  circle(x + 44, y + 27, 4, GOLD);
  circle(x + 60, y + 27, 4, GREEN);
  // Padlock body.
  const px = x + w / 2 - 34, py = y + 62;
  fillRect(px, py, 68, 52, RED);
  fillRect(px + 8, py - 22, 8, 24, INK); // shackle left
  fillRect(px + 52, py - 22, 8, 24, INK); // shackle right
  fillRect(px + 8, py - 26, 52, 8, INK); // shackle top
  // Crack through the lock.
  line(px + 18, py + 4, px + 34, py + 20, 3, WHITE);
  line(px + 34, py + 20, px + 26, py + 34, 3, WHITE);
  line(px + 26, py + 34, px + 44, py + 48, 3, WHITE);
  circle(px + 34, py + 24, 5, WHITE); // keyhole
  drawText("P-256", x + w / 2, y + h - 30, 3, INK, "c");
}

// Night sky, drone, burning building: Kyiv under fire again.
function kyivScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY_NIGHT);
  const stars: Array<[number, number]> = [[0.1, 0.12], [0.3, 0.08], [0.5, 0.16], [0.7, 0.07], [0.88, 0.14], [0.2, 0.3], [0.62, 0.26], [0.95, 0.3]];
  for (const [sx, sy] of stars) circle(x + w * sx, y + h * sy, 2, WHITE);
  // Drone (quad-copter silhouette).
  const dx = x + w * 0.68, dy = y + h * 0.24;
  fillRect(dx - 16, dy - 5, 32, 10, INK);
  fillRect(dx - 30, dy - 8, 20, 3, INK);
  fillRect(dx + 10, dy - 8, 20, 3, INK);
  circle(dx - 32, dy - 8, 5, INK);
  circle(dx + 32, dy - 8, 5, INK);
  circle(dx, dy + 8, 4, RED); // blinking light
  // Buildings, one burning.
  fillRect(x + 18, y + h * 0.52, 62, h * 0.48, [40, 44, 62]);
  fillRect(x + 96, y + h * 0.4, 70, h * 0.6, [52, 54, 74]);
  fillRect(x + 182, y + h * 0.58, 56, h * 0.42, [40, 44, 62]);
  // Windows.
  for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) {
    fillRect(x + 28 + c2 * 18, y + h * 0.56 + r * 18, 8, 10, [240, 200, 90]);
  }
  // Fire on the middle building.
  triangle(x + 108, y + h * 0.42, x + 126, y + h * 0.14, x + 144, y + h * 0.42, [240, 120, 30]);
  triangle(x + 118, y + h * 0.42, x + 131, y + h * 0.24, x + 140, y + h * 0.42, [250, 200, 60]);
  // Smoke.
  circle(x + 128, y + h * 0.12, 12, [150, 150, 150]);
  circle(x + 142, y + h * 0.06, 9, [170, 170, 170]);
}

// Gold badge: ICE agent shoots man in Texas.
function iceScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  // City skyline at the bottom.
  fillRect(x, y + h * 0.72, w, h * 0.28, [20, 28, 52]);
  fillRect(x + 20, y + h * 0.58, 40, h * 0.42, [20, 28, 52]);
  fillRect(x + 200, y + h * 0.62, 48, h * 0.38, [20, 28, 52]);
  // Big shield badge.
  const cx = x + w / 2, cy = y + h * 0.46;
  fillRect(cx - 58, cy - 44, 116, 62, GOLD);
  triangle(cx - 58, cy + 18, cx + 58, cy + 18, cx, cy + 58, GOLD);
  fillRect(cx - 46, cy - 32, 92, 50, [214, 178, 60]);
  triangle(cx - 46, cy + 18, cx + 46, cy + 18, cx, cy + 46, [214, 178, 60]);
  // Star above the letters.
  circle(cx, cy - 14, 10, NAVY);
  drawText("ICE", cx, cy + 6, 3, NAVY, "c");
}

// Flag on a hill, houses, sun: 37 villages freed.
function whaleScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [168, 208, 232]);
  circle(x + w * 0.82, y + h * 0.2, 16, [250, 214, 130]); // sun
  // Hills.
  fillRect(x, y + h * 0.62, w, h * 0.38, GREEN);
  triangle(x + w * 0.45, y + h * 0.62, x + w * 0.72, y + h * 0.34, x + w, y + h * 0.62, [44, 140, 70]);
  // Houses.
  for (let i = 0; i < 3; i++) {
    const hx = x + 22 + i * 62, hy = y + h * 0.66;
    fillRect(hx, hy, 40, 30, [232, 220, 190]);
    triangle(hx - 4, hy, hx + 20, hy - 18, hx + 44, hy, RED);
  }
  // Ukrainian flag on a pole.
  const fx = x + w * 0.6, fy = y + h * 0.3;
  fillRect(fx, fy, 4, h * 0.55, [210, 210, 200]);
  fillRect(fx + 4, fy, 56, 14, [0, 91, 187]); // blue
  fillRect(fx + 4, fy + 14, 56, 14, [255, 213, 0]); // yellow
  drawText("37", x + w * 0.16, y + h * 0.16, 4, INK, "c");
}

// Green chip + Capitol dome: Nvidia transcript.
function nvidiaScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [232, 232, 222]);
  // Capitol dome silhouette.
  fillRect(x + w * 0.55, y + h * 0.42, 110, h * 0.58, [150, 148, 138]);
  circle(x + w * 0.55 + 55, y + h * 0.42, 34, [150, 148, 138]);
  fillRect(x + w * 0.55 + 50, y + h * 0.3, 10, 16, [150, 148, 138]);
  // Green chip.
  const cx = x + 26, cy = y + h * 0.3;
  fillRect(cx - 8, cy - 8, 96, 84, INK); // pins shadow
  fillRect(cx, cy, 80, 68, NVGREEN);
  fillRect(cx + 14, cy + 14, 52, 40, [90, 140, 0]);
  drawText("NVDA", cx + 40, cy + 26, 2, WHITE, "c");
  // Red "200x" stamp.
  drawText("200x", x + w - 66, y + h - 34, 3, RED);
}

// Soccer pitch, ball, goal: Jamaica stuns the USA.
function soccerScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [46, 130, 62]);
  // Pitch lines.
  hline(x, y + h * 0.5, w, WHITE);
  circle(x + w / 2, y + h * 0.5, 22, WHITE);
  // Goal posts (right).
  fillRect(x + w - 46, y + h * 0.22, 4, h * 0.56, WHITE);
  fillRect(x + w - 46, y + h * 0.22, 34, 4, WHITE);
  fillRect(x + w - 46, y + h * 0.78, 34, 4, WHITE);
  // Ball.
  const bx = x + w * 0.34, by = y + h * 0.42;
  circle(bx, by, 22, WHITE);
  circle(bx, by, 6, BLACK);
  circle(bx - 13, by - 10, 4, BLACK);
  circle(bx + 13, by - 10, 4, BLACK);
  circle(bx - 13, by + 11, 4, BLACK);
  circle(bx + 13, by + 11, 4, BLACK);
  // Scoreboard.
  fillRect(x + 14, y + 12, 150, 26, BLACK);
  drawText("JAM 1-0 USA", x + 89, y + 18, 2, WHITE, "c");
}

// ------------------------------------------------------------------ layout
function panel(x: number, y: number, w: number, h: number, scene: (x: number, y: number, w: number, h: number) => void, kicker: string, head1: string, head2: string, sub1: string, sub2: string): void {
  fillRect(x, y, w, h, PAPER);
  fillRect(x, y, w, 3, RED);
  const sceneH = h - 107; // reserve 107px for the text block below the scene
  scene(x + 6, y + 8, w - 12, sceneH);
  const ty = y + 8 + sceneH + 8;
  drawText(kicker, x + 10, ty, 2, RED);
  drawText(head1, x + 10, ty + 16, 3, INK);
  drawText(head2, x + 10, ty + 38, 3, INK);
  drawText(sub1, x + 10, ty + 62, 2, INK);
  drawText(sub2, x + 10, ty + 77, 2, INK);
}

function draw(): void {
  fillRect(0, 0, W, H, PAPER);

  // ---- masthead
  fillRect(0, 0, W, 4, RED);
  drawText("THE WORLD IN ONE PICTURE", W / 2, 12, 2, INK, "c");
  drawText("SATURDAY 5 DECEMBER 2026", W / 2, 34, 6, INK, "c");
  fillRect(12, 96, W - 24, 3, RED);

  // ---- hero scene + headline band
  heroScene(12, 108, W - 24, 232);
  drawText("FORT HOOD, TEXAS — THE LEAD", W / 2, 350, 2, RED, "c");
  drawText("EXECUTION AT DAWN", W / 2, 368, 5, INK, "c");
  drawText("US Army to execute Nidal Hasan by firing squad — first military", W / 2, 408, 2, INK, "c");
  drawText("execution in 65 years. Supreme Court refused to stop it.", W / 2, 424, 2, INK, "c");
  fillRect(12, 452, W - 24, 2, INK);

  // ---- row 1: three panels
  const pw = 328, gap = 8, px0 = 12;
  panel(px0, 460, pw, 256, browserScene, "TECH — THE WEB", "GOOGLE DITCHES", "OLD ENCRYPTION", "Chrome to warn on P-256", "after NSA AI warning");
  panel(px0 + pw + gap, 460, pw, 256, kyivScene, "UKRAINE — WAR", "KYIV UNDER FIRE", "AGAIN", "11 killed, 77 hurt in", "overnight strikes on grid");
  panel(px0 + 2 * (pw + gap), 460, pw, 256, iceScene, "USA — IMMIGRATION", "ICE AGENT SHOOTS", "MAN IN TEXAS", "Wounded in San Antonio", "amid deportation drive");

  // ---- row 2: three panels
  panel(px0, 724, pw, 216, whaleScene, "UKRAINE — FIGHTBACK", "37 VILLAGES FREED", "IN UKRAINE", "Offensive freed 875 sq km;", "spy ring of 42 exposed");
  panel(px0 + pw + gap, 724, pw, 216, nvidiaScene, "USA — TECH", "HUANG: 'I DON'T", "RECALL' 200 TIMES", "Transcript of testimony", "released by lawmakers");
  panel(px0 + 2 * (pw + gap), 724, pw, 216, soccerScene, "SPORT — FOOTBALL", "JAMAICA STUNS", "THE USA, 1-0", "Jamaica face Canada in", "the final on Saturday");

  // ---- ticker
  fillRect(0, 948, W, 2, RED);
  drawText("ALSO TODAY: Rangers sign Tarasenko  •  11 coal miners shot dead in Pakistan", 12, 954, 2, INK);
  drawText("AI to create 217m jobs by 2032  •  Valverde signs Real deal to 2031", 12, 970, 2, INK);
  drawText("Andhra v Baroda in SMAT final  •  Mamata apologises to Bengal voters", 12, 986, 2, INK);
  drawText("Sources: Reuters, BBC, AP, Kyiv Independent, Ukrainska Pravda — every story first reported Saturday 5 December 2026", 12, 1006, 1, GREY);
}

// ------------------------------------------------------------- downsample
function downsample(): Uint8Array {
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = (((y * SS + dy) * IW) + (x * SS + dx)) * 3;
          r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
        }
      }
      const o = (y * W + x) * 3;
      out[o] = Math.round(r / (SS * SS));
      out[o + 1] = Math.round(g / (SS * SS));
      out[o + 2] = Math.round(b / (SS * SS));
    }
  }
  return out;
}

// -------------------------------------------------------------------- PNG
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(rgb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------------- main
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  draw();
  const png = encodePNG(downsample());
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  // eslint-disable-next-line no-console
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024 PNG)`);
}

main();
