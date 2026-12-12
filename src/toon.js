import * as THREE from 'three';

let sharedToonRamp = null;

/**
 * 3-band stepped DataTexture ramp for crisp cel-shaded MeshToonMaterial.
 */
export function getToonGradientMap() {
  if (sharedToonRamp) return sharedToonRamp;
  const data = new Uint8Array([
    142, 142, 142, 255,
    205, 205, 205, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonRamp = tex;
  return tex;
}

const matCache = new Map();

export function toonMat(color = 0xffffff, opts = {}) {
  const canCache =
    !opts.map &&
    !opts.alphaMap &&
    !opts.transparent &&
    opts.emissive === undefined &&
    opts.side === undefined &&
    opts.depthWrite === undefined;
  const key = canCache ? `${color}` : null;
  if (key && matCache.has(key)) return matCache.get(key);

  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...opts,
  });
  if (key) matCache.set(key, mat);
  return mat;
}

const outlineMatCache = new Map();

function getOutlineMaterial(thickness = 0.015, colorHex = 0x141821, instanced = false) {
  const key = `${thickness.toFixed(4)}_${colorHex}_${instanced ? 1 : 0}`;
  if (outlineMatCache.has(key)) return outlineMatCache.get(key);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 n = length(normal) > 0.0001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
        vec3 extruded = position + n * uThickness;
        #ifdef USE_INSTANCING
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(extruded, 1.0);
        #else
          vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
  outlineMatCache.set(key, mat);
  return mat;
}

/**
 * Adds crisp inverted-hull black ink outlines to a mesh or recursively to all meshes in a group.
 * Outline shells never cast or receive shadows.
 */
export function addOutline(target, thickness = 0.015, colorHex = 0x141821) {
  if (!target) return target;

  const toOutline = [];
  target.traverse((child) => {
    if (
      child.isMesh &&
      !child.userData.isOutline &&
      !child.userData.noOutline &&
      !child.userData.hasOutline
    ) {
      toOutline.push(child);
    }
  });

  for (const mesh of toOutline) {
    mesh.userData.hasOutline = true;
    const isInst = Boolean(mesh.isInstancedMesh);
    const mat = getOutlineMaterial(thickness, colorHex, isInst);

    let outlineMesh;
    if (isInst) {
      outlineMesh = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count);
      outlineMesh.instanceMatrix = mesh.instanceMatrix;
    } else {
      outlineMesh = new THREE.Mesh(mesh.geometry, mat);
    }
    outlineMesh.userData.isOutline = true;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    outlineMesh.frustumCulled = mesh.frustumCulled;
    mesh.add(outlineMesh);
  }

  return target;
}

const creaseLineMat = new THREE.LineBasicMaterial({
  color: 0x181d27,
  transparent: true,
  opacity: 0.72,
});

export function addCreaseLines(mesh, thresholdAngle = 35) {
  if (!mesh || !mesh.geometry) return mesh;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edges, creaseLineMat);
  lines.userData.isOutline = true;
  mesh.add(lines);
  return mesh;
}

/**
 * Configures warm directional key light (2048x2048 shadow map with clean bias/normalBias),
 * cool hemisphere fill, and crisp rim light.
 */
export function setupLighting(scene) {
  const hemi = new THREE.HemisphereLight(0xdef0ff, 0xb88e68, 1.15);
  hemi.position.set(0, 14, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff3dd, 2.25);
  keyLight.position.set(5.5, 9.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 30;
  const d = 7.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  // Upgraded shadow bias & normalBias to eliminate dark forehead/self-shadowing blotches
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.05;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0xc2e2ff, 0.92);
  rimLight.position.set(-5.5, 5.2, -6.0);
  scene.add(rimLight);
  scene.add(rimLight.target);

  const bounceLight = new THREE.DirectionalLight(0xffe2be, 0.45);
  bounceLight.position.set(-2.5, 2.4, 5.2);
  scene.add(bounceLight);

  return {
    hemi,
    keyLight,
    rimLight,
    bounceLight,
    setMood(mood = 'day') {
      if (mood === 'evening') {
        hemi.color.setHex(0x8cb8e8);
        hemi.groundColor.setHex(0x6d5648);
        hemi.intensity = 1.05;
        keyLight.color.setHex(0xffd29d);
        keyLight.intensity = 2.0;
        rimLight.color.setHex(0x8bc5ff);
        rimLight.intensity = 1.1;
      } else if (mood === 'moonlit') {
        hemi.color.setHex(0x7ca6dc);
        hemi.groundColor.setHex(0x3a435e);
        hemi.intensity = 0.95;
        keyLight.color.setHex(0xcbe0ff);
        keyLight.intensity = 1.65;
        rimLight.color.setHex(0xffe4a8);
        rimLight.intensity = 0.85;
      } else if (mood === 'brain') {
        hemi.color.setHex(0xffd4e8);
        hemi.groundColor.setHex(0x3e2d5c);
        hemi.intensity = 1.25;
        keyLight.color.setHex(0xfff1d6);
        keyLight.intensity = 2.15;
        rimLight.color.setHex(0x7ce8ff);
        rimLight.intensity = 1.2;
      } else {
        // warm daylight / bright interior
        hemi.color.setHex(0xdef0ff);
        hemi.groundColor.setHex(0xb88e68);
        hemi.intensity = 1.15;
        keyLight.color.setHex(0xfff3dd);
        keyLight.intensity = 2.25;
        rimLight.color.setHex(0xc2e2ff);
        rimLight.intensity = 0.92;
      }
    },
    focusOn(x, y, z, offset = [5.5, 9.5, 6.2], frustum = 7.2) {
      keyLight.target.position.set(x, y, z);
      keyLight.position.set(x + offset[0], y + offset[1], z + offset[2]);
      keyLight.shadow.camera.left = -frustum;
      keyLight.shadow.camera.right = frustum;
      keyLight.shadow.camera.top = frustum;
      keyLight.shadow.camera.bottom = -frustum;
      keyLight.shadow.camera.updateProjectionMatrix();
      keyLight.target.updateMatrixWorld();

      rimLight.target.position.set(x, y + 1.0, z);
      rimLight.position.set(x - offset[0] * 0.9, y + 4.8, z - 5.5);
      rimLight.target.updateMatrixWorld();
    },
  };
}
