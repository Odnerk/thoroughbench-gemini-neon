import * as THREE from 'three';
import { LANDMARKS } from './anatomy.js';
import { COAT_PRESETS } from './coatMaterial.js';

// ============================================================================
// Procedural Canvas Textures (Equine Eye, Hoof Keratin, Silky Horsehair)
// ============================================================================

function createEquineEyeTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c8beae';
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  const limbal = ctx.createRadialGradient(cx, cy, size * 0.28, cx, cy, size * 0.43);
  limbal.addColorStop(0, '#4a2612');
  limbal.addColorStop(0.75, '#1e0f07');
  limbal.addColorStop(0.95, '#0f0906');
  limbal.addColorStop(1, 'rgba(30,22,18,0)');
  ctx.fillStyle = limbal;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.fill();

  const iris = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.36);
  iris.addColorStop(0, '#2a1207');
  iris.addColorStop(0.45, '#592c13');
  iris.addColorStop(0.82, '#3a1a0a');
  iris.addColorStop(1, '#180a04');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(135, 76, 36, 0.22)' : 'rgba(20, 8, 3, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.14, Math.sin(a) * size * 0.14);
    ctx.lineTo(Math.cos(a) * size * 0.35, Math.sin(a) * size * 0.35);
    ctx.stroke();
  }
  ctx.restore();

  // Authentic HORIZONTAL rectangular-oval equine pupil!
  ctx.fillStyle = '#050404';
  ctx.beginPath();
  ctx.roundRect(cx - size * 0.185, cy - size * 0.095, size * 0.37, size * 0.19, size * 0.085);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHoofTexture() {
  const w = 256, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#c8beb2');
  grad.addColorStop(0.18, '#8d847c');
  grad.addColorStop(0.7, '#645e58');
  grad.addColorStop(1.0, '#4b4642');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 2) {
    const v = 0.04 + Math.random() * 0.12;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,248,240,${v})` : `rgba(10,8,7,${v})`;
    ctx.fillRect(x, 0, 1 + Math.random(), h);
  }

  for (let i = 0; i < 16; i++) {
    const y = (i / 16) * h + Math.random() * 6;
    ctx.fillStyle = `rgba(20,16,14,${0.08 + Math.random() * 0.1})`;
    ctx.fillRect(0, y, w, 2 + Math.random() * 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHorsehairTextures() {
  const w = 256, h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = w;
  alphaCanvas.height = h;
  const aCtx = alphaCanvas.getContext('2d');

  cCtx.fillStyle = '#9a9a9a';
  cCtx.fillRect(0, 0, w, h);
  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, w, h);

  const strandCount = 160;
  for (let i = 0; i < strandCount; i++) {
    const u = (i + Math.random()) / strandCount;
    const x0 = u * w;
    const edgeDist = Math.abs(u - 0.5) * 2.0;
    const lengthFrac = (0.74 + Math.random() * 0.26) * (1.0 - edgeDist * edgeDist * 0.42);
    const yEnd = lengthFrac * h;
    const wave = (Math.random() - 0.5) * 20;
    const lw = 1.8 + Math.random() * 2.4;

    const shade = Math.floor(158 + Math.random() * 92);
    const gradC = cCtx.createLinearGradient(0, 0, 0, yEnd);
    gradC.addColorStop(0.0, `rgb(${Math.floor(shade * 0.72)},${Math.floor(shade * 0.72)},${Math.floor(shade * 0.72)})`);
    gradC.addColorStop(0.45, `rgb(${shade},${shade},${shade})`);
    gradC.addColorStop(1.0, `rgb(${Math.min(255, Math.floor(shade * 1.15))},${Math.min(255, Math.floor(shade * 1.15))},${Math.min(255, Math.floor(shade * 1.15))})`);
    cCtx.strokeStyle = gradC;
    cCtx.lineWidth = lw;
    cCtx.beginPath();
    cCtx.moveTo(x0, 0);
    cCtx.bezierCurveTo(x0 + wave * 0.5, yEnd * 0.35, x0 - wave * 0.4, yEnd * 0.7, x0 + wave * 0.3, yEnd);
    cCtx.stroke();

    const gradA = aCtx.createLinearGradient(0, 0, 0, yEnd);
    const centerAlpha = Math.max(0.28, 1.0 - edgeDist * edgeDist * 0.62);
    gradA.addColorStop(0.0, `rgba(255,255,255,${centerAlpha})`);
    gradA.addColorStop(0.72, `rgba(255,255,255,${centerAlpha * 0.96})`);
    gradA.addColorStop(1.0, 'rgba(255,255,255,0)');
    aCtx.strokeStyle = gradA;
    aCtx.lineWidth = lw * 1.35;
    aCtx.beginPath();
    aCtx.moveTo(x0, 0);
    aCtx.bezierCurveTo(x0 + wave * 0.5, yEnd * 0.35, x0 - wave * 0.4, yEnd * 0.7, x0 + wave * 0.3, yEnd);
    aCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const alphaMap = new THREE.CanvasTexture(alphaCanvas);
  return { map, alphaMap };
}

// ============================================================================
// 1. Sculpted Hooves + Brushed-Steel Horseshoes
// ============================================================================

function buildSingleHoofGeometry(isFront) {
  const segsR = 28;
  const segsH = 12;
  const height = 0.105;
  const topRx = isFront ? 0.042 : 0.040;
  const topRz = isFront ? 0.045 : 0.045;
  const botRx = isFront ? 0.058 : 0.053;
  const botRz = isFront ? 0.066 : 0.064;
  const toeShift = isFront ? 0.036 : 0.028;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segsH; iy++) {
    const v = iy / segsH;
    const crownSwell = v < 0.14 ? Math.sin((v / 0.14) * Math.PI) * 0.003 : 0.0;
    const rx = THREE.MathUtils.lerp(topRx, botRx, Math.pow(v, 0.88)) + crownSwell;
    const rz = THREE.MathUtils.lerp(topRz, botRz, Math.pow(v, 0.88)) + crownSwell;
    const y = 0.008 - v * height;
    const zCenter = v * toeShift;

    for (let ix = 0; ix <= segsR; ix++) {
      const u = ix / segsR;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let zScale = 1.0;
      let xScale = 1.0;
      if (cosT < 0) {
        zScale = 0.82;
        xScale = 0.90;
      }
      const heelNotch = cosT < -0.7 ? (-cosT - 0.7) * 0.014 * (1.0 - v * 0.4) : 0;

      const x = sinT * rx * xScale;
      const z = zCenter + cosT * rz * zScale + heelNotch;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segsH; iy++) {
    for (let ix = 0; ix < segsR; ix++) {
      const a = iy * (segsR + 1) + ix;
      const b = a + 1;
      const c = a + (segsR + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const soleCenterIdx = positions.length / 3;
  positions.push(0, 0.008 - height + 0.008, toeShift);
  uvs.push(0.5, 1.0);
  const lastRow = segsH * (segsR + 1);
  for (let ix = 0; ix < segsR; ix++) {
    indices.push(lastRow + ix, lastRow + ix + 1, soleCenterIdx);
  }

  const topCenterIdx = positions.length / 3;
  positions.push(0, 0.008, 0);
  uvs.push(0.5, 0.0);
  for (let ix = 0; ix < segsR; ix++) {
    indices.push(topCenterIdx, ix + 1, ix);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHorseshoeMesh(isFront, shoeMat) {
  const pts = [];
  const rx = isFront ? 0.052 : 0.048;
  const rz = isFront ? 0.058 : 0.056;
  const toeShift = isFront ? 0.036 : 0.028;
  for (let i = 0; i <= 20; i++) {
    const a = THREE.MathUtils.lerp(-Math.PI * 0.76, Math.PI * 0.76, i / 20);
    pts.push(new THREE.Vector3(Math.sin(a) * rx, -0.095, toeShift + Math.cos(a) * rz));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 22, 0.0045, 6, false);
  geo.scale(1, 0.55, 1);
  const mesh = new THREE.Mesh(geo, shoeMat);
  mesh.position.y = -0.043;
  return mesh;
}

export function attachHooves(boneMap, coatKey = 'bay') {
  const hoofTex = createHoofTexture();
  const hoofMat = new THREE.MeshPhysicalMaterial({
    color: COAT_PRESETS[coatKey].hoofColor.clone(),
    map: hoofTex,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa0a8,
    roughness: 0.35,
    metalness: 0.88,
  });

  const frontGeo = buildSingleHoofGeometry(true);
  const hindGeo = buildSingleHoofGeometry(false);

  const mappings = [
    { bone: boneMap.frontHoofL, geo: frontGeo, isFront: true },
    { bone: boneMap.frontHoofR, geo: frontGeo, isFront: true },
    { bone: boneMap.hindPasternL, geo: hindGeo, isFront: false },
    { bone: boneMap.hindPasternR, geo: hindGeo, isFront: false },
  ];

  const hoofMeshes = [];
  for (const m of mappings) {
    const group = new THREE.Group();
    const hoof = new THREE.Mesh(m.geo, hoofMat);
    hoof.castShadow = true;
    hoof.receiveShadow = true;
    group.add(hoof);

    const shoe = buildHorseshoeMesh(m.isFront, shoeMat);
    group.add(shoe);

    m.bone.add(group);
    hoofMeshes.push(group);
  }

  return { hoofMat, hoofMeshes };
}

// ============================================================================
// 2. Expressive Glossy Equine Eyes + Animated Blinking Eyelids
// ============================================================================

export function attachEyes(boneMap) {
  const headPos = LANDMARKS.head;
  const eyeTex = createEquineEyeTexture();

  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.45,
  });

  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x1a1412,
    roughness: 0.65,
    metalness: 0.0,
  });

  const eyeGeo = new THREE.SphereGeometry(0.0225, 24, 18);
  eyeGeo.rotateY(-Math.PI * 0.5);

  const upperLidGeo = new THREE.SphereGeometry(0.0242, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const lowerLidGeo = new THREE.SphereGeometry(0.0238, 20, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);

  const eyelids = [];

  for (const side of [1, -1]) {
    const socket = new THREE.Group();
    socket.position.set(
      side * 0.082 - headPos[0],
      1.908 - headPos[1],
      1.060 - headPos[2]
    );
    socket.rotation.set(0.08, side * 1.08, 0);

    const eyeball = new THREE.Mesh(eyeGeo, eyeMat);
    socket.add(eyeball);

    const upperLid = new THREE.Mesh(upperLidGeo, lidMat);
    upperLid.rotation.x = -0.32;
    socket.add(upperLid);

    const lowerLid = new THREE.Mesh(lowerLidGeo, lidMat);
    lowerLid.rotation.x = 0.08;
    socket.add(lowerLid);

    boneMap.head.add(socket);
    eyelids.push({ upperLid, lowerLid });
  }

  return { eyelids, lidMat };
}

// ============================================================================
// 3. Sculpted Hollow Tulip-Shaped Equine Ears (Custom aEarMask attribute!)
// ============================================================================

function buildEquineEarGeometry(side) {
  const segsU = 22;
  const segsV = 16;
  const height = 0.175;

  const positions = [];
  const uvs = [];
  const masks = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    // Start slightly below bone origin (-0.032) so ear base seats seamlessly inside the poll!
    const width = Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.038 + (1.0 - v) * 0.015;
    const thickness = (1.0 - v * 0.72) * 0.009;
    const tipInward = -side * Math.pow(v, 2.2) * 0.022;
    const tipForward = Math.pow(v, 1.8) * 0.018;
    const y = -0.032 + v * height;

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const phi = u * Math.PI * 2;
      const isInner = phi > Math.PI;
      const t = isInner ? (phi - Math.PI) / Math.PI : phi / Math.PI;
      const a = (t - 0.5) * Math.PI;

      const cup = Math.cos(a) * width * 0.72;
      const lat = Math.sin(a) * width;

      const offset = isInner ? thickness : 0.0;
      const zLocal = -cup + offset * Math.cos(a) + tipForward;
      const xLocal = lat * (isInner ? 0.86 : 1.0) + tipInward;

      const yaw = side * 0.34;
      const x = xLocal * Math.cos(yaw) + zLocal * Math.sin(yaw);
      const z = -xLocal * Math.sin(yaw) + zLocal * Math.cos(yaw);

      positions.push(x, y, z);
      uvs.push(u, v);

      const innerFactor = isInner ? Math.sin(t * Math.PI) * (1.0 - v * 0.30) : 0.0;
      const tipDark = Math.pow(v, 1.45);
      masks.push(innerFactor, tipDark, v);
    }
  }

  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * (segsU + 1) + iu;
      const b = a + 1;
      const c = a + (segsU + 1);
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aEarMask', new THREE.Float32BufferAttribute(masks, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function attachEars(boneMap, coatKey = 'bay') {
  const preset = COAT_PRESETS[coatKey];
  const earUniforms = {
    uOuterColor: { value: preset.baseColor.clone() },
    uTipColor: { value: preset.pointColor.clone() },
    uInnerColor: { value: new THREE.Color('#c8a898') },
  };

  const earMat = new THREE.MeshPhysicalMaterial({
    color: preset.baseColor.clone(),
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.58,
    side: THREE.DoubleSide,
  });

  // Use custom aEarMask attribute (NOT vertexColors!) so outer coat color stays exact!
  earMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, earUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 aEarMask;\nvarying vec3 vEarMask;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvEarMask = aEarMask;`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uOuterColor;
        uniform vec3 uTipColor;
        uniform vec3 uInnerColor;
        varying vec3 vEarMask;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 outerC = mix(uOuterColor, uTipColor, clamp(vEarMask.y * 0.85, 0.0, 1.0));
        vec3 col = mix(outerC, uInnerColor, clamp(vEarMask.x * 0.72, 0.0, 1.0));
        diffuseColor.rgb = col;`
      );
  };

  const earL = new THREE.Mesh(buildEquineEarGeometry(1), earMat);
  earL.castShadow = true;
  earL.rotation.set(0.16, 0.14, -0.18);
  boneMap.earL.add(earL);

  const earR = new THREE.Mesh(buildEquineEarGeometry(-1), earMat);
  earR.castShadow = true;
  earR.rotation.set(0.16, -0.14, 0.18);
  boneMap.earR.add(earR);

  return {
    earMat,
    earUniforms,
    applyPreset: (key) => {
      const p = COAT_PRESETS[key];
      if (!p) return;
      earMat.color.copy(p.baseColor);
      earUniforms.uOuterColor.value.copy(p.baseColor);
      earUniforms.uTipColor.value.copy(p.pointColor);
    },
  };
}

// ============================================================================
// 4. Layered Flowing Skinned Mane, Forelock, Tail & Subtle Fetlock Tufts
// ============================================================================

function createHairMaterial(hairTex, coatKey = 'bay') {
  const preset = COAT_PRESETS[coatKey];
  const uniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.15 },
    uSpeed: { value: 0 },
    uRootColor: { value: preset.maneColor.clone() },
    uTipColor: { value: preset.maneTipColor.clone() },
  };

  const mat = new THREE.MeshPhysicalMaterial({
    map: hairTex.map,
    alphaMap: hairTex.alphaMap,
    alphaTest: 0.14,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.44,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color('#6b5e56'),
  });

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aPhase;
        attribute float aHairFlow;
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uSpeed;
        varying float vHairV;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vHairV = uv.y;
        float sway = uv.y * uv.y;
        float freq = 2.6 + uSpeed * 1.1;
        float amp = (0.012 + uWindStrength * 0.035 + uSpeed * 0.014) * sway;
        transformed.x += sin(uTime * freq + aPhase + uv.y * 3.2) * amp;
        transformed.z -= (uSpeed * 0.045 + uWindStrength * 0.025) * sway * aHairFlow;
        transformed.y += abs(cos(uTime * freq * 0.8 + aPhase)) * uSpeed * 0.008 * sway;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uRootColor;
        uniform vec3 uTipColor;
        varying float vHairV;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 hairTint = mix(uRootColor, uTipColor, smoothstep(0.15, 0.95, vHairV));
        diffuseColor.rgb *= hairTint;`
      );
  };

  mat.userData.uniforms = uniforms;
  mat.userData.applyPreset = (key) => {
    const p = COAT_PRESETS[key];
    if (!p) return;
    uniforms.uRootColor.value.copy(p.maneColor);
    uniforms.uTipColor.value.copy(p.maneTipColor);
  };
  return mat;
}

function appendHairRibbon(buffers, curvePoints, widthStart, widthEnd, ribbonTwist, skinFn, phase, flowFactor = 1.0) {
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const segsL = 10;
  const segsW = 2;
  const baseVert = buffers.positions.length / 3;

  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const upRef = new THREE.Vector3(0, 0, 1);

  for (let iy = 0; iy <= segsL; iy++) {
    const v = iy / segsL;
    const p = curve.getPoint(v);
    curve.getTangent(v, tangent).normalize();

    if (Math.abs(tangent.dot(upRef)) > 0.92) {
      side.set(1, 0, 0).cross(tangent).normalize();
    } else {
      side.copy(upRef).cross(tangent).normalize();
    }
    normal.crossVectors(tangent, side).normalize();

    const ct = Math.cos(ribbonTwist);
    const st = Math.sin(ribbonTwist);
    const rx = side.x * ct + normal.x * st;
    const ry = side.y * ct + normal.y * st;
    const rz = side.z * ct + normal.z * st;
    const nx = -side.x * st + normal.x * ct;
    const ny = -side.y * st + normal.y * ct;
    const nz = -side.z * st + normal.z * ct;

    const w = THREE.MathUtils.lerp(widthStart, widthEnd, Math.pow(v, 0.85));
    const archDepth = w * 0.18;

    for (let ix = 0; ix <= segsW; ix++) {
      const u = ix / segsW;
      const s = (u - 0.5) * 2.0;
      const arch = (1.0 - s * s) * archDepth;

      const vx = p.x + rx * s * w * 0.5 + nx * arch;
      const vy = p.y + ry * s * w * 0.5 + ny * arch;
      const vz = p.z + rz * s * w * 0.5 + nz * arch;

      buffers.positions.push(vx, vy, vz);
      buffers.uvs.push(u, v);
      buffers.phases.push(phase);
      buffers.flows.push(flowFactor);

      const { indices, weights } = skinFn(p, v);
      buffers.skinIndices.push(indices[0], indices[1], indices[2], indices[3]);
      buffers.skinWeights.push(weights[0], weights[1], weights[2], weights[3]);
    }
  }

  for (let iy = 0; iy < segsL; iy++) {
    for (let ix = 0; ix < segsW; ix++) {
      const a = baseVert + iy * (segsW + 1) + ix;
      const b = a + 1;
      const c = a + (segsW + 1);
      const d = c + 1;
      buffers.indices.push(a, c, d, a, d, b);
    }
  }
}

function finalizeSkinnedHair(buffers, material, skeleton) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buffers.positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buffers.uvs, 2));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(buffers.phases, 1));
  geo.setAttribute('aHairFlow', new THREE.Float32BufferAttribute(buffers.flows, 1));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(buffers.skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(buffers.skinWeights, 4));
  geo.setIndex(buffers.indices);
  geo.computeVertexNormals();

  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.bind(skeleton);
  return mesh;
}

export function createHorseHair(skeleton, boneIndex, coatKey = 'bay') {
  const hairTex = createHorsehairTextures();
  const hairMat = createHairMaterial(hairTex, coatKey);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // --- 1. LUSH LAYERED MANE + FORELOCK ---
  const maneBuf = { positions: [], uvs: [], phases: [], flows: [], skinIndices: [], skinWeights: [], indices: [] };

  // Crest curve running slightly above the exact dorsal neck ridge from poll to withers
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.055, 0.935),
    new THREE.Vector3(0, 1.988, 0.845),
    new THREE.Vector3(0, 1.855, 0.705),
    new THREE.Vector3(0, 1.700, 0.535),
    new THREE.Vector3(0, 1.590, 0.355),
  ]);

  const normW = (obj) => {
    const s = obj.weights[0] + obj.weights[1] + obj.weights[2] + obj.weights[3] || 1;
    obj.weights = obj.weights.map((w) => w / s);
    return obj;
  };

  const maneSkinForT = (tCrest) => {
    const c = boneIndex.chest, n1 = boneIndex.neck1, n2 = boneIndex.neck2, n3 = boneIndex.neck3, hd = boneIndex.head;
    if (tCrest < 0.25) {
      const f = tCrest / 0.25;
      return normW({ indices: [hd, n3, n2, 0], weights: [(1 - f) * 0.45, 0.45 + f * 0.25, f * 0.30, 0] });
    } else if (tCrest < 0.62) {
      const f = (tCrest - 0.25) / 0.37;
      return normW({ indices: [n3, n2, n1, 0], weights: [(1 - f) * 0.5, 0.5, f * 0.5, 0] });
    } else {
      const f = (tCrest - 0.62) / 0.38;
      return normW({ indices: [n2, n1, c, 0], weights: [(1 - f) * 0.35, 0.65 - f * 0.2, f * 0.55, 0] });
    }
  };

  // 84 lush locks draping gracefully over the near (+X) side of the neck crest (with a few wispy crest strands peeking to -X!)
  for (let i = 0; i < 84; i++) {
    const t = i / 83;
    const root = crestCurve.getPoint(t);
    const tier = i % 3;
    // Majority drape naturally down +X side (visible in hero & profile), every 7th lock adds natural crest fullness to -X!
    const sideDir = i % 7 === 0 ? -1 : 1;
    const neckHalfW = THREE.MathUtils.lerp(0.058, 0.112, t);
    const len = THREE.MathUtils.lerp(0.18, 0.34, Math.sin(t * Math.PI * 0.90 + 0.14)) * (0.80 + tier * 0.13 + rand() * 0.16);
    const driftZ = -(0.045 + rand() * 0.065) - t * 0.035;
    const crestLift = 0.032 + tier * 0.012;

    const p0 = new THREE.Vector3(root.x + (rand() - 0.5) * 0.014, root.y - 0.015, root.z + (rand() - 0.5) * 0.012);
    const p1 = new THREE.Vector3(
      root.x + sideDir * (neckHalfW * 0.78 + tier * 0.012),
      root.y + crestLift - len * 0.14,
      root.z + driftZ * 0.32
    );
    const p2 = new THREE.Vector3(
      root.x + sideDir * (neckHalfW * 1.08 + tier * 0.018 + (rand() - 0.5) * 0.016),
      root.y - len * 0.56,
      root.z + driftZ * 0.72
    );
    const p3 = new THREE.Vector3(
      root.x + sideDir * (neckHalfW * 1.02 + tier * 0.022 + (rand() - 0.5) * 0.022),
      root.y - len,
      root.z + driftZ * 1.12
    );

    const skinObj = maneSkinForT(t);
    appendHairRibbon(
      maneBuf,
      [p0, p1, p2, p3],
      0.048 + rand() * 0.024,
      0.022 + rand() * 0.014,
      (rand() - 0.5) * 0.85 + sideDir * 0.35,
      () => skinObj,
      rand() * Math.PI * 2,
      1.0
    );
  }

  // 18 Forelock locks sweeping cleanly OVER the forehead blaze between the ears!
  const headSkin = { indices: [boneIndex.head, boneIndex.neck3, 0, 0], weights: [0.95, 0.05, 0, 0] };
  for (let i = 0; i < 18; i++) {
    const u = (i / 17 - 0.5) * 2.0;
    const spread = u * 0.034;
    const len = 0.16 + (1.0 - Math.abs(u)) * 0.09 + rand() * 0.04;
    const p0 = new THREE.Vector3(spread * 0.55, 2.045, 0.960);
    const p1 = new THREE.Vector3(spread * 0.92 + 0.008, 2.048, 1.042);
    const p2 = new THREE.Vector3(spread * 1.08 + 0.018, 1.985 - len * 0.38, 1.115 + len * 0.22);
    const p3 = new THREE.Vector3(spread * 0.88 + 0.024, 1.930 - len * 0.78, 1.152 + len * 0.38);

    appendHairRibbon(
      maneBuf,
      [p0, p1, p2, p3],
      0.036 + rand() * 0.012,
      0.013 + rand() * 0.007,
      u * 0.45 + (rand() - 0.5) * 0.35,
      () => headSkin,
      rand() * Math.PI * 2,
      0.55
    );
  }

  // Soft subtle fetlock tufts hugging neatly behind each fetlock joint
  const fetlocks = [
    { pos: [0.135, 0.194, 0.436], bone: boneIndex.frontPasternL },
    { pos: [-0.135, 0.194, 0.436], bone: boneIndex.frontPasternR },
    { pos: [0.145, 0.196, -0.684], bone: boneIndex.hindCannonL },
    { pos: [-0.145, 0.196, -0.684], bone: boneIndex.hindCannonR },
  ];
  for (const f of fetlocks) {
    const fSkin = { indices: [f.bone, 0, 0, 0], weights: [1, 0, 0, 0] };
    for (let k = 0; k < 4; k++) {
      const ox = (k / 3 - 0.5) * 0.022;
      const p0 = new THREE.Vector3(f.pos[0] + ox * 0.5, f.pos[1] + 0.008, f.pos[2] + 0.005);
      const p1 = new THREE.Vector3(f.pos[0] + ox * 0.9, f.pos[1] - 0.022, f.pos[2] - 0.006);
      const p2 = new THREE.Vector3(f.pos[0] + ox * 0.7, f.pos[1] - 0.048, f.pos[2] - 0.010);
      appendHairRibbon(maneBuf, [p0, p1, p2], 0.022, 0.007, (rand() - 0.5) * 0.5, () => fSkin, rand() * 6.28, 0.15);
    }
  }

  const maneMesh = finalizeSkinnedHair(maneBuf, hairMat, skeleton);

  // --- 2. FLOWING MULTI-STRAND TAIL (Skinned across tail1..tail5!) ---
  const tailBuf = { positions: [], uvs: [], phases: [], flows: [], skinIndices: [], skinWeights: [], indices: [] };
  const tBones = [boneIndex.tail1, boneIndex.tail2, boneIndex.tail3, boneIndex.tail4, boneIndex.tail5];

  const tailSkinForV = (v) => {
    const s = v * 4.0;
    const i0 = Math.min(3, Math.floor(s));
    const i1 = Math.min(4, i0 + 1);
    const frac = s - i0;
    return {
      indices: [tBones[i0], tBones[i1], 0, 0],
      weights: [1.0 - frac, frac, 0, 0],
    };
  };

  for (let i = 0; i < 68; i++) {
    const angle = (i / 68) * Math.PI * 2 + rand() * 0.25;
    const radialLayer = 0.35 + (i % 4) * 0.22;
    const startShift = rand() * 0.08;
    const rDock = 0.032 * radialLayer;
    const cx = Math.cos(angle) * rDock;
    const cy = Math.sin(angle) * rDock * 0.8;

    const length = 0.74 + rand() * 0.28 + (1.0 - radialLayer * 0.2) * 0.1;
    const spreadMid = 0.072 * radialLayer + rand() * 0.022;
    const spreadEnd = 0.046 * radialLayer + rand() * 0.028;

    const p0 = new THREE.Vector3(cx * 0.7, 1.425 + cy * 0.5 - startShift * 0.4, -0.77 - startShift);
    const p1 = new THREE.Vector3(Math.cos(angle) * spreadMid * 0.72, 1.36 - length * 0.14, -0.905 - radialLayer * 0.03);
    const p2 = new THREE.Vector3(Math.cos(angle) * spreadMid * 1.18, 1.36 - length * 0.44, -0.985 - Math.abs(Math.sin(angle)) * 0.03);
    const p3 = new THREE.Vector3(Math.cos(angle) * spreadMid * 0.96 + (rand() - 0.5) * 0.03, 1.36 - length * 0.75, -1.035 + (rand() - 0.5) * 0.04);
    const p4 = new THREE.Vector3(Math.cos(angle) * spreadEnd + (rand() - 0.5) * 0.05, 1.36 - length, -1.055 + (rand() - 0.5) * 0.05);

    appendHairRibbon(
      tailBuf,
      [p0, p1, p2, p3, p4],
      0.048 + rand() * 0.022,
      0.022 + rand() * 0.015,
      angle + (rand() - 0.5) * 0.6,
      (_, v) => tailSkinForV(v),
      rand() * Math.PI * 2,
      1.35
    );
  }

  const tailMesh = finalizeSkinnedHair(tailBuf, hairMat, skeleton);

  return { maneMesh, tailMesh, hairMat };
}

// ============================================================================
// 5. Optional Classic English Leather Tack (Bridle + Saddle + Girth + Stirrups)
// ============================================================================

export function attachEnglishTack(boneMap) {
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b1f12,
    roughness: 0.40,
    metalness: 0.02,
    clearcoat: 0.24,
    clearcoatRoughness: 0.34,
  });

  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf2ece0,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd2a855,
    roughness: 0.24,
    metalness: 0.92,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc8cdd4,
    roughness: 0.2,
    metalness: 0.94,
  });

  const tackParts = [];

  // --- BRIDLE (attached to head bone) ---
  const bridleGroup = new THREE.Group();
  const h0 = LANDMARKS.head;
  const toHead = (x, y, z) => new THREE.Vector3(x - h0[0], y - h0[1], z - h0[2]);

  const makeStrap = (pts, radius = 0.0068, closed = false, mat = leatherMat) => {
    const curve = new THREE.CatmullRomCurve3(pts, closed);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, closed), mat);
    mesh.castShadow = true;
    return mesh;
  };

  // Crownpiece behind ears -> cheekpieces hugging fuller cheeks cleanly down to bit corners
  bridleGroup.add(makeStrap([
    toHead(-0.056, 1.608, 1.280),
    toHead(-0.078, 1.745, 1.150),
    toHead(-0.088, 1.885, 1.022),
    toHead(-0.068, 2.022, 0.938),
    toHead(0.0, 2.044, 0.934),
    toHead(0.068, 2.022, 0.938),
    toHead(0.088, 1.885, 1.022),
    toHead(0.078, 1.745, 1.150),
    toHead(0.056, 1.608, 1.280),
  ], 0.0065));

  // Browband across forehead
  bridleGroup.add(makeStrap([
    toHead(-0.086, 1.970, 0.992),
    toHead(-0.052, 1.992, 1.048),
    toHead(0.0, 2.000, 1.064),
    toHead(0.052, 1.992, 1.048),
    toHead(0.086, 1.970, 0.992),
  ], 0.0072));

  // Cavesson Noseband
  bridleGroup.add(makeStrap([
    toHead(0.0, 1.728, 1.274),
    toHead(0.062, 1.705, 1.246),
    toHead(0.056, 1.655, 1.198),
    toHead(0.0, 1.622, 1.182),
    toHead(-0.056, 1.655, 1.198),
    toHead(-0.062, 1.705, 1.246),
  ], 0.0075, true));

  // Throatlatch strap
  bridleGroup.add(makeStrap([
    toHead(-0.082, 1.955, 0.966),
    toHead(-0.095, 1.835, 0.948),
    toHead(0.0, 1.735, 0.940),
    toHead(0.095, 1.835, 0.948),
    toHead(0.082, 1.955, 0.966),
  ], 0.0055));

  const ringGeo = new THREE.TorusGeometry(0.024, 0.0038, 10, 24);
  for (const s of [1, -1]) {
    const ring = new THREE.Mesh(ringGeo, steelMat);
    ring.position.copy(toHead(s * 0.058, 1.606, 1.280));
    ring.rotation.y = Math.PI * 0.5;
    ring.castShadow = true;
    bridleGroup.add(ring);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.012), brassMat);
    buckle.position.copy(toHead(s * 0.082, 1.805, 1.092));
    bridleGroup.add(buckle);
  }

  boneMap.head.add(bridleGroup);
  tackParts.push(bridleGroup);

  // --- ENGLISH SADDLE + QUILTED PAD + GIRTH + STIRRUPS (cleanly seated atop spineBack!) ---
  const saddleGroup = new THREE.Group();
  const sb = LANDMARKS.spineBack;
  const toSpine = (x, y, z) => new THREE.Vector3(x - sb[0], y - sb[1], z - sb[2]);

  // Sculpted cream quilted saddle pad hugging OUTSIDE the barrel (clearance +0.014m!)
  const padSegsU = 22, padSegsV = 14;
  const padPos = [], padIdx = [];
  for (let iv = 0; iv <= padSegsV; iv++) {
    const v = iv / padSegsV;
    const z = THREE.MathUtils.lerp(0.28, -0.26, v);
    const spineY = 1.560 + (v < 0.28 ? (0.28 - v) * 0.16 : 0) + (v > 0.72 ? (v - 0.72) * 0.04 : 0);
    for (let iu = 0; iu <= padSegsU; iu++) {
      const u = iu / padSegsU;
      const ang = (u - 0.5) * Math.PI * 0.94;
      const rx = 0.288;
      const ry = 0.340;
      const x = Math.sin(ang) * rx;
      const y = spineY - (1.0 - Math.cos(ang)) * ry;
      padPos.push(x - sb[0], y - sb[1], z - sb[2]);
    }
  }
  for (let iv = 0; iv < padSegsV; iv++) {
    for (let iu = 0; iu < padSegsU; iu++) {
      const a = iv * (padSegsU + 1) + iu;
      const b = a + 1;
      const c = a + (padSegsU + 1);
      const d = c + 1;
      padIdx.push(a, c, d, a, d, b);
    }
  }
  const padGeo = new THREE.BufferGeometry();
  padGeo.setAttribute('position', new THREE.Float32BufferAttribute(padPos, 3));
  padGeo.setIndex(padIdx);
  padGeo.computeVertexNormals();
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.castShadow = true;
  padMesh.receiveShadow = true;
  saddleGroup.add(padMesh);

  // Sculpted deep-seat English leather saddle cleanly atop pad (pommel -> deep seat -> cantle + flaps!)
  const sadMatDouble = leatherMat.clone();
  sadMatDouble.side = THREE.DoubleSide;
  const sadPos = [], sadIdx = [];
  for (let iv = 0; iv <= 14; iv++) {
    const v = iv / 14;
    const z = THREE.MathUtils.lerp(0.24, -0.22, v);
    const seatProfile = 0.046 * Math.pow(Math.max(0, 1 - v * 3.0), 2)
      + 0.068 * Math.pow(Math.max(0, (v - 0.56) / 0.44), 2);
    const flapDrop = Math.sin(v * Math.PI) * 0.84 + 0.16;
    for (let iu = 0; iu <= 22; iu++) {
      const u = iu / 22;
      const ang = (u - 0.5) * Math.PI * (0.44 + flapDrop * 0.46);
      const rx = 0.300;
      const ry = 0.342;
      const centerBump = Math.exp(-ang * ang * 5.5) * seatProfile;
      const x = Math.sin(ang) * rx;
      const y = 1.580 + centerBump - (1.0 - Math.cos(ang)) * ry;
      sadPos.push(x - sb[0], y - sb[1], z - sb[2]);
    }
  }
  for (let iv = 0; iv < 14; iv++) {
    for (let iu = 0; iu < 22; iu++) {
      const a = iv * 23 + iu;
      const b = a + 1;
      const c = a + 23;
      const d = c + 1;
      sadIdx.push(a, c, d, a, d, b);
    }
  }
  const sadGeo = new THREE.BufferGeometry();
  sadGeo.setAttribute('position', new THREE.Float32BufferAttribute(sadPos, 3));
  sadGeo.setIndex(sadIdx);
  sadGeo.computeVertexNormals();
  const sadMesh = new THREE.Mesh(sadGeo, sadMatDouble);
  sadMesh.castShadow = true;
  sadMesh.receiveShadow = true;
  saddleGroup.add(sadMesh);

  // Leather Girth strap snug around heart girth
  const girthPts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    girthPts.push(toSpine(Math.sin(a) * 0.295, 1.21 + Math.cos(a) * 0.348, 0.14));
  }
  saddleGroup.add(makeStrap(girthPts, 0.015, true, leatherMat));

  // Stirrup leathers & polished stainless steel stirrup irons
  for (const s of [1, -1]) {
    saddleGroup.add(makeStrap([
      toSpine(s * 0.285, 1.44, 0.06),
      toSpine(s * 0.312, 1.18, 0.04),
      toSpine(s * 0.302, 0.96, 0.03),
    ], 0.006, false, leatherMat));

    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0055, 8, 20), steelMat);
    iron.position.copy(toSpine(s * 0.302, 0.915, 0.03));
    iron.scale.set(0.85, 1.12, 1.0);
    iron.castShadow = true;
    saddleGroup.add(iron);
  }

  boneMap.spineBack.add(saddleGroup);
  tackParts.push(saddleGroup);

  const setVisible = (visible) => {
    for (const part of tackParts) part.visible = visible;
  };
  setVisible(false);

  return { setVisible, tackParts };
}
