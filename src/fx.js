import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';
import { clamp01, remap, lerp, easeOutBack, easeOutCubic, easeInOutCubic } from './character.js';

// ---------------------------------------------------------------------------
// 1. Extruded 5-Point Comic Spark / Star Geometry
// ---------------------------------------------------------------------------
let sharedStarGeo = null;
function getStarGeometry() {
  if (sharedStarGeo) return sharedStarGeo;
  const shape = new THREE.Shape();
  const pts = 5;
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? 0.08 : 0.035;
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  sharedStarGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  sharedStarGeo.center();
  return sharedStarGeo;
}

export function createSparkBurst(count = 6, colorHex = 0xffd43b) {
  const group = new THREE.Group();
  const geo = getStarGeometry();
  const mat1 = toonMat(colorHex, { emissive: 0x664000, emissiveIntensity: 0.5 });
  const mat2 = toonMat(0xfff3a8, { emissive: 0x775500, emissiveIntensity: 0.55 });
  const stars = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, i % 2 === 0 ? mat1 : mat2);
    group.add(m);
    stars.push(m);
  }
  addOutline(group, 0.008);
  group.visible = false;

  return {
    group,
    update(progress, spread = 0.42, t = 0) {
      if (progress <= 0 || progress >= 1) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const e = easeOutCubic(progress);
      const env = progress < 0.2 ? easeOutBack(progress / 0.2) : 1 - remap(progress, 0.65, 1.0);
      for (let i = 0; i < stars.length; i++) {
        const a = (i / stars.length) * Math.PI * 2 + 0.35;
        stars[i].position.set(
          Math.cos(a) * spread * e,
          Math.sin(a) * spread * e,
          Math.cos(a * 2) * spread * 0.22 * e
        );
        stars[i].rotation.set(0.2, 0.2, t * 4.5 + i);
        stars[i].scale.setScalar(Math.max(0.01, env * 0.92));
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Cartoon 3D Neuron with Articulated "Hand-Like" Growth-Cone Tendrils
// ---------------------------------------------------------------------------
export function createNeuronRig({
  somaColor = 0x56c2ff,
  emissiveColor = 0x164c78,
  hasGrowthCone = true,
} = {}) {
  const group = new THREE.Group();
  const somaMat = toonMat(somaColor, { emissive: emissiveColor, emissiveIntensity: 0.32 });
  const coreMat = toonMat(0xfff1a8, { emissive: 0xffb700, emissiveIntensity: 0.65 });
  const coneMat = toonMat(0xffcf48, { emissive: 0xb86e00, emissiveIntensity: 0.48 });

  // Sculpted organic cell body (soma) + bright glowing nucleus
  const soma = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), somaMat);
  soma.scale.set(1.08, 0.94, 0.96);
  group.add(soma);

  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), coreMat);
  nucleus.position.z = 0.16;
  nucleus.userData.noOutline = true;
  group.add(nucleus);

  // Radiating branching dendrites around soma
  const dendriteAngles = [2.15, 2.75, 3.45, 4.15, 1.45, -1.45];
  dendriteAngles.forEach((ang, idx) => {
    const len = 0.26 + (idx % 2) * 0.10;
    const d = new THREE.Mesh(new THREE.ConeGeometry(0.042, len, 8), somaMat);
    d.position.set(Math.cos(ang) * (0.24 + len * 0.35), Math.sin(ang) * (0.24 + len * 0.35), (idx % 2 - 0.5) * 0.08);
    d.rotation.z = ang - Math.PI / 2;
    group.add(d);
  });

  // Extendable axon stalk + articulated 5-finger "hand-like" growth cone!
  let axonStalk = null;
  let growthCone = null;
  const fingers = [];

  if (hasGrowthCone) {
    axonStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.054, 1.0, 10), somaMat);
    axonStalk.rotation.z = -Math.PI / 2;
    axonStalk.position.set(0.24, 0, 0);
    group.add(axonStalk);

    growthCone = new THREE.Group();
    growthCone.position.set(0.74, 0, 0);
    group.add(growthCone);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), coneMat);
    palm.scale.set(1.2, 1.0, 0.68);
    growthCone.add(palm);

    // 5 articulated tendril "fingers" radiating forward like a reaching cartoon hand
    for (let f = 0; f < 5; f++) {
      const spread = (f - 2) * 0.34;
      const fPivot = new THREE.Group();
      fPivot.position.set(0.06, Math.sin(spread) * 0.065, (f % 2 - 0.5) * 0.03);
      fPivot.rotation.z = spread;

      const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 4, 8), coneMat);
      seg1.rotation.z = -Math.PI / 2;
      seg1.position.x = 0.06;
      fPivot.add(seg1);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), coreMat);
      tip.position.x = 0.125;
      fPivot.add(tip);

      growthCone.add(fPivot);
      fingers.push({ pivot: fPivot, baseAngle: spread });
    }
  }

  addOutline(group, 0.013);

  return {
    group,
    soma,
    updateReach(reach01, grab01, t = 0) {
      if (!axonStalk || !growthCone) return;
      const len = lerp(0.28, 1.12, easeInOutCubic(reach01));
      axonStalk.scale.y = len;
      axonStalk.position.x = 0.18 + len * 0.5;
      growthCone.position.x = 0.18 + len;
      growthCone.position.y = Math.sin(t * 3.8) * 0.035 * (1 - grab01);

      fingers.forEach((f, idx) => {
        const wiggle = Math.sin(t * 6.5 + idx * 1.1) * 0.14 * (1 - grab01);
        const curl = lerp(f.baseAngle, f.baseAngle * 0.35, easeInOutCubic(grab01));
        f.pivot.rotation.z = curl + wiggle;
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Stylized 3D Brain Cutaway Bubble (with rear memory-center glow + sparks)
// ---------------------------------------------------------------------------
export function createBrainBubble() {
  const group = new THREE.Group();

  // Translucent cutaway glass ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.024, 10, 28),
    toonMat(0x7be0ff, { emissive: 0x2277aa, emissiveIntensity: 0.55 })
  );
  group.add(ring);

  const bgDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 24),
    new THREE.MeshBasicMaterial({ color: 0x1e1638, transparent: true, opacity: 0.86 })
  );
  bgDisc.userData.noOutline = true;
  bgDisc.position.z = -0.02;
  group.add(bgDisc);

  // Sculpted stylized pink/coral cartoon brain lobes
  const brainMat = toonMat(0xf497a9, { emissive: 0x451524, emissiveIntensity: 0.2 });
  const lobeSpecs = [
    [-0.12, 0.06, 0.04, 0.165],
    [0.10, 0.07, 0.04, 0.155],
    [-0.02, 0.14, 0.05, 0.145],
    [0.15, -0.04, 0.04, 0.125],
    [-0.16, -0.05, 0.04, 0.130],
  ];
  lobeSpecs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), brainMat);
    m.position.set(x, y, z);
    group.add(m);
  });

  // Glowing golden rear memory center (hippocampus highlight for +2% memory & London cabbies!)
  const memMat = toonMat(0xffd43b, { emissive: 0xffaa00, emissiveIntensity: 0.85 });
  const memoryCenter = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), memMat);
  memoryCenter.position.set(-0.14, -0.05, 0.10);
  group.add(memoryCenter);

  // Orbiting golden synapse spark nodes
  const sparkNodes = [];
  const nodeMat = toonMat(0xffe866, { emissive: 0xffbb00, emissiveIntensity: 0.8 });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), nodeMat);
    s.userData.noOutline = true;
    group.add(s);
    sparkNodes.push(s);
  }

  addOutline(group, 0.011);

  return {
    group,
    memoryCenter,
    update(t, memoryPulse = 0.0) {
      const s = 1.0 + memoryPulse * (0.28 + Math.sin(t * 7.0) * 0.09);
      memoryCenter.scale.setScalar(s);
      sparkNodes.forEach((n, idx) => {
        const a = t * 3.4 + idx * 1.25;
        n.position.set(Math.cos(a) * 0.24, Math.sin(a * 1.3) * 0.16, 0.15);
        n.scale.setScalar(0.75 + 0.35 * Math.sin(t * 9.0 + idx));
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Flying Sweat Drops, Camera Flash Puff, Sleep Zzz & Golden Padlock
// ---------------------------------------------------------------------------
export function createSweatDrops(count = 6) {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, -0.042),
    new THREE.Vector2(0.024, -0.022),
    new THREE.Vector2(0.020, 0.006),
    new THREE.Vector2(0.007, 0.032),
    new THREE.Vector2(0.0, 0.048),
  ];
  const dropGeo = new THREE.LatheGeometry(pts, 10);
  const dropMat = toonMat(0x7be0ff, { emissive: 0x1a5f8a, emissiveIntensity: 0.35 });
  const drops = Array.from({ length: count }, () => {
    const m = new THREE.Mesh(dropGeo, dropMat);
    group.add(m);
    return m;
  });
  addOutline(group, 0.007);
  group.visible = false;

  return {
    group,
    update(t, active = false) {
      group.visible = active;
      if (!active) return;
      for (let i = 0; i < drops.length; i++) {
        const cycle = (t * 2.2 + i / drops.length) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        drops[i].position.set(
          side * (0.16 + cycle * 0.22),
          0.08 + cycle * 0.28 - 0.52 * cycle * cycle,
          ((i % 3) - 1) * 0.1 * cycle
        );
        drops[i].rotation.z = side * (-0.35 - cycle * 1.0);
        const sc = cycle < 0.15 ? cycle / 0.15 : 1 - remap(cycle, 0.72, 1.0);
        drops[i].scale.setScalar(Math.max(0.01, sc * 0.92));
      }
    },
  };
}

export function createSleepZzz() {
  const group = new THREE.Group();
  const zItems = [];
  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 96px "Arial Black", "Liberation Sans", sans-serif';
    ctx.strokeStyle = '#141821';
    ctx.lineWidth = 14;
    ctx.strokeText('Z', 64, 68);
    ctx.fillStyle = '#bfe4ff';
    ctx.fillText('Z', 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.18),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    sprite.userData.noOutline = true;
    group.add(sprite);
    zItems.push(sprite);
  }
  group.visible = false;

  return {
    group,
    update(t, active = false) {
      group.visible = active;
      if (!active) return;
      zItems.forEach((z, idx) => {
        const p = (t * 0.75 + idx * 0.33) % 1;
        z.position.set(Math.sin(p * Math.PI * 2) * 0.08 + p * 0.16, p * 0.55, 0);
        const sc = p < 0.2 ? p / 0.2 : 1 - remap(p, 0.72, 1.0);
        z.scale.setScalar(Math.max(0.01, sc * (0.75 + idx * 0.15)));
      });
    },
  };
}

export function createGoldenPadlock() {
  const group = new THREE.Group();
  const goldMat = toonMat(0xffcf40, { emissive: 0x774a00, emissiveIntensity: 0.4 });
  const shackleMat = toonMat(0xe5edf5);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.09), goldMat);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.098, 10), toonMat(0x181c26));
  keyhole.rotation.x = Math.PI / 2;
  keyhole.userData.noOutline = true;
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.024, 8, 18, Math.PI), shackleMat);
  shackle.position.y = 0.11;
  group.add(body, keyhole, shackle);
  addOutline(group, 0.011);

  return { group, shackle };
}

// ---------------------------------------------------------------------------
// 5. Spring-Animated Non-Overlapping 3D Pop-Up Banners
// ---------------------------------------------------------------------------
export function createPopupLabel3D(text, {
  bg = '#ffd43b',
  accent = '#fff5bf',
  fg = '#141821',
  width = 0.96,
  height = 0.26,
} = {}) {
  const group = new THREE.Group();

  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 276;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(85, 0);
  ctx.lineTo(235, 0);
  ctx.lineTo(125, c.height);
  ctx.lineTo(-25, c.height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#141821';
  ctx.lineWidth = 18;
  ctx.strokeRect(16, 16, c.width - 32, c.height - 32);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = text.length > 13 ? 98 : 118;
  ctx.font = `900 ${fontSize}px "Arial Black", "Liberation Sans", Impact, sans-serif`;
  ctx.fillText(text, c.width / 2, c.height / 2 + 5, c.width - 96);

  const faceTex = new THREE.CanvasTexture(c);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  const sideMat = toonMat(bg);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.085), [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    sideMat,
  ]);
  group.add(plaque);

  const backDrop = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.055, height + 0.055, 0.045),
    toonMat(0x181d27)
  );
  backDrop.userData.noOutline = true;
  backDrop.position.set(0.025, -0.025, -0.042);
  group.add(backDrop);

  addOutline(plaque, 0.012);
  group.visible = false;

  return {
    group,
    setAnchor(x, y, z) {
      group.position.set(x, y, z);
      group.userData.baseY = y;
    },
    update(t, startT, endT, cameraPos = null) {
      if (t < startT || t > endT) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const enterP = clamp01((t - startT) / 0.36);
      const exitP = clamp01((endT - t) / 0.24);
      const s = enterP < 1 ? easeOutBack(enterP, 1.9) : exitP;
      group.scale.setScalar(Math.max(0.001, s));

      const bob = Math.sin((t - startT) * 3.4) * 0.022;
      group.position.y = (group.userData.baseY ?? group.position.y) + bob;

      if (cameraPos) {
        group.lookAt(cameraPos.x, group.position.y + 0.05, cameraPos.z);
      }
      group.rotation.z += Math.sin((t - startT) * 2.4) * 0.022;
    },
  };
}

// ---------------------------------------------------------------------------
// 6. 87.2-Second Word-Highlighted Captions + Clean 5-Pip Top Habit Tracker HUD
// ---------------------------------------------------------------------------
const CAPTION_PHRASES = [
  // 0.0s – 4.5s
  { start: 0.15, end: 1.35, words: ['Look', 'closer.'] },
  { start: 1.35, end: 4.45, words: ['What', 'you', 'call', 'change', 'looks', 'like', 'this', 'inside', 'your', 'brain.'] },

  // 4.5s – 10.0s
  { start: 4.55, end: 7.25, words: ['This', 'is', 'a', 'real', 'nerve', 'cell,', 'filmed', 'under', 'a', 'microscope,'] },
  { start: 7.25, end: 9.95, words: ['reaching', 'out', 'to', 'connect', 'with', 'another', 'one.'] },

  // 10.0s – 17.5s
  { start: 10.05, end: 13.0, words: ['A', 'minute', 'ago,', 'you', "didn't", 'know', 'how', 'neurons', 'connect.'] },
  { start: 13.0, end: 14.1, words: ['Now', 'you', 'do.'] },
  { start: 14.1, end: 17.45, words: ["That's", 'neuroplasticity—', 'your', 'brain', 'rewiring', 'itself', 'every', 'time', 'you', 'learn.'] },

  // 17.5s – 21.0s
  { start: 17.55, end: 20.95, words: ['In', 'mice,', 'new', 'connections', 'showed', 'up', 'within', 'an', 'hour', 'of', 'learning.'] },

  // 21.0s – 28.0s
  { start: 21.05, end: 23.6, words: ['And', 'research', 'suggests', 'it', "doesn't", 'stop', 'after', '40.'] },
  { start: 23.6, end: 25.3, words: ['You', 'just', 'have', 'to', 'keep', 'feeding', 'it.'] },
  { start: 25.3, end: 27.95, words: ['Here', 'are', 'five', 'habits', 'linked', 'to', 'a', 'more', 'adaptable', 'brain.'] },

  // 28.0s – 34.0s
  { start: 28.05, end: 30.2, words: ['Number', 'one:', 'learn', 'something', 'hard.'] },
  { start: 30.2, end: 32.5, words: ['A', 'language,', 'an', 'instrument,', 'a', 'new', 'skill.'] },
  { start: 32.5, end: 33.95, words: ['Easy', "doesn't", 'count.'] },

  // 34.0s – 41.0s
  { start: 34.05, end: 37.6, words: ['In', 'a', 'Texas', 'study,', 'adults', 'over', '60', 'who', 'learned', 'photography', 'or', 'quilting'] },
  { start: 37.6, end: 40.95, words: ['improved', 'their', 'memory', 'more', 'than', 'people', 'doing', 'easy', 'activities.'] },

  // 41.0s – 47.5s
  { start: 41.05, end: 43.3, words: ['Number', 'two:', 'walk', 'and', 'picture', 'your', 'future.'] },
  { start: 43.3, end: 47.45, words: ['Movement', 'supports', 'brain', 'health,', 'and', 'mental', 'rehearsal', 'engages', 'similar', 'networks.'] },

  // 47.5s – 54.0s
  { start: 47.55, end: 51.0, words: ['In', 'a', 'US', 'trial,', 'older', 'adults', 'who', 'walked', 'three', 'times', 'a', 'week', 'for', 'a', 'year'] },
  { start: 51.0, end: 53.95, words: ['grew', 'their', 'memory', 'center', 'by', 'about', '2%.'] },

  // 54.0s – 61.5s
  { start: 54.05, end: 57.4, words: ['Number', 'three:', 'protect', 'your', 'sleep.', "It's", 'when', 'your', 'brain', 'locks', 'in', 'what', 'you', 'learned.'] },
  { start: 57.4, end: 61.45, words: ['Mice', 'that', 'slept', 'after', 'learning', 'grew', 'more', 'new', 'connections', 'than', 'mice', 'kept', 'awake.'] },

  // 61.5s – 71.0s
  { start: 61.55, end: 64.8, words: ['Number', 'four:', 'break', 'your', 'routine.', 'New', 'routes,', 'new', 'places,', 'new', 'people.'] },
  { start: 64.8, end: 70.95, words: ['London', 'taxi', 'drivers', 'who', 'memorized', '25,000', 'streets', 'grew', 'the', 'back', 'of', 'their', 'memory', 'center.'] },

  // 71.0s – 81.5s
  { start: 71.05, end: 75.2, words: ['Number', 'five:', 'let', 'yourself', 'be', 'bored.', 'Downtime', 'is', 'when', 'your', 'brain', 'processes', 'everything.'] },
  { start: 75.2, end: 81.45, words: ['NIH', 'scientists', 'saw', 'the', 'brain', 'replay', 'a', 'new', 'skill', '20', 'times', 'faster', 'during', 'short', 'rests.'] },

  // 81.5s – 87.2s
  { start: 81.55, end: 83.6, words: ['Which', 'one', 'are', 'you', 'starting', 'today?'] },
  { start: 83.6, end: 87.15, words: ['Save', 'this', 'and', 'send', 'it', 'to', 'someone', 'who', 'thinks', "it's", 'too', 'late', 'to', 'learn.'] },
];

export function renderHUD(ctx, t) {
  ctx.clearRect(0, 0, 1080, 1920);

  // 1. Clean 5-Pip Habit Tracker in top-right corner (25.0s -> 86.5s)
  if (t >= 25.0 && t <= 86.5) {
    let activeHabit = 0;
    if (t >= 28.0) activeHabit = 1;
    if (t >= 41.0) activeHabit = 2;
    if (t >= 54.0) activeHabit = 3;
    if (t >= 61.5) activeHabit = 4;
    if (t >= 71.0) activeHabit = 5;

    ctx.save();
    const pillX = 640;
    const pillY = 74;
    const pillW = 380;
    const pillH = 74;

    // Rounded dark pill backdrop
    ctx.fillStyle = 'rgba(20, 24, 33, 0.84)';
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 37);
    ctx.fill();
    ctx.stroke();

    // Label "HABITS"
    ctx.fillStyle = '#f8f9fa';
    ctx.font = '900 22px "Arial Black", "Liberation Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HABITS', pillX + 24, pillY + pillH / 2 + 1);

    // 5 crisp numbered pips
    for (let i = 1; i <= 5; i++) {
      const cx = pillX + 148 + (i - 1) * 48;
      const cy = pillY + pillH / 2;
      const filled = i <= activeHabit;
      const isCurrent = i === activeHabit && t < 81.5;

      ctx.beginPath();
      ctx.arc(cx, cy, isCurrent ? 19 : 16, 0, Math.PI * 2);
      ctx.fillStyle = filled ? '#ffd43b' : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = '#141821';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = filled ? '#141821' : 'rgba(255,255,255,0.75)';
      ctx.font = '900 20px "Arial Black", "Liberation Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), cx, cy + 1);
    }
    ctx.restore();
  }

  // 2. Lower-third White-on-Black-Outline Word-Highlighted Captions (y = 1595)
  const phrase = CAPTION_PHRASES.find((p) => t >= p.start && t <= p.end);
  if (!phrase) return;

  const duration = phrase.end - phrase.start;
  const rel = clamp01((t - phrase.start) / Math.max(0.01, duration * 0.90));
  const activeIdx = Math.min(phrase.words.length - 1, Math.floor(rel * phrase.words.length));
  const pop = clamp01((t - phrase.start) / 0.11);
  const scale = 0.93 + 0.07 * easeOutBack(pop);

  ctx.save();
  ctx.font = '900 56px "Arial Black", "Liberation Sans", Impact, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const maxWidth = 900;
  const spaceW = 20;
  const lines = [];
  let currentLine = [];
  let currentW = 0;

  phrase.words.forEach((word, idx) => {
    const w = ctx.measureText(word).width;
    if (currentLine.length > 0 && currentW + spaceW + w > maxWidth) {
      lines.push({ items: currentLine, totalW: currentW });
      currentLine = [{ word, w, idx }];
      currentW = w;
    } else {
      if (currentLine.length > 0) currentW += spaceW;
      currentLine.push({ word, w, idx });
      currentW += w;
    }
  });
  if (currentLine.length > 0) lines.push({ items: currentLine, totalW: currentW });

  const centerY = 1605;
  const lineH = 72;
  const startY = centerY - ((lines.length - 1) * lineH) / 2;

  ctx.translate(540, centerY);
  ctx.scale(scale, scale);
  ctx.translate(-540, -centerY);

  lines.forEach((line, lineIdx) => {
    let cursorX = 540 - line.totalW / 2;
    const y = startY + lineIdx * lineH;

    for (const item of line.items) {
      const isSpoken = item.idx <= activeIdx;
      const isCurrent = item.idx === activeIdx;

      ctx.save();
      const cx = cursorX + item.w / 2;
      if (isCurrent) {
        ctx.translate(cx, y);
        ctx.scale(1.07, 1.07);
        ctx.translate(-cx, -y);
      }

      ctx.strokeStyle = '#0f131c';
      ctx.lineWidth = 16;
      ctx.strokeText(item.word, cursorX, y + 4);

      ctx.strokeStyle = '#11151f';
      ctx.lineWidth = 14;
      ctx.strokeText(item.word, cursorX, y);

      ctx.fillStyle = isCurrent ? '#ffe566' : isSpoken ? '#ffffff' : 'rgba(255,255,255,0.84)';
      ctx.fillText(item.word, cursorX, y);

      ctx.restore();
      cursorX += item.w + spaceW;
    }
  });

  ctx.restore();
}
