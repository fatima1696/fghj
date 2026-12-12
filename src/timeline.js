import * as THREE from 'three';
import {
  resetCharacterPose,
  applyBreathing,
  setExpression,
  poseWalk,
  clamp01,
  remap,
  lerp,
  easeInOutCubic,
  easeOutCubic,
  easeOutBack,
} from './character.js';

const camLook = new THREE.Vector3();

/**
 * Helper to detach all hand-held props cleanly before each deterministic frame evaluation.
 */
function detachHandProps(ctx) {
  const { handProps, propDock } = ctx;
  for (const key of ['yellowPlug', 'holaBook', 'guitar', 'dslrCamera', 'phone']) {
    const p = handProps[key];
    if (p.parent !== propDock) propDock.add(p);
    p.visible = false;
    p.position.set(0, 0, 0);
    p.rotation.set(0, 0, 0);
    p.scale.setScalar(1);
  }
  handProps.flashPuff.visible = false;
}

/**
 * Deterministic 87.2-second (2616-frame @ 30fps) timeline orchestrator.
 */
export function applyTimeline(ctx, rawT) {
  const t = Math.max(0, Math.min(87.2, Number(rawT) || 0));
  const { camera, lights, sets, chars, fx, handProps, scene } = ctx;
  const { hero, older, futureSelf, mouse } = chars;

  // Reset visibility of all sets, actors, props & FX
  for (const s of Object.values(sets)) s.group.visible = false;
  hero.root.visible = false;
  older.root.visible = false;
  futureSelf.root.visible = false;
  mouse.root.visible = false;

  fx.sparkBurst.group.visible = false;
  fx.sweatDrops.group.visible = false;
  fx.sleepZzz.group.visible = false;
  fx.padlock.group.visible = false;
  fx.brainMain.group.visible = false;
  fx.brainFuture.group.visible = false;
  for (const lbl of Object.values(fx.labels)) lbl.group.visible = false;

  detachHandProps(ctx);
  resetCharacterPose(hero);
  resetCharacterPose(older);
  resetCharacterPose(futureSelf);
  mouse.root.position.set(0, 0, 0);
  mouse.root.rotation.set(0, 0, 0);
  mouse.pawL.rotation.set(0, 0, 0);
  mouse.pawR.rotation.set(0, 0, 0);

  lights.setMood('day');
  scene.background.setHex(0x9bd7ff);

  // =========================================================================
  // BEAT 1 (0.0s – 4.5s): Living Room -> Rapid Zoom into Temple -> X-Ray Cutaway
  // =========================================================================
  if (t < 4.5) {
    sets.living.group.visible = true;
    sets.living.calendar.visible = false;
    sets.living.replayTrack.visible = false;
    hero.root.visible = true;
    lights.focusOn(0, 1.2, -0.4, [4.5, 8.8, 5.5], 6.0);

    hero.root.position.set(-0.08, 0, -0.35);
    hero.root.rotation.y = 0.22;
    setExpression(hero, 'curious');
    applyBreathing(hero, t, 1.0);
    hero.head.rotation.y = -0.15;

    // X-ray cutaway bubble emerges smoothly over temple as camera zooms rapidly in
    const xrayP = easeOutBack(remap(t, 2.25, 3.15), 1.4);
    if (t >= 2.25) {
      fx.brainMain.group.visible = true;
      fx.brainMain.group.position.set(0.14, 1.56, -0.05);
      fx.brainMain.group.scale.setScalar(Math.max(0.01, xrayP * 0.72));
      fx.brainMain.update(t, remap(t, 2.8, 4.5));
    }

    const zP = easeInOutCubic(remap(t, 0.0, 4.5));
    camera.fov = lerp(52, 34, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.25, 0.16, zP), lerp(1.52, 1.56, zP), lerp(2.55, 0.92, zP));
    camLook.set(lerp(-0.02, 0.10, zP), lerp(1.36, 1.54, zP), -0.35);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // BEAT 2 (4.5s – 10.0s): Inside-the-Brain Cutaway — Growth Cone Grab + Sparks
  // =========================================================================
  else if (t < 10.0) {
    sets.brain.group.visible = true;
    lights.setMood('brain');
    scene.background.setHex(0x1b1233);
    lights.focusOn(0, 1.38, -0.65, [3.0, 6.0, 5.0], 4.5);

    const reachP = remap(t, 4.65, 7.65);
    const grabP = remap(t, 7.55, 8.65);
    sets.brain.neuronLeft.updateReach(reachP, grabP, t);
    sets.brain.neuronRight.group.rotation.z = Math.sin(t * 2.2) * 0.06;

    // Comic golden spark bursts when tendril fingers grab neighboring cell body!
    fx.sparkBurst.group.position.set(0.45, 1.38, -0.42);
    fx.sparkBurst.update(remap(t, 7.65, 9.85), 0.48, t);

    const dolly = easeInOutCubic(remap(t, 4.5, 10.0));
    camera.fov = lerp(50, 40, dolly);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.18, 0.12, dolly), lerp(1.48, 1.44, dolly), lerp(2.55, 1.85, dolly));
    camLook.set(lerp(-0.04, 0.12, dolly), 1.40, -0.65);
    camera.lookAt(camLook);

    // Non-overlapping 3D banner cleanly above neurons
    fx.labels.growthCone.setAnchor(0.0, 2.08, -0.55);
    fx.labels.growthCone.update(t, 5.0, 9.85, camera.position);
  }

  // =========================================================================
  // BEAT 3 (10.0s – 17.5s): Study Desk — Brain Switchboard & Yellow Synapse Plug
  // =========================================================================
  else if (t < 17.5) {
    sets.study.group.visible = true;
    sets.study.table.visible = true;
    sets.study.switchboard.visible = true;
    sets.study.mouseLab.visible = false;
    sets.study.quiltEasel.visible = false;
    sets.study.compareBoard.visible = false;
    hero.root.visible = true;
    lights.focusOn(0, 1.2, -0.35, [4.5, 8.8, 5.5], 5.6);

    hero.root.position.set(-0.08, 0, -0.78);
    hero.root.rotation.y = 0;
    setExpression(hero, t < 13.0 ? 'curious' : 'happy');
    applyBreathing(hero, t, 0.9);

    // Attach yellow synapse plug directly to hero's right handSlot!
    const plugP = easeInOutCubic(remap(t, 11.4, 13.0));
    hero.armR.shoulder.rotation.set(lerp(-0.72, -1.06, plugP), -0.18, -0.12);
    hero.armR.elbow.rotation.set(lerp(-0.78, -0.45, plugP), 0, 0.12);
    hero.armL.shoulder.rotation.set(-0.62, 0.15, 0.18);
    hero.armL.elbow.rotation.set(-0.55, 0, 0);

    hero.armR.handSlot.add(handProps.yellowPlug);
    handProps.yellowPlug.visible = true;
    handProps.yellowPlug.position.set(0, -0.02, 0.04);
    handProps.yellowPlug.rotation.set(0.25, 0, 0);

    // Switchboard LEDs light up & sparks fire on plug-in!
    const lit = t >= 12.95;
    sets.study.ledRow.forEach((led, idx) => {
      led.scale.setScalar(lit ? 1.15 + Math.sin(t * 14 + idx) * 0.2 : 0.85);
    });
    if (lit) {
      fx.sparkBurst.group.position.set(0.05, 1.12, 0.08);
      fx.sparkBurst.update(((t - 12.95) * 0.65) % 1, 0.45, t);
    }

    const zP = easeInOutCubic(remap(t, 10.0, 17.5));
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.26, -0.10, zP), lerp(1.66, 1.56, zP), lerp(2.25, 1.72, zP));
    camLook.set(0.0, lerp(1.24, 1.32, zP), -0.35);
    camera.lookAt(camLook);

    fx.labels.neuroplasticity.setAnchor(0.0, 2.02, -0.58);
    fx.labels.neuroplasticity.update(t, 13.8, 17.35, camera.position);
  }

  // =========================================================================
  // BEAT 4 (17.5s – 21.0s): Wooden Lab Table — Cute Toon Mouse + Lever + 1 Hour Clock
  // =========================================================================
  else if (t < 21.0) {
    sets.study.group.visible = true;
    sets.study.table.visible = true;
    sets.study.switchboard.visible = false;
    sets.study.mouseLab.visible = true;
    sets.study.quiltEasel.visible = false;
    sets.study.compareBoard.visible = false;
    mouse.root.visible = true;
    lights.focusOn(0, 1.15, -0.15, [4.2, 8.5, 5.2], 5.0);

    mouse.root.position.set(-0.24, 0.82, -0.10);
    mouse.root.rotation.y = Math.PI / 2;

    // Mouse presses lever with front paw
    const press = Math.sin(clamp01(remap(t, 17.9, 19.1)) * Math.PI);
    mouse.pawR.rotation.x = -press * 0.65;
    mouse.head.rotation.x = press * 0.18;
    sets.study.leverPivot.rotation.z = press * 0.42;

    // Wall clock spins 1 full hour smoothly
    const hourP = easeInOutCubic(remap(t, 18.2, 20.4));
    sets.study.minuteHand.rotation.z = -hourP * Math.PI * 2;
    sets.study.hourHand.rotation.z = -hourP * (Math.PI / 6);

    // Golden neuron sprouts pop up above the mouse!
    if (t >= 18.8) {
      fx.brainMain.group.visible = true;
      fx.brainMain.group.position.set(-0.22, 1.38, -0.10);
      fx.brainMain.group.scale.setScalar(easeOutBack(remap(t, 18.8, 19.5)) * 0.52);
      fx.brainMain.update(t, 0.8);
    }

    const pushP = easeInOutCubic(remap(t, 17.5, 21.0));
    camera.fov = lerp(48, 40, pushP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.18, -0.05, pushP), lerp(1.38, 1.32, pushP), lerp(1.75, 1.28, pushP));
    camLook.set(0.0, 1.24, -0.25);
    camera.lookAt(camLook);

    fx.labels.oneHour.setAnchor(0.0, 1.72, -0.25);
    fx.labels.oneHour.update(t, 18.4, 20.9, camera.position);
  }

  // =========================================================================
  // BEAT 5 (21.0s – 28.0s): Living Room — 40 YEARS Wall Calendar & Glowing X-Ray
  // =========================================================================
  else if (t < 28.0) {
    sets.living.group.visible = true;
    sets.living.calendar.visible = true;
    sets.living.replayTrack.visible = false;
    hero.root.visible = true;
    lights.focusOn(0, 1.25, -0.8, [4.5, 8.8, 5.5], 6.0);

    hero.root.position.set(-0.46, 0, -0.62);
    hero.root.rotation.y = 0.28;
    const smileP = remap(t, 23.2, 24.0);
    setExpression(hero, smileP > 0.3 ? 'happy' : 'curious');
    applyBreathing(hero, t, 1.0);
    hero.head.rotation.y = lerp(-0.28, 0.10, easeInOutCubic(smileP));

    // X-ray bubble shows new golden connections lighting up beside hero
    if (t >= 23.4) {
      fx.brainMain.group.visible = true;
      fx.brainMain.group.position.set(0.38, 1.54, -0.58);
      fx.brainMain.group.scale.setScalar(easeOutBack(remap(t, 23.4, 24.2)) * 0.72);
      fx.brainMain.update(t, 0.9);
    }

    const orbP = easeInOutCubic(remap(t, 21.0, 28.0));
    camera.fov = lerp(52, 45, orbP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-0.35, 0.32, orbP), lerp(1.56, 1.50, orbP), lerp(2.55, 1.95, orbP));
    camLook.set(lerp(-0.08, 0.02, orbP), 1.44, -1.15);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // BEAT 6 (28.0s – 34.0s): Study Table — Juggling HOLA Book, Guitar & DSLR + Sweat
  // =========================================================================
  else if (t < 34.0) {
    sets.study.group.visible = true;
    sets.study.table.visible = true;
    sets.study.switchboard.visible = false;
    sets.study.mouseLab.visible = false;
    sets.study.quiltEasel.visible = false;
    sets.study.compareBoard.visible = false;
    hero.root.visible = true;
    lights.focusOn(0, 1.2, -0.45, [4.5, 8.8, 5.5], 5.6);

    hero.root.position.set(0, 0, -0.78);
    hero.root.rotation.y = 0;
    setExpression(hero, 'strain');

    const jug = Math.sin(t * 6.8) * 0.16;
    hero.spine.rotation.z = jug * 0.28;
    hero.head.rotation.z = -jug * 0.35;
    hero.armL.shoulder.rotation.set(-1.12 + jug, 0.15, 0.22);
    hero.armL.elbow.rotation.set(-0.82, 0, 0);
    hero.armR.shoulder.rotation.set(-1.12 - jug, -0.15, -0.22);
    hero.armR.elbow.rotation.set(-0.82, 0, 0);

    // Attach HOLA book physically to armL.handSlot (cover tilted upright toward camera!), DSLR camera to armR.handSlot
    hero.armL.handSlot.add(handProps.holaBook);
    handProps.holaBook.visible = true;
    handProps.holaBook.position.set(-0.04, 0.08, 0.08);
    handProps.holaBook.rotation.set(1.38, 0.18, -0.12);

    hero.armR.handSlot.add(handProps.dslrCamera);
    handProps.dslrCamera.visible = true;
    handProps.dslrCamera.position.set(0.02, 0.02, 0.06);
    handProps.dslrCamera.rotation.set(0.12, -0.22, -0.1);

    hero.spine.add(handProps.guitar);
    handProps.guitar.visible = true;
    handProps.guitar.position.set(0.04, 0.24, 0.22);
    handProps.guitar.rotation.set(0.08, 0.12, -0.58 + jug * 0.35);

    // Cartoon sweat drops flying off temples!
    fx.sweatDrops.group.position.set(0, 1.56, -0.72);
    fx.sweatDrops.update(t, true);

    const zP = easeInOutCubic(remap(t, 28.0, 34.0));
    camera.fov = lerp(52, 46, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.18, -0.06, zP), lerp(1.66, 1.58, zP), lerp(2.25, 1.85, zP));
    camLook.set(0, 1.38, -0.58);
    camera.lookAt(camLook);

    // Cleanly positioned above hero's head (zero overlap with face!)
    fx.labels.learnHard.setAnchor(0.0, 2.08, -0.62);
    fx.labels.learnHard.update(t, 28.4, 33.85, camera.position);
  }

  // =========================================================================
  // BEAT 7 (34.0s – 41.0s): Texas Study — 60+ Adult Photo + Quilt & HARD vs EASY Compare
  // =========================================================================
  else if (t < 41.0) {
    sets.study.group.visible = true;
    sets.study.table.visible = false;
    sets.study.switchboard.visible = false;
    sets.study.mouseLab.visible = false;
    lights.focusOn(0, 1.25, -0.5, [4.5, 8.8, 5.5], 5.8);

    if (t < 37.8) {
      // Whip-pan into 60+ older adult snapping photo beside colorful patchwork quilt easel!
      sets.study.quiltEasel.visible = true;
      sets.study.compareBoard.visible = false;
      older.root.visible = true;

      older.root.position.set(-0.28, 0, -0.55);
      older.root.rotation.y = 0.22;
      setExpression(older, 'happy');
      applyBreathing(older, t, 1.0);

      // Hold DSLR camera up to snap photo (flash puff at 35.6s!)
      older.armR.shoulder.rotation.set(-1.32, -0.25, -0.14);
      older.armR.elbow.rotation.set(-0.98, 0, 0.25);
      older.armL.shoulder.rotation.set(-1.12, 0.35, 0.14);
      older.armL.elbow.rotation.set(-0.92, 0, -0.25);

      older.armR.handSlot.add(handProps.dslrCamera);
      handProps.dslrCamera.visible = true;
      handProps.dslrCamera.position.set(-0.04, 0.04, 0.06);
      handProps.dslrCamera.rotation.set(0.1, 0.15, 0);

      const flashOn = t >= 35.45 && t <= 35.95;
      handProps.flashPuff.visible = flashOn;
      if (flashOn) {
        const fp = Math.sin(remap(t, 35.45, 35.95) * Math.PI);
        handProps.flashPuff.scale.setScalar(0.5 + fp * 1.45);
      }

      const whip = easeOutCubic(remap(t, 34.0, 34.45));
      const zoom = easeInOutCubic(remap(t, 34.45, 37.8));
      camera.fov = lerp(52, 46, zoom);
      camera.updateProjectionMatrix();
      camera.position.set(lerp(1.65, 0.14, whip), lerp(1.56, 1.48, zoom), lerp(2.45, 2.02, zoom));
      camLook.set(lerp(1.25, 0.12, whip), 1.32, -0.58);
      camera.lookAt(camLook);
    } else {
      // Side-by-side 3D neuron comparison: HARD glowing gold vs EASY dim!
      sets.study.quiltEasel.visible = false;
      sets.study.compareBoard.visible = true;
      sets.study.hardNeuron.updateReach(remap(t, 37.85, 39.8), remap(t, 39.6, 40.5), t);

      fx.sparkBurst.group.position.set(-0.32, 1.28, -0.22);
      fx.sparkBurst.update(((t - 37.8) * 0.7) % 1, 0.34, t);

      const cz = easeInOutCubic(remap(t, 37.8, 41.0));
      camera.fov = lerp(50, 44, cz);
      camera.updateProjectionMatrix();
      camera.position.set(0, 1.38, lerp(2.25, 1.88, cz));
      camLook.set(0, 1.34, -0.45);
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // BEAT 8 (41.0s – 47.5s): Evening Neighborhood — Walk + Translucent Future Self
  // =========================================================================
  else if (t < 47.5) {
    sets.neighborhood.group.visible = true;
    sets.neighborhood.weeksBadge.visible = false;
    lights.setMood('evening');
    scene.background.setHex(0x3b4d7a);
    hero.root.visible = true;
    futureSelf.root.visible = true;

    const walkP = remap(t, 41.0, 47.5);
    const heroX = lerp(-4.8, 1.8, walkP);
    const futureX = heroX + 0.96;

    lights.focusOn(heroX + 0.4, 1.1, 0, [4.5, 8.8, 5.5], 7.0);

    hero.root.position.set(heroX, 0.03, 0.05);
    hero.root.rotation.y = Math.PI / 2;
    poseWalk(hero, (t - 41.0) * 7.8, 0.56);
    setExpression(hero, 'happy');

    futureSelf.root.position.set(futureX, 0.03, -0.08);
    futureSelf.root.rotation.y = Math.PI / 2;
    poseWalk(futureSelf, (t - 41.0) * 7.8 + 0.4, 0.56);
    setExpression(futureSelf, 'happy');

    // Matching glowing brain cutaways above both characters!
    fx.brainMain.group.visible = true;
    fx.brainMain.group.position.set(heroX, 1.98, 0.05);
    fx.brainMain.group.scale.setScalar(0.52);
    fx.brainMain.update(t, 0.7);

    fx.brainFuture.group.visible = true;
    fx.brainFuture.group.position.set(futureX, 1.98, -0.08);
    fx.brainFuture.group.scale.setScalar(0.52);
    fx.brainFuture.update(t, 0.7);

    // Side tracking shot + slow zoom-in framing both walkers & multi-cluster textured trees!
    camera.fov = lerp(54, 48, easeInOutCubic(walkP));
    camera.updateProjectionMatrix();
    camera.position.set(heroX + 0.48, 1.54, lerp(3.45, 2.85, easeInOutCubic(walkP)));
    camLook.set(heroX + 0.48, 1.38, -0.25);
    camera.lookAt(camLook);

    // 3D Banner cleanly above the brain cutaways (zero overlap!)
    fx.labels.walkImagine.setAnchor(heroX + 0.48, 2.48, 0.0);
    fx.labels.walkImagine.update(t, 41.4, 47.35, camera.position);
  }

  // =========================================================================
  // BEAT 9 (47.5s – 54.0s): US Trial — 60+ Adult Walking + 52 WEEKS + +2% Memory
  // =========================================================================
  else if (t < 54.0) {
    sets.neighborhood.group.visible = true;
    sets.neighborhood.weeksBadge.visible = true;
    lights.setMood('evening');
    scene.background.setHex(0x3b4d7a);
    older.root.visible = true;

    const walkP = remap(t, 47.5, 54.0);
    const ox = lerp(-2.5, 3.8, walkP);
    lights.focusOn(ox, 1.1, 0, [4.5, 8.8, 5.5], 6.8);

    older.root.position.set(ox, 0.03, 0.05);
    older.root.rotation.y = Math.PI / 2;
    poseWalk(older, (t - 47.5) * 6.8, 0.48);
    setExpression(older, 'happy');

    const weekNum = Math.min(52, Math.max(1, Math.round(lerp(1, 52, easeInOutCubic(remap(t, 47.7, 51.4))))));
    sets.neighborhood.setWeeksText(weekNum);
    sets.neighborhood.weeksBadge.position.set(ox - 0.12, 1.98, 0.12);

    // Glowing +2% memory center brain cutaway
    fx.brainMain.group.visible = true;
    fx.brainMain.group.position.set(ox + 0.45, 1.72, 0.14);
    fx.brainMain.group.scale.setScalar(easeOutBack(remap(t, 50.4, 51.2)) * 0.65);
    fx.brainMain.update(t, remap(t, 50.8, 53.8));

    const zP = easeInOutCubic(walkP);
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(ox + 0.12, 1.50, lerp(3.15, 2.35, zP));
    camLook.set(ox + 0.12, 1.42, -0.15);
    camera.lookAt(camLook);

    fx.labels.plusMemory.setAnchor(ox + 0.12, 2.38, 0.10);
    fx.labels.plusMemory.update(t, 50.8, 53.85, camera.position);
  }

  // =========================================================================
  // BEAT 10 (54.0s – 61.5s): Moonlit Bedroom — Lamp Off, Sleep Zzz & Golden Padlock
  // =========================================================================
  else if (t < 61.5) {
    sets.bedroom.group.visible = true;
    lights.setMood('moonlit');
    scene.background.setHex(0x162242);
    hero.root.visible = true;
    lights.focusOn(0.05, 1.0, -1.0, [4.2, 8.2, 5.2], 5.6);

    // Hero lying comfortably in bed (rotated back onto pillow)
    hero.root.position.set(0.05, 0.52, -0.95);
    hero.root.rotation.set(-Math.PI / 2 + 0.25, 0, 0);

    const lampOff = t >= 55.6;
    sets.bedroom.lampShadeMat.emissiveIntensity = lampOff ? 0.05 : 0.78;
    sets.bedroom.lampShadeMat.color.setHex(lampOff ? 0x8e8a7d : 0xffe794);

    // Reach toward lamp (54.4 -> 55.6s), then pull blanket up & sleep peacefully!
    const tapP = Math.sin(clamp01(remap(t, 54.4, 55.9)) * Math.PI);
    hero.armR.shoulder.rotation.set(-0.6 - tapP * 0.9, -tapP * 0.5, -0.2);
    hero.armL.shoulder.rotation.set(-0.4, 0.1, 0.2);
    setExpression(hero, lampOff ? 'sleep' : 'calmSmile');

    const pullBlanket = easeInOutCubic(remap(t, 55.8, 57.0));
    sets.bedroom.blanket.position.z = lerp(0.28, 0.06, pullBlanket);

    // Snoring Zzz puffs + Golden 3D Padlock locking in glowing neuron sprouts above him!
    fx.sleepZzz.group.position.set(0.28, 1.02, -1.25);
    fx.sleepZzz.update(t, t >= 56.8);

    if (t >= 56.6) {
      const lockPop = easeOutBack(remap(t, 56.6, 57.4));
      fx.brainMain.group.visible = true;
      fx.brainMain.group.position.set(-0.22, 1.56, -1.05);
      fx.brainMain.group.scale.setScalar(lockPop * 0.65);
      fx.brainMain.update(t, 0.9);

      fx.padlock.group.visible = true;
      fx.padlock.group.position.set(0.26, 1.56, -0.98);
      fx.padlock.group.scale.setScalar(lockPop * 1.15);
      // Shackle snaps shut cleanly at 58.2s!
      const snap = easeOutBack(remap(t, 57.8, 58.4), 1.6);
      fx.padlock.shackle.position.y = lerp(0.18, 0.11, snap);
    }

    const zP = easeInOutCubic(remap(t, 54.0, 61.5));
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.24, 0.04, zP), lerp(1.75, 1.62, zP), lerp(1.65, 1.15, zP));
    camLook.set(0.05, lerp(1.12, 1.24, zP), -1.10);
    camera.lookAt(camLook);

    fx.labels.protectSleep.setAnchor(0.05, 2.12, -1.05);
    fx.labels.protectSleep.update(t, 54.6, 61.3, camera.position);
  }

  // =========================================================================
  // BEAT 11 (61.5s – 71.0s): Stylized London Street — Black Cab + 25,000 STREETS Map
  // =========================================================================
  else if (t < 71.0) {
    sets.london.group.visible = true;
    hero.root.visible = true;
    lights.focusOn(0, 1.2, -0.6, [4.8, 9.0, 5.8], 6.8);

    // Character steps off the looped routine rug (-1.35) onto the London street (-0.42 -> 0.05)
    const stepP = easeInOutCubic(remap(t, 61.8, 64.8));
    const hx = lerp(-1.25, -0.58, stepP);
    hero.root.position.set(hx, 0.05, -0.52);
    hero.root.rotation.y = lerp(Math.PI / 2, 0.35, remap(t, 64.2, 65.4));
    if (stepP < 0.98) {
      poseWalk(hero, (t - 61.8) * 7.2, 0.48);
    } else {
      applyBreathing(hero, t, 1.0);
    }
    setExpression(hero, 'happy');

    // London Black Cab rolls gently into foreground right
    const cabRoll = easeOutCubic(remap(t, 63.0, 66.5));
    sets.london.cab.position.x = lerp(2.05, 0.52, cabRoll);

    // Glowing rear memory center brain bubble above hero/map
    if (t >= 65.2) {
      fx.brainMain.group.visible = true;
      fx.brainMain.group.position.set(0.56, 1.88, -0.45);
      fx.brainMain.group.scale.setScalar(easeOutBack(remap(t, 65.2, 66.0)) * 0.66);
      fx.brainMain.update(t, 1.0);
    }

    // Whip-pan into London street + dynamic zoom-in framing hero, 25,000 STREETS board & Black Cab
    const whip = easeOutCubic(remap(t, 61.5, 62.0));
    const zoom = easeInOutCubic(remap(t, 62.0, 71.0));
    camera.fov = lerp(54, 46, zoom);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(-1.95, 0.06, whip), lerp(1.62, 1.54, zoom), lerp(3.45, 2.75, zoom));
    camLook.set(lerp(-1.25, 0.04, whip), lerp(1.36, 1.42, zoom), -0.75);
    camera.lookAt(camLook);

    fx.labels.breakRoutine.setAnchor(0.0, 2.38, -0.60);
    fx.labels.breakRoutine.update(t, 62.1, 70.8, camera.position);
  }

  // =========================================================================
  // BEAT 12 (71.0s – 81.5s): Living Room Armchair — Phone Down + 20x Replay Sparks
  // =========================================================================
  else if (t < 81.5) {
    sets.living.group.visible = true;
    sets.living.calendar.visible = false;
    sets.living.replayTrack.visible = t >= 74.8;
    hero.root.visible = true;
    lights.focusOn(1.05, 1.2, -0.65, [4.5, 8.8, 5.5], 5.8);

    // Hero seated calmly in armchair by sunlit window
    hero.root.position.set(1.05, -0.22, -0.70);
    hero.root.rotation.y = -0.35;
    hero.legL.hip.rotation.x = -1.32;
    hero.legL.knee.rotation.x = 1.32;
    hero.legR.hip.rotation.x = -1.32;
    hero.legR.knee.rotation.x = 1.32;

    const putDownP = easeInOutCubic(remap(t, 71.5, 73.2));
    const leanBackP = easeInOutCubic(remap(t, 73.2, 74.6));
    hero.spine.rotation.x = lerp(0.12, -0.20, leanBackP);
    hero.head.rotation.x = lerp(0.15, -0.14, leanBackP);
    setExpression(hero, leanBackP > 0.6 ? 'calmSmile' : 'curious');

    // Phone moves from right handSlot onto wooden side table!
    if (t < 73.15) {
      hero.armR.shoulder.rotation.set(lerp(-0.95, -0.58, putDownP), lerp(-0.22, 0.45, putDownP), -0.2);
      hero.armR.elbow.rotation.set(lerp(-0.85, -0.35, putDownP), 0, 0);
      hero.armR.handSlot.add(handProps.phone);
      handProps.phone.visible = true;
      handProps.phone.rotation.set(-0.5, 0, 0);
    } else {
      sets.living.group.add(handProps.phone);
      handProps.phone.visible = true;
      handProps.phone.position.set(1.72, 0.57, -0.45);
      handProps.phone.rotation.set(-Math.PI / 2, 0.25, 0);
      hero.armR.shoulder.rotation.set(-0.32, 0, -0.22);
      hero.armR.elbow.rotation.set(-0.55, 0, 0);
    }

    // Gentle clouds drifting outside the sunlit window
    sets.living.cloudGroup.position.x = 1.05 + ((t - 71.0) * 0.08) % 0.85;

    // 20x FASTER golden sparks zipping rapidly across neuron track above hero!
    if (sets.living.replayTrack.visible) {
      sets.living.replaySparks.forEach((sp, idx) => {
        const u = ((t - 74.8) * 2.4 + idx * 0.25) % 1;
        sp.position.copy(sets.living.trackCurve.getPointAt(u));
      });
    }

    const zP = easeInOutCubic(remap(t, 71.0, 81.5));
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.62, 0.88, zP), lerp(1.56, 1.48, zP), lerp(1.78, 1.15, zP));
    camLook.set(lerp(1.12, 1.08, zP), lerp(1.26, 1.38, zP), -0.78);
    camera.lookAt(camLook);

    fx.labels.beBored.setAnchor(1.06, 2.38, -0.72);
    fx.labels.beBored.update(t, 71.5, 81.3, camera.position);
  }

  // =========================================================================
  // BEAT 13 (81.5s – 87.2s): Sunny Garden Path — Wave, Bookmark/Share & Walk Finale
  // =========================================================================
  else {
    sets.garden.group.visible = true;
    hero.root.visible = true;

    const walkP = easeInOutCubic(remap(t, 84.0, 87.2));
    const hz = lerp(0.45, -5.2, walkP);
    hero.root.position.set(0, 0, hz);
    lights.focusOn(0, 1.1, hz - 1.2, [5.5, 9.5, 6.2], 7.5);

    if (t < 84.0) {
      hero.root.rotation.y = 0.22;
      setExpression(hero, 'happy');
      applyBreathing(hero, t, 1.0);

      // Wave enthusiastically (81.5 -> 82.9s), then tap floating 3D bookmark/share icon (82.9 -> 84.0s)!
      if (t < 82.9) {
        const wave = Math.sin(t * 14.0) * 0.26;
        hero.armR.shoulder.rotation.set(-2.35, 0, -0.35 + wave);
        hero.armR.elbow.rotation.set(-0.45, 0, 0);
      } else {
        const tap = Math.sin(remap(t, 82.9, 83.9) * Math.PI);
        hero.armR.shoulder.rotation.set(-1.35, -0.35 * tap, -0.32);
        hero.armR.elbow.rotation.set(-0.55, 0, 0);
        sets.garden.shareIcons.scale.setScalar(1.0 + tap * 0.28);
      }
      sets.garden.shareIcons.visible = true;
      sets.garden.shareIcons.position.y = 1.44 + Math.sin(t * 3.5) * 0.04;
    } else {
      sets.garden.shareIcons.visible = false;
      const turnP = easeInOutCubic(remap(t, 84.0, 84.6));
      hero.root.rotation.y = lerp(0.22, Math.PI, turnP);
      poseWalk(hero, (t - 84.0) * 8.5, 0.62);
      setExpression(hero, 'happy');
    }

    // Two overhead 3D neurons snapping together cleanly in the sunny sky!
    const snapP = remap(t, 82.2, 85.4);
    sets.garden.skyNeuronL.group.position.set(-0.52, 2.38, hz - 1.2);
    sets.garden.skyNeuronR.group.position.set(0.46, 2.38, hz - 1.2);
    sets.garden.skyNeuronL.updateReach(snapP, remap(t, 85.0, 86.2), t);

    if (t >= 85.1) {
      fx.sparkBurst.group.position.set(0.22, 2.38, hz - 1.0);
      fx.sparkBurst.update(remap(t, 85.1, 87.1), 0.42, t);
    }

    const sweep = easeInOutCubic(remap(t, 81.5, 87.2));
    const camZ = t < 84.0 ? lerp(3.45, 3.05, remap(t, 81.5, 84.0)) : hz + 3.25;
    camera.fov = lerp(52, 47, sweep);
    camera.updateProjectionMatrix();
    camera.position.set(lerp(0.32, 0.14, sweep), lerp(1.12, 1.28, sweep), camZ);
    camLook.set(0.06, 1.38, hz - lerp(0.6, 2.2, sweep));
    camera.lookAt(camLook);
  }
}
