// news-image-20261205 v2 — "The World in One Picture, Saturday 5 December 2026"
// Fresh procedural newspaper front page, written from scratch in this session.
// Node 22 stdlib only. No network, no files read, deterministic.
// Renders at 2x (2048) and box-downsamples to 1024x1024 PNG (<= 1 MiB).
// Run: MAKEFUN_OUTPUT_DIR=out node main.ts   (writes out/entry.png)
// Optional: MAKEFUN_PREVIEW=1 also writes out/preview-300.png (300px check).
//
// METHOD (see README.md + NOTES.md): 16 verified Dec-5 story-lines.
// Hero: Fort Hood execution TODAY, 1 PM CT — first US military execution
// in 65 years; Supreme Court refused to stop it. Drawn at MIDDAY (high
// sun), because the execution is 1 PM CT, not dawn. Six panels + 4-line
// ticker. Every story first reported 5 Dec 2026 by its outlet's own date,
// or an event happening 5 Dec. DATE CHECK in README/NOTES names the Dec-4
// stories refused.

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SS = 2; // supersample factor; layout coords are in 1024-space
const W = 1024 * SS;
const H = 1024 * SS;
const buf = new Uint8Array(W * H * 3);

// ---- palette (RGB) ----
const PAPER = [245, 238, 220];
const INK = [20, 20, 22];
const RED = [178, 34, 34];
const NAVY = [18, 38, 74];
const GREY = [110, 105, 95];
const WHITE = [250, 250, 248];
const SKY_TOP = [135, 192, 232];
const SKY_BOT = [208, 232, 246];
const SUN = [255, 214, 90];
const WALL = [186, 156, 116];
const GROUND = [206, 176, 126];
const DARK = [30, 32, 40];
const FLAG_RED = [180, 30, 40];
const FLAG_BLUE = [30, 50, 120];
const GOLD = [200, 170, 60];
const GREEN = [40, 140, 60];
const ORANGE = [235, 120, 30];

// ---- pixel helpers (1024-space coords) ----
function px(x, y, c) {
  const X0 = Math.floor(x * SS);
  const Y0 = Math.floor(y * SS);
  for (let Y = Y0; Y < Y0 + SS; Y++) {
    for (let X = X0; X < X0 + SS; X++) {
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = (Y * W + X) * 3;
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
    }
  }
}
function rect(x, y, w, h, c) {
  for (let j = Math.floor(y * SS); j < Math.floor((y + h) * SS); j++) {
    if (j < 0 || j >= H) continue;
    for (let i = Math.floor(x * SS); i < Math.floor((x + w) * SS); i++) {
      if (i < 0 || i >= W) continue;
      const k = (j * W + i) * 3;
      buf[k] = c[0]; buf[k + 1] = c[1]; buf[k + 2] = c[2];
    }
  }
}
function hline(x, y, len, t, c) { rect(x, y, len, t, c); }
function vline(x, y, len, t, c) { rect(x, y, t, len, c); }
function line(x0, y0, x1, y1, t, c) {
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy)) * SS * 2 + 1;
  for (let s = 0; s <= n; s++) {
    const x = x0 + (dx * s) / n, y = y0 + (dy * s) / n;
    rect(x - t / 2, y - t / 2, t, t, c);
  }
}
function disc(cx, cy, r, c) {
  for (let y = Math.floor((cy - r) * SS); y < Math.floor((cy + r) * SS); y++) {
    for (let x = Math.floor((cx - r) * SS); x < Math.floor((cx + r) * SS); x++) {
      const dx = (x + 0.5) / SS - cx, dy = (y + 0.5) / SS - cy;
      if (dx * dx + dy * dy <= r * r) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = (y * W + x) * 3;
        buf[k] = c[0]; buf[k + 1] = c[1]; buf[k + 2] = c[2];
      }
    }
  }
}
function tri(x0, y0, x1, y1, x2, y2, c) {
  const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) px(x, y, c);
    }
  }
}
// 5-point star centred at (cx,cy), outer radius r
function star(cx, cy, r, c) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)]);
  }
  for (let i = 1; i < 9; i += 2) {
    // fan triangles from centre
    tri(pts[0][0], pts[0][1], pts[i][0], pts[i][1], pts[(i + 1) % 10][0], pts[(i + 1) % 10][1], c);
  }
  tri(pts[0][0], pts[0][1], pts[9][0], pts[9][1], pts[1][0], pts[1][1], c);
}

// ---- 5x7 bitmap font (capitals + digits + punctuation). '#' = ink. ----
const FONT = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "...#.", "..#..", ".#...", "#...."],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", "#..#.", "#...#"],
  "&": [".###.", "#...#", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "$": ["..#..", ".####", "#.#.#", ".###.", "..#.#", "####.", "..#.."],
  "*": [".....", ".#.#.", "..#..", ".###.", "..#..", ".#.#.", "....."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "\u2022": [".....", ".....", ".###.", ".###.", ".###.", ".....", "....."],
  "[": ["...##", "..#..", "..#..", "..#..", "..#..", "..#..", "...##"],
  "]": ["##...", "..#..", "..#..", "..#..", "..#..", "..#..", "##..."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
  "<": ["...#.", "..#..", ".#...", "#....", ".#...", "..#..", "...#."],
  ">": [".#...", "..#..", "...#.", "....#", "...#.", "..#..", ".#..."],
  "|": ["..#..", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  "\\": ["#....", "#....", ".#...", "..#..", "...#.", "....#", "....#"],
};
function normChar(ch) {
  if (ch === "\u2019" || ch === "\u2018") return "'";
  if (ch === "\u2014" || ch === "\u2013") return "-";
  return ch;
}
function drawChar(x, y, s, ch, c) {
  const g = FONT[normChar(ch)] || FONT["?"];
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "#") rect(x + col * s, y + r * s, s, s, c);
    }
  }
}
// text is folded to UPPER CASE: the font covers capitals only.
function textWidth(s, sc) {
  const t = s.toUpperCase();
  return t.length * 6 * sc - sc;
}
function drawText(x, y, sc, str, c) {
  const t = str.toUpperCase();
  for (let i = 0; i < t.length; i++) drawChar(x + i * 6 * sc, y, sc, t[i], c);
}
function drawTextCentered(cx, y, sc, str, c) {
  drawText(cx - textWidth(str, sc) / 2, y, sc, str, c);
}

// ---- scene painters (1024-space rects) ----
function usFlag(x, y, w, h) {
  // 13 stripes, blue canton with dot stars
  const stripeH = h / 13;
  for (let i = 0; i < 13; i++) rect(x, y + i * stripeH, w, stripeH + 0.6, i % 2 === 0 ? FLAG_RED : WHITE);
  const cw = w * 0.4, ch = stripeH * 7;
  rect(x, y, cw, ch, FLAG_BLUE);
  for (let r = 0; r < 4; r++)
    for (let col = 0; col < 5; col++)
      rect(x + 3 + col * (cw - 6) / 4, y + 3 + r * (ch - 6) / 3, 1.6, 1.6, WHITE);
}
function heroScene() {
  const y0 = 112, y1 = 360;
  // midday sky gradient (10 bands)
  for (let b = 0; b < 10; b++) {
    const t = b / 9;
    const c = [
      Math.round(SKY_TOP[0] + (SKY_BOT[0] - SKY_TOP[0]) * t),
      Math.round(SKY_TOP[1] + (SKY_BOT[1] - SKY_TOP[1]) * t),
      Math.round(SKY_TOP[2] + (SKY_BOT[2] - SKY_TOP[2]) * t),
    ];
    rect(0, y0 + (b * (y1 - y0)) / 10, 1024, (y1 - y0) / 10 + 1, c);
  }
  // high midday sun with rays
  disc(880, 168, 34, SUN);
  for (let a = 0; a < 12; a++) {
    const ang = (a * Math.PI) / 6;
    line(880 + 42 * Math.cos(ang), 168 + 42 * Math.sin(ang),
      880 + 58 * Math.cos(ang), 168 + 58 * Math.sin(ang), 3, SUN);
  }
  // clouds
  const cloud = (cx, cy, s) => {
    disc(cx, cy, 12 * s, WHITE); disc(cx + 14 * s, cy - 4 * s, 10 * s, WHITE);
    disc(cx + 28 * s, cy, 11 * s, WHITE); disc(cx + 14 * s, cy + 3 * s, 12 * s, WHITE);
  };
  cloud(210, 168, 1); cloud(520, 148, 0.8); cloud(700, 196, 0.7);
  // birds
  line(420, 190, 428, 184, 2, INK); line(428, 184, 436, 190, 2, INK);
  line(470, 176, 477, 171, 2, INK); line(477, 171, 484, 176, 2, INK);
  // distant base buildings (grey, behind the wall)
  rect(60, 268, 90, 34, [120, 118, 112]); rect(170, 258, 70, 44, [105, 103, 98]);
  rect(880, 272, 110, 30, [120, 118, 112]);
  // flag pole + US flag (left)
  vline(150, 178, 152, 4, DARK);
  usFlag(154, 180, 92, 56);
  // the wall
  rect(0, 300, 1024, 32, WALL);
  hline(0, 300, 1024, 2, [150, 122, 84]);
  for (let x = 24; x < 1024; x += 48) vline(x, 300, 32, 2, [150, 122, 84]);
  // ground
  rect(0, 332, 1024, 28, GROUND);
  // guard tower (fills the mid-hero gap; base structure, dark grey)
  vline(482, 252, 48, 4, [60, 60, 66]); vline(506, 252, 48, 4, [60, 60, 66]);
  rect(472, 226, 46, 28, [60, 60, 66]);
  tri(468, 226, 495, 206, 522, 226, [45, 45, 52]);
  rect(480, 236, 8, 8, [200, 210, 220]); rect(502, 236, 8, 8, [200, 210, 220]);
  // execution post: plain vertical post with a foot bar (NO crossbar —
  // a crossbar at the top read as a crucifix in rev1)
  rect(616, 248, 10, 84, DARK);
  rect(608, 326, 26, 6, DARK);
  // firing squad: three silhouettes with rifles
  const squad = (sx) => {
    disc(sx + 13, 288, 9, DARK);
    rect(sx, 298, 26, 34, DARK);
    line(sx + 20, 306, sx + 52, 322, 3, DARK);
    rect(sx + 4, 330, 8, 2, DARK); rect(sx + 14, 330, 8, 2, DARK);
  };
  squad(700); squad(762); squad(824);
}
// Panel scenes: each draws inside (x, y, w=324, h=108) with a 2px ink border drawn by caller.
function scenePadlock(x, y, w, h) {
  rect(x, y, w, h, [16, 32, 64]);
  // binary dots
  for (let i = 0; i < 26; i++) {
    const bx = x + 8 + ((i * 37) % (w - 16)), by = y + 6 + ((i * 23) % (h - 12));
    rect(bx, by, 3, 3, i % 3 === 0 ? [90, 140, 200] : [60, 100, 160]);
  }
  // shackle
  const cx = x + w / 2, top = y + 22;
  rect(cx - 34, top, 10, 26, GOLD); rect(cx + 24, top, 10, 26, GOLD);
  rect(cx - 34, top - 12, 68, 14, GOLD);
  // body
  rect(cx - 46, top + 22, 92, 58, GOLD);
  rect(cx - 46, top + 22, 92, 6, [220, 190, 80]);
  // crack (red jagged line across the body)
  line(cx - 40, top + 30, cx - 14, top + 44, 3, RED);
  line(cx - 14, top + 44, cx + 6, top + 34, 3, RED);
  line(cx + 6, top + 34, cx + 30, top + 52, 3, RED);
  line(cx + 30, top + 52, cx + 44, top + 66, 3, RED);
  // keyhole
  disc(cx, top + 52, 7, DARK); rect(cx - 3, top + 52, 6, 14, DARK);
}
function sceneKyiv(x, y, w, h) {
  rect(x, y, w, h, [12, 18, 44]);
  // stars
  for (let i = 0; i < 20; i++) rect(x + 6 + ((i * 53) % (w - 12)), y + 4 + ((i * 29) % 30), 2, 2, WHITE);
  // explosion bursts
  const burst = (bx, by, r) => {
    disc(bx, by, r * 0.45, [255, 220, 90]);
    disc(bx, by, r * 0.8, ORANGE);
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      line(bx, by, bx + r * Math.cos(ang), by + r * Math.sin(ang), 3, [255, 170, 60]);
    }
  };
  burst(x + w * 0.72, y + 26, 16); burst(x + w * 0.3, y + 34, 11);
  // smoke columns
  disc(x + w * 0.72, y + 8, 9, [90, 90, 100]); disc(x + w * 0.3, y + 14, 7, [90, 90, 100]);
  // skyline
  const base = y + h;
  const heights = [34, 52, 28, 62, 40, 56, 30, 48];
  let bx = x;
  for (let i = 0; i < 8; i++) {
    const bw = w / 8;
    rect(bx, base - heights[i], bw - 3, heights[i], [8, 10, 22]);
    // lit windows
    for (let wy = 0; wy < heights[i] - 8; wy += 12)
      for (let wx = 4; wx < bw - 8; wx += 10)
        if ((i * 7 + wy + wx) % 3 === 0) rect(bx + wx, base - heights[i] + 6 + wy, 3, 4, [255, 200, 90]);
    bx += bw;
  }
}
function sceneWheat(x, y, w, h) {
  rect(x, y, w, h * 0.58, [96, 152, 222]);
  disc(x + w * 0.82, y + 20, 13, [255, 230, 140]);
  // flag: blue over yellow
  vline(x + w * 0.5, y + 8, h * 0.5, 3, [240, 240, 235]);
  rect(x + w * 0.5 + 3, y + 8, 44, 12, [40, 90, 200]);
  rect(x + w * 0.5 + 3, y + 20, 44, 12, [250, 210, 60]);
  // wheat field
  rect(x, y + h * 0.58, w, h * 0.42, [232, 192, 62]);
  for (let i = 0; i < 40; i++) {
    const sx = x + 6 + ((i * 29) % (w - 12));
    line(sx, y + h - 4, sx + 2, y + h * 0.58 + 4, 2, [200, 160, 40]);
  }
  // village houses on the field line
  const house = (hx, hw, hh) => {
    rect(hx, y + h * 0.58 - hh, hw, hh, [245, 240, 225]);
    tri(hx - 3, y + h * 0.58 - hh, hx + hw / 2, y + h * 0.58 - hh - 12, hx + hw + 3, y + h * 0.58 - hh, [170, 60, 50]);
  };
  house(x + 18, 26, 18); house(x + 52, 22, 14); house(x + w - 78, 30, 20);
}
function sceneTexas(x, y, w, h) {
  rect(x, y, w, h * 0.55, [240, 222, 182]);
  disc(x + w * 0.85, y + 18, 14, SUN);
  rect(x, y + h * 0.55, w, h * 0.45, [212, 172, 112]);
  // road with dashes
  rect(x, y + h * 0.62, w, 16, [60, 60, 66]);
  for (let d = 0; d < 8; d++) rect(x + 8 + d * 42, y + h * 0.62 + 7, 18, 2, WHITE);
  // cactus
  rect(x + 22, y + h * 0.55 - 34, 10, 34, [40, 120, 60]);
  rect(x + 10, y + h * 0.55 - 24, 12, 6, [40, 120, 60]); rect(x + 10, y + h * 0.55 - 24, 6, 14, [40, 120, 60]);
  rect(x + 32, y + h * 0.55 - 18, 12, 6, [40, 120, 60]); rect(x + 38, y + h * 0.55 - 18, 6, 12, [40, 120, 60]);
  // fence posts along the horizon
  for (let f = 0; f < 9; f++) rect(x + w - 20 - f * 14, y + h * 0.55 - 12, 3, 12, [120, 95, 60]);
  // gold badge star
  star(x + w * 0.62, y + h * 0.42, 26, GOLD);
  disc(x + w * 0.62, y + h * 0.42, 9, [16, 32, 64]);
}
function sceneChip(x, y, w, h) {
  rect(x, y, w, h, [12, 12, 14]);
  // circuit traces
  for (let i = 0; i < 8; i++) {
    line(x + 6, y + 10 + i * 12, x + w - 6, y + 10 + i * 12, 1, [30, 60, 40]);
  }
  const cx = x + w / 2, cy = y + h / 2;
  // pins
  for (let p = 0; p < 5; p++) {
    rect(cx - 52 + p * 22, cy - 52, 8, 10, GOLD);
    rect(cx - 52 + p * 22, cy + 42, 8, 10, GOLD);
    rect(cx - 52, cy - 52 + p * 22, 10, 8, GOLD);
    rect(cx + 42, cy - 52 + p * 22, 10, 8, GOLD);
  }
  // chip body
  rect(cx - 46, cy - 46, 92, 92, [20, 90, 55]);
  rect(cx - 46, cy - 46, 92, 6, [40, 130, 80]);
  rect(cx - 38, cy - 38, 76, 76, [16, 70, 45]);
  // big "?" — the "I don't recall" pun
  drawText(cx - 15, cy - 21, 6, "?", [220, 255, 210]);
}
function scenePitch(x, y, w, h) {
  rect(x, y, w, h, [38, 138, 62]);
  // mowing stripes
  for (let s = 0; s < 6; s++) if (s % 2 === 0) rect(x + (s * w) / 6, y, w / 6, h, [44, 150, 70]);
  // markings
  hline(x, y + h / 2, w, 2, WHITE);
  disc(x + w / 2, y + h / 2, 16, WHITE); // centre circle outline approx: redraw green inside
  disc(x + w / 2, y + h / 2, 13, [38, 138, 62]);
  rect(x + 4, y + h * 0.28, 34, h * 0.44, WHITE); rect(x + 7, y + h * 0.28 + 3, 28, h * 0.44 - 6, [38, 138, 62]);
  rect(x + w - 38, y + h * 0.28, 34, h * 0.44, WHITE); rect(x + w - 35, y + h * 0.28 + 3, 28, h * 0.44 - 6, [38, 138, 62]);
  // ball
  disc(x + w * 0.62, y + h * 0.62, 15, WHITE);
  disc(x + w * 0.62, y + h * 0.62, 5, INK);
  disc(x + w * 0.62 - 9, y + h * 0.62 - 8, 2, INK); disc(x + w * 0.62 + 9, y + h * 0.62 - 7, 2, INK);
  disc(x + w * 0.62 - 8, y + h * 0.62 + 8, 2, INK); disc(x + w * 0.62 + 8, y + h * 0.62 + 8, 2, INK);
  // mini flags top corners: Jamaica (saltire) + USA
  const jx = x + 8, jy = y + 6;
  rect(jx, jy, 34, 20, [20, 120, 60]);
  line(jx, jy, jx + 34, jy + 20, 3, [250, 210, 60]); line(jx + 34, jy, jx, jy + 20, 3, [250, 210, 60]);
  tri(jx, jy, jx + 10, jy + 10, jx, jy + 20, INK); tri(jx + 34, jy, jx + 24, jy + 10, jx + 34, jy + 20, INK);
  usFlag(x + w - 44, y + 6, 34, 20);
}

// ---- layout ----
function panel(px0, py0, kicker, kickerBg, scene, l1, l2, sub) {
  const W2 = 328, H2 = 190;
  rect(px0, py0, W2, H2, PAPER);
  rect(px0, py0, W2, 2, INK); rect(px0, py0 + H2 - 2, W2, 2, INK);
  rect(px0, py0, 2, H2, INK); rect(px0 + W2 - 2, py0, 2, H2, INK);
  scene(px0 + 2, py0 + 2, W2 - 4, 108);
  // kicker chip
  const kw = textWidth(kicker, 2) + 12;
  rect(px0 + 8, py0 + 8, kw, 18, kickerBg);
  drawText(px0 + 14, py0 + 11, 2, kicker, WHITE);
  drawText(px0 + 10, py0 + 118, 2, l1, INK);
  drawText(px0 + 10, py0 + 136, 2, l2, INK);
  drawText(px0 + 10, py0 + 156, 2, sub, [90, 85, 75]);
}

function build() {
  // paper
  rect(0, 0, 1024, 1024, PAPER);
  // masthead
  drawTextCentered(512, 14, 3, "THE WORLD IN ONE PICTURE", INK);
  hline(48, 42, 928, 2, INK);
  drawTextCentered(512, 52, 4, "SATURDAY 5 DECEMBER 2026", INK);
  hline(48, 88, 928, 4, RED);
  hline(48, 96, 928, 2, INK);
  // hero
  heroScene();
  hline(0, 360, 1024, 3, INK);
  rect(0, 363, 1024, 107, PAPER);
  drawTextCentered(512, 372, 4, "EXECUTION AT 1 PM", INK);
  drawTextCentered(512, 412, 2, "FIRST US MILITARY EXECUTION IN 65 YEARS", INK);
  drawTextCentered(512, 434, 2, "SUPREME COURT REFUSED TO STOP IT", INK);
  // panels row 1
  panel(8, 478, "TECH", NAVY, scenePadlock, "GOOGLE AND MOZILLA", "DITCH P-256", "NSA: AI MAY BREAK CODES");
  panel(348, 478, "WAR", RED, sceneKyiv, "KYIV UNDER FIRE", "11 KILLED, 77 HURT", "ENERGY HIT 40+ TIMES");
  panel(688, 478, "WAR", RED, sceneWheat, "37 VILLAGES FREED", "IN UKRAINE", "RING OF 42 SABOTEURS");
  // panels row 2
  panel(8, 676, "USA", NAVY, sceneTexas, "ICE AGENT SHOOTS", "MAN IN TEXAS", "IN SAN ANTONIO");
  panel(348, 676, "TECH", NAVY, sceneChip, "HUANG: I DON'T", "RECALL: 138 TIMES", "PLUS 122 'I DON'T KNOW'");
  panel(688, 676, "SPORT", [30, 110, 50], scenePitch, "HAYES DEFENDS USA", "AFTER JAMAICA SHOCK", "USA-MEXICO, JAMAICA-CANADA");
  // ticker
  rect(0, 874, 1024, 130, NAVY);
  const tick = [
    "RANGERS SIGN TARASENKO ON 1-YEAR DEAL \u2022 11 COAL MINERS SHOT DEAD IN PAKISTAN",
    "AI TO CREATE 217M JOBS BY 2032, REPORT SAYS \u2022 VALVERDE TO REAL MADRID TO 2031",
    "ANDHRA V BARODA IN SMAT CRICKET FINAL \u2022 MAMATA APOLOGISES TO BENGAL VOTERS",
    "TORIES: LET UNDER-16S WORK MORE AT CHRISTMAS \u2022 MAYOR CAMPBELL QUITS REFORM UK",
  ];
  tick.forEach((t, i) => drawText(16, 890 + i * 24, 2, t, WHITE));
  // sources credit (the one sub-scale-2 line, as in v1)
  drawTextCentered(512, 1008, 1, "SOURCES: REUTERS BBC AP KYIV INDEPENDENT UKRAINSKA PRAVDA - ALL STORIES FIRST REPORTED 5 DECEMBER 2026", GREY);
}

// ---- PNG encode ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function downsample(dstW, dstH) {
  const out = new Uint8Array(dstW * dstH * 3);
  const sx = W / dstW, sy = H / dstH;
  for (let dy = 0; dy < dstH; dy++) {
    for (let dx = 0; dx < dstW; dx++) {
      const x0 = Math.floor(dx * sx), x1 = Math.min(W, Math.ceil((dx + 1) * sx));
      const y0 = Math.floor(dy * sy), y1 = Math.min(H, Math.ceil((dy + 1) * sy));
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const k = (y * W + x) * 3;
          r += buf[k]; g += buf[k + 1]; b += buf[k + 2]; n++;
        }
      }
      const o = (dy * dstW + dx) * 3;
      out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n);
    }
  }
  return out;
}
function encodePNG(rgb, w, h) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

build();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
mkdirSync(outDir, { recursive: true });
const png1024 = encodePNG(Buffer.from(downsample(1024, 1024)), 1024, 1024);
writeFileSync(join(outDir, "entry.png"), png1024);
if (process.env.MAKEFUN_PREVIEW === "1") {
  writeFileSync(join(outDir, "preview-300.png"), encodePNG(Buffer.from(downsample(300, 300)), 300, 300));
}
console.log(`entry.png ${png1024.length} bytes 1024x1024`);
