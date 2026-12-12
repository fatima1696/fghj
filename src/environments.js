import * as THREE from 'three';
import { toonMat, addOutline, addCreaseLines } from './toon.js';
import {
  makeHardwoodTexture,
  makeWallPanelingTexture,
  makeWovenRugTexture,
  makeGrassTexture,
  makeBrickTexture,
  makeSidewalkTexture,
  makeBrainBackdropTexture,
  makeCalendarTexture,
  makeHolaBookTexture,
  makeQuiltTexture,
  makeLondonMapTexture,
  makeWallArtTexture,
  makeSignTexture,
  createTexturedTree,
  createTexturedBush,
} from './textures.js';
import { createNeuronRig } from './fx.js';

// ---------------------------------------------------------------------------
// Shared Prop Helpers
// ---------------------------------------------------------------------------
function createWindow(width = 1.3, height = 1.45, skyColor = 0xfff3c4, frameColor = 0xf4ede0) {
  const g = new THREE.Group();
  const frameMat = toonMat(frameColor);
  const pane = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.04),
    new THREE.MeshBasicMaterial({ color: skyColor })
  );
  pane.userData.noOutline = true;
  g.add(pane);

  const barT = 0.07;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, barT, 0.10), frameMat);
  top.position.y = height / 2;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(width + 0.20, barT * 1.2, 0.14), frameMat);
  bot.position.y = -height / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(barT, height, 0.10), frameMat);
  left.position.x = -width / 2;
  const right = new THREE.Mesh(new THREE.BoxGeometry(barT, height, 0.10), frameMat);
  right.position.x = width / 2;
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.08), frameMat);
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.04, height, 0.08), frameMat);
  g.add(top, bot, left, right, midH, midV);
  addOutline(g, 0.011);
  return g;
}

function createFramedArt(tex, w = 0.68, h = 0.84, frameColor = 0x624024) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.09, h + 0.09, 0.045), toonMat(frameColor));
  addCreaseLines(frame);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat(0xffffff, { map: tex }));
  art.userData.noOutline = true;
  art.position.z = 0.025;
  g.add(frame, art);
  addOutline(frame, 0.011);
  return g;
}

function createStreetlamp() {
  const g = new THREE.Group();
  const ironMat = toonMat(0x28303d);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 3.1, 10), ironMat);
  pole.position.y = 1.55;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), ironMat);
  arm.position.set(0.20, 3.05, 0);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    toonMat(0xffe97d, { emissive: 0xffb700, emissiveIntensity: 0.9 })
  );
  lantern.position.set(0.42, 2.95, 0);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffdf6b, transparent: true, opacity: 0.22, depthWrite: false })
  );
  halo.userData.noOutline = true;
  halo.position.copy(lantern.position);
  g.add(pole, arm, lantern, halo);
  addOutline(g, 0.012);
  return g;
}

// ---------------------------------------------------------------------------
// Hand-Held Props (Designed to attach directly to character handSlot!)
// ---------------------------------------------------------------------------
export function buildHandProps() {
  // 1. Yellow Synapse Plug
  const yellowPlug = new THREE.Group();
  const plugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.14, 10), toonMat(0xffd43b));
  plugBody.rotation.x = Math.PI / 2;
  const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.08, 8), toonMat(0xe5edf5));
  prong.rotation.x = Math.PI / 2;
  prong.position.z = 0.10;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8), toonMat(0xffc300));
  cord.rotation.x = Math.PI / 2 + 0.35;
  cord.position.set(0, -0.06, -0.20);
  yellowPlug.add(plugBody, prong, cord);
  addOutline(yellowPlug, 0.007);

  // 2. Spanish "HOLA!" Book
  const holaBook = new THREE.Group();
  const coverTex = makeHolaBookTexture();
  const bookSide = toonMat(0xf4efe2);
  const bookSpine = toonMat(0xc4462c);
  const bookMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.048), [
    bookSide,
    bookSpine,
    bookSide,
    bookSide,
    new THREE.MeshBasicMaterial({ map: coverTex }),
    bookSpine,
  ]);
  bookMesh.position.set(0, 0.08, 0.03);
  holaBook.add(bookMesh);
  addOutline(holaBook, 0.008);

  // 3. Acoustic Guitar
  const guitar = new THREE.Group();
  const woodMat = toonMat(0xd48b45);
  const lowerBout = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 16), woodMat);
  lowerBout.rotation.x = Math.PI / 2;
  lowerBout.position.y = -0.14;
  const upperBout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14), woodMat);
  upperBout.rotation.x = Math.PI / 2;
  upperBout.position.y = 0.04;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.055, 14), toonMat(0x241914));
  hole.userData.noOutline = true;
  hole.position.set(0, -0.02, 0.048);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.032), toonMat(0x5c381f));
  neck.position.set(0, 0.34, 0.01);
  const headStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.035), toonMat(0x472a16));
  headStock.position.set(0, 0.58, 0.01);
  guitar.add(lowerBout, upperBout, hole, neck, headStock);
  addOutline(guitar, 0.009);

  // 4. DSLR Camera + Flash Burst Puff
  const dslrCamera = new THREE.Group();
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.11), toonMat(0x28303d));
  const camTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.09), toonMat(0x28303d));
  camTop.position.set(0, 0.085, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.11, 14), toonMat(0x1b212b));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.005, 0.09);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.042, 12), toonMat(0x7be0ff));
  glass.userData.noOutline = true;
  glass.position.set(0, -0.005, 0.147);
  const flashPuff = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.18, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff9c4, transparent: true, opacity: 0.9 })
  );
  flashPuff.userData.noOutline = true;
  flashPuff.position.set(0, 0.10, 0.16);
  flashPuff.visible = false;
  dslrCamera.add(camBody, camTop, lens, glass, flashPuff);
  addOutline(dslrCamera, 0.008);

  // 5. Smartphone Prop
  const phone = new THREE.Group();
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.165, 0.016), toonMat(0x232936));
  const pScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.076, 0.142),
    new THREE.MeshBasicMaterial({ color: 0x6ec6ff })
  );
  pScreen.userData.noOutline = true;
  pScreen.position.z = 0.009;
  phone.add(pBody, pScreen);
  addOutline(phone, 0.006);

  return { yellowPlug, holaBook, guitar, dslrCamera, flashPuff, phone };
}

// ---------------------------------------------------------------------------
// SET 1: Cozy Living Room (0.0–4.5s, 21.0–28.0s, 71.0–81.5s)
// ---------------------------------------------------------------------------
export function buildLivingRoomSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'warm');
  const wallTex = makeWallPanelingTexture({
    upper: '#ece4d5',
    stripe: '#e3d9c7',
    wainscot: '#9e7450',
    panelInner: '#8a6240',
    baseboard: '#66452a',
    repeatX: 4,
  });
  const rugTex = makeWovenRugTexture({
    bg: '#3f6d85',
    border: '#df7b5c',
    accent: '#f4d28b',
    dark: '#223b4a',
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.0), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 2.5), toonMat(0xffffff, { map: rugTex }));
  rug.position.set(0, 0.011, -0.45);
  rug.receiveShadow = true;
  group.add(rug);

  const wallMat = toonMat(0xffffff, { map: wallTex });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 4.2), wallMat);
  backWall.position.set(0, 2.1, -2.35);
  backWall.receiveShadow = true;
  backWall.userData.noOutline = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.1, 2.1, 0);
  leftWall.userData.noOutline = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.1, 2.1, 0);
  rightWall.userData.noOutline = true;
  group.add(rightWall);

  // Sofa + Throw Pillows
  const sofa = new THREE.Group();
  sofa.position.set(-0.95, 0, -1.65);
  const sofaMat = toonMat(0x3e6a89);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.34, 0.78), sofaMat);
  seat.position.y = 0.27;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.54, 0.20), sofaMat);
  back.position.set(0, 0.64, -0.29);
  sofa.add(seat, back);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.46, 0.78), sofaMat);
    arm.position.set(s * 0.88, 0.42, 0);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.13), toonMat(0xe78a5d));
    pillow.position.set(s * 0.56, 0.56, -0.10);
    pillow.rotation.z = s * 0.16;
    sofa.add(arm, pillow);
  }
  addOutline(sofa, 0.012);
  group.add(sofa);

  // Cozy Armchair + Side Table (right side, used in 71.0–81.5s "Be Bored" beat!)
  const armchair = new THREE.Group();
  armchair.position.set(1.05, 0, -0.75);
  armchair.rotation.y = -0.35;
  const chairMat = toonMat(0xc96c4c);
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.74), chairMat);
  cSeat.position.y = 0.36;
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.18), chairMat);
  cBack.position.set(0, 0.76, -0.28);
  cBack.rotation.x = -0.14;
  armchair.add(cSeat, cBack);
  for (const s of [-1, 1]) {
    const cArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.72), chairMat);
    cArm.position.set(s * 0.38, 0.52, 0);
    armchair.add(cArm);
  }
  addOutline(armchair, 0.012);
  group.add(armchair);

  const sideTable = new THREE.Group();
  sideTable.position.set(1.72, 0, -0.45);
  const stTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), toonMat(0x7c502e));
  stTop.position.y = 0.54;
  const stLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.54, 10), toonMat(0x5e3b20));
  stLeg.position.y = 0.27;
  sideTable.add(stTop, stLeg);
  addOutline(sideTable, 0.011);
  group.add(sideTable);

  // Floor Lamp + Framed Art + Sunlit Window with Drifting 3D Clouds
  const floorLamp = new THREE.Group();
  floorLamp.position.set(-2.2, 0, -1.75);
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 10), toonMat(0xd4a44a));
  flPole.position.y = 0.84;
  const flShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.28, 0.34, 14),
    toonMat(0xfff1c4, { emissive: 0x553d0a, emissiveIntensity: 0.38 })
  );
  flShade.position.y = 1.72;
  floorLamp.add(flPole, flShade);
  addOutline(floorLamp, 0.011);
  group.add(floorLamp);

  const art = createFramedArt(makeWallArtTexture(0), 0.66, 0.82);
  art.position.set(-1.35, 2.02, -2.30);
  group.add(art);

  const win = createWindow(1.38, 1.48, 0x9cd9ff);
  win.position.set(1.35, 1.88, -2.31);
  group.add(win);

  // Drifting fluffy clouds visible right in the window frame (71.0–81.5s!)
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(1.35, 1.92, -2.26);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), cloudMat);
  c1.userData.noOutline = true;
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cloudMat);
  c2.userData.noOutline = true;
  c2.position.set(0.16, -0.03, 0);
  cloudGroup.add(c1, c2);
  group.add(cloudGroup);

  // 40 YEARS Wall Calendar (21.0–28.0s)
  const calendar = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.94, 0.04),
    [
      toonMat(0x222733),
      toonMat(0x222733),
      toonMat(0xd9483b),
      toonMat(0x222733),
      new THREE.MeshBasicMaterial({ map: makeCalendarTexture() }),
      toonMat(0x222733),
    ]
  );
  calendar.position.set(0.08, 1.92, -2.30);
  addOutline(calendar, 0.011);
  group.add(calendar);

  // Multi-cluster potted bush in corner
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.34, 12), toonMat(0xc96442));
  pot.position.set(2.35, 0.17, -1.75);
  addOutline(pot, 0.011);
  const potBush = createTexturedBush(5, 0.78);
  potBush.position.set(2.35, 0.28, -1.75);
  group.add(pot, potBush);

  // 20x Speed-Replay Golden Neuron Track above armchair (71.0–81.5s)
  const replayTrack = new THREE.Group();
  replayTrack.position.set(1.05, 1.88, -0.68);
  const trackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.55, 0.0, 0),
    new THREE.Vector3(-0.20, 0.14, 0.05),
    new THREE.Vector3(0.20, -0.10, 0.05),
    new THREE.Vector3(0.55, 0.06, 0),
  ]);
  const trackTube = new THREE.Mesh(
    new THREE.TubeGeometry(trackCurve, 24, 0.022, 8, false),
    toonMat(0x56c2ff, { emissive: 0x1a5f99, emissiveIntensity: 0.45 })
  );
  replayTrack.add(trackTube);
  const replaySparks = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 10, 8),
      toonMat(0xffe44d, { emissive: 0xffaa00, emissiveIntensity: 0.9 })
    );
    replayTrack.add(sp);
    replaySparks.push(sp);
  }
  const badge20x = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.20, 0.04),
    [
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture({ text: '20x FASTER', bg: '#181e29', border: '#ffd43b', fg: '#ffd43b' }),
      }),
      toonMat(0x181e29),
    ]
  );
  badge20x.position.set(0, 0.28, 0);
  replayTrack.add(badge20x);
  addOutline(replayTrack, 0.009);
  replayTrack.visible = false;
  group.add(replayTrack);

  return { group, calendar, cloudGroup, sideTable, replayTrack, trackCurve, replaySparks };
}

// ---------------------------------------------------------------------------
// SET 2: Inside-the-Brain Cutaway (4.5–10.0s)
// ---------------------------------------------------------------------------
export function buildBrainCutawaySet() {
  const group = new THREE.Group();

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 10.0),
    new THREE.MeshBasicMaterial({ map: makeBrainBackdropTexture() })
  );
  backdrop.position.set(0, 1.4, -2.6);
  backdrop.userData.noOutline = true;
  group.add(backdrop);

  const neuronLeft = createNeuronRig({
    somaColor: 0x56c2ff,
    emissiveColor: 0x164c78,
    hasGrowthCone: true,
  });
  neuronLeft.group.position.set(-0.82, 1.38, -0.65);

  const neuronRight = createNeuronRig({
    somaColor: 0xf48fb1,
    emissiveColor: 0x6a1b3a,
    hasGrowthCone: false,
  });
  neuronRight.group.position.set(0.68, 1.38, -0.65);
  neuronRight.group.rotation.y = Math.PI;

  group.add(neuronLeft.group, neuronRight.group);

  return { group, neuronLeft, neuronRight };
}

// ---------------------------------------------------------------------------
// SET 3: Study Desk / Lab Table / Quilt Studio (10.0–21.0s & 28.0–41.0s)
// ---------------------------------------------------------------------------
export function buildStudyLabSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'warm');
  const wallTex = makeWallPanelingTexture({
    upper: '#e8e0cf',
    stripe: '#ded5c1',
    wainscot: '#7b5436',
    panelInner: '#6b472c',
    baseboard: '#4f331e',
    repeatX: 4,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 7.5), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const wallMat = toonMat(0xffffff, { map: wallTex });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  backWall.position.set(0, 2.1, -2.15);
  backWall.userData.noOutline = true;
  group.add(backWall);

  const win = createWindow(1.32, 1.44, 0xfff3c4);
  win.position.set(1.25, 1.92, -2.10);
  group.add(win);

  const art = createFramedArt(makeWallArtTexture(1), 0.62, 0.78);
  art.position.set(-1.18, 1.95, -2.10);
  group.add(art);

  // Sturdy Wooden Desk / Lab Table (y = 0.80)
  const table = new THREE.Group();
  table.position.set(0, 0, -0.22);
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 0.08, 0.90),
    toonMat(0xffffff, { map: makeHardwoodTexture(2, 1, 'warm') })
  );
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  addCreaseLines(top);
  table.add(top);
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.76, 0.07), toonMat(0x5c3b22));
      leg.position.set(lx, 0.38, lz);
      table.add(leg);
    }
  }
  addOutline(table, 0.012);
  group.add(table);

  // Mode A Prop: Glowing Brain-Switchboard (10.0–17.5s)
  const switchboard = new THREE.Group();
  switchboard.position.set(0.05, 0.82, -0.12);
  const boardBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.24), toonMat(0x283548));
  boardBox.position.y = 0.21;
  const socketRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.018, 8, 18),
    toonMat(0xffd43b, { emissive: 0xffaa00, emissiveIntensity: 0.7 })
  );
  socketRing.position.set(0, 0.24, 0.13);
  const ledRow = [];
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      toonMat(0x5ce0b8, { emissive: 0x20a878, emissiveIntensity: 0.6 })
    );
    led.position.set(-0.27 + i * 0.18, 0.35, 0.13);
    switchboard.add(led);
    ledRow.push(led);
  }
  switchboard.add(boardBox, socketRing);
  addOutline(switchboard, 0.01);
  group.add(switchboard);

  // Mode B Props: Mouse Lab Lever Box + Cheese + Wall Clock (17.5–21.0s)
  const mouseLab = new THREE.Group();
  const leverBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), toonMat(0x4c6b8a));
  leverBox.position.set(0.28, 0.94, -0.10);
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.14, 0.96, -0.10);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), toonMat(0xdce3ec));
  leverArm.rotation.z = Math.PI / 2;
  leverArm.position.x = -0.09;
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), toonMat(0xe6493e));
  leverKnob.position.x = -0.17;
  leverPivot.add(leverArm, leverKnob);

  // Wedge of cartoon Swiss Cheese
  const cheeseShape = new THREE.Shape();
  cheeseShape.moveTo(0, 0);
  cheeseShape.lineTo(0.22, 0.04);
  cheeseShape.lineTo(0.04, 0.18);
  cheeseShape.closePath();
  const cheese = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cheeseShape, { depth: 0.12, bevelEnabled: false }),
    toonMat(0xffd43b)
  );
  cheese.position.set(0.22, 1.06, -0.16);

  // Wall Clock spinning 1 full hour
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0.0, 1.92, -2.06);
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 22), toonMat(0x2c3645));
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.31, 22), new THREE.MeshBasicMaterial({ color: 0xfffaf0 }));
  clockFace.userData.noOutline = true;
  clockFace.position.z = 0.033;
  const minuteHand = new THREE.Group();
  minuteHand.position.z = 0.042;
  const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.22, 0.012), toonMat(0x181e29));
  mBar.position.y = 0.10;
  minuteHand.add(mBar);
  const hourHand = new THREE.Group();
  hourHand.position.z = 0.046;
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.15, 0.012), toonMat(0xd9483b));
  hBar.position.y = 0.065;
  hourHand.add(hBar);
  clockGroup.add(clockRim, clockFace, minuteHand, hourHand);

  mouseLab.add(leverBox, leverPivot, cheese, clockGroup);
  addOutline(mouseLab, 0.01);
  group.add(mouseLab);

  // Mode D Props: Colorful Quilt Easel + Side-by-Side HARD vs EASY Neuron Comparison (34.0–41.0s)
  const quiltEasel = new THREE.Group();
  quiltEasel.position.set(0.62, 0, -0.58);
  quiltEasel.rotation.y = -0.25;
  const qWood = toonMat(0x7c4e2a);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.06), qWood);
    leg.position.set(s * 0.34, 0.82, 0);
    quiltEasel.add(leg);
  }
  const quiltFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.05), toonMat(0x5c381f));
  quiltFrame.position.set(0, 1.18, 0.02);
  const quiltCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.68),
    new THREE.MeshBasicMaterial({ map: makeQuiltTexture() })
  );
  quiltCloth.userData.noOutline = true;
  quiltCloth.position.set(0, 1.18, 0.048);
  quiltEasel.add(quiltFrame, quiltCloth);
  addOutline(quiltEasel, 0.011);
  group.add(quiltEasel);

  const compareBoard = new THREE.Group();
  compareBoard.position.set(0, 1.25, -0.45);
  const hardCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.20, 0.04),
    [
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture({ text: 'HARD', bg: '#ffd43b', border: '#181e29', fg: '#181e29' }),
      }),
      toonMat(0x181e29),
    ]
  );
  hardCard.position.set(-0.42, 0.44, 0);
  const easyCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.20, 0.04),
    [
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      new THREE.MeshBasicMaterial({
        map: makeSignTexture({ text: 'EASY', bg: '#8a94a6', border: '#181e29', fg: '#ffffff' }),
      }),
      toonMat(0x181e29),
    ]
  );
  easyCard.position.set(0.42, 0.44, 0);

  const hardNeuron = createNeuronRig({ somaColor: 0xffd43b, emissiveColor: 0xaa6600, hasGrowthCone: true });
  hardNeuron.group.position.set(-0.46, 0.02, 0.05);
  hardNeuron.group.scale.setScalar(0.55);

  const easyNeuron = createNeuronRig({ somaColor: 0x7e8a9c, emissiveColor: 0x202530, hasGrowthCone: false });
  easyNeuron.group.position.set(0.42, 0.02, 0.05);
  easyNeuron.group.scale.setScalar(0.45);

  compareBoard.add(hardCard, easyCard, hardNeuron.group, easyNeuron.group);
  addOutline(hardCard, 0.009);
  addOutline(easyCard, 0.009);
  compareBoard.visible = false;
  group.add(compareBoard);

  return {
    group,
    table,
    switchboard,
    ledRow,
    mouseLab,
    leverPivot,
    minuteHand,
    hourHand,
    quiltEasel,
    compareBoard,
    hardNeuron,
  };
}

// ---------------------------------------------------------------------------
// SET 4: Evening Neighborhood Sidewalk (41.0–54.0s)
// ---------------------------------------------------------------------------
export function buildNeighborhoodSet() {
  const group = new THREE.Group();

  // Evening twilight sky backdrop
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 18),
    new THREE.MeshBasicMaterial({ color: 0x3b4d7a })
  );
  sky.position.set(0, 6.5, -8.5);
  sky.userData.noOutline = true;
  group.add(sky);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 16),
    toonMat(0xffffff, { map: makeGrassTexture(8, 4) })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.01, -2.5);
  grass.receiveShadow = true;
  grass.userData.noOutline = true;
  group.add(grass);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.04, 1.85),
    toonMat(0xffffff, { map: makeSidewalkTexture(14, 1) })
  );
  sidewalk.position.set(0, 0.01, 0.0);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 4.5), toonMat(0x3a404d));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.002, 3.1);
  road.userData.noOutline = true;
  group.add(road);

  // Brick Neighborhood Houses with warm glowing evening windows
  const brickTex = makeBrickTexture('red', 2, 2);
  const houseMat = toonMat(0xffffff, { map: brickTex });
  for (let i = 0; i < 6; i++) {
    const hx = -10 + i * 4.4;
    const house = new THREE.Group();
    house.position.set(hx, 0, -4.6);

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.2), houseMat);
    body.position.y = 1.4;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.3, 4), toonMat(0x4b3832));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.45;
    house.add(body, roof);

    // Warm lit evening windows
    for (const wx of [-0.85, 0.85]) {
      const w = createWindow(0.68, 0.78, 0xffe484, 0xf2e8d5);
      w.position.set(wx, 1.75, 1.11);
      house.add(w);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.25, 0.08), toonMat(0x3b5978));
    door.position.set(0, 0.625, 1.11);
    house.add(door);

    addOutline(house, 0.016);
    group.add(house);
  }

  // Multi-Cluster Textured Trees + Bushes + Glowing Streetlamps lining the sidewalk!
  for (let i = 0; i < 8; i++) {
    const tx = -11.5 + i * 3.5;
    const tree = createTexturedTree(i + 1, 0.95 + (i % 2) * 0.12);
    tree.position.set(tx, 0, -1.75);
    group.add(tree);

    const bush = createTexturedBush(i + 3, 0.95);
    bush.position.set(tx + 1.4, 0, -1.55);
    group.add(bush);

    if (i % 2 === 0) {
      const lamp = createStreetlamp();
      lamp.position.set(tx + 0.8, 0, -1.12);
      group.add(lamp);
    }
  }

  // Dynamic 52 WEEKS floating counter plaque (47.5–54.0s)
  const weeksCanvas = document.createElement('canvas');
  weeksCanvas.width = 512;
  weeksCanvas.height = 192;
  const weeksCtx = weeksCanvas.getContext('2d');
  const weeksTex = new THREE.CanvasTexture(weeksCanvas);
  weeksTex.colorSpace = THREE.SRGBColorSpace;

  const weeksBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.28, 0.06),
    [
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      toonMat(0x181e29),
      new THREE.MeshBasicMaterial({ map: weeksTex }),
      toonMat(0x181e29),
    ]
  );
  addOutline(weeksBadge, 0.01);
  weeksBadge.visible = false;
  group.add(weeksBadge);

  function setWeeksText(weekNum) {
    weeksCtx.fillStyle = '#1b2433';
    weeksCtx.fillRect(0, 0, 512, 192);
    weeksCtx.strokeStyle = '#ffd43b';
    weeksCtx.lineWidth = 14;
    weeksCtx.strokeRect(10, 10, 492, 172);
    weeksCtx.fillStyle = '#ffd43b';
    weeksCtx.textAlign = 'center';
    weeksCtx.textBaseline = 'middle';
    weeksCtx.font = '900 72px "Arial Black", "Liberation Sans", sans-serif';
    weeksCtx.fillText(`${weekNum} WEEKS`, 256, 98);
    weeksTex.needsUpdate = true;
  }
  setWeeksText(1);

  return { group, weeksBadge, setWeeksText };
}

// ---------------------------------------------------------------------------
// SET 5: Moonlit Bedroom (54.0–61.5s)
// ---------------------------------------------------------------------------
export function buildBedroomSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'dark');
  const wallTex = makeWallPanelingTexture({
    upper: '#53648a',
    stripe: '#4a5a7d',
    wainscot: '#3f4966',
    panelInner: '#343d57',
    baseboard: '#262d42',
    repeatX: 4,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 7.5), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.02, 2.2),
    toonMat(0xffffff, { map: makeWovenRugTexture({ bg: '#324869', border: '#d99b52', accent: '#f3dfb6', dark: '#1c2a40' }) })
  );
  rug.position.set(0, 0.011, -0.35);
  group.add(rug);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), toonMat(0xffffff, { map: wallTex }));
  backWall.position.set(0, 2.1, -2.15);
  backWall.userData.noOutline = true;
  group.add(backWall);

  // Moonlit Window with glowing crescent moon & stars
  const nightWin = createWindow(1.25, 1.38, 0x162242, 0xd8e2f0);
  nightWin.position.set(-1.15, 1.98, -2.10);
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff3b8 })
  );
  moon.userData.noOutline = true;
  moon.position.set(-1.32, 2.18, -2.06);
  group.add(nightWin, moon);

  // Wooden Bed with Pillow & Pull-Up Blanket
  const bed = new THREE.Group();
  bed.position.set(0.05, 0, -1.05);
  const frameWood = toonMat(0x6e472b);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.12), frameWood);
  headboard.position.set(0, 0.56, -0.82);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.32, 1.72), frameWood);
  base.position.set(0, 0.24, 0);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.24, 1.62), toonMat(0xf4efe6));
  mattress.position.set(0, 0.46, 0);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.62, 6, 10), toonMat(0xffffff));
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(0, 0.64, -0.56);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 1.12), toonMat(0x3b6e9c));
  blanket.position.set(0, 0.54, 0.24);
  bed.add(headboard, base, mattress, pillow, blanket);
  addOutline(bed, 0.012);
  group.add(bed);

  // Nightstand + Bedside Lamp (dims when switched off!)
  const nightstand = new THREE.Group();
  nightstand.position.set(1.06, 0, -1.45);
  const nsBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.44), frameWood);
  nsBox.position.y = 0.29;
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 12), toonMat(0xd4a44a));
  lampBase.position.y = 0.67;
  const lampShadeMat = toonMat(0xffe794, { emissive: 0xffb700, emissiveIntensity: 0.72 });
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.22, 14), lampShadeMat);
  lampShade.position.y = 0.85;
  nightstand.add(nsBox, lampBase, lampShade);
  addOutline(nightstand, 0.011);
  group.add(nightstand);

  return { group, blanket, lampShadeMat };
}

// ---------------------------------------------------------------------------
// SET 6: Stylized London Street (61.5–71.0s)
// ---------------------------------------------------------------------------
export function buildLondonSet() {
  const group = new THREE.Group();

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 16),
    new THREE.MeshBasicMaterial({ color: 0xaad6f5 })
  );
  sky.position.set(0, 6.2, -6.5);
  sky.userData.noOutline = true;
  group.add(sky);

  // Sidewalk + Cobble/Asphalt Road
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.06, 2.4),
    toonMat(0xffffff, { map: makeSidewalkTexture(7, 1) })
  );
  sidewalk.position.set(0, 0.03, -1.25);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.5), toonMat(0x454c59));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.005, 2.4);
  road.receiveShadow = true;
  road.userData.noOutline = true;
  group.add(road);

  // Dashed white street center lines
  for (let x = -6; x <= 6; x += 1.6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 0.12), toonMat(0xf4f6f8));
    dash.position.set(x, 0.015, 1.35);
    dash.userData.noOutline = true;
    group.add(dash);
  }

  // Looped Routine Rug at far left edge so character steps OFF it onto the London street!
  const routineRug = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.025, 1.15),
    toonMat(0xffffff, { map: makeWovenRugTexture({ bg: '#4e6375', border: '#c46c50', accent: '#eed090', dark: '#293540' }) })
  );
  routineRug.position.set(-1.35, 0.072, -0.55);
  group.add(routineRug);

  // Classic London Brick Storefronts with Awnings
  const londonBrick = makeBrickTexture('london', 3, 2);
  const storeMat = toonMat(0xffffff, { map: londonBrick });
  const awningColors = [0xb8352d, 0x265c42, 0x2a4e73];

  for (let i = 0; i < 3; i++) {
    const sx = -2.8 + i * 2.85;
    const shop = new THREE.Group();
    shop.position.set(sx, 0, -3.55);

    const building = new THREE.Mesh(new THREE.BoxGeometry(2.72, 3.8, 1.8), storeMat);
    building.position.y = 1.9;
    shop.add(building);

    const shopWin = createWindow(1.45, 1.15, 0xfff0be, 0x232936);
    shopWin.position.set(0, 0.92, 0.91);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 0.48), toonMat(awningColors[i]));
    awning.rotation.x = 0.28;
    awning.position.set(0, 1.62, 1.08);
    const upperWin = createWindow(1.1, 0.95, 0xd9ecff, 0xf2ece1);
    upperWin.position.set(0, 2.75, 0.91);
    shop.add(shopWin, awning, upperWin);

    addOutline(shop, 0.015);
    group.add(shop);
  }

  const lamp = createStreetlamp();
  lamp.position.set(-1.65, 0, -2.05);
  group.add(lamp);

  // Iconic Toon London Black Cab!
  const cab = new THREE.Group();
  cab.position.set(0.58, 0, 0.10);
  cab.rotation.y = -0.26;
  cab.scale.setScalar(0.84);
  const cabMat = toonMat(0x222733);
  const chromeMat = toonMat(0xdce3ec);

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.46, 0.82), cabMat);
  lowerBody.position.y = 0.42;
  lowerBody.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.44, 0.74), cabMat);
  cabin.position.set(-0.08, 0.84, 0);
  cabin.castShadow = true;
  const windScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.30, 0.76),
    toonMat(0x9bd7ff, { emissive: 0x1a4466, emissiveIntensity: 0.25 })
  );
  windScreen.position.set(-0.08, 0.84, 0);
  const taxiSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.11, 0.28),
    toonMat(0xffb703, { emissive: 0xff8800, emissiveIntensity: 0.85 })
  );
  taxiSign.position.set(0.32, 1.11, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.36), chromeMat);
  grille.position.set(0.82, 0.42, 0);
  cab.add(lowerBody, cabin, windScreen, taxiSign, grille);

  // Headlights & 4 wheels
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12),
      toonMat(0xfff1a8, { emissive: 0xffd000, emissiveIntensity: 0.85 })
    );
    hl.rotation.z = Math.PI / 2;
    hl.position.set(0.82, 0.46, s * 0.28);
    cab.add(hl);

    for (const wx of [-0.48, 0.48]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14), toonMat(0x181b22));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.18, s * 0.42);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.135, 10), chromeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.copy(wheel.position);
      cab.add(wheel, hub);
    }
  }
  addOutline(cab, 0.013);
  group.add(cab);

  // "25,000 STREETS" 3D Map Board on Street Easel
  const mapBoard = new THREE.Group();
  mapBoard.position.set(0.18, 0, -1.65);
  mapBoard.rotation.y = -0.10;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.65, 10), toonMat(0x28303d));
  post.position.y = 0.82;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.78, 0.06), [
    toonMat(0x1b2433),
    toonMat(0x1b2433),
    toonMat(0x1b2433),
    toonMat(0x1b2433),
    new THREE.MeshBasicMaterial({ map: makeLondonMapTexture() }),
    toonMat(0x1b2433),
  ]);
  board.position.set(0, 1.38, 0.04);
  mapBoard.add(post, board);
  addOutline(mapBoard, 0.012);
  group.add(mapBoard);

  return { group, cab, mapBoard };
}

// ---------------------------------------------------------------------------
// SET 7: Sunny Backyard / Garden Path Finale (81.5–87.2s)
// ---------------------------------------------------------------------------
export function buildGardenFinaleSet() {
  const group = new THREE.Group();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 28),
    toonMat(0xffffff, { map: makeGrassTexture(7, 10) })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -9);
  ground.receiveShadow = true;
  ground.userData.noOutline = true;
  group.add(ground);

  const path = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.03, 26), toonMat(0xe8cfa4));
  path.position.set(0, 0.015, -9);
  path.receiveShadow = true;
  group.add(path);

  // Sky backdrop + Sun + Fluffy 3D Clouds
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 18),
    new THREE.MeshBasicMaterial({ color: 0x9bd7ff })
  );
  sky.position.set(0, 7.2, -21);
  sky.userData.noOutline = true;
  group.add(sky);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  sun.position.set(2.4, 5.8, -20.6);
  sun.userData.noOutline = true;
  group.add(sun);

  // Wooden Plank Fences
  const fenceMat = toonMat(0xffffff, { map: makeHardwoodTexture(2, 2, 'warm') });
  for (const s of [-1, 1]) {
    const fSide = new THREE.Group();
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 22), fenceMat);
    rTop.position.set(s * 2.25, 0.78, -8);
    const rBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 22), fenceMat);
    rBot.position.set(s * 2.25, 0.36, -8);
    fSide.add(rTop, rBot);
    for (let z = 2.0; z >= -18.5; z -= 0.56) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, 0.34), fenceMat);
      plank.position.set(s * 2.21, 0.51, z);
      fSide.add(plank);
    }
    addOutline(fSide, 0.011);
    group.add(fSide);
  }

  // Multi-Cluster Textured Trees + Flowering Bushes flanking the garden path!
  for (let i = 0; i < 8; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const tz = -1.2 - i * 2.2;
    const tree = createTexturedTree(i + 10, 0.95 + (i % 3) * 0.1);
    tree.position.set(s * 2.95, 0, tz);
    group.add(tree);

    const bush = createTexturedBush(i + 20, 0.92);
    bush.position.set(s * 1.48, 0, tz + 1.0);
    group.add(bush);
  }

  // Warm Overhead String Lights
  const poleMat = toonMat(0x6e4526);
  const wireMat = toonMat(0x222733);
  const bulbMat = toonMat(0xffe875, { emissive: 0xffb700, emissiveIntensity: 0.88 });
  for (const sz of [0.2, -3.6, -7.4, -11.2]) {
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 3.2, 8), poleMat);
      pole.position.set(s * 2.15, 1.6, sz);
      addOutline(pole, 0.01);
      group.add(pole);
    }
    const pts = [];
    for (let b = 0; b <= 8; b++) {
      const u = b / 8;
      const bx = -2.15 + u * 4.30;
      const by = 3.08 - Math.sin(u * Math.PI) * 0.32;
      pts.push(new THREE.Vector3(bx, by, sz));
      if (b >= 1 && b <= 7) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbMat);
        bulb.position.set(bx, by - 0.055, sz);
        addOutline(bulb, 0.008);
        group.add(bulb);
      }
    }
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.014, 6, false), wireMat);
    cable.userData.noOutline = true;
    group.add(cable);
  }

  // Floating 3D Bookmark + Share Icon (tapped by character in 81.5–87.2s)
  const shareIcons = new THREE.Group();
  shareIcons.position.set(0.56, 1.42, 0.18);
  const bmShape = new THREE.Shape();
  bmShape.moveTo(-0.12, 0.18);
  bmShape.lineTo(0.12, 0.18);
  bmShape.lineTo(0.12, -0.18);
  bmShape.lineTo(0, -0.07);
  bmShape.lineTo(-0.12, -0.18);
  bmShape.closePath();
  const bookmark = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bmShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 }),
    toonMat(0xffd43b, { emissive: 0x664400, emissiveIntensity: 0.35 })
  );
  bookmark.position.set(-0.16, 0, 0);

  const shareArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.22, 4),
    toonMat(0x5ce0b8, { emissive: 0x16684f, emissiveIntensity: 0.35 })
  );
  shareArrow.rotation.z = -Math.PI / 2;
  shareArrow.position.set(0.20, 0.02, 0);
  shareIcons.add(bookmark, shareArrow);
  addOutline(shareIcons, 0.009);
  group.add(shareIcons);

  // Two Overhead 3D Neurons snapping together cleanly in the sunny finale!
  const skyNeuronL = createNeuronRig({ somaColor: 0x56c2ff, emissiveColor: 0x164c78, hasGrowthCone: true });
  skyNeuronL.group.scale.setScalar(0.55);
  const skyNeuronR = createNeuronRig({ somaColor: 0xffd43b, emissiveColor: 0xaa6600, hasGrowthCone: false });
  skyNeuronR.group.scale.setScalar(0.55);
  skyNeuronR.group.rotation.y = Math.PI;
  group.add(skyNeuronL.group, skyNeuronR.group);

  return { group, shareIcons, skyNeuronL, skyNeuronR };
}
