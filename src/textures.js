import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean, subtle matte denim CanvasTexture (fine organic weave speckles — zero UV swirl on bent knees).
 */
export function makeMatteDenimTexture(baseHex = '#385f85', seed = 1042) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle matte cotton micro-grain (isotropic dots so curved geometry never shows stretched stripes)
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(12,24,42,0.07)';
    ctx.fillRect(x, y, 2 + rng() * 2, 2 + rng() * 2);
  }
  return finalizeTexture(c, 2, 2);
}

/**
 * Dappled leaf-speckle foliage CanvasTexture for multi-cluster 5-7 puff trees & bushes.
 */
export function makeFoliageTexture(baseHex = '#4ea84b', hiHex = '#7fd468', shadeHex = '#327834', seed = 3102) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 140; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const rx = 5 + rng() * 10;
    const ry = 3 + rng() * 6;
    const ang = rng() * Math.PI;
    ctx.fillStyle = i % 3 === 0 ? shadeHex : hiHex;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;
  return finalizeTexture(c, 2, 2);
}

/**
 * Textured wooden bark grain CanvasTexture for tree trunks.
 */
export function makeBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(8831);

  ctx.fillStyle = '#734b2f';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    const x = rng() * 256;
    const w = 3 + rng() * 7;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42,24,12,0.45)' : 'rgba(155,108,72,0.28)';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = 'rgba(38,20,9,0.52)';
    ctx.lineWidth = 2;
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 12, y + 24 + rng() * 44);
    ctx.stroke();
  }
  return finalizeTexture(c, 1, 2);
}

/**
 * Hardwood oak planks with grain & knots.
 */
export function makeHardwoodTexture(repeatX = 3, repeatY = 3, tone = 'warm') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(tone === 'dark' ? 9102 : 4201);

  const palettes =
    tone === 'dark'
      ? ['#6f472b', '#7b5032', '#633e24', '#845838']
      : ['#b57d4c', '#c38956', '#a87041', '#cc9360'];

  const rows = 6;
  const rowH = c.height / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const joints = [0, Math.floor(140 + rng() * 120) + (r % 2) * 110, 512].sort((a, b) => a - b);
    for (let j = 0; j < joints.length - 1; j++) {
      const x0 = joints[j];
      const w = joints[j + 1] - x0;
      ctx.fillStyle = palettes[(r + j) % palettes.length];
      ctx.fillRect(x0, y, w, rowH);

      for (let g = 0; g < 16; g++) {
        const gy = y + 4 + (g / 16) * (rowH - 8);
        ctx.strokeStyle = g % 3 === 0 ? 'rgba(62,34,14,0.2)' : 'rgba(255,225,185,0.12)';
        ctx.lineWidth = 1.2 + rng() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        const wave = (rng() - 0.5) * 6;
        ctx.bezierCurveTo(x0 + w * 0.33, gy + wave, x0 + w * 0.66, gy - wave, x0 + w, gy);
        ctx.stroke();
      }

      if (rng() > 0.45 && w > 90) {
        const kx = x0 + 35 + rng() * (w - 70);
        const ky = y + 18 + rng() * (rowH - 36);
        ctx.fillStyle = 'rgba(58,30,12,0.48)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 9, 5, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(40,22,10,0.6)';
      ctx.fillRect(x0, y, 2.5, rowH);
    }
    ctx.fillStyle = 'rgba(38,20,9,0.68)';
    ctx.fillRect(0, y, c.width, 3);
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * Wall paneling with upper stripe wallpaper, chair rail, wainscot panels & baseboard.
 */
export function makeWallPanelingTexture({
  upper = '#eae2d4',
  stripe = '#dfd5c3',
  wainscot = '#8a5d3b',
  panelInner = '#7a5031',
  baseboard = '#5c3a21',
  repeatX = 3,
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(7712);

  const splitY = 308;
  ctx.fillStyle = upper;
  ctx.fillRect(0, 0, 512, splitY);

  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = stripe;
    ctx.fillRect(x, 0, 12, splitY);
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(60,45,30,0.05)';
    ctx.fillRect(rng() * 512, rng() * splitY, 3, 3);
  }

  ctx.fillStyle = baseboard;
  ctx.fillRect(0, 0, 512, 12);

  ctx.fillStyle = wainscot;
  ctx.fillRect(0, splitY, 512, 512 - splitY);

  ctx.fillStyle = baseboard;
  ctx.fillRect(0, splitY - 6, 512, 14);

  const panels = 4;
  const pw = 512 / panels;
  for (let p = 0; p < panels; p++) {
    const px = p * pw + 14;
    const py = splitY + 20;
    const w = pw - 28;
    const h = 512 - splitY - 66;
    ctx.fillStyle = panelInner;
    ctx.fillRect(px, py, w, h);
    ctx.strokeStyle = 'rgba(35,18,8,0.52)';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, w, h);
  }

  ctx.fillStyle = baseboard;
  ctx.fillRect(0, 474, 512, 38);

  return finalizeTexture(c, repeatX, 1);
}

/**
 * Woven patterned rug texture.
 */
export function makeWovenRugTexture({
  bg = '#3b6e8c',
  border = '#e07a5f',
  accent = '#f2cc8f',
  dark = '#22384a',
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = border;
  ctx.lineWidth = 26;
  ctx.strokeRect(26, 26, 460, 460);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, 416, 416);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  for (let gx = 96; gx <= 416; gx += 80) {
    for (let gy = 96; gy <= 416; gy += 80) {
      ctx.fillStyle = ((gx + gy) / 80) % 2 === 0 ? border : dark;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 24);
      ctx.lineTo(gx + 24, gy);
      ctx.lineTo(gx, gy + 24);
      ctx.lineTo(gx - 24, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,20,30,0.08)';
    ctx.fillRect(0, y, 512, 2);
  }
  return finalizeTexture(c, 1, 1);
}

/**
 * Mottled grass texture.
 */
export function makeGrassTexture(repeatX = 5, repeatY = 5) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(5510);

  ctx.fillStyle = '#5ab04e';
  ctx.fillRect(0, 0, 512, 512);

  const greens = ['#48983e', '#6ec45a', '#81d167', '#3c8734'];
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = greens[i % greens.length];
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 14 + rng() * 32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  for (let i = 0; i < 1200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.strokeStyle = i % 3 === 0 ? '#32742c' : '#96df74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 6, y - 6 - rng() * 7);
    ctx.stroke();
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * Brick / warm stucco texture for London storefronts & neighborhood houses.
 */
export function makeBrickTexture(tone = 'red', repeatX = 3, repeatY = 2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(tone === 'london' ? 2219 : 6112);

  ctx.fillStyle = '#d4cabd';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const tones =
    tone === 'london'
      ? ['#9d4433', '#ad523e', '#8c3b2c', '#b75c47']
      : ['#c26b4a', '#cf7a57', '#b35d3e', '#d68663'];

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + shift + 4;
      const y = r * rh + 4;
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      ctx.fillRect(x, y, cw - 8, rh - 8);
      ctx.fillStyle = 'rgba(255,220,195,0.14)';
      ctx.fillRect(x + 2, y + 2, cw - 12, 5);
    }
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * Sidewalk paving slabs texture.
 */
export function makeSidewalkTexture(repeatX = 2, repeatY = 8) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(4419);

  ctx.fillStyle = '#c8c3b8';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(60,55,48,0.10)';
    ctx.fillRect(rng() * 256, rng() * 256, 3, 3);
  }
  ctx.strokeStyle = 'rgba(60,55,48,0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 124);
  ctx.strokeRect(2, 130, 252, 124);

  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * Organic neural tissue backdrop for Inside-the-Brain cutaway (4.5–10.0s).
 */
export function makeBrainBackdropTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(9901);

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
  grad.addColorStop(0.0, '#442b6e');
  grad.addColorStop(0.55, '#2b1c4a');
  grad.addColorStop(1.0, '#18102e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic neural filaments in deep background
  for (let i = 0; i < 28; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(130, 195, 255, 0.14)' : 'rgba(255, 196, 110, 0.12)';
    ctx.lineWidth = 2 + rng() * 4;
    ctx.beginPath();
    const x0 = rng() * 512;
    const y0 = rng() * 512;
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(rng() * 512, rng() * 512, rng() * 512, rng() * 512);
    ctx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 215, 100, 0.25)' : 'rgba(120, 220, 255, 0.2)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 2 + rng() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, 1, 1);
}

/**
 * 40 YEARS Wall Calendar texture (21.0–28.0s).
 */
export function makeCalendarTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, 512, 640);

  // Bold crimson header bar
  ctx.fillStyle = '#d9483b';
  ctx.fillRect(0, 0, 512, 165);

  // Ring holes
  ctx.fillStyle = '#222733';
  for (const hx of [110, 256, 402]) {
    ctx.beginPath();
    ctx.arc(hx, 38, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 66px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('MILESTONE', 256, 114);

  ctx.fillStyle = '#1b2230';
  ctx.font = '900 220px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('40', 256, 350);

  ctx.fillStyle = '#d9483b';
  ctx.font = '900 84px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('YEARS', 256, 515);

  ctx.strokeStyle = '#1b2230';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 626);

  return finalizeTexture(c, 1, 1);
}

/**
 * Spanish "HOLA" book cover texture (28.0–34.0s).
 */
export function makeHolaBookTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#e85d3f';
  ctx.fillRect(0, 0, 256, 340);

  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(20, 48, 216, 115);

  ctx.fillStyle = '#1a202c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 68px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('HOLA!', 128, 108);

  ctx.fillStyle = '#fff7e5';
  ctx.font = '900 28px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('SPANISH 101', 128, 224);

  ctx.strokeStyle = '#1a202c';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 330);

  return finalizeTexture(c, 1, 1);
}

/**
 * Colorful geometric patchwork Quilt texture (34.0–41.0s).
 */
export function makeQuiltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const colors = ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#3d7ea6', '#d65db1'];
  const n = 4;
  const cell = 512 / n;

  for (let r = 0; r < n; r++) {
    for (let col = 0; col < n; col++) {
      const x = col * cell;
      const y = r * cell;
      ctx.fillStyle = colors[(r * 3 + col) % colors.length];
      ctx.fillRect(x, y, cell, cell);

      // Patchwork inner diamond
      ctx.fillStyle = colors[(r * 3 + col + 2) % colors.length];
      ctx.beginPath();
      ctx.moveTo(x + cell / 2, y + 14);
      ctx.lineTo(x + cell - 14, y + cell / 2);
      ctx.lineTo(x + cell / 2, y + cell - 14);
      ctx.lineTo(x + 14, y + cell / 2);
      ctx.closePath();
      ctx.fill();

      // Dashed quilt stitching
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(x + 6, y + 6, cell - 12, cell - 12);
      ctx.setLineDash([]);
    }
  }
  return finalizeTexture(c, 1, 1);
}

/**
 * "25,000 STREETS" stylized London Map Board texture (61.5–71.0s).
 */
export function makeLondonMapTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  const rng = mulberry32(25000);

  ctx.fillStyle = '#f6eedc';
  ctx.fillRect(0, 0, 512, 384);

  // River Thames winding blue ribbon
  ctx.strokeStyle = '#6db6e5';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(0, 275);
  ctx.bezierCurveTo(140, 220, 260, 315, 512, 230);
  ctx.stroke();

  // Dense street web
  ctx.strokeStyle = '#c4a87e';
  ctx.lineWidth = 4;
  for (let i = 0; i < 48; i++) {
    ctx.beginPath();
    ctx.moveTo(rng() * 512, 95 + rng() * 275);
    ctx.lineTo(rng() * 512, 95 + rng() * 275);
    ctx.stroke();
  }

  // Highlighted golden/crimson route loop
  ctx.strokeStyle = '#e03e36';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(75, 290);
  ctx.lineTo(155, 190);
  ctx.lineTo(285, 225);
  ctx.lineTo(390, 155);
  ctx.lineTo(445, 240);
  ctx.stroke();

  // Header banner
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillStyle = '#ffd43b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 48px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('25,000 STREETS', 256, 48);

  ctx.strokeStyle = '#1b2433';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 500, 372);

  return finalizeTexture(c, 1, 1);
}

/**
 * Framed wall art texture.
 */
export function makeWallArtTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5efe2';
  ctx.fillRect(0, 0, 256, 320);

  if (variant === 0) {
    ctx.fillStyle = '#f2b857';
    ctx.beginPath();
    ctx.arc(128, 125, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#528265';
    ctx.beginPath();
    ctx.moveTo(20, 285);
    ctx.quadraticCurveTo(95, 175, 236, 285);
    ctx.fill();
    ctx.fillStyle = '#2d536b';
    ctx.beginPath();
    ctx.moveTo(20, 285);
    ctx.quadraticCurveTo(175, 205, 236, 285);
    ctx.fill();
  } else {
    ctx.fillStyle = '#df8563';
    ctx.fillRect(36, 36, 184, 248);
    ctx.fillStyle = '#2b5d46';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(128 + (i % 2 ? 22 : -22), 82 + i * 40, 34, 14, i % 2 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, 1, 1);
}

/**
 * Bold sign/badge texture.
 */
export function makeSignTexture({
  text = '52 WEEKS',
  bg = '#ffd43b',
  border = '#181e29',
  fg = '#181e29',
  width = 512,
  height = 192,
} = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.floor(height * 0.44)}px "Arial Black", "Liberation Sans", sans-serif`;
  ctx.fillText(text, width / 2, height / 2 + 4, width - 64);

  return finalizeTexture(c, 1, 1);
}

/**
 * Multi-cluster textured cel-shaded Tree (5-7 overlapping foliage puffs in varied green shades
 * with leaf-speckle CanvasTexture + textured bark trunk + small flowers at base).
 */
let sharedBarkTex = null;
let sharedFoliageMats = null;

function ensureFoliageAssets() {
  if (!sharedBarkTex) sharedBarkTex = makeBarkTexture();
  if (!sharedFoliageMats) {
    sharedFoliageMats = [
      toonMat(0xffffff, { map: makeFoliageTexture('#449842', '#70c45e', '#2d6e2e', 101) }),
      toonMat(0xffffff, { map: makeFoliageTexture('#58b34e', '#89db70', '#3a8238', 202) }),
      toonMat(0xffffff, { map: makeFoliageTexture('#38853a', '#60b352', '#245e27', 303) }),
    ];
  }
}

export function createTexturedTree(seed = 1, scale = 1.0) {
  ensureFoliageAssets();
  const rng = mulberry32(seed * 733 + 17);
  const g = new THREE.Group();

  // Tapered textured bark trunk + slight branch forks
  const barkMat = toonMat(0xffffff, { map: sharedBarkTex });
  const trunkH = 1.65;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, trunkH, 10), barkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  for (const s of [-1, 1]) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.55, 8), barkMat);
    branch.position.set(s * 0.18, trunkH - 0.12, (rng() - 0.5) * 0.15);
    branch.rotation.z = s * -0.52;
    g.add(branch);
  }

  // 6 overlapping foliage puffs in varied green shades
  const puffs = [
    [0.0, 2.15, 0.0, 0.68],
    [-0.48, 1.95, 0.16, 0.52],
    [0.50, 1.92, -0.10, 0.54],
    [0.12, 2.55, -0.14, 0.48],
    [-0.24, 2.38, -0.28, 0.45],
    [0.22, 2.02, 0.40, 0.44],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 2),
      sharedFoliageMats[(idx + seed) % sharedFoliageMats.length]
    );
    puff.position.set(px, py, pz);
    puff.scale.set(1.0 + (rng() - 0.5) * 0.16, 0.88 + rng() * 0.2, 1.0 + (rng() - 0.5) * 0.16);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  // Small flowers nestled around the tree roots
  const flowerColors = [0xff7096, 0xffd43b, 0xff9f68, 0xffffff];
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + rng() * 0.6;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      toonMat(flowerColors[(seed + f) % flowerColors.length])
    );
    fl.position.set(Math.cos(a) * 0.34, 0.07, Math.sin(a) * 0.34);
    fl.castShadow = false;
    g.add(fl);
  }

  g.scale.setScalar(scale);
  addOutline(g, 0.016);
  return g;
}

/**
 * Multi-cluster textured cel-shaded Bush (5 overlapping puffs + small blossoms).
 */
export function createTexturedBush(seed = 1, scale = 1.0) {
  ensureFoliageAssets();
  const rng = mulberry32(seed * 419 + 7);
  const g = new THREE.Group();

  const puffs = [
    [0.0, 0.34, 0.0, 0.36],
    [-0.28, 0.25, 0.12, 0.27],
    [0.30, 0.26, -0.08, 0.28],
    [0.08, 0.48, -0.10, 0.24],
    [-0.12, 0.28, -0.22, 0.24],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 2),
      sharedFoliageMats[(idx + seed) % sharedFoliageMats.length]
    );
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  const flowerCols = [0xff6b8b, 0xffd43b, 0xff9b54];
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * Math.PI * 2 + rng() * 0.5;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      toonMat(flowerCols[(seed + f) % flowerCols.length])
    );
    fl.position.set(Math.cos(a) * 0.33, 0.28 + (f % 2) * 0.14, Math.sin(a) * 0.30);
    fl.castShadow = false;
    g.add(fl);
  }

  g.scale.setScalar(scale);
  addOutline(g, 0.013);
  return g;
}
