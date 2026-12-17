import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

export const LIGHTING_PRESETS = {
  golden: {
    name: 'Golden Hour',
    elevation: 14,
    azimuth: 132,
    turbidity: 6.5,
    rayleigh: 2.3,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.84,
    sunColor: 0xffd296,
    sunIntensity: 3.4,
    hemiSky: 0x9ec0e8,
    hemiGround: 0x564632,
    hemiIntensity: 0.95,
    fillColor: 0x7da4d4,
    fillIntensity: 0.55,
    fogColor: 0xd9c2a3,
    fogDensity: 0.0052,
    exposure: 1.04,
  },
  noon: {
    name: 'Midday Sun',
    elevation: 52,
    azimuth: 145,
    turbidity: 2.8,
    rayleigh: 1.25,
    mieCoefficient: 0.0035,
    mieDirectionalG: 0.78,
    sunColor: 0xfff8eb,
    sunIntensity: 3.2,
    hemiSky: 0xaad4ff,
    hemiGround: 0x5c6e3c,
    hemiIntensity: 1.15,
    fillColor: 0x9ec5f0,
    fillIntensity: 0.45,
    fogColor: 0xcbe0f2,
    fogDensity: 0.0036,
    exposure: 0.98,
  },
  dawn: {
    name: 'Dawn Mist',
    elevation: 7,
    azimuth: 98,
    turbidity: 9.0,
    rayleigh: 3.2,
    mieCoefficient: 0.011,
    mieDirectionalG: 0.88,
    sunColor: 0xffb184,
    sunIntensity: 2.6,
    hemiSky: 0x8ea4d6,
    hemiGround: 0x3b3544,
    hemiIntensity: 0.85,
    fillColor: 0x8f9cd6,
    fillIntensity: 0.65,
    fogColor: 0xc8b5be,
    fogDensity: 0.0075,
    exposure: 1.02,
  },
};

/**
 * Smooth rolling meadow heightfield: nearly level in the inner riding paddock
 * and rising organically into scenic pastoral hills around the perimeter.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const innerFlat = THREE.MathUtils.smoothstep(r, 4.0, 28.0);
  const outerHills = THREE.MathUtils.smoothstep(r, 36.0, 115.0);

  const gentle =
    Math.sin(x * 0.048 + 0.4) * Math.cos(z * 0.044 - 0.3) * 0.75 +
    Math.sin((x + z) * 0.025) * 0.45;
  const hills =
    (Math.sin(x * 0.032) * Math.cos(z * 0.028) + 0.55) * 5.8 +
    Math.sin(x * 0.065 - z * 0.055) * 2.1;

  return gentle * innerFlat + hills * outerHills;
}

function createGroundTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4e6b35';
  ctx.fillRect(0, 0, size, size);

  // Layered painterly meadow variation (clover green, sunlit moss, dry grass flecks)
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 14;
    const pick = Math.random();
    if (pick < 0.45) ctx.fillStyle = 'rgba(72, 104, 44, 0.16)';
    else if (pick < 0.78) ctx.fillStyle = 'rgba(108, 128, 56, 0.14)';
    else if (pick < 0.92) ctx.fillStyle = 'rgba(54, 78, 34, 0.18)';
    else ctx.fillStyle = 'rgba(136, 122, 74, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade micro-grain
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(145, 165, 82, 0.22)' : 'rgba(38, 54, 24, 0.22)';
    ctx.fillRect(x, y, 1.5, 4 + Math.random() * 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createGrassInstances(scene) {
  // Curved tapered grass tuft blade geometry (4 segments)
  const bladeGeo = new THREE.PlaneGeometry(0.055, 0.26, 1, 3);
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 0.13; // base at y = 0, tip at y = 0.26
    const t = y / 0.26;
    const x = pos.getX(i) * (1.0 - t * 0.85); // taper to crisp tip
    const bend = t * t * 0.075;
    pos.setXYZ(i, x, y, bend);
  }
  bladeGeo.computeVertexNormals();

  const windUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nvarying float vBladeH;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBladeH = clamp(position.y / 0.26, 0.0, 1.0);
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float windWave = sin(uTime * 1.9 + worldBase.x * 0.28 + worldBase.z * 0.22)
          + 0.45 * sin(uTime * 3.4 + worldBase.x * 0.7 - worldBase.z * 0.55);
        transformed.x += windWave * 0.048 * vBladeH * vBladeH;
        transformed.z += windWave * 0.025 * vBladeH * vBladeH;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vBladeH;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Rich shaded roots warming toward sunlit chartreuse-gold tips
        diffuseColor.rgb *= mix(vec3(0.45, 0.56, 0.34), vec3(1.12, 1.16, 0.84), vBladeH);`
      );
  };

  const count = 18000;
  const mesh = new THREE.InstancedMesh(bladeGeo, grassMat, count);
  mesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;

  // Deterministic grass distribution focused richly across the paddock
  let seed = 918273;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    // Concentrate density within r=46m paddock (sqrt bias gives lush coverage near center too!)
    const r = Math.pow(rand(), 0.58) * 48.0;
    const theta = rand() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    // Leave subtle natural bare turf feel right under hooves at origin so hooves are super clearly visible!
    if (r < 0.9 && rand() < 0.55) continue;

    const y = getTerrainHeight(x, z);
    const scaleY = 0.55 + rand() * 0.95;
    const scaleX = 0.75 + rand() * 0.65;

    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.set(scaleX, scaleY, 1.0);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);

    const gHue = 0.21 + (rand() - 0.5) * 0.055;
    const gSat = 0.36 + rand() * 0.20;
    const gLig = 0.28 + rand() * 0.16;
    color.setHSL(gHue, gSat, gLig);
    mesh.setColorAt(placed, color);
    placed++;
  }

  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  return windUniforms;
}

function createPaddockFence(scene, radius = 44.5) {
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b533e,
    roughness: 0.9,
    metalness: 0.0,
  });

  const postCount = 68;
  const postGeo = new THREE.BoxGeometry(0.14, 1.48, 0.14);
  const posts = new THREE.InstancedMesh(postGeo, woodMat, postCount);
  posts.castShadow = true;
  posts.receiveShadow = true;

  const railGeo = new THREE.BoxGeometry(0.06, 0.11, 1.0);
  const rails = new THREE.InstancedMesh(railGeo, woodMat, postCount * 3);
  rails.castShadow = true;
  rails.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const pts = [];
  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const y = getTerrainHeight(x, z);
    pts.push(new THREE.Vector3(x, y, z));

    dummy.position.set(x, y + 0.68, z);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }

  let rIdx = 0;
  const railHeights = [0.42, 0.82, 1.22];
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  for (let i = 0; i < postCount; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % postCount];
    const dist = p0.distanceTo(p1);
    mid.addVectors(p0, p1).multiplyScalar(0.5);
    dir.subVectors(p1, p0);
    const yaw = Math.atan2(dir.x, dir.z);
    const pitch = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z));

    for (const h of railHeights) {
      dummy.position.set(mid.x, mid.y + h, mid.z);
      dummy.rotation.set(pitch, yaw, 0, 'YXZ');
      dummy.scale.set(1, 1, dist + 0.08);
      dummy.updateMatrix();
      rails.setMatrixAt(rIdx++, dummy.matrix);
    }
  }

  posts.instanceMatrix.needsUpdate = true;
  rails.instanceMatrix.needsUpdate = true;
  scene.add(posts, rails);
}

function createDistantTrees(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });

  const treeCount = 52;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.4, 7);
  const canopyGeo = new THREE.IcosahedronGeometry(1.0, 2);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopies = new THREE.InstancedMesh(canopyGeo, leafMat, treeCount * 3);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let seed = 55123;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let cIdx = 0;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const r = 52 + rand() * 68;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    const s = 0.85 + rand() * 1.15;

    dummy.position.set(x, y + 2.0 * s, z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    // 3 overlapping organic foliage crowns per tree
    for (let k = 0; k < 3; k++) {
      const ox = (rand() - 0.5) * 2.2 * s;
      const oz = (rand() - 0.5) * 2.2 * s;
      const oy = (4.2 + k * 0.95 + rand() * 0.6) * s;
      const cr = (2.1 + rand() * 1.35) * s;
      dummy.position.set(x + ox, y + oy, z + oz);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.set(cr, cr * (0.72 + rand() * 0.22), cr);
      dummy.updateMatrix();
      canopies.setMatrixAt(cIdx, dummy.matrix);
      col.setHSL(0.24 + (rand() - 0.5) * 0.06, 0.34 + rand() * 0.14, 0.20 + rand() * 0.12);
      canopies.setColorAt(cIdx, col);
      cIdx++;
    }
  }

  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  canopies.instanceColor.needsUpdate = true;
  scene.add(trunks, canopies);
}

/**
 * Dynamic sunlit hoof-dust & turf particle emitter.
 */
function createDustSystem(scene) {
  const maxParticles = 240;
  const positions = new Float32Array(maxParticles * 3);
  const velocities = new Float32Array(maxParticles * 3);
  const ages = new Float32Array(maxParticles);
  const lifetimes = new Float32Array(maxParticles);
  const sizes = new Float32Array(maxParticles);
  ages.fill(99);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(maxParticles), 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color('#c8b08a') },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (280.0 / max(1.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(uColor, soft * vAlpha * 0.52);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;

  function emit(worldPos, horseHeading, speed) {
    const count = Math.min(12, Math.floor(2 + speed * 0.8));
    const backX = -Math.sin(horseHeading);
    const backZ = -Math.cos(horseHeading);

    for (let i = 0; i < count; i++) {
      const idx = cursor;
      cursor = (cursor + 1) % maxParticles;

      positions[idx * 3] = worldPos.x + (Math.random() - 0.5) * 0.14;
      positions[idx * 3 + 1] = worldPos.y + 0.04 + Math.random() * 0.08;
      positions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.14;

      const kick = 0.45 + speed * 0.22;
      velocities[idx * 3] = backX * kick * (0.4 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.9;
      velocities[idx * 3 + 1] = 0.55 + Math.random() * (0.65 + speed * 0.12);
      velocities[idx * 3 + 2] = backZ * kick * (0.4 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.9;

      ages[idx] = 0;
      lifetimes[idx] = 0.48 + Math.random() * 0.55;
      sizes[idx] = 0.22 + Math.random() * (0.28 + speed * 0.025);
    }
  }

  function update(dt) {
    const alphaAttr = geo.attributes.aAlpha;
    const sizeAttr = geo.attributes.aSize;
    const posAttr = geo.attributes.position;

    for (let i = 0; i < maxParticles; i++) {
      if (ages[i] >= lifetimes[i]) {
        alphaAttr.array[i] = 0;
        continue;
      }
      ages[i] += dt;
      const t = ages[i] / lifetimes[i];
      if (t >= 1.0) {
        alphaAttr.array[i] = 0;
        continue;
      }
      const i3 = i * 3;
      velocities[i3] *= 1.0 - dt * 2.2;
      velocities[i3 + 1] -= dt * 2.1; // gentle gravity
      velocities[i3 + 2] *= 1.0 - dt * 2.2;

      positions[i3] += velocities[i3] * dt;
      positions[i3 + 1] = Math.max(getTerrainHeight(positions[i3], positions[i3 + 2]) + 0.02, positions[i3 + 1] + velocities[i3 + 1] * dt);
      positions[i3 + 2] += velocities[i3 + 2] * dt;

      sizeAttr.array[i] += dt * 0.55; // dust puffs expand as they drift
      alphaAttr.array[i] = Math.sin(t * Math.PI) * (1.0 - t * 0.35);
    }
    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  return { emit, update, material: mat };
}

export function createMeadowEnvironment(scene, renderer) {
  // 1. Atmospheric Procedural Sky + IBL Environment Reflections
  const sky = new Sky();
  sky.scale.setScalar(4500);
  scene.add(sky);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRT = null;

  // 2. Lights: Main Sun (with horse-tracking tight shadow frustum), Hemisphere, Rim/Fill
  const sunLight = new THREE.DirectionalLight(0xffd296, 3.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 48;
  sunLight.shadow.camera.left = -6.5;
  sunLight.shadow.camera.right = 6.5;
  sunLight.shadow.camera.top = 6.5;
  sunLight.shadow.camera.bottom = -6.5;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.022;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0x9ec0e8, 0x564632, 0.95);
  scene.add(hemiLight);

  // Subtle cool sky rim/fill from opposite side so shadow side musculature reads crisply!
  const fillLight = new THREE.DirectionalLight(0x7da4d4, 0.55);
  scene.add(fillLight);

  const sunDir = new THREE.Vector3();

  // 3. Rolling Meadow Terrain Mesh
  const groundSize = 280;
  const groundSegs = 140;
  const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize, groundSegs, groundSegs);
  groundGeo.rotateX(-Math.PI / 2);

  const gPos = groundGeo.attributes.position;
  const gCol = new Float32Array(gPos.count * 3);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const y = getTerrainHeight(x, z);
    gPos.setY(i, y);

    // Paint subtle riding track ring near r=22m and warmer grass hues on sunny hilltops
    const r = Math.hypot(x, z);
    const track = Math.exp(-Math.pow((r - 22.0) / 2.2, 2.0)) * 0.48;
    const hillSun = THREE.MathUtils.clamp(y * 0.06, 0, 0.3);
    tmpCol.setRGB(
      0.86 + track * 0.24 + hillSun * 0.12,
      0.92 - track * 0.14 + hillSun * 0.05,
      0.78 - track * 0.18
    );
    gCol[i * 3] = tmpCol.r;
    gCol[i * 3 + 1] = tmpCol.g;
    gCol[i * 3 + 2] = tmpCol.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: createGroundTexture(),
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // 4. Instanced Wind-Swaying Grass, Paddock Fence, Distant Trees, Hoof Dust Particles
  const grassWindUniforms = createGrassInstances(scene);
  createPaddockFence(scene, 44.5);
  createDistantTrees(scene);
  const dust = createDustSystem(scene);

  // 5. Lighting Preset Switcher (updates Sky, Lights, Fog, ToneMapping, and live PMREM IBL!)
  function applyLighting(key = 'golden') {
    const p = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.golden;
    const u = sky.material.uniforms;
    u['turbidity'].value = p.turbidity;
    u['rayleigh'].value = p.rayleigh;
    u['mieCoefficient'].value = p.mieCoefficient;
    u['mieDirectionalG'].value = p.mieDirectionalG;

    const phi = THREE.MathUtils.degToRad(90 - p.elevation);
    const theta = THREE.MathUtils.degToRad(p.azimuth);
    sunDir.setFromSphericalCoords(1, phi, theta);
    u['sunPosition'].value.copy(sunDir);

    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    fillLight.color.setHex(p.fillColor);
    fillLight.intensity = p.fillIntensity;
    fillLight.position.set(-sunDir.x * 20, 9, -sunDir.z * 20);

    scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    renderer.toneMappingExposure = p.exposure;

    // Bake fast sky PMREM for true PBR sky reflections on horse coat & eyes!
    const skyScene = new THREE.Scene();
    const skyClone = new Sky();
    skyClone.scale.setScalar(100);
    Object.keys(u).forEach((k) => {
      if (skyClone.material.uniforms[k]) {
        skyClone.material.uniforms[k].value = u[k].value;
      }
    });
    skyScene.add(skyClone);

    if (envRT) envRT.dispose();
    envRT = pmremGenerator.fromScene(skyScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
  }

  applyLighting('golden');

  function update(dt, elapsed, horsePos) {
    grassWindUniforms.uTime.value = elapsed;
    dust.update(dt);

    // Keep shadow frustum tightly centered on the horse for razor-sharp shadows everywhere!
    sunLight.target.position.set(horsePos.x, horsePos.y + 0.8, horsePos.z);
    sunLight.position.set(
      horsePos.x + sunDir.x * 18,
      horsePos.y + Math.max(4.5, sunDir.y * 18),
      horsePos.z + sunDir.z * 18
    );
    sunLight.target.updateMatrixWorld();
  }

  return {
    applyLighting,
    emitDust: dust.emit,
    update,
  };
}
