import { type Building, type Decoration, type Direction, isPerson, isTargetVisible, type Palette, type RegionId, REGION_BY_ID, type WorldMap, type WorldState, type WorldTarget } from './maps';

export const TILE_SIZE = 16;
const TILE = TILE_SIZE;
const outline = '#353d31';
const shade = 'rgba(36,53,36,.2)';
const wood = '#78644a';
const lightWood = '#b09864';
const bark = '#604b37';

type Point = readonly [number, number];
const winds: readonly Point[] = [[4, 3], [10, 4], [12, 10], [5, 12], [8, 8], [1, 6], [14, 2], [2, 14]];
function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function pack(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, runs: readonly (readonly [number, number, number, number])[]) {
  for (const [dx, dy, w, h] of runs) rect(ctx, color, x + dx, y + dy, w, h);
}
function poly(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, points: readonly Point[]) {
  const minY = Math.min(...points.map((p) => p[1]));
  const maxY = Math.max(...points.map((p) => p[1]));
  ctx.fillStyle = color;
  for (let row = minY; row < maxY; row++) {
    const scan = row + .5;
    const cuts: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      if ((ay <= scan && by > scan) || (by <= scan && ay > scan)) cuts.push(ax + (scan - ay) * (bx - ax) / (by - ay));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i += 2) ctx.fillRect(x + Math.round(cuts[i]), y + row, Math.round(cuts[i + 1]) - Math.round(cuts[i]), 1);
  }
}
function blot(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  rect(ctx, color, x + 2, y, w - 4, h);
  rect(ctx, color, x + 1, y + 1, w - 2, h - 2);
  rect(ctx, color, x, y + 2, w, h - 4);
}
function ellipse(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  for (let row = 0; row < h; row++) {
    const spread = w / 2 * Math.sqrt(1 - ((row + .5 - h / 2) / (h / 2)) ** 2);
    ctx.fillRect(Math.round(x + w / 2 - spread), y + row, 2 * Math.round(spread), 1);
  }
}
function hash(x: number, y: number) { return ((x * 15731 + y * 789221 + x * y * 1376312589) >>> 0) % 997; }

export function createGround(map: WorldMap): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = map.width * TILE;
  canvas.height = map.height * TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const p = REGION_BY_ID[map.region].palette;
  function isRoad(x: number, y: number) { return ['road', 'cobble', 'bridge', 'sand'].includes(map.tiles[y]?.[x]); }
  for (let yi = 0; yi < map.height; yi++) for (let xi = 0; xi < map.width; xi++) {
    const tile = map.tiles[yi][xi];
    const x = xi * TILE;
    const y = yi * TILE;
    const seed = hash(xi, yi);
    const lane = seed % winds.length;
    if (tile === 'grass' || tile === 'detail') {
      rect(ctx, p.grass, x, y, 16, 16);
      if (tile === 'detail') {
        const scatter = [[0, 2, 9, 8], [6, 5, 10, 11], [1, 3, 14, 5], [3, 0, 11, 9]][seed % 4];
        blot(ctx, p.grassShade, x + scatter[0], y + scatter[1], scatter[2], scatter[3]);
      }
      for (let i = 0; i < (tile === 'detail' ? 4 : 2); i++) {
        const [tx, ty] = winds[(lane + i * 3) % winds.length];
        rect(ctx, i % 2 ? p.sprout : p.grassShade, x + tx, y + ty, 2, 1);
        if (seed % 8 === i) pack(ctx, p.darkGrass, x + tx, y + ty, [[0, -1, 1, 1], [1, 0, 1, 1], [2, -1, 1, 1]]);
      }
    } else if (tile === 'road' || tile === 'sand' || tile === 'cobble') {
      rect(ctx, tile === 'sand' ? p.roadLight : p.road, x, y, 16, 16);
      for (let i = 0; i < (tile === 'cobble' ? 8 : 4); i++) {
        const [tx, ty] = winds[(lane + i * 3) % winds.length];
        if (tile === 'cobble' && i % 2 === 0) {
          pack(ctx, p.roadShade, x + tx, y + ty, [[1, 0, 4, 3], [0, 1, 5, 1]]);
          rect(ctx, p.roadLight, x + tx + 1, y + ty, 3, 1);
        } else rect(ctx, i % 2 ? p.roadLight : p.roadShade, x + tx, y + ty, 1 + seed % 3, 1);
      }
      if (!isRoad(xi, yi - 1)) pack(ctx, p.roadShade, x, y, [[0, 0, 16, 1], [1, 1, 2, 1], [10, 1, 5, 1]]);
      if (!isRoad(xi, yi + 1)) pack(ctx, p.roadLight, x, y, [[0, 15, 16, 1], [2, 14, 4, 1], [11, 14, 2, 1]]);
      if (!isRoad(xi - 1, yi)) pack(ctx, p.roadShade, x, y, [[0, 0, 1, 16], [1, 5, 1, 3], [1, 13, 1, 2]]);
      if (!isRoad(xi + 1, yi)) pack(ctx, p.roadLight, x, y, [[15, 0, 1, 16], [14, 6, 1, 3], [14, 10, 1, 1]]);
    } else if (tile === 'water') {
      rect(ctx, p.water, x, y, 16, 16);
      const wet = (i: number, j: number) => ['water', 'bridge'].includes(map.tiles[j]?.[i]);
      if (!wet(xi - 1, yi)) {
        pack(ctx, p.roadShade, x, y, [[0, 0, 2, 16], [2, 3, 1, 9]]);
        pack(ctx, p.waterShade, x, y, [[3, 0, 2, 16], [5, 1, 1, 5], [5, 10, 1, 4]]);
        pack(ctx, p.waterLight, x, y, [[5, 5, 2, 4], [7, 7, 1, 2], [6, 15, 3, 1]]);
      }
      if (!wet(xi + 1, yi)) {
        pack(ctx, p.roadShade, x, y, [[14, 0, 2, 16], [13, 4, 1, 8]]);
        pack(ctx, p.waterShade, x, y, [[11, 0, 2, 16], [10, 8, 1, 3]]);
        pack(ctx, p.waterLight, x, y, [[11, 2, 2, 1], [10, 9, 2, 3]]);
      }
      if (!wet(xi, yi - 1)) pack(ctx, p.roadLight, x, y, [[0, 0, 16, 2], [2, 2, 2, 1], [8, 2, 5, 1]]);
      if (!wet(xi, yi + 1)) pack(ctx, p.waterShade, x, y, [[0, 14, 16, 2], [2, 13, 3, 1], [8, 13, 5, 1]]);
      pack(ctx, p.waterShade, x, y, [[6, 6, 6, 1], [8, 13, 4, 1]]);
    } else if (tile === 'bridge') {
      const vertical = map.region === 'puerto';
      rect(ctx, '#9c7751', x, y, 16, 16);
      for (let j = 0; j < 16; j += 4) {
        if (vertical) {
          rect(ctx, wood, x, y + j, 16, 1);
          rect(ctx, '#cba272', x + 1, y + j + 1, 14, 1);
          rect(ctx, '#7b603e', x + seed % 9, y + j + 3, 2, 1);
        } else {
          rect(ctx, wood, x + j, y, 1, 16);
          rect(ctx, '#cba272', x + j + 1, y + 1, 1, 14);
          rect(ctx, '#7b603e', x + j + 3, y + seed % 9, 1, 2);
        }
      }
      if (vertical) {
        rect(ctx, '#6c573c', x, y, 1, 16);
        rect(ctx, '#d3af78', x + 15, y, 1, 16);
      } else {
        if (map.tiles[yi - 1]?.[xi] !== 'bridge') pack(ctx, '#6c573c', x, y, [[0, 0, 16, 2], [1, 2, 3, 2], [13, 2, 3, 2]]);
        if (map.tiles[yi + 1]?.[xi] !== 'bridge') pack(ctx, '#d3af78', x, y, [[0, 14, 16, 2], [1, 12, 3, 2], [13, 12, 3, 2]]);
      }
    } else if (tile === 'floor') {
      rect(ctx, '#b08b5f', x, y, 16, 16);
      for (let i = 0; i < 4; i++) {
        rect(ctx, '#937052', x, y + i * 4, 16, 1);
        rect(ctx, '#c4a578', x, y + i * 4 + 1, 16, 1);
        rect(ctx, '#83634b', x + (seed + i * 31) % 16, y + i * 4, 1, 4);
      }
    } else if (tile === 'rug') {
      rect(ctx, '#8a544d', x, y, 16, 16);
      const edge = (i: number, j: number) => map.tiles[j]?.[i] !== 'rug';
      if (edge(xi, yi - 1)) pack(ctx, '#cfaa72', x, y, [[0, 1, 16, 1], [0, 3, 16, 1]]);
      if (edge(xi, yi + 1)) pack(ctx, '#cfaa72', x, y, [[0, 12, 16, 1], [0, 14, 16, 1]]);
      if (edge(xi - 1, yi)) pack(ctx, '#cfaa72', x, y, [[1, 0, 1, 16], [3, 0, 1, 16]]);
      if (edge(xi + 1, yi)) pack(ctx, '#cfaa72', x, y, [[12, 0, 1, 16], [14, 0, 1, 16]]);
      pack(ctx, '#ad705a', x, y, [[6, 7, 4, 2], [7, 6, 2, 4], [7, 7, 2, 2]]);
    } else {
      rect(ctx, '#333b36', x, y, 16, 16);
      if (yi < 3 && (xi > 0 && xi < map.width - 1)) {
        rect(ctx, '#c3a67a', x, y, 16, 16);
        pack(ctx, '#d9bb83', x, y, [[0, 2, 16, 1], [11, 9, 3, 2], [5, 12, 6, 1]]);
        pack(ctx, '#a48865', x, y, [[2, 6, 5, 1], [10, 14, 4, 1], [15, 0, 1, 16]]);
        if (yi === 2) pack(ctx, wood, x, y, [[0, 10, 16, 6], [0, 8, 16, 1]]);
      }
    }
  }
  return canvas;
}

function window(ctx: CanvasRenderingContext2D, x: number, y: number, w = 13, h = 15, shutters = true) {
  pack(ctx, '#7b624d', x, y, [[1, 0, w - 2, h], [0, 2, w, h - 2], [-2, h, w + 4, 2]]);
  rect(ctx, '#405754', x + 2, y + 2, w - 4, h - 4);
  rect(ctx, '#739891', x + 3, y + 3, w - 6, h - 7);
  pack(ctx, '#becaa0', x, y, [[3, 4, 2, 3], [w - 5, 3, 2, 2]]);
  pack(ctx, '#b79b68', x, y, [[Math.floor(w / 2), 2, 1, h - 3], [2, 7, w - 4, 1]]);
  rect(ctx, '#c8ac77', x - 1, y + h, w + 2, 1);
  if (!shutters) return;
  pack(ctx, '#70845a', x, y, [[-4, 2, 3, h - 2], [w + 1, 2, 3, h - 2]]);
  pack(ctx, '#a9a676', x, y, [[-4, 3, 2, 1], [-4, 7, 2, 1], [-4, 11, 2, 1], [w + 2, 3, 2, 1], [w + 2, 7, 2, 1], [w + 2, 11, 2, 1]]);
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, p: Palette, region: RegionId) {
  const x = b.x * TILE + 2;
  const y = b.y * TILE - 15;
  const w = b.w * TILE - 4;
  const h = b.h * TILE + 13;
  const base = y + h;
  const rise = Math.floor(h * .57);
  const doorX = (b.x + b.door) * TILE + 8;
  const roof = b.shade === 3 ? ['#6e8266', '#495b53', '#98a077'] : b.shade === 2 ? ['#ad7354', '#775747', '#c6936d'] : b.shade === 1 ? [p.roof[0], p.roof[1], p.roof[2]] : p.roof;
  const gable = Math.min(23, Math.floor(w / 3));
  const pad = 4;
  ellipse(ctx, shade, x - 6, base - 10, w + 19, 17);
  rect(ctx, shade, x + w - 4, y + rise - 1, 10, h - rise + 3);
  rect(ctx, '#776853', x - 1, y + rise - 2, w + 2, h - rise + 2);
  rect(ctx, p.wall[0], x + 1, y + rise, w - 2, h - rise - 2);
  rect(ctx, p.wall[2], x + 2, y + rise + 2, 3, h - rise - 4);
  rect(ctx, p.wall[1], x + w - 7, y + rise + 2, 6, h - rise - 3);
  rect(ctx, p.wall[1], x + 1, y + rise + 1, w - 2, 6);
  rect(ctx, p.wall[1], x, base - 5, w, 4);
  rect(ctx, p.wall[2], x + 1, base - 6, w - 2, 1);
  for (let i = 0; i < w - 8; i += 9) {
    rect(ctx, '#a18b68', x + 3 + i, base - 4, 1, 3);
    if ((i / 9) % 2 === 0) rect(ctx, p.wall[1], x + 3 + i, y + rise + 12 + (i * 7) % Math.max(4, h - rise - 23), 4, 1);
  }
  poly(ctx, roof[1], x, y, [[-pad, rise + 1], [gable - 3, 2], [w - gable - 7, 2], [w + pad, rise], [w + pad, rise + 4], [-pad, rise + 4]]);
  poly(ctx, roof[0], x, y + 1, [[-2, rise - 1], [gable, 3], [w - gable - 7, 3], [w - gable + 6, rise - 1]]);
  poly(ctx, roof[1], x, y + 1, [[w - gable - 7, 3], [w - 6, 10], [w + 2, rise - 1], [w - gable + 4, rise - 1]]);
  const ridgeEnd = w - gable - 7;
  for (let row = 8; row < rise - 2; row += 4) {
    const t = (row - 3) / (rise - 4);
    const left = Math.round(gable - (gable + 2) * t);
    const right = Math.round(ridgeEnd + (gable + 2) * t);
    const face = Math.round(ridgeEnd + 13 * t);
    rect(ctx, roof[1], x + left + 1, y + row, right - left - 1, 1);
    rect(ctx, roof[2], x + left + 1, y + row + 1, face - left - 2, 1);
    rect(ctx, '#3f39272e', x + face + 1, y + row + 1, right - face, 1);
    for (let col = left + ((row / 4) % 2) * 3 + 2; col < right - 1; col += 7) {
      rect(ctx, roof[1], x + col, y + row - 2, 1, 2);
      if ((col + row) % 3 === 0) rect(ctx, roof[2], x + col + 1, y + row + 2, 3, 1);
    }
  }
  rect(ctx, roof[2], x + gable - 2, y + 3, ridgeEnd - gable + 3, 2);
  rect(ctx, roof[2], x - 3, y + rise, w + 5, 1);
  rect(ctx, '#725341', x - 4, y + rise + 3, w + 8, 2);
  for (let i = 1; i < w - 4; i += 7) rect(ctx, '#84634a', x + i, y + rise + 5, 3, 2);
  if (b.type !== 'tower') {
    const chimneyX = x + gable + 9;
    const chimneyY = y + Math.floor(rise * .22) - 10;
    pack(ctx, '#775448', chimneyX, chimneyY, [[0, 0, 9, 15], [-1, 0, 11, 3]]);
    pack(ctx, '#d1a27c', chimneyX, chimneyY, [[0, 3, 5, 10], [-1, 0, 11, 1], [0, 7, 5, 1]]);
    rect(ctx, '#563c38', chimneyX + 2, chimneyY + 1, 6, 1);
  }
  const doorW = 14;
  const doorY = base - 24;
  pack(ctx, '#73604b', doorX - 9, doorY - 2, [[3, 0, 12, 2], [1, 2, 16, 4], [0, 6, 18, 21]]);
  pack(ctx, b.type === 'shop' ? '#546c61' : '#765745', doorX - 7, doorY, [[3, 0, 8, 3], [1, 3, 12, 3], [0, 6, doorW, 18]]);
  pack(ctx, b.type === 'shop' ? '#91a583' : '#ae825b', doorX - 7, doorY, [[2, 5, 1, 17], [5, 5, 1, 17], [9, 5, 1, 17], [0, 17, 13, 1]]);
  rect(ctx, '#e5c470', doorX + 3, base - 11, 2, 2);
  rect(ctx, '#d0b78b', doorX - 10, base - 1, 20, 2);
  rect(ctx, '#977e5b', doorX - 11, base + 1, 22, 2);
  if (w > 65) {
    window(ctx, x + 12, base - 25);
    window(ctx, x + w - 27, base - 25);
  } else if (b.type === 'tower') {
    window(ctx, x + Math.floor(w / 2) - 6, y + 20, 11, 12, false);
    pack(ctx, roof[1], x + Math.floor(w / 2), y, [[-1, -8, 2, 11], [0, -8, 8, 3]]);
    rect(ctx, '#dfb77b', x + Math.floor(w / 2) + 1, y - 7, 8, 3);
  }
  if (b.type === 'inn') {
    const signX = doorX + 13;
    pack(ctx, '#644a38', signX, doorY - 8, [[0, 0, 2, 12], [1, 0, 17, 2], [4, 3, 1, 3], [15, 3, 1, 3], [2, 5, 16, 10]]);
    pack(ctx, '#cfb37d', signX, doorY - 8, [[3, 6, 14, 8], [8, 8, 4, 4], [7, 12, 6, 1]]);
    pack(ctx, '#826246', signX, doorY - 8, [[8, 8, 4, 3], [7, 11, 6, 1], [9, 12, 2, 1]]);
  }
  if (b.type === 'shop') {
    const sx = x + w - 30;
    const sy = base - 28;
    rect(ctx, '#775345', sx - 2, sy, 25, 2);
    for (let i = 0; i < 6; i++) rect(ctx, i % 2 ? '#d6c182' : '#718765', sx - 2 + i * 4, sy + 2, 4, 6 + i % 2);
    rect(ctx, '#a37350', sx - 2, sy + 7, 24, 1);
  }
  if (b.type === 'manor') for (let i = 7; i < w - 7; i += 25) {
    if (Math.abs(x + i - doorX) > 20) window(ctx, x + i, base - 28, 11, 19, false);
  }
  if (region === 'alba' && b.type === 'tower') {
    const tx = x + Math.floor(w / 2);
    pack(ctx, '#593e30', tx, y, [[-7, 21, 14, 10], [-4, 19, 8, 3], [-4, 31, 8, 2]]);
    pack(ctx, '#e2b76a', tx, y, [[-1, 21, 2, 2], [-3, 23, 6, 4], [-5, 27, 10, 2], [0, 29, 2, 1]]);
    pack(ctx, '#a57d4c', tx, y, [[2, 23, 1, 4], [3, 25, 1, 2], [-4, 28, 8, 1]]);
  }
  if (region === 'bosque') {
    for (let i = 3; i < w - 2; i += 7) {
      const tx = x + i;
      if (Math.abs(tx - doorX) > 18 && (i < 9 || i > w - 11)) pack(ctx, '#8a775e', tx, base, [[0, -23, 1, 14], [2, -19, 1, 7], [4, -16, 1, 5]]);
    }
    pack(ctx, p.canopy[1], x, y, [[-2, rise, 2, 20], [0, rise + 3, 3, 7], [2, rise + 11, 2, 7], [w - 4, h - 8, 6, 4], [w - 7, h - 5, 7, 2]]);
  }
  if (region === 'puerto' && b.type === 'tower') {
    const tx = x + Math.floor(w / 2);
    pack(ctx, '#e9dcc2', tx, y, [[-10, 5, 20, 11], [-6, 3, 12, 2]]);
    pack(ctx, '#e9bd69', tx, y, [[-8, 7, 16, 6], [-5, 6, 11, 1]]);
    pack(ctx, '#655e58', tx, y, [[-10, 5, 20, 2], [-10, 13, 20, 2], [0, 7, 1, 6], [-8, 7, 1, 6], [7, 7, 1, 6]]);
  }
  if (region === 'sierra') {
    const snow = '#e5dfcd';
    poly(ctx, snow, x, y, [[gable - 2, 3], [ridgeEnd + 2, 3], [ridgeEnd + 6, 12], [ridgeEnd - 2, 10], [ridgeEnd - 10, 15], [gable + 2, 10], [gable - 6, 12]]);
    pack(ctx, '#c7c5bb', x, y, [[gable - 2, 5, 13, 1], [ridgeEnd - 4, 4, 6, 2], [ridgeEnd - 13, 9, 9, 1]]);
  }
  if (region === 'castillo' && b.type === 'manor') {
    for (const edge of [x + 8, x + w - 28]) {
      const top = y + 19;
      pack(ctx, '#64616e', edge, top, [[0, 0, 19, 49], [-2, 4, 23, 5]]);
      pack(ctx, '#b6ad98', edge, top, [[1, 8, 17, 40], [0, 0, 5, 8], [7, 0, 5, 8], [14, 0, 5, 8]]);
      pack(ctx, '#e1d5b5', edge, top, [[0, 0, 4, 1], [7, 0, 4, 1], [14, 0, 4, 1], [1, 10, 16, 1], [1, 20, 16, 1], [1, 34, 16, 1]]);
      pack(ctx, '#84796e', edge, top, [[1, 14, 16, 1], [1, 26, 16, 1], [1, 40, 16, 1], [5, 15, 1, 5], [11, 21, 1, 5], [6, 34, 1, 6], [12, 41, 1, 5]]);
      pack(ctx, '#514b57', edge, top, [[8, 13, 4, 12], [7, 15, 6, 7]]);
    }
  }
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, p: Palette, variant: number, pine = false, palm = false) {
  const [dark, mid, main, light] = p.canopy;
  ellipse(ctx, shade, x - 14, y - 6, 33, 10);
  if (palm) {
    pack(ctx, bark, x, y, [[-2, -27, 4, 26], [-4, -34, 5, 12], [1, -14, 3, 14]]);
    pack(ctx, lightWood, x, y, [[-3, -31, 2, 9], [-1, -22, 2, 6], [1, -15, 2, 12]]);
    for (let i = 0; i < 6; i++) rect(ctx, bark, x - 2 + Math.floor(i / 2), y - 29 + i * 5, 4, 1);
    poly(ctx, dark, x, y, [[-26, -26], [-24, -34], [-14, -38], [-8, -37], [-13, -46], [-10, -47], [-1, -41], [7, -46], [15, -44], [23, -37], [25, -25], [21, -28], [17, -35], [5, -37], [12, -34], [15, -26], [14, -17], [10, -21], [7, -30], [0, -33], [-10, -28], [-12, -20], [-16, -19], [-15, -31], [-21, -29]]);
    poly(ctx, main, x, y, [[-24, -28], [-21, -34], [-14, -37], [-4, -36], [-11, -44], [-3, -41], [4, -38], [10, -44], [17, -42], [22, -36], [23, -29], [18, -35], [10, -38], [3, -37], [11, -32], [13, -25], [13, -20], [8, -29], [0, -34], [-9, -30], [-15, -23], [-13, -32], [-6, -35], [-15, -35]]);
    pack(ctx, light, x, y, [[-21, -34, 7, 1], [-15, -36, 9, 1], [10, -42, 7, 1], [18, -39, 3, 1], [-8, -43, 4, 1], [6, -32, 3, 1]]);
    return;
  }
  if (pine) {
    pack(ctx, bark, x, y, [[-3, -13, 7, 13], [-5, -3, 11, 3]]);
    rect(ctx, lightWood, x - 2, y - 12, 2, 9);
    for (let i = 0; i < 3; i++) {
      const offset = i * 9;
      const w = 10 + (2 - i) * 4;
      poly(ctx, dark, x, y - offset, [[0, -28], [-w, -9], [-w + 1, -6], [w - 2, -6], [w, -9]]);
      poly(ctx, i % 2 ? main : mid, x, y - offset, [[-1, -26], [-w + 1, -9], [-2, -9], [1, -7], [w - 2, -10]]);
      pack(ctx, light, x, y - offset, [[-5, -17, 3, 1], [-8, -14, 4, 1], [-10, -11, 4, 1]]);
    }
    return;
  }
  pack(ctx, bark, x, y, [[-3, -20, 7, 19], [-4, -5, 10, 4], [-6, -3, 3, 2], [5, -2, 3, 2]]);
  pack(ctx, '#98734b', x, y, [[-2, -15, 2, 12], [1, -13, 1, 10], [-4, -3, 3, 1]]);
  const w = variant === 1 ? 34 : variant === 2 ? 43 : 39;
  const left = x - Math.floor(w / 2);
  const top = y - (variant === 1 ? 37 : 42);
  const h = y - top - 10;
  ellipse(ctx, dark, left + 1, top + 4, w - 1, h - 2);
  ellipse(ctx, mid, left, top + 2, w - 2, h - 5);
  ellipse(ctx, main, left + 1, top, w - 4, h - 7);
  ellipse(ctx, light, left + 5, top + 2, 20, 13);
  ellipse(ctx, main, left + 18, top + 4, w - 19, 13);
  ellipse(ctx, light, left + 19, top + 2, 12, 8);
  ellipse(ctx, mid, left + 16, top + 15, w - 18, 10);
  ellipse(ctx, main, left + 5, top + 12, 18, 11);
  ellipse(ctx, mid, left + 2, top + 19, 17, 9);
  ellipse(ctx, main, left + 11, top + 15, 15, 8);
  pack(ctx, light, left, top, [[10, 5, 5, 1], [8, 7, 3, 2], [20, 5, 5, 1], [27, 8, 4, 2], [12, 14, 5, 1], [6, 13, 3, 1], [24, 13, 3, 1]]);
  pack(ctx, dark, left, top, [[4, h - 8, 4, 1], [12, h - 5, 6, 1], [20, h - 7, 4, 1], [28, h - 10, 5, 1]]);
  if (variant === 2 || variant === 3) {
    const fruit = variant === 2 ? '#ceb65f' : '#ab7952';
    pack(ctx, fruit, left, top, [[8, 13, 2, 2], [22, 13, 2, 2], [28, 16, 2, 2], [13, 21, 2, 2], [30, 10, 1, 2]]);
  }
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, p: Palette) {
  pack(ctx, p.darkGrass, x, y, [[0, -5, 1, 6], [-2, -2, 2, 1], [1, -3, 2, 1]]);
  pack(ctx, color, x, y, [[-1, -7, 3, 3], [-2, -6, 5, 1]]);
  rect(ctx, '#fff0b8', x, y - 6, 1, 1);
}
function drawDecor(ctx: CanvasRenderingContext2D, d: Decoration, p: Palette, tick: number) {
  const x = d.x * TILE + 8;
  const y = (d.y + 1) * TILE - 2;
  const v = d.shade ?? 0;
  const [dark, mid, main, light] = p.canopy;
  if (d.type === 'tree' || d.type === 'pine' || d.type === 'palm') {
    drawTree(ctx, x, y, p, v, d.type === 'pine', d.type === 'palm');
  } else if (d.type === 'bush') {
    ellipse(ctx, shade, x - 10, y - 3, 20, 6);
    ellipse(ctx, dark, x - 9, y - 9, 18, 9);
    ellipse(ctx, mid, x - 8, y - 12, 16, 10);
    ellipse(ctx, main, x - 6, y - 12, 13, 8);
    pack(ctx, light, x, y, [[-4, -10, 4, 1], [1, -8, 5, 1], [-6, -6, 3, 1]]);
    if (v === 2) pack(ctx, p.flower, x, y, [[-4, -7, 2, 2], [3, -6, 2, 1], [1, -9, 1, 2]]);
  } else if (d.type === 'flower') {
    const wobble = tick % 7 === (d.x + d.y) % 7 ? 1 : 0;
    flower(ctx, x - 4 + wobble, y - 2, [p.flower, '#e5d8ad', '#daa797', '#efe7b1'][v], p);
    flower(ctx, x + 3, y - 4, ['#e8d698', p.flower, '#e4d3bc', '#d89e75'][v], p);
    rect(ctx, p.darkGrass, x + 1, y - 1, 3, 1);
  } else if (d.type === 'rock') {
    ellipse(ctx, shade, x - 7, y - 2, 16, 5);
    poly(ctx, '#676f62', x, y, [[-7, -1], [-7, -5], [-3, -10], [3, -11], [7, -7], [8, -2], [4, 0]]);
    poly(ctx, '#a2a18a', x, y, [[-6, -4], [-3, -9], [3, -10], [6, -7], [3, -5], [-1, -6]]);
    pack(ctx, '#c9c3a2', x, y, [[-2, -9, 4, 1], [-4, -7, 3, 1]]);
    pack(ctx, p.grassShade, x, y, [[-7, -1, 5, 1], [-5, -3, 2, 2], [2, -2, 3, 1]]);
  } else if (d.type === 'fountain') {
    const fx = x + 8;
    ellipse(ctx, shade, fx - 29, y - 11, 62, 19);
    ellipse(ctx, '#716f60', fx - 28, y - 13, 56, 20);
    ellipse(ctx, '#a9a58a', fx - 28, y - 16, 56, 19);
    ellipse(ctx, '#e4d4ae', fx - 27, y - 19, 54, 19);
    ellipse(ctx, p.waterShade, fx - 22, y - 17, 44, 16);
    ellipse(ctx, p.water, fx - 21, y - 15, 42, 13);
    pack(ctx, p.waterLight, fx, y, [[-17, -10, 10, 1], [5, -8, 10, 1], [-7, -5, 6, 1], [14, -12, 3, 1], [-3, -14, 8, 1]]);
    for (let i = -21; i <= 21; i += 7) rect(ctx, '#ddd1a6', fx + i, y + (Math.abs(i) < 16 ? 2 : -1), 4, 1);
    pack(ctx, '#8b8873', fx, y, [[-6, -16, 12, 5], [-4, -27, 8, 15], [-9, -30, 18, 4], [-5, -35, 10, 6]]);
    pack(ctx, '#d9ca9f', fx, y, [[-4, -16, 8, 2], [-3, -26, 3, 10], [-8, -30, 16, 2], [-4, -34, 7, 2]]);
    rect(ctx, '#e8dfbf', fx, y - 36, 2, 5);
    for (let i = 0; i < 6; i++) {
      const step = (tick + i * 2) % 12;
      const dx = i % 2 === 0 ? -step - 2 : step + 2;
      rect(ctx, i % 2 ? '#b6d5cc' : p.waterLight, fx + dx, y - 34 + Math.round(step ** 2 / 7), step % 3 ? 1 : 2, 2);
    }
  } else if (d.type === 'fence') {
    pack(ctx, shade, x, y, [[-8, -2, 16, 3], [-8, -12, 3, 11], [5, -12, 3, 11]]);
    pack(ctx, wood, x, y, [[-8, -7, 16, 4], [-7, -12, 3, 13], [5, -12, 3, 13]]);
    pack(ctx, lightWood, x, y, [[-8, -7, 16, 1], [-7, -10, 1, 10], [5, -10, 1, 10], [-6, -12, 2, 1], [6, -12, 2, 1]]);
  } else if (d.type === 'post') {
    pack(ctx, bark, x, y, [[-1, -12, 3, 13], [-7, -16, 14, 7], [-6, -17, 12, 9]]);
    pack(ctx, lightWood, x, y, [[-6, -16, 12, 5], [0, -8, 1, 8]]);
    pack(ctx, '#d1b87f', x, y, [[-5, -16, 9, 1], [-5, -13, 8, 1]]);
    if (v === 3) rect(ctx, '#efe0a5', x + 4, y - 14, 2, 2);
  } else if (d.type === 'planter') {
    ellipse(ctx, shade, x - 8, y - 2, 18, 5);
    pack(ctx, '#8c5e49', x, y, [[-6, -5, 12, 6], [-8, -7, 16, 3]]);
    pack(ctx, '#c78c60', x, y, [[-7, -7, 14, 1], [-5, -3, 10, 2]]);
    flower(ctx, x - 4, y - 6, p.flower, p);
    flower(ctx, x + 2, y - 7, '#eac194', p);
    rect(ctx, p.canopy[2], x + 4, y - 8, 3, 2);
  } else if (d.type === 'crate') {
    ellipse(ctx, shade, x - 9, y - 2, 21, 6);
    pack(ctx, '#715441', x, y, [[-9, -10, 18, 12], [-8, -13, 16, 7]]);
    rect(ctx, v === 3 ? '#ac8052' : '#b68f5d', x - 8, y - 10, 16, 10);
    rect(ctx, '#d6aa69', x - 7, y - 12, 14, 3);
    pack(ctx, '#87674b', x, y, [[-8, -8, 16, 1], [-8, -4, 16, 1], [-7, -9, 2, 9], [6, -9, 2, 9]]);
    if (v === 3) pack(ctx, '#eed082', x, y, [[-1, -8, 3, 4], [-3, -10, 7, 1], [-2, -3, 4, 1]]);
  } else if (d.type === 'counter' || d.type === 'table') {
    const w = d.type === 'table' ? 25 : 19;
    const left = x - Math.floor(w / 2);
    pack(ctx, bark, left, y, [[0, -11, w, 9], [2, -4, 3, 6], [w - 5, -4, 3, 6]]);
    pack(ctx, '#b59065', left, y, [[0, -13, w, 6], [1, -7, w - 2, 1], [2, -2, 1, 4], [w - 5, -2, 1, 4]]);
    rect(ctx, '#d1ad77', left + 1, y - 13, w - 2, 1);
    if (d.type === 'table') {
      rect(ctx, '#dfce99', x - 4, y - 12, 8, 3);
      rect(ctx, '#a66551', x, y - 15, 4, 3);
    }
  } else if (d.type === 'bed') {
    pack(ctx, bark, x, y, [[-10, -22, 20, 24], [-11, -23, 2, 25], [9, -23, 2, 25]]);
    pack(ctx, '#b29865', x, y, [[-9, -19, 18, 19], [-10, -22, 20, 2], [-10, 0, 20, 2]]);
    pack(ctx, '#dfd1ac', x, y, [[-7, -18, 14, 5], [-7, -13, 14, 2]]);
    pack(ctx, '#8b9c7b', x, y, [[-8, -11, 16, 10], [-7, -9, 14, 2]]);
    pack(ctx, '#b1b994', x, y, [[-7, -10, 14, 2], [-6, -7, 1, 4], [6, -7, 1, 4]]);
  } else if (d.type === 'shelf') {
    pack(ctx, bark, x, y, [[-10, -23, 20, 24], [-11, -24, 22, 2]]);
    rect(ctx, lightWood, x - 8, y - 22, 16, 21);
    for (let i = 0; i < 2; i++) {
      const sy = y - 20 + i * 9;
      rect(ctx, '#66634d', x - 7, sy, 14, 8);
      for (let j = 0; j < 4; j++) rect(ctx, ['#a95f4e', '#7d8971', '#dbc08a', '#a38d6f'][(i + j + v) % 4], x - 6 + (j * 3), sy + j % 2, 2, 7 - j % 2);
      rect(ctx, '#cfaa73', x - 8, sy + 7, 16, 1);
    }
  } else if (d.type === 'lantern') {
    pack(ctx, '#78583e', x, y, [[-3, -20, 6, 8], [-1, -23, 2, 12], [-4, -19, 8, 1], [-4, -13, 8, 1]]);
    rect(ctx, tick % 5 ? '#eacc75' : '#ffefab', x - 2, y - 18, 4, 4);
    rect(ctx, '#fdf1af', x, y - 17, 1, 2);
  } else if (d.type === 'bunting') {
    for (let i = 0; i < 42; i++) {
      const sy = y - 27 + Math.round(7 * Math.sin(i / 42 * Math.PI));
      rect(ctx, '#735f48', x - 21 + i, sy, 1, 1);
      if (i % 7 === 1) poly(ctx, ['#a8604d', '#e1b667', '#698866', '#d9c9a3'][Math.floor(i / 7) % 4], x - 21 + i, sy, [[0, 1], [6, 1], [3 + tick % 2, 6]]);
    }
    pack(ctx, wood, x, y, [[-21, -29, 2, 28], [20, -29, 2, 28]]);
  } else if (d.type === 'market') {
    ellipse(ctx, shade, x - 17, y - 5, 35, 10);
    pack(ctx, bark, x, y, [[-13, -27, 2, 26], [11, -27, 2, 26], [-14, -11, 28, 10]]);
    pack(ctx, lightWood, x, y, [[-14, -12, 28, 3], [-12, -8, 24, 1], [-12, -3, 24, 1]]);
    for (let i = 0; i < 7; i++) {
      const sx = x - 17 + i * 5;
      const c = i % 2 ? '#efcd8f' : ['#a95e4d', '#74865e', '#75909e', '#b58154'][v];
      rect(ctx, c, sx, y - 28, 5, 9 + i % 2);
      rect(ctx, '#b29365', sx + 2, y - 19, 3, 2);
    }
    pack(ctx, p.flower, x, y, [[-8, -14, 5, 2], [2, -15, 3, 3], [7, -14, 3, 2]]);
  } else if (d.type === 'boat') {
    const z = y + Number(tick % 8 < 4);
    poly(ctx, '#755949', x, z, [[-17, -8], [-13, -2], [12, -2], [19, -9], [12, -7], [-11, -7]]);
    pack(ctx, '#c39463', x, z, [[-12, -6, 23, 2], [-8, -9, 8, 2], [3, -9, 7, 2], [0, -25, 2, 20]]);
    poly(ctx, '#e8d2a0', x, z, [[1, -24], [12, -10], [2, -10]]);
    pack(ctx, p.waterLight, x, z, [[-17, -1, 9, 1], [9, 0, 8, 1]]);
  } else if (d.type === 'banner') {
    pack(ctx, bark, x, y, [[-1, -30, 3, 30], [-9, -27, 18, 2]]);
    poly(ctx, '#8f606b', x, y, [[-8, -25], [9, -25], [9, -8], [0, -12], [-8, -8]]);
    pack(ctx, '#d7b571', x, y, [[-7, -24, 14, 1], [-7, -22, 1, 11], [7, -22, 1, 11], [-1, -20, 3, 5], [-3, -18, 7, 1]]);
  } else if (d.type === 'crop') {
    blot(ctx, p.roadShade, x - 9, y - 12, 18, 14);
    pack(ctx, p.road, x, y, [[-7, -10, 14, 1], [-7, -5, 14, 1], [-7, 0, 14, 1]]);
    for (let i = 0; i < 3; i++) {
      const sx = x - 5 + i * 5;
      pack(ctx, p.darkGrass, sx, y, [[0, -9, 1, 6], [-2, -8, 2, 2], [1, -9, 2, 2], [0, -3, 1, 5], [-2, -2, 2, 1], [1, -3, 2, 2]]);
      pack(ctx, p.sprout, sx, y, [[-2, -9, 2, 1], [1, -10, 2, 1], [-1, -4, 2, 1]]);
      if (v % 2) rect(ctx, '#bd8059', sx, y - 2, 2, 2);
    }
  } else if (d.type === 'cliff') {
    const offset = v - 2;
    poly(ctx, '#626b60', x, y, [[-12, 2], [-12, -17], [-7, -22 - offset], [7, -23 - offset], [12, -18], [12, 0], [6, 3]]);
    poly(ctx, '#9b9c87', x, y, [[-10, -17], [-6, -22 - offset], [6, -23 - offset], [11, -18], [7, -13], [1, -15], [-6, -13]]);
    pack(ctx, '#788071', x, y, [[-10, -15, 3, 11], [-5, -13, 2, 14], [1, -13, 3, 13], [8, -15, 2, 13]]);
    pack(ctx, '#cbc5aa', x, y, [[-5, -21, 7, 1], [3, -20, 5, 1], [-8, -18, 4, 1]]);
  } else if (d.type === 'arch') {
    pack(ctx, '#655d4b', x, y, [[-15, -31, 6, 34], [9, -31, 6, 34], [-15, -35, 30, 5], [-11, -37, 22, 4], [-10, -30, 3, 4], [7, -30, 3, 4]]);
    pack(ctx, '#b2a484', x, y, [[-15, -34, 29, 2], [-14, -30, 4, 29], [10, -29, 4, 28], [-11, -36, 22, 1], [-11, -30, 3, 2], [8, -30, 3, 2]]);
    pack(ctx, '#dad0a9', x, y, [[-14, -30, 2, 29], [10, -28, 2, 26], [-9, -36, 17, 1]]);
    pack(ctx, '#827b66', x, y, [[-15, -21, 6, 1], [-15, -12, 6, 1], [-15, -4, 6, 1], [9, -19, 6, 1], [9, -10, 6, 1], [9, -3, 6, 1]]);
  } else if (d.type === 'pedestal') {
    ellipse(ctx, shade, x - 12, y - 4, 28, 8);
    pack(ctx, '#686c66', x, y, [[-12, -4, 24, 6], [-9, -9, 18, 6], [-6, -20, 12, 12], [-10, -23, 20, 4]]);
    pack(ctx, '#b3ad96', x, y, [[-12, -4, 24, 2], [-9, -9, 18, 2], [-6, -19, 3, 10], [-9, -23, 18, 2]]);
    pack(ctx, '#e2c68f', x, y, [[-5, -28, 12, 5], [-4, -29, 10, 1], [-1, -28, 1, 5], [-4, -27, 3, 1], [1, -26, 4, 1]]);
  }
}

const SKINS = [['#a97554', '#e7af80', '#f4c795'], ['#8e5c47', '#bd855d', '#dca873'], ['#794e3d', '#a77554', '#be8a67'], ['#aa775b', '#f0ba92', '#f9d2a7']] as const;
const HAIR = [['#393730', '#5c4436'], ['#4d3933', '#80563d'], ['#313a33', '#555945'], ['#6a5048', '#a07d61'], ['#665348', '#b49b76']] as const;
const COATS = [['#456c60', '#759b7b', '#b9c397'], ['#8d5147', '#be7460', '#e2a779'], ['#536681', '#788e9c', '#abc0ba'], ['#845a66', '#b07d85', '#d4a59c'], ['#775b3d', '#ac8656', '#dcb777'], ['#4c5149', '#767c68', '#aca58b'], ['#285443', '#4b8a6d', '#90b69b']] as const;

function nameValue(name: string) {
  let value = 0;
  for (const char of name) value = (value * 17 + char.charCodeAt(0)) % 1829;
  return value;
}
const PLAYER_COATS = { apprentice: 0, indigo: 2, saffron: 4, jade: 6 } as const;
const ACACIO = 'Don Acacio';
const ACACIO_COAT = ['#2d5352', '#3e7571', '#d6bc77'] as const;
const ACACIO_HAIR = ['#7b7771', '#dedbd0'] as const;


function personStyle(name: string, role = '', outfit = '') {
  const seed = nameValue(name);
  const player = role === 'player';
  let coatIndex = seed % COATS.length;
  if (player) coatIndex = PLAYER_COATS[outfit as keyof typeof PLAYER_COATS] ?? PLAYER_COATS.apprentice;
  else if (role === 'mentor' || name === 'Inés') coatIndex = 3;
  else if (role === 'rival' || name === 'Luz') coatIndex = 1;
  else if (role === 'master') coatIndex = 4;
  else if (role === 'observe') coatIndex = 2;
  else if (role === 'resident' && coatIndex === 2) coatIndex = 0;
  return {
    skin: SKINS[player ? 1 : seed % SKINS.length],
    hair: name === ACACIO ? ACACIO_HAIR : HAIR[player ? 2 : name === 'Inés' ? 4 : seed % HAIR.length],
    coat: name === ACACIO ? ACACIO_COAT : COATS[coatIndex],
    hat: player || role === 'shop' || role === 'inn' || role === 'master' && name !== ACACIO && name !== 'Inés',
    long: name === ACACIO || name === 'Inés' || name === 'Luz' || !player && seed % 3 === 2,
  };
}

type RenderActor = { x: number; y: number; face: Direction; walk: number; name: string; role?: string; outfit?: string };
function drawActor(ctx: CanvasRenderingContext2D, a: RenderActor, time: number) {
  const x = Math.round(a.x * TILE + 8);
  const ground = Math.round((a.y + 1) * TILE - 2);
  const steps = [0, -2, 0, 2];
  const stride = steps[a.walk % steps.length];
  const y = ground + (stride ? -1 : 0) + Number(a.role !== 'player' && Math.floor(time / 590 + nameValue(a.name)) % 9 === 7 ? -1 : 0);
  const [skinShade, skin, skinLight] = personStyle(a.name, a.role, a.outfit).skin;
  const { coat, hair, hat, long } = personStyle(a.name, a.role, a.outfit);
  ellipse(ctx, 'rgba(33,43,34,.30)', x - 8, ground - 2, 16, 5);
  const [dark, main, light] = coat;
  const back = a.face === 'up';
  const side = a.face === 'left' || a.face === 'right';
  const sign = a.face === 'left' ? -1 : 1;
  pack(ctx, '#3c403b', x, y, [[-5, -6, 10, 3], [-5, -4 + Math.min(0, stride), 4, 4], [1, -4 + Math.min(0, -stride), 4, 4]]);
  pack(ctx, '#69675b', x, y, [[-4, -3 + Math.min(0, stride), 2, 2], [2, -3 + Math.min(0, -stride), 2, 2]]);
  pack(ctx, outline, x, y, [[-5, -13, 10, 8], [-7, -12, 14, 5], [-6, -8, 12, 3]]);
  pack(ctx, dark, x, y, [[-5, -11, 10, 5], [-6, -11, 2, 4], [4, -11, 2, 4]]);
  pack(ctx, main, x, y, [[-4, -12, 8, 5], [-3, -7, 6, 1]]);
  if (back) pack(ctx, light, x, y, [[-3, -11, 6, 1], [-3, -10, 1, 3], [2, -10, 1, 3]]);
  else pack(ctx, light, x, y, [[-2, -12, 4, 2], [0, -10, 1, 3], [-3, -7, 6, 1]]);
  if (stride || side) rect(ctx, skinShade, x + (side ? sign * 5 : stride < 0 ? -6 : 5), y - 8, 2, 2);
  pack(ctx, outline, x, y, [[-4, -25, 8, 2], [-6, -23, 12, 3], [-7, -20, 14, 5], [-6, -15, 12, 2], [-4, -13, 8, 1]]);
  pack(ctx, hair[0], x, y, [[-4, -24, 8, 3], [-6, -21, 12, 5], [-5, -16, 10, 2]]);
  pack(ctx, hair[1], x, y, [[-3, -23, 7, 2], [-5, -21, 4, 1], [2, -21, 3, 2]]);
  if (long) pack(ctx, hair[0], x, y, [[-6, -17, 2, 6], [4, -17, 2, 6], [-5, -11, 1, 1], [4, -11, 1, 1]]);
  if (!back) {
    if (side) {
      const sx = sign > 0 ? x : x - 5;
      pack(ctx, skinShade, sx, y, [[1, -20, 4, 5], [0, -18, 6, 3], [1, -15, 4, 2]]);
      pack(ctx, skin, sx, y, [[1, -19, 4, 3], [2, -16, 3, 1]]);
      rect(ctx, '#343c35', x + sign * 3, y - 18, 1, 2);
    } else {
      pack(ctx, skinShade, x, y, [[-4, -20, 8, 6], [-5, -18, 10, 2], [-3, -14, 6, 1]]);
      pack(ctx, skin, x, y, [[-3, -20, 6, 5], [-4, -18, 8, 2]]);
      pack(ctx, skinLight, x, y, [[-2, -20, 4, 1], [-1, -17, 2, 1]]);
      if (a.role === 'player' || Math.floor(time / 200 + nameValue(a.name)) % 23 !== 14) pack(ctx, '#303a33', x, y, [[-3, -18, 1, 2], [3, -18, 1, 2]]);
      else pack(ctx, '#665343', x, y, [[-3, -17, 2, 1], [2, -17, 2, 1]]);
    }
  }
  if (a.name === ACACIO) {
    pack(ctx, dark, x, y, [[-5, -7, 10, 3], [-6, -5, 12, 3]]);
    pack(ctx, main, x, y, [[-4, -7, 8, 3], [-4, -4, 8, 1]]);
    pack(ctx, light, x, y, [[-6, -4, 12, 1], [-5, -9, 1, 3], [4, -9, 1, 3]]);
    if (!back) {
      const beardX = side ? x + sign * 2 : x;
      pack(ctx, ACACIO_HAIR[0], beardX, y, [[-4, -15, 8, 4], [-2, -11, 4, 2]]);
      pack(ctx, '#eee8d7', beardX, y, [[-3, -15, 6, 2], [-2, -13, 4, 4], [-1, -9, 2, 1]]);
    }
    pack(ctx, '#6d4a3f', x, y, [[4, -11, 6, 5], [5, -12, 5, 1]]);
    pack(ctx, '#daca9d', x, y, [[5, -11, 4, 1], [9, -10, 1, 3]]);
  }
  if (hat) {
    const hatC = a.role === 'player' ? '#c9995d' : '#aa8757';
    pack(ctx, '#594c39', x, y, [[-8, -21, 16, 2], [-6, -24, 12, 4], [-4, -26, 8, 3]]);
    pack(ctx, hatC, x, y, [[-4, -25, 8, 3], [-5, -23, 10, 1], [-7, -21, 14, 1]]);
    pack(ctx, '#e6c483', x, y, [[-3, -25, 5, 1], [-6, -21, 7, 1]]);
  }
}

export function drawPortrait(ctx: CanvasRenderingContext2D, name: string, role?: string) {
  const { skin: [skinShade, skin, skinLight], hair: [darkHair, lightHair], coat: [dark, main, light], hat, long } = personStyle(name, role);
  const x = 24;
  const y = 38;
  ctx.clearRect(0, 0, 48, 48);
  rect(ctx, '#e8d9b2', 0, 0, 48, 48);
  rect(ctx, '#d5c397', 0, 38, 48, 10);
  pack(ctx, '#d0bf96', 0, 0, [[2, 3, 4, 1], [3, 2, 1, 4], [42, 3, 4, 1], [44, 2, 1, 4], [2, 43, 4, 1], [42, 43, 4, 1], [5, 20, 2, 1], [39, 26, 3, 1]]);
  ellipse(ctx, '#c7be94', 7, 5, 34, 34);
  poly(ctx, darkHair, x, y, [[-18, 10], [-17, 3], [-11, -3], [-7, -5], [7, -5], [11, -3], [17, 3], [18, 10]]);
  poly(ctx, dark, x, y, [[-16, 10], [-15, 3], [-10, 0], [-4, -3], [4, -3], [10, 0], [15, 3], [16, 10]]);
  poly(ctx, main, x, y, [[-14, 10], [-13, 4], [-6, 1], [6, 1], [13, 4], [14, 10]]);
  pack(ctx, light, x, y, [[-10, 4, 3, 4], [7, 4, 3, 4], [-4, 4, 8, 2], [-1, 5, 2, 5]]);
  pack(ctx, skinShade, x, y, [[-4, -7, 8, 9], [-6, 0, 12, 3]]);
  pack(ctx, skin, x, y, [[-3, -7, 6, 7], [-4, 0, 8, 2]]);
  if (long) poly(ctx, darkHair, x, y, [[-10, -29], [-15, -23], [-15, -2], [-12, 1], [-8, -3], [8, -3], [12, 1], [16, -3], [15, -25], [9, -30]]);
  poly(ctx, darkHair, x, y, [[-15, -21], [-13, -27], [-7, -31], [7, -31], [13, -27], [15, -22], [15, -14], [12, -11], [-12, -11], [-15, -15]]);
  pack(ctx, lightHair, x, y, [[-7, -29, 12, 2], [-11, -27, 13, 2], [-12, -24, 7, 2], [3, -27, 6, 2], [8, -24, 3, 3]]);
  poly(ctx, skinShade, x, y, [[-10, -23], [9, -23], [11, -20], [11, -16], [13, -16], [13, -12], [10, -11], [8, -6], [4, -4], [-4, -4], [-8, -6], [-10, -11], [-13, -12], [-13, -16], [-11, -17], [-11, -20]]);
  poly(ctx, skin, x, y, [[-10, -22], [8, -22], [10, -19], [10, -12], [8, -8], [4, -5], [-4, -5], [-8, -8], [-10, -12]]);
  pack(ctx, skinLight, x, y, [[-6, -21, 12, 2], [-7, -17, 4, 1], [3, -17, 4, 1], [-1, -15, 2, 4], [-6, -10, 3, 1], [3, -10, 3, 1], [-3, -7, 6, 1]]);
  pack(ctx, darkHair, x, y, [[-7, -18, 5, 1], [3, -18, 5, 1], [-5, -16, 2, 3], [4, -16, 2, 3], [-10, -23, 5, 2], [5, -24, 5, 2], [-11, -21, 3, 3], [8, -22, 3, 3]]);
  pack(ctx, '#e9d9b2', x, y, [[-5, -16, 1, 1], [4, -16, 1, 1]]);
  pack(ctx, skinShade, x, y, [[1, -12, 2, 1], [-3, -9, 6, 1]]);
  if (name === ACACIO) {
    poly(ctx, '#99918a', x, y, [[-11, -13], [-7, -10], [-5, -10], [-4, -13], [4, -13], [5, -10], [7, -10], [11, -13], [10, -6], [8, -2], [3, 1], [0, 3], [-3, 1], [-8, -2], [-10, -6]]);
    poly(ctx, '#ece6d7', x, y, [[-10, -12], [-6, -9], [-4, -9], [-2, -11], [4, -11], [6, -8], [10, -11], [9, -6], [7, -3], [3, 0], [0, 2], [-5, -1], [-8, -5]]);
    pack(ctx, '#c7bdab', x, y, [[-4, -6, 1, 4], [1, -6, 1, 6], [6, -7, 1, 3]]);
    pack(ctx, '#b89b59', x, y, [[-7, -18, 5, 1], [3, -18, 5, 1], [-8, -17, 1, 4], [-2, -17, 1, 4], [2, -17, 1, 4], [8, -17, 1, 4], [-7, -13, 5, 1], [3, -13, 5, 1], [-1, -16, 3, 1], [-13, 4, 2, 5], [11, 4, 2, 5]]);
    pack(ctx, '#ead08a', x, y, [[-1, 3, 2, 5], [-2, 5, 4, 1]]);
  }
  if (hat) {
    pack(ctx, '#594737', x, y, [[-17, -25, 34, 4], [-13, -31, 26, 5], [-9, -34, 18, 4]]);
    pack(ctx, '#a88658', x, y, [[-9, -33, 18, 3], [-12, -30, 24, 3], [-16, -25, 32, 2]]);
    pack(ctx, '#c9a775', x, y, [[-8, -33, 13, 1], [-12, -29, 8, 1], [-14, -24, 17, 1]]);
  } else if (long) pack(ctx, '#c3a16c', x, y, [[-12, -13, 2, 3], [11, -13, 2, 3]]);
}

export function drawPortraitCanvas(canvas: HTMLCanvasElement, name: string, role?: string) {
  const ctx = canvas.getContext('2d');
  if (ctx) drawPortrait(ctx, name, role);
}

type DepthDraw = { y: number; draw: () => void };
export type WorldFrame = {
  map: WorldMap; ground: HTMLCanvasElement; actor: RenderActor; camera: { x: number; y: number };
  frameTime: number; target?: WorldTarget; seenLight?: 'day' | 'dusk' | 'night'; state?: WorldState; showSignals?: boolean; observationSites?: readonly string[];
};
export function paintWorld(ctx: CanvasRenderingContext2D, frame: WorldFrame) {
  const { map, ground, actor, camera, frameTime, target, seenLight = 'day', state, showSignals, observationSites } = frame;
  const { width, height } = ctx.canvas;
  const p = REGION_BY_ID[map.region].palette;
  const tick = Math.floor(frameTime / 160);
  ctx.imageSmoothingEnabled = false;
  rect(ctx, map.interior ? '#333b36' : p.darkGrass, 0, 0, width, height);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(ground, 0, 0);
  const near = (x: number, y: number) => x > camera.x / TILE - 6 && y > camera.y / TILE - 6 && x < (camera.x + width) / TILE + 6 && y < (camera.y + height) / TILE + 6;
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    if (map.tiles[y][x] !== 'water' || !near(x, y)) continue;
    const h = hash(x, y);
    const wave = (Math.floor(tick / 2) + h) % 8;
    rect(ctx, p.waterLight, x * TILE + 4 + (wave % 4), y * TILE + 3 + h % 9, wave > 4 ? 5 : 3, 1);
    if (h % 3 === 0) rect(ctx, p.waterLight, x * TILE + 4 + (wave + 2) % 6, y * TILE + 10 + h % 4, 2, 1);
  }
  const ordered: DepthDraw[] = [];
  for (const b of map.buildings) if (near(b.x, b.y)) ordered.push({ y: b.y + b.h - 1, draw: () => drawBuilding(ctx, b, p, map.region) });
  for (const d of map.decor) if (near(d.x, d.y)) ordered.push({ y: d.y + (d.type === 'bunting' ? -.25 : 0), draw: () => drawDecor(ctx, d, p, tick) });
  const people = map.targets.filter((npc) => isPerson(npc) && isTargetVisible(npc, state));
  for (const npc of people) {
    if (!near(npc.x, npc.y)) continue;
    const talking = !npc.speakingTo && npc.id === target?.id;
    let face = npc.facing ?? 'down';
    if (talking) face = Math.abs(actor.x - npc.x) >= Math.abs(actor.y - npc.y) ? (actor.x > npc.x ? 'right' : 'left') : (actor.y > npc.y ? 'down' : 'up');
    const sprite: RenderActor = { x: npc.x, y: npc.y, face, walk: 0, name: npc.name, role: npc.kind };
    ordered.push({ y: npc.y, draw: () => drawActor(ctx, sprite, frameTime) });
  }
  for (const guest of map.guests ?? []) {
    const sprite: RenderActor = { ...guest, face: guest.facing, walk: 0, role: 'observe' };
    ordered.push({ y: guest.y, draw: () => drawActor(ctx, sprite, frameTime) });
  }
  ordered.push({ y: actor.y + .02, draw: () => drawActor(ctx, actor, frameTime) });
  ordered.sort((a, b) => a.y - b.y);
  for (const sprite of ordered) sprite.draw();
  if (showSignals) {
    const conversations = people.filter((speaker) => speaker.speakingTo && ['observe', 'rival', 'inn'].includes(speaker.kind)
      && (!observationSites || observationSites.includes(speaker.id)));
    for (const speaker of conversations) {
      const partner = people.find((npc) => npc.id === speaker.speakingTo) ?? map.guests?.find((guest) => guest.speakingTo === speaker.id);
      if (!partner || !near(speaker.x, speaker.y)) continue;
      const distance = Math.min(Math.hypot(actor.x - speaker.x, actor.y - speaker.y), Math.hypot(actor.x - partner.x, actor.y - partner.y));
      if (distance > 9) continue;
      const focused = target?.id === speaker.id || target?.id === speaker.speakingTo;
      const x = Math.round((speaker.x + partner.x) / 2 * TILE) + 8;
      const y = Math.min(speaker.y, partner.y) * TILE - 17 + Math.round(Math.sin(frameTime / 270));
      poly(ctx, '#4b5f4f', x, y, [[-8, -2], [-6, -4], [6, -4], [8, -2], [8, 5], [6, 7], [3, 7], [0, 10], [-2, 7], [-6, 7], [-8, 5]]);
      pack(ctx, focused ? '#f8e9b8' : '#dce2bc', x, y, [[-6, -3, 12, 9], [-7, -1, 14, 7], [0, 5, 2, 3]]);
      for (let i = -1; i <= 1; i++) rect(ctx, tick % 3 === i + 1 ? '#b0744b' : '#5c725b', x - 1 + 4 * i, y, 2, 2);
    }
    if (target && isPerson(target) && !conversations.some((speaker) => [speaker.id, speaker.speakingTo].includes(target.id))) {
      const x = target.x * TILE + 8;
      const y = target.y * TILE - 17 + Math.round(Math.sin(frameTime / 270));
      poly(ctx, '#6e5b41', x, y, [[-6, 0], [-4, -3], [4, -3], [6, 0], [6, 6], [4, 8], [2, 8], [0, 11], [-2, 8], [-4, 8], [-6, 6]]);
      pack(ctx, '#f6e7ad', x, y, [[-4, -2, 8, 9], [-5, 0, 10, 6], [-1, 6, 2, 3]]);
      pack(ctx, '#836a48', x, y, [[-1, 0, 2, 3], [-1, 4, 2, 1]]);
    }
  }
  if (map.hidden) {
    for (let i = 0; i < 16; i++) {
      const x = 29 + (i * 67) % 211 + Math.round(Math.sin(frameTime / 890 + i) * 4);
      const y = 36 + (i * 39) % 140 + Math.round(Math.cos(frameTime / 730 + i) * 3);
      if ((tick + i * 3) % 17 < 11) rect(ctx, i % 3 ? '#ece4af' : '#f2ebc2', x, y, 1, 1);
    }
  } else if (!map.interior && map.region === 'sierra') {
    for (let i = 0; i < 25; i++) {
      const age = (frameTime / 70 + i * 59) % 410;
      const x = (i * 213 + age * .77) % (map.width * TILE);
      rect(ctx, i % 3 ? '#ece4c6ad' : '#ece4c6', x, age, i % 5 ? 1 : 2, 1);
    }
  } else if (!map.interior) {
    const drift = map.region === 'mascaras' ? '#cb9b9b' : p.sprout;
    for (let i = 0; i < 9; i++) {
      const age = (frameTime / 45 + i * 31) % 145;
      if (age > 62) continue;
      const x = ((i * 199 + age * 1.6 + i * i * 39) % (map.width * TILE));
      const y = (i * 69 + age * .41 + Math.sin(age / 4) * 3) % (map.height * TILE);
      rect(ctx, drift, x, y, 2, 1);
    }
  }
  ctx.restore();
  if (seenLight === 'dusk') rect(ctx, 'rgba(113,55,48,.11)', 0, 0, width, height);
  if (seenLight === 'night') rect(ctx, 'rgba(39,51,100,.35)', 0, 0, width, height);
}
