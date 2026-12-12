import * as THREE from 'three';
import { setupLighting } from './toon.js';
import { createCharacter, createToonMouse } from './character.js';
import {
  createSparkBurst,
  createBrainBubble,
  createSweatDrops,
  createSleepZzz,
  createGoldenPadlock,
  createPopupLabel3D,
  renderHUD,
} from './fx.js';
import {
  buildHandProps,
  buildLivingRoomSet,
  buildBrainCutawaySet,
  buildStudyLabSet,
  buildNeighborhoodSet,
  buildBedroomSet,
  buildLondonSet,
  buildGardenFinaleSet,
} from './environments.js';
import { applyTimeline } from './timeline.js';

const WIDTH = 1080;
const HEIGHT = 1920;

const webglCanvas = document.getElementById('webgl');
const hudCanvas = document.getElementById('hud');
const hudCtx = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd7ff);

const camera = new THREE.PerspectiveCamera(48, WIDTH / HEIGHT, 0.1, 80);
const lights = setupLighting(scene);

// Build all 7 environments
const sets = {
  living: buildLivingRoomSet(),
  brain: buildBrainCutawaySet(),
  study: buildStudyLabSet(),
  neighborhood: buildNeighborhoodSet(),
  bedroom: buildBedroomSet(),
  london: buildLondonSet(),
  garden: buildGardenFinaleSet(),
};
Object.values(sets).forEach((s) => {
  scene.add(s.group);
  s.group.visible = false;
});

// Build characters
const chars = {
  hero: createCharacter('main'),
  older: createCharacter('older'),
  futureSelf: createCharacter('future'),
  mouse: createToonMouse(),
};
scene.add(chars.hero.root, chars.older.root, chars.futureSelf.root, chars.mouse.root);

// Hand-held props container dock
const propDock = new THREE.Group();
scene.add(propDock);
const handProps = buildHandProps();
for (const key of ['yellowPlug', 'holaBook', 'guitar', 'dslrCamera', 'phone']) {
  propDock.add(handProps[key]);
  handProps[key].visible = false;
}

// Build FX & non-overlapping 3D banners
const fx = {
  sparkBurst: createSparkBurst(6, 0xffd43b),
  sweatDrops: createSweatDrops(6),
  sleepZzz: createSleepZzz(),
  padlock: createGoldenPadlock(),
  brainMain: createBrainBubble(),
  brainFuture: createBrainBubble(),
  labels: {
    growthCone: createPopupLabel3D('GROWTH CONE', { bg: '#ffd43b', accent: '#fff4bd', fg: '#141821', width: 0.94, height: 0.25 }),
    neuroplasticity: createPopupLabel3D('NEUROPLASTICITY', { bg: '#5ce0b8', accent: '#b8f7e4', fg: '#141821', width: 1.06, height: 0.25 }),
    oneHour: createPopupLabel3D('1 HOUR', { bg: '#ffd43b', accent: '#fff4bd', fg: '#141821', width: 0.72, height: 0.25 }),
    learnHard: createPopupLabel3D('1. LEARN HARD', { bg: '#ff7b54', accent: '#ffb299', fg: '#ffffff', width: 0.96, height: 0.25 }),
    walkImagine: createPopupLabel3D('2. WALK + IMAGINE', { bg: '#ffd43b', accent: '#fff4bd', fg: '#141821', width: 1.08, height: 0.25 }),
    plusMemory: createPopupLabel3D('+2% MEMORY', { bg: '#5ce0b8', accent: '#b8f7e4', fg: '#141821', width: 0.92, height: 0.25 }),
    protectSleep: createPopupLabel3D('3. PROTECT SLEEP', { bg: '#8ecae6', accent: '#ccebff', fg: '#141821', width: 1.04, height: 0.25 }),
    breakRoutine: createPopupLabel3D('4. BREAK ROUTINE', { bg: '#ffd43b', accent: '#fff4bd', fg: '#141821', width: 1.06, height: 0.25 }),
    beBored: createPopupLabel3D('5. BE BORED', { bg: '#b892ff', accent: '#dfc9ff', fg: '#141821', width: 0.90, height: 0.25 }),
  },
};

scene.add(
  fx.sparkBurst.group,
  fx.sweatDrops.group,
  fx.sleepZzz.group,
  fx.padlock.group,
  fx.brainMain.group,
  fx.brainFuture.group,
  ...Object.values(fx.labels).map((l) => l.group)
);

const timelineCtx = { scene, camera, lights, sets, chars, fx, handProps, propDock };

export function setTime(t) {
  applyTimeline(timelineCtx, t);
  renderer.render(scene, camera);
  renderHUD(hudCtx, Math.max(0, Math.min(87.2, Number(t) || 0)));
}

window.setTime = setTime;
setTime(0);
window.__READY__ = true;

if (new URLSearchParams(window.location.search).get('preview') === '1') {
  const t0 = performance.now();
  function loop(now) {
    setTime(((now - t0) / 1000) % 87.2);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
