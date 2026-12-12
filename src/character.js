import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';
import { makeMatteDenimTexture } from './textures.js';

// ---------------------------------------------------------------------------
// Deterministic Easing & Math Utilities
// ---------------------------------------------------------------------------
export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function remap(t, t0, t1) {
  if (t1 === t0) return 0;
  return clamp01((t - t0) / (t1 - t0));
}

export function lerp(a, b, u) {
  return a + (b - a) * u;
}

export function easeInOutCubic(x) {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutCubic(x) {
  const u = clamp01(x);
  return 1 - Math.pow(1 - u, 3);
}

export function easeOutBack(x, overshoot = 1.70158) {
  const u = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + overshoot * Math.pow(u - 1, 2);
}

let cachedDenimMain = null;
let cachedDenimOlder = null;

function ensureDenimTextures() {
  if (!cachedDenimMain) cachedDenimMain = makeMatteDenimTexture('#375f85', 1042);
  if (!cachedDenimOlder) cachedDenimOlder = makeMatteDenimTexture('#575b63', 2084);
}

/**
 * Upgraded Multi-Part 3D Character Rig:
 * - Slimmer sculpted torso & tapered forearms/wrists
 * - Clean matte denim texture (no UV swirl on bent knees)
 * - Zero castShadow on overlapping hair/collar/glasses sub-meshes & clean face shading
 * - Dedicated armL.handSlot / armR.handSlot so hand-held props attach directly to hand bones
 *
 * @param {'main' | 'older' | 'future'} variant
 */
export function createCharacter(variant = 'main') {
  ensureDenimTextures();

  const isOlder = variant === 'older';
  const isFuture = variant === 'future';

  const transOpts = isFuture ? { transparent: true, opacity: 0.56, depthWrite: false } : {};

  const palette = isFuture
    ? {
        skin: 0xffe485,
        hair: 0xf4b942,
        shirt: 0xffcf4d,
        collar: 0xfff3c2,
        pantsColor: 0xe8ab35,
        pantsMap: null,
        cuff: 0xffdf78,
        shoeMain: 0xd99626,
        shoeSole: 0xfff5d1,
        brow: 0xb87414,
        mouth: 0x9e5e0c,
      }
    : isOlder
    ? {
        skin: 0xf3c3a1,
        hair: 0xd8dde5,
        shirt: 0x62806e, // Sage knitted cardigan
        collar: 0xf8f1e4,
        pantsColor: 0xffffff,
        pantsMap: cachedDenimOlder,
        cuff: 0x4b4e54,
        shoeMain: 0x523624,
        shoeSole: 0x2d1e15,
        brow: 0x9aa2b0,
        mouth: 0x5c2b29,
      }
    : {
        // 40-something main character
        skin: 0xf5c29d,
        hair: 0x35241a,
        templeGray: 0xbcc3cf,
        shirt: 0x2f7d94, // Crisp petrol-teal casual t-shirt
        collar: 0xf4ede2,
        pantsColor: 0xffffff,
        pantsMap: cachedDenimMain,
        cuff: 0x5a81a6,
        shoeMain: 0x2a3f5c,
        shoeSole: 0xf7f5ef,
        brow: 0x2a1c14,
        mouth: 0x52211f,
      };

  const skinMat = toonMat(palette.skin, {
    ...transOpts,
    ...(isFuture ? { emissive: 0xffaa00, emissiveIntensity: 0.45 } : {}),
  });
  const hairMat = toonMat(palette.hair, transOpts);
  const shirtMat = toonMat(palette.shirt, {
    ...transOpts,
    ...(isFuture ? { emissive: 0xffaa00, emissiveIntensity: 0.35 } : {}),
  });
  const collarMat = toonMat(palette.collar, transOpts);
  const pantsMat = palette.pantsMap
    ? toonMat(palette.pantsColor, { map: palette.pantsMap, ...transOpts })
    : toonMat(palette.pantsColor, transOpts);
  const cuffMat = toonMat(palette.cuff, transOpts);
  const shoeMainMat = toonMat(palette.shoeMain, transOpts);
  const shoeSoleMat = toonMat(palette.shoeSole, transOpts);
  const darkFeatureMat = toonMat(isFuture ? 0x995808 : 0x181c26, transOpts);
  const browMat = toonMat(palette.brow, transOpts);
  const mouthMat = toonMat(palette.mouth, transOpts);
  const whiteMat = toonMat(0xffffff, transOpts);

  const root = new THREE.Group();
  const bodyScale = new THREE.Group();
  root.add(bodyScale);

  // Pelvis / Hips pivot (standing hip height ~ 0.80m)
  const hips = new THREE.Group();
  hips.position.set(0, 0.80, 0);
  bodyScale.add(hips);

  const pelvisGeo = new THREE.CapsuleGeometry(0.142, 0.065, 6, 14);
  pelvisGeo.rotateZ(Math.PI / 2);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvisMesh.castShadow = !isFuture;
  pelvisMesh.receiveShadow = !isFuture;
  hips.add(pelvisMesh);

  // Spine / Torso pivot
  const spine = new THREE.Group();
  spine.position.set(0, 0.055, 0);
  hips.add(spine);

  // Refined slightly slimmer LatheGeometry torso
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.148, 0.03),
    new THREE.Vector2(0.160, 0.24),
    new THREE.Vector2(0.184, 0.44),
    new THREE.Vector2(0.155, 0.525),
    new THREE.Vector2(0.078, 0.555),
    new THREE.Vector2(0.0, 0.555),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.scale(1.06, 1.0, 0.78);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.castShadow = !isFuture;
  torsoMesh.receiveShadow = !isFuture;
  spine.add(torsoMesh);

  // Clean, non-z-fighting neckline & cardigan details (castShadow = false on small sub-meshes)
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 8, 18), collarMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.set(0, 0.548, 0.005);
  neckRing.castShadow = false;
  neckRing.receiveShadow = false;
  spine.add(neckRing);

  if (isOlder) {
    // Cream undershirt V + cardigan placket & buttons offset cleanly outside torso
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.36, 0.024), collarMat);
    placket.position.set(0, 0.34, 0.145);
    placket.castShadow = false;
    placket.receiveShadow = false;
    spine.add(placket);

    const btnMat = toonMat(0x3a2d22);
    for (const by of [0.16, 0.26, 0.36]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), btnMat);
      btn.position.set(0, by, 0.162);
      btn.castShadow = false;
      spine.add(btn);
    }
  }

  // Neck + Head Group
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.555, 0);
  spine.add(neckPivot);

  const neckMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.068, 4, 10), skinMat);
  neckMesh.position.set(0, 0.04, 0);
  neckMesh.castShadow = false;
  neckMesh.receiveShadow = false;
  neckPivot.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.225, 0);
  neckPivot.add(head);

  // Clean cel-shaded head (receiveShadow = false prevents hair/brows/glasses blotches on face!)
  const headGeo = new THREE.CapsuleGeometry(0.175, 0.068, 10, 18);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = !isFuture;
  headMesh.receiveShadow = false;
  head.add(headMesh);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), skinMat);
    ear.scale.set(0.52, 1.02, 0.78);
    ear.position.set(side * 0.178, -0.01, -0.01);
    ear.castShadow = false;
    ear.receiveShadow = false;
    head.add(ear);
  }

  // Small sculpted nose
  const nose = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.021, 0.022, 4, 8),
    toonMat(isFuture ? 0xf5cc58 : 0xe8a882, transOpts)
  );
  nose.rotation.x = Math.PI / 2 - 0.25;
  nose.position.set(0, -0.014, 0.182);
  nose.castShadow = false;
  nose.receiveShadow = false;
  head.add(nose);

  // Eyes (open + closed sleep eyelids)
  const eyesOpenGroup = new THREE.Group();
  head.add(eyesOpenGroup);
  for (const side of [-1, 1]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.064, 0.032, 0.165);
    eyesOpenGroup.add(eyePivot);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), darkFeatureMat);
    pupil.scale.set(0.92, 1.12, 0.65);
    pupil.castShadow = false;
    eyePivot.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 6, 6), whiteMat);
    catchlight.userData.noOutline = true;
    catchlight.position.set(side * 0.005 + 0.004, 0.009, 0.013);
    catchlight.castShadow = false;
    eyePivot.add(catchlight);
  }

  // Closed peaceful eyes for sleeping/relaxed beats
  const eyesClosedGroup = new THREE.Group();
  eyesClosedGroup.visible = false;
  head.add(eyesClosedGroup);
  const lidGeo = new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI);
  for (const side of [-1, 1]) {
    const lid = new THREE.Mesh(lidGeo, darkFeatureMat);
    lid.rotation.z = Math.PI;
    lid.position.set(side * 0.064, 0.036, 0.172);
    lid.castShadow = false;
    eyesClosedGroup.add(lid);
  }

  // Animated Eyebrows (no castShadow!)
  const browGeo = new THREE.CapsuleGeometry(0.012, 0.044, 4, 8);
  browGeo.rotateZ(Math.PI / 2);
  const browL = new THREE.Group();
  browL.position.set(-0.066, 0.086, 0.168);
  const browLMesh = new THREE.Mesh(browGeo, browMat);
  browLMesh.castShadow = false;
  browL.add(browLMesh);
  head.add(browL);

  const browR = new THREE.Group();
  browR.position.set(0.066, 0.086, 0.168);
  const browRMesh = new THREE.Mesh(browGeo, browMat);
  browRMesh.castShadow = false;
  browR.add(browRMesh);
  head.add(browR);

  // Swappable Expressive 3D Mouths
  const mouthRoot = new THREE.Group();
  mouthRoot.position.set(0, -0.074, 0.168);
  head.add(mouthRoot);

  const smileArcGeo = new THREE.TorusGeometry(0.039, 0.010, 8, 16, Math.PI * 0.85);
  const mouthSmile = new THREE.Mesh(smileArcGeo, mouthMat);
  mouthSmile.rotation.z = Math.PI + (Math.PI - Math.PI * 0.85) / 2;
  mouthSmile.position.y = 0.014;
  mouthSmile.castShadow = false;
  mouthRoot.add(mouthSmile);

  const mouthFrown = new THREE.Mesh(smileArcGeo, mouthMat);
  mouthFrown.rotation.z = (Math.PI - Math.PI * 0.85) / 2;
  mouthFrown.position.y = -0.024;
  mouthFrown.castShadow = false;
  mouthRoot.add(mouthFrown);

  // Joyful D-shape smile with teeth bar
  const happyShape = new THREE.Shape();
  happyShape.moveTo(-0.044, 0.011);
  happyShape.lineTo(0.044, 0.011);
  happyShape.absarc(0, 0.011, 0.044, 0, Math.PI, true);
  happyShape.closePath();
  const happyGeo = new THREE.ExtrudeGeometry(happyShape, { depth: 0.013, bevelEnabled: false });
  happyGeo.center();
  const mouthHappy = new THREE.Group();
  const happyBg = new THREE.Mesh(happyGeo, mouthMat);
  happyBg.castShadow = false;
  const happyTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.015), whiteMat);
  happyTeeth.userData.noOutline = true;
  happyTeeth.position.set(0, 0.011, 0.002);
  happyTeeth.castShadow = false;
  mouthHappy.add(happyBg, happyTeeth);
  mouthRoot.add(mouthHappy);

  const mouthStrain = new THREE.Group();
  const gritBg = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.032, 0.018), darkFeatureMat);
  gritBg.castShadow = false;
  const gritTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.019, 0.022), whiteMat);
  gritTeeth.userData.noOutline = true;
  gritTeeth.castShadow = false;
  mouthStrain.add(gritBg, gritTeeth);
  mouthRoot.add(mouthStrain);

  const mouthO = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0085, 8, 14), mouthMat);
  mouthO.castShadow = false;
  mouthRoot.add(mouthO);

  const mouths = {
    smile: mouthSmile,
    frown: mouthFrown,
    happy: mouthHappy,
    strain: mouthStrain,
    o: mouthO,
  };

  // Sculpted 3D Hair Cap (castShadow = false on all hair & glasses sub-meshes!)
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  if (isOlder) {
    // 60+ silver-gray fuller swept hair + stylish round glasses
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.188, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.rotation.x = -0.26;
    cap.position.set(0, 0.036, -0.012);
    cap.castShadow = false;
    hairGroup.add(cap);

    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.13, 6, 10), hairMat);
    wave.rotation.z = Math.PI / 2 - 0.14;
    wave.position.set(0.02, 0.152, 0.115);
    wave.castShadow = false;
    hairGroup.add(wave);

    // Round glasses (no castShadow)
    const glasses = new THREE.Group();
    glasses.position.set(0, 0.032, 0.180);
    const frameMat = toonMat(0x3a2e26);
    const lensMat = new THREE.MeshBasicMaterial({
      color: 0xe6f6ff,
      transparent: true,
      opacity: 0.22,
    });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0065, 8, 20), frameMat);
      rim.position.x = side * 0.064;
      rim.castShadow = false;
      glasses.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.040, 14), lensMat);
      lens.userData.noOutline = true;
      lens.position.set(side * 0.064, 0, -0.002);
      lens.castShadow = false;
      glasses.add(lens);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.15), frameMat);
      temple.position.set(side * 0.110, 0.004, -0.072);
      temple.castShadow = false;
      glasses.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.024, 4, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.castShadow = false;
    glasses.add(bridge);
    head.add(glasses);
  } else {
    // 40-something main character: neat dark hair cap + subtle silver-gray temple accents!
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.190, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    cap.rotation.x = -0.24;
    cap.position.set(0, 0.040, -0.012);
    cap.castShadow = false;
    hairGroup.add(cap);

    const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.135, 6, 12), hairMat);
    bang.rotation.z = Math.PI / 2 - 0.16;
    bang.rotation.y = 0.14;
    bang.position.set(0.018, 0.155, 0.116);
    bang.castShadow = false;
    hairGroup.add(bang);

    const sideBang = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.08, 6, 10), hairMat);
    sideBang.rotation.z = Math.PI / 2 + 0.32;
    sideBang.position.set(-0.09, 0.142, 0.10);
    sideBang.castShadow = false;
    hairGroup.add(sideBang);

    // Subtle silver-gray at the temples (40-something detail!)
    if (!isFuture && palette.templeGray) {
      const grayMat = toonMat(palette.templeGray);
      for (const side of [-1, 1]) {
        const temple = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.055, 4, 8), grayMat);
        temple.position.set(side * 0.168, 0.055, 0.042);
        temple.rotation.z = side * 0.08;
        temple.castShadow = false;
        hairGroup.add(temple);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Articulated Arms with Tapered Forearms/Wrists + Attached handSlot!
  // -------------------------------------------------------------------------
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.198, 0.465, 0);
    spine.add(shoulder);

    if (isOlder) {
      // Full cardigan sleeve tapering cleanly toward wrist
      const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.050, 0.16, 6, 12), shirtMat);
      upperSleeve.position.set(0, -0.10, 0);
      upperSleeve.castShadow = true;
      shoulder.add(upperSleeve);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.215, 0);
      shoulder.add(elbow);

      const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.034, 0.205, 12), shirtMat);
      lowerSleeve.position.set(0, -0.102, 0);
      lowerSleeve.castShadow = true;
      elbow.add(lowerSleeve);

      const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.028, 12), collarMat);
      wristCuff.position.set(0, -0.20, 0);
      wristCuff.castShadow = false;
      elbow.add(wristCuff);

      const { wrist, handSlot } = buildHand(side, skinMat);
      wrist.position.set(0, -0.228, 0);
      elbow.add(wrist);
      return { shoulder, elbow, wrist, handSlot };
    } else {
      // Short sleeve + clean rolled cuff + tapered forearm & wrist
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.060, 0.135, 12), shirtMat);
      sleeve.position.set(0, -0.064, 0);
      sleeve.castShadow = !isFuture;
      shoulder.add(sleeve);

      const rolledCuff = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.014, 8, 16), collarMat);
      rolledCuff.rotation.x = Math.PI / 2;
      rolledCuff.position.set(0, -0.132, 0);
      rolledCuff.castShadow = false;
      shoulder.add(rolledCuff);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.041, 0.10, 6, 10), skinMat);
      upperArm.position.set(0, -0.15, 0);
      upperArm.castShadow = !isFuture;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.22, 0);
      shoulder.add(elbow);

      // Tapered forearm down to slim wrist
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.029, 0.205, 12), skinMat);
      forearm.position.set(0, -0.102, 0);
      forearm.castShadow = !isFuture;
      elbow.add(forearm);

      const { wrist, handSlot } = buildHand(side, skinMat);
      wrist.position.set(0, -0.215, 0);
      elbow.add(wrist);
      return { shoulder, elbow, wrist, handSlot };
    }
  }

  function buildHand(side, mat) {
    const wrist = new THREE.Group();

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.062, 0.036), mat);
    palm.position.set(0, -0.022, 0);
    palm.castShadow = false;
    wrist.add(palm);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.032, 4, 8), mat);
    fingers.rotation.z = Math.PI / 2;
    fingers.position.set(0, -0.058, 0.005);
    fingers.castShadow = false;
    wrist.add(fingers);

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(side * -0.032, -0.016, 0.016);
    const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.028, 4, 8), mat);
    thumbMesh.position.set(0, -0.015, 0.008);
    thumbMesh.castShadow = false;
    thumbPivot.rotation.set(-0.35, 0, side * 0.45);
    thumbPivot.add(thumbMesh);
    wrist.add(thumbPivot);

    // Physical attachment socket inside palm so hand-held props always move with the hand!
    const handSlot = new THREE.Group();
    handSlot.position.set(0, -0.042, 0.026);
    wrist.add(handSlot);

    wrist.userData.thumbPivot = thumbPivot;
    return { wrist, handSlot };
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // -------------------------------------------------------------------------
  // Articulated Legs (Clean matte denim + sneakers)
  // -------------------------------------------------------------------------
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.03, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 6, 12), pantsMat);
    thigh.position.set(0, -0.17, 0);
    thigh.castShadow = !isFuture;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.35, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.23, 6, 12), pantsMat);
    shin.position.set(0, -0.16, 0);
    shin.castShadow = !isFuture;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.046, 14), cuffMat);
    cuff.position.set(0, -0.295, 0);
    cuff.castShadow = false;
    knee.add(cuff);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.35, 0);
    knee.add(ankle);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.038, 0.225), shoeSoleMat);
    sole.position.set(0, -0.046, 0.040);
    sole.castShadow = !isFuture;
    sole.receiveShadow = !isFuture;
    ankle.add(sole);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.050, 0.105, 6, 12), shoeMainMat);
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, -0.008, 0.030);
    upper.castShadow = !isFuture;
    ankle.add(upper);

    if (!isOlder) {
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.051, 10, 8), shoeSoleMat);
      toeCap.scale.set(1.0, 0.70, 1.02);
      toeCap.position.set(0, -0.015, 0.098);
      toeCap.castShadow = false;
      ankle.add(toeCap);
    }

    return { hip, knee, ankle };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  if (!isFuture) {
    addOutline(root, 0.012);
  } else {
    addOutline(root, 0.011, 0x996515);
  }

  const rig = {
    variant,
    root,
    bodyScale,
    hips,
    spine,
    neckPivot,
    head,
    eyesOpenGroup,
    eyesClosedGroup,
    browL,
    browR,
    mouths,
    armL,
    armR,
    legL,
    legR,
  };

  resetCharacterPose(rig);
  return rig;
}

/**
 * Cute Toon Lab Mouse (rounded gray body, pink ears, tail, whiskers, articulated front paws).
 */
export function createToonMouse() {
  const root = new THREE.Group();
  const grayMat = toonMat(0xadb5bd);
  const pinkMat = toonMat(0xff9eb5);
  const darkMat = toonMat(0x181c26);
  const whiteMat = toonMat(0xffffff);

  // Rounded body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), grayMat);
  body.scale.set(0.95, 0.88, 1.25);
  body.position.set(0, 0.13, 0);
  body.castShadow = true;
  root.add(body);

  // Head + pointed snout
  const head = new THREE.Group();
  head.position.set(0, 0.175, 0.155);
  root.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), grayMat);
  cranium.scale.set(0.95, 0.92, 1.18);
  cranium.receiveShadow = false;
  head.add(cranium);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), pinkMat);
  nose.position.set(0, -0.005, 0.125);
  nose.castShadow = false;
  head.add(nose);

  // Big round pink-lined ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.088, 0.085, -0.025);
    ear.rotation.y = side * 0.35;
    ear.rotation.z = side * -0.22;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 16), grayMat);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 14), pinkMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.z = 0.004;
    inner.userData.noOutline = true;
    ear.add(outer, inner);
    head.add(ear);

    // Glossy eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), darkMat);
    eye.position.set(side * 0.046, 0.026, 0.086);
    head.add(eye);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), whiteMat);
    dot.userData.noOutline = true;
    dot.position.set(side * 0.046 + 0.004, 0.032, 0.101);
    head.add(dot);

    // 3 whiskers per cheek
    for (let w = -1; w <= 1; w++) {
      const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 6), darkMat);
      whisk.userData.noOutline = true;
      whisk.rotation.z = Math.PI / 2 + side * w * 0.18;
      whisk.position.set(side * 0.068, -0.006 + w * 0.014, 0.102);
      head.add(whisk);
    }
  }

  // Articulated front paws (for pressing lever!)
  const pawL = new THREE.Group();
  pawL.position.set(-0.062, 0.09, 0.12);
  const pawLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.045, 4, 8), pinkMat);
  pawLMesh.rotation.x = Math.PI / 2;
  pawLMesh.position.z = 0.03;
  pawL.add(pawLMesh);
  root.add(pawL);

  const pawR = new THREE.Group();
  pawR.position.set(0.062, 0.09, 0.12);
  const pawRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.045, 4, 8), pinkMat);
  pawRMesh.rotation.x = Math.PI / 2;
  pawRMesh.position.z = 0.03;
  pawR.add(pawRMesh);
  root.add(pawR);

  // Back feet
  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.055, 4, 8), pinkMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(s * 0.075, 0.024, -0.04);
    root.add(foot);
  }

  // Curved pink tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, -0.16),
    new THREE.Vector3(0.04, 0.07, -0.28),
    new THREE.Vector3(-0.02, 0.12, -0.38),
    new THREE.Vector3(0.05, 0.18, -0.44),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.015, 8, false), pinkMat);
  root.add(tail);

  addOutline(root, 0.008);
  return { root, head, pawL, pawR, tail };
}

export function resetCharacterPose(char) {
  char.root.position.set(0, 0, 0);
  char.root.rotation.set(0, 0, 0);
  char.root.scale.set(1, 1, 1);
  char.bodyScale.scale.set(1, 1, 1);

  char.hips.position.set(0, 0.80, 0);
  char.hips.rotation.set(0, 0, 0);
  char.spine.rotation.set(0, 0, 0);
  char.neckPivot.rotation.set(0, 0, 0);
  char.head.rotation.set(0, 0, 0);
  char.eyesOpenGroup.visible = true;
  char.eyesClosedGroup.visible = false;

  for (const arm of [char.armL, char.armR]) {
    const side = arm === char.armL ? -1 : 1;
    arm.shoulder.rotation.set(0, 0, side * -0.14);
    arm.elbow.rotation.set(-0.18, 0, 0);
    arm.wrist.rotation.set(0, 0, 0);
    arm.wrist.userData.thumbPivot.rotation.set(-0.35, 0, side * 0.45);
  }

  for (const leg of [char.legL, char.legR]) {
    leg.hip.rotation.set(0, 0, 0);
    leg.knee.rotation.set(0, 0, 0);
    leg.ankle.rotation.set(0, 0, 0);
  }

  setExpression(char, 'calmSmile');
}

export function applyBreathing(char, t, amount = 1.0) {
  const b = Math.sin(t * 2.4) * 0.016 * amount;
  char.spine.rotation.x += b * 0.55;
  char.hips.position.y += b * 0.35;
}

export function setExpression(char, preset = 'calmSmile') {
  for (const k of Object.keys(char.mouths)) char.mouths[k].visible = false;

  char.eyesOpenGroup.visible = preset !== 'sleep';
  char.eyesClosedGroup.visible = preset === 'sleep';

  char.browL.position.y = 0.086;
  char.browR.position.y = 0.086;
  char.browL.rotation.set(0, 0, 0);
  char.browR.rotation.set(0, 0, 0);

  if (preset === 'frown') {
    char.mouths.frown.visible = true;
    char.browL.rotation.z = -0.34;
    char.browR.rotation.z = 0.34;
    char.browL.position.y = 0.076;
    char.browR.position.y = 0.076;
  } else if (preset === 'strain') {
    char.mouths.strain.visible = true;
    char.browL.rotation.z = -0.40;
    char.browR.rotation.z = 0.40;
    char.browL.position.y = 0.074;
    char.browR.position.y = 0.074;
  } else if (preset === 'sleep') {
    char.mouths.o.visible = true;
    char.browL.position.y = 0.088;
    char.browR.position.y = 0.088;
  } else if (preset === 'happy') {
    char.mouths.happy.visible = true;
    char.browL.rotation.z = 0.14;
    char.browR.rotation.z = -0.14;
    char.browL.position.y = 0.098;
    char.browR.position.y = 0.098;
  } else if (preset === 'curious') {
    char.mouths.smile.visible = true;
    char.browL.position.y = 0.100;
    char.browR.position.y = 0.088;
    char.browL.rotation.z = 0.18;
  } else {
    char.mouths.smile.visible = true;
    char.browL.rotation.z = 0.08;
    char.browR.rotation.z = -0.08;
  }
}

export function poseWalk(char, phase, stride = 0.56) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  char.hips.position.y = 0.80 + Math.abs(c) * 0.042 - 0.015;
  char.hips.rotation.y = s * 0.08;
  char.spine.rotation.y = -s * 0.10;
  char.spine.rotation.x = 0.06;

  char.legL.hip.rotation.x = -s * stride;
  char.legR.hip.rotation.x = s * stride;
  char.legL.knee.rotation.x = Math.max(0, s) * stride * 0.92 + 0.08;
  char.legR.knee.rotation.x = Math.max(0, -s) * stride * 0.92 + 0.08;

  char.armL.shoulder.rotation.x = s * stride * 0.70;
  char.armR.shoulder.rotation.x = -s * stride * 0.70;
  char.armL.elbow.rotation.x = -0.35 - Math.max(0, -s) * 0.25;
  char.armR.elbow.rotation.x = -0.35 - Math.max(0, s) * 0.25;
}
