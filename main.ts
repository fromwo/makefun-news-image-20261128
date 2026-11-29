// makefun news-image-20261128: a self-drawn 1024x1024 world-news poster.
// Written from scratch. No external packages, no network, no randomness:
// the same input always produces the same PNG bytes.
import * as fs from "node:fs";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// A tiny 5x7 bitmap font, drawn by hand. Each glyph is 7 rows of 5 cells,
// "#" is ink and "." is empty. Only plain ASCII is used anywhere.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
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
  a: [".....", ".....", ".####", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".###.", "#....", "#....", "#....", ".###."],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#..#", ".#...", "####.", ".#...", ".#...", ".#..."],
  g: [".....", ".####", "#...#", "#...#", ".###.", "...#.", ".##.."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."],
  j: ["...#.", ".....", "..##.", "...#.", "...#.", "...#.", ".##.."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "####.", ".#...", ".#...", ".#...", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", "#...#", ".####", "....#"],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "&": [".###.", "#...#", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
};

// ---------------------------------------------------------------------------
// Pixel buffer and shapes
// ---------------------------------------------------------------------------
type RGB = [number, number, number];

const NAVY: RGB = [20, 36, 62];
const RED: RGB = [179, 38, 30];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [32, 30, 26];
const BODY: RGB = [64, 60, 52];
const MUTED: RGB = [107, 101, 88];
const WHITE: RGB = [255, 255, 255];
const CARD_LINE: RGB = [216, 210, 192];
const DIVIDER: RGB = [227, 222, 208];
const STAT_BG: RGB = [242, 238, 225];

const px = new Uint8Array(W * H * 3);

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
  }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (let guard = 0; guard < 512; guard++) {
    setPixel(x, y, c);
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

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
    }
  }
}

function drawCircle(cx: number, cy: number, r: number, c: RGB): void {
  let x = 0;
  let y = r;
  let d = 3 - 2 * r;
  const plot = (ox: number, oy: number): void => {
    setPixel(cx + ox, cy + oy, c);
    setPixel(cx - ox, cy + oy, c);
    setPixel(cx + ox, cy - oy, c);
    setPixel(cx - ox, cy - oy, c);
    setPixel(cx + oy, cy + ox, c);
    setPixel(cx - oy, cy + ox, c);
    setPixel(cx + oy, cy - ox, c);
    setPixel(cx - oy, cy - ox, c);
  };
  while (y >= x) {
    plot(x, y);
    x++;
    if (d > 0) {
      y--;
      d = d + 4 * (x - y) + 10;
    } else {
      d = d + 4 * x + 6;
    }
  }
}

function fillTriangle(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  c: RGB,
): void {
  const minX = Math.min(ax, bx, cx);
  const maxX = Math.max(ax, bx, cx);
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  const d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const s = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / d;
      const t = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / d;
      if (s >= 0 && t >= 0 && s + t <= 1) setPixel(x, y, c);
    }
  }
}

// ---------------------------------------------------------------------------
// Text rendering on the 5x7 font
// ---------------------------------------------------------------------------
function charAdvance(scale: number): number {
  return 6 * scale;
}

function textWidth(text: string, scale: number): number {
  if (text.length === 0) return 0;
  return text.length * charAdvance(scale) - scale;
}

function drawText(text: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (let k = 0; k < text.length; k++) {
    const glyph = FONT[text[k]];
    if (glyph) {
      for (let row = 0; row < 7; row++) {
        const line = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (line[col] === "#") {
            fillRect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
    }
    cx += charAdvance(scale);
  }
}

function drawTextCentered(text: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c);
}

function wrapText(text: string, maxWidth: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur === "" ? word : cur + " " + word;
    if (textWidth(next, scale) <= maxWidth || cur === "") {
      cur = next;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// PNG encoding (8-bit RGB, filter 0 on every row), fully deterministic
// ---------------------------------------------------------------------------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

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

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Stories: six world-news items from Saturday 28 November 2026
// ---------------------------------------------------------------------------
type Story = {
  title: string;
  body: string;
  stat: string;
  accent: RGB;
  icon: number;
};

const STORIES: Story[] = [
  {
    title: "AFGHAN SCHOOL BLAST KILLS 7",
    body: "Seven students were killed and 97 hurt in Kunar as mining explosives stored beside a school blew up.",
    stat: "7 KILLED - 97 INJURED",
    accent: [179, 38, 30],
    icon: 0,
  },
  {
    title: "RECORD DRONE NIGHT OVER RUSSIA",
    body: "Russia said it downed 1,246 Ukrainian drones overnight, a near record, as Kyiv reported strikes.",
    stat: "1,246 DRONES DOWNED",
    accent: [31, 78, 121],
    icon: 1,
  },
  {
    title: "TAIWAN LOCAL ELECTIONS",
    body: "Taiwan voted in local polls in 22 cities and counties as China sent 33 warplanes and eight warships.",
    stat: "33 PLANES - 8 WARSHIPS",
    accent: [14, 124, 107],
    icon: 2,
  },
  {
    title: "VICTORIA SWINGS TO COALITION",
    body: "The Coalition swept to power in Victoria, ending 12 years of Labor rule, as Jess Wilson became premier.",
    stat: "12 YEARS OF LABOR END",
    accent: [108, 52, 131],
    icon: 3,
  },
  {
    title: "OPENAI SUES APPLE BACK",
    body: "OpenAI counter-sued Apple, alleging trade-secret theft by a former worker, in a fight over AI devices.",
    stat: "FILED IN CALIFORNIA",
    accent: [185, 119, 14],
    icon: 4,
  },
  {
    title: "MYANMAR STRIKES KILL 30",
    body: "Strikes on a wedding venue and a market in Myanmar killed about 30 people on Saturday, witnesses said.",
    stat: "ABOUT 30 KILLED",
    accent: [20, 90, 50],
    icon: 5,
  },
];

// ---------------------------------------------------------------------------
// Small hand-drawn icons, white on the accent square
// ---------------------------------------------------------------------------
function drawIcon(kind: number, ix: number, iy: number): void {
  const cx = ix + 32;
  const cy = iy + 32;
  const WHT = WHITE;
  if (kind === 0) {
    // blast: radiating rays around a core
    fillCircle(cx, cy, 7, WHT);
    const dirs: [number, number][] = [
      [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
    ];
    for (const [dx, dy] of dirs) {
      drawLine(cx + dx * 11, cy + dy * 11, cx + dx * 23, cy + dy * 23, WHT);
    }
    fillRect(cx - 24, cy + 20, 6, 6, WHT);
    fillRect(cx + 18, cy + 20, 6, 6, WHT);
  } else if (kind === 1) {
    // drone: body, arms and four rotors
    fillRect(cx - 14, cy - 5, 28, 10, WHT);
    drawLine(cx - 14, cy - 5, cx - 23, cy - 15, WHT);
    drawLine(cx + 14, cy - 5, cx + 23, cy - 15, WHT);
    drawLine(cx - 14, cy + 5, cx - 23, cy + 15, WHT);
    drawLine(cx + 14, cy + 5, cx + 23, cy + 15, WHT);
    fillCircle(cx - 23, cy - 15, 4, WHT);
    fillCircle(cx + 23, cy - 15, 4, WHT);
    fillCircle(cx - 23, cy + 15, 4, WHT);
    fillCircle(cx + 23, cy + 15, 4, WHT);
    drawLine(cx - 8, cy + 5, cx - 8, cy + 13, WHT);
    drawLine(cx + 8, cy + 5, cx + 8, cy + 13, WHT);
  } else if (kind === 2) {
    // ballot box with a check mark
    drawLine(cx - 14, cy - 16, cx - 4, cy - 6, WHT);
    drawLine(cx - 4, cy - 6, cx + 16, cy - 22, WHT);
    fillRect(cx - 16, cy - 2, 32, 3, WHT);
    fillRect(cx - 16, cy + 21, 32, 3, WHT);
    fillRect(cx - 16, cy - 2, 3, 26, WHT);
    fillRect(cx + 13, cy - 2, 3, 26, WHT);
    fillRect(cx - 8, cy + 8, 16, 4, WHT);
  } else if (kind === 3) {
    // parliament building: roof, columns, base
    fillTriangle(cx, cy - 24, cx - 24, cy - 6, cx + 24, cy - 6, WHT);
    fillRect(cx - 20, cy - 2, 6, 18, WHT);
    fillRect(cx - 3, cy - 2, 6, 18, WHT);
    fillRect(cx + 14, cy - 2, 6, 18, WHT);
    fillRect(cx - 26, cy + 18, 52, 5, WHT);
  } else if (kind === 4) {
    // two rival circles crossed by a lightning bolt
    drawCircle(cx - 10, cy, 13, WHT);
    drawCircle(cx + 10, cy, 13, WHT);
    fillTriangle(cx + 3, cy - 17, cx - 9, cy + 2, cx + 1, cy + 2, WHT);
    fillTriangle(cx - 3, cy + 17, cx + 9, cy - 2, cx - 1, cy - 2, WHT);
  } else {
    // paper plane over a blast
    fillTriangle(cx - 22, cy + 8, cx + 24, cy - 6, cx - 6, cy + 14, WHT);
    drawLine(cx + 24, cy - 6, cx - 10, cy + 18, WHT);
    fillCircle(cx - 14, cy + 22, 2, WHT);
    fillCircle(cx, cy + 24, 2, WHT);
    fillCircle(cx + 14, cy + 22, 2, WHT);
  }
}

// ---------------------------------------------------------------------------
// Poster layout: header, six cards in two columns, footer
// ---------------------------------------------------------------------------
function drawCard(s: Story, x: number, y: number): void {
  const w = 480;
  const h = 258;
  fillRect(x, y, w, h, WHITE);
  // border
  fillRect(x, y, w, 2, CARD_LINE);
  fillRect(x, y + h - 2, w, 2, CARD_LINE);
  fillRect(x, y, 2, h, CARD_LINE);
  fillRect(x + w - 2, y, 2, h, CARD_LINE);
  // accent strip
  fillRect(x, y, w, 8, s.accent);
  // icon square
  fillRect(x + 16, y + 20, 64, 64, s.accent);
  drawIcon(s.icon, x + 16, y + 20);
  // title, up to two lines
  const titleLines = wrapText(s.title, 380, 3).slice(0, 2);
  for (let i = 0; i < titleLines.length; i++) {
    drawText(titleLines[i], x + 92, y + 22 + i * 27, 3, NAVY);
  }
  // divider
  fillRect(x + 16, y + 96, w - 32, 2, DIVIDER);
  // body, up to three lines
  const bodyLines = wrapText(s.body, w - 32, 2).slice(0, 3);
  for (let i = 0; i < bodyLines.length; i++) {
    drawText(bodyLines[i], x + 16, y + 108 + i * 20, 2, BODY);
  }
  // key-figure strip
  fillRect(x + 16, y + 196, w - 32, 44, STAT_BG);
  drawTextCentered(s.stat, x + w / 2, y + 211, 2, s.accent);
}

function drawPoster(): void {
  fillRect(0, 0, W, H, PAPER);
  // header band
  fillRect(0, 0, W, 160, NAVY);
  fillRect(0, 160, W, 6, RED);
  drawTextCentered("WORLD NEWS", W / 2, 24, 7, WHITE);
  drawTextCentered("Saturday 28 November 2026", W / 2, 88, 3, WHITE);
  drawTextCentered("SIX STORIES FROM AROUND THE GLOBE", W / 2, 126, 2, [214, 204, 178]);
  // six cards: two columns, three rows
  for (let i = 0; i < STORIES.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawCard(STORIES[i], 24 + col * (480 + 16), 178 + row * (258 + 14));
  }
  // footer
  drawTextCentered(
    "Sources: AP, Reuters, BBC, ABC News, Al Jazeera - 28 November 2026",
    W / 2,
    994,
    1,
    MUTED,
  );
}

function main(): void {
  drawPoster();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "./out";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outDir + "/entry.png", encodePNG());
}

main();
