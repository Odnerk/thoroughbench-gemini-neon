import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHorse } from './horse/horse.js';
import { COAT_PRESETS } from './horse/coatMaterial.js';
import { createMeadowEnvironment, getTerrainHeight } from './scene/meadow.js';
import { HoofAudio } from './audio/hoofAudio.js';

// ============================================================================
// Renderer, Scene & Camera Setup
// ============================================================================
const container = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.08, 600);
camera.position.set(3.25, 1.85, 3.05);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 0.85;
controls.maxDistance = 16.0;
controls.maxPolarAngle = Math.PI * 0.495;
controls.target.set(0.0, 1.18, 0.10);

// ============================================================================
// Build Environment & Sculpted Interactive Thoroughbred Horse
// ============================================================================
const meadow = createMeadowEnvironment(scene, renderer);
const horse = createHorse('bay');
scene.add(horse.group);
const audio = new HoofAudio();

// Hide loading indicator once SDF mesh & scene are ready
const loaderEl = document.getElementById('loader');
if (loaderEl) {
  loaderEl.classList.add('fade-out');
  setTimeout(() => loaderEl.remove(), 450);
}

// ============================================================================
// Camera Presets & Smooth Tracking
// ============================================================================
let cameraMode = 'hero';
let camTransition = null;

function setCameraPreset(mode) {
  cameraMode = mode;
  document.querySelectorAll('[data-cam]').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === mode);
  });

  const hp = horse.group.position;
  const h = horse.group.rotation.y;
  const sinH = Math.sin(h);
  const cosH = Math.cos(h);
  // Local-to-world helper relative to horse heading
  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(hp.x + lx * cosH + lz * sinH, hp.y + ly, hp.z - lx * sinH + lz * cosH);

  let targetPos, targetLook;
  if (mode === 'hero') {
    targetPos = localToWorld(2.75, 1.82, 2.85);
    targetLook = localToWorld(0.0, 1.18, 0.14);
  } else if (mode === 'profile') {
    targetPos = localToWorld(3.95, 1.38, 0.08);
    targetLook = localToWorld(0.0, 1.15, 0.10);
  } else if (mode === 'head') {
    targetPos = localToWorld(0.82, 1.86, 1.72);
    targetLook = localToWorld(0.0, 1.78, 1.06);
  } else if (mode === 'follow') {
    targetPos = localToWorld(1.85, 2.05, -3.55);
    targetLook = localToWorld(0.0, 1.32, 0.65);
  }

  if (targetPos && targetLook) {
    camTransition = {
      startPos: camera.position.clone(),
      startLook: controls.target.clone(),
      endPos: targetPos,
      endLook: targetLook,
      t: 0,
      duration: 0.72,
    };
  }
}

// Cancel preset glide if user grabs the orbit camera manually
controls.addEventListener('start', () => {
  camTransition = null;
  if (cameraMode === 'follow') {
    cameraMode = 'free';
    document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('active'));
  }
});

// ============================================================================
// Keyboard Steering & Raycast Petting Interaction
// ============================================================================
const input = { forward: false, backward: false, left: false, right: false };

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.forward = true;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.backward = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'Space') {
    e.preventDefault();
    horse.triggerRear();
    showToast('Rearing salute');
  }
  if (e.code === 'Digit1') selectGait('idle');
  if (e.code === 'Digit2') selectGait('walk');
  if (e.code === 'Digit3') selectGait('trot');
  if (e.code === 'Digit4') selectGait('canter');
  if (e.code === 'Digit5') selectGait('gallop');
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.forward = false;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.backward = false;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
});

// Raycast clicking on horse for petting / playful interaction (ignores drags!)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos.x = e.clientX;
  downPos.y = e.clientY;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dragDist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (dragDist > 6) return; // was an orbit drag, not a click

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObject(horse.bodyMesh, false);
  if (hits.length > 0) {
    const localHit = horse.group.worldToLocal(hits[0].point.clone());
    if (localHit.z > 0.25) {
      horse.triggerPet('neck');
      showToast('Gentle pet — affectionate nod');
    } else if (localHit.z < -0.25) {
      horse.triggerPet('rump');
      showToast('Playful tail swish');
    } else {
      horse.triggerPet('neck');
      showToast('Steadying pat');
    }
  }
});

renderer.domElement.addEventListener('dblclick', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (raycaster.intersectObject(horse.bodyMesh, false).length > 0) {
    horse.triggerRear();
    showToast('Rearing salute');
  }
});

// ============================================================================
// HUD Wiring
// ============================================================================
const speedReadout = document.getElementById('speed-readout');
const gaitReadout = document.getElementById('gait-readout');
const toastEl = document.getElementById('toast');
let toastTimeout = null;

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastEl.classList.remove('visible'), 1800);
}

function selectGait(gait) {
  horse.setGait(gait);
  document.querySelectorAll('[data-gait]').forEach((b) => {
    b.classList.toggle('active', b.dataset.gait === gait);
  });
  if (gaitReadout) {
    gaitReadout.textContent = gait.charAt(0).toUpperCase() + gait.slice(1);
  }
}

document.querySelectorAll('[data-gait]').forEach((btn) => {
  btn.addEventListener('click', () => selectGait(btn.dataset.gait));
});

document.getElementById('btn-rear')?.addEventListener('click', () => {
  horse.triggerRear();
  showToast('Rearing salute');
});

document.querySelectorAll('[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
});

// Populate Coat Color Swatches dynamically
const swatchContainer = document.getElementById('coat-swatches');
if (swatchContainer) {
  Object.entries(COAT_PRESETS).forEach(([key, preset]) => {
    const btn = document.createElement('button');
    btn.className = `swatch${key === 'bay' ? ' active' : ''}`;
    btn.title = preset.name;
    btn.setAttribute('aria-label', preset.name);
    btn.style.background = preset.swatch;
    btn.dataset.coat = key;
    btn.addEventListener('click', () => {
      horse.setCoat(key);
      swatchContainer.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s.dataset.coat === key));
      showToast(preset.name);
    });
    swatchContainer.appendChild(btn);
  });
}

const tackBtn = document.getElementById('btn-tack');
tackBtn?.addEventListener('click', () => {
  const next = !horse.isTackVisible();
  horse.setTackVisible(next);
  tackBtn.classList.toggle('active', next);
  showToast(next ? 'English tack equipped' : 'Natural bareback');
});

document.querySelectorAll('[data-light]').forEach((btn) => {
  btn.addEventListener('click', () => {
    meadow.applyLighting(btn.dataset.light);
    document.querySelectorAll('[data-light]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

const audioBtn = document.getElementById('btn-audio');
audioBtn?.addEventListener('click', () => {
  const on = audio.toggle();
  audioBtn.classList.toggle('active', on);
  audioBtn.textContent = on ? 'Sound On' : 'Sound';
  showToast(on ? 'Hoofbeat audio enabled' : 'Audio muted');
});

// Expose debug/inspection hooks cleanly for interactive testing
window.__THOROUGHBENCH__ = {
  horse,
  camera,
  controls,
  selectGait,
  setCameraPreset,
  setCoat: (k) => horse.setCoat(k),
  setTack: (v) => horse.setTackVisible(v),
  setLighting: (k) => meadow.applyLighting(k),
};

// ============================================================================
// Main Render Loop
// ============================================================================
const clock = new THREE.Clock();
const prevHorsePos = horse.group.position.clone();
const posDelta = new THREE.Vector3();

// Start in a calm, stately Idle pose so the user sees full anatomy cleanly,
// or smoothly ready to ride!
selectGait('idle');

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  prevHorsePos.copy(horse.group.position);

  horse.update(
    dt,
    input,
    getTerrainHeight,
    (type, legIdx, worldPos, speed) => {
      if (type === 'strike') {
        audio.playStrike(legIdx, speed);
        if (speed > 2.0) meadow.emitDust(worldPos, horse.group.rotation.y, speed * 0.55);
      } else if (type === 'lift' && speed > 1.2) {
        meadow.emitDust(worldPos, horse.group.rotation.y, speed);
      }
    },
    (autoGait) => {
      document.querySelectorAll('[data-gait]').forEach((b) => {
        b.classList.toggle('active', b.dataset.gait === autoGait);
      });
      if (gaitReadout) gaitReadout.textContent = autoGait.charAt(0).toUpperCase() + autoGait.slice(1);
    }
  );

  // Move camera & orbit target seamlessly along with the horse!
  posDelta.subVectors(horse.group.position, prevHorsePos);
  camera.position.add(posDelta);
  controls.target.add(posDelta);

  if (camTransition) {
    camTransition.t += dt / camTransition.duration;
    // Also advance transition endpoints by horse movement delta so moving transitions stay locked!
    camTransition.startPos.add(posDelta);
    camTransition.startLook.add(posDelta);
    camTransition.endPos.add(posDelta);
    camTransition.endLook.add(posDelta);

    const k = Math.min(1, camTransition.t);
    const ease = 1 - Math.pow(1 - k, 3);
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, ease);
    controls.target.lerpVectors(camTransition.startLook, camTransition.endLook, ease);
    if (k >= 1) camTransition = null;
  } else if (cameraMode === 'follow') {
    const hp = horse.group.position;
    const h = horse.group.rotation.y;
    const sinH = Math.sin(h), cosH = Math.cos(h);
    const desiredCam = new THREE.Vector3(hp.x + 1.6 * cosH - 3.6 * sinH, hp.y + 2.05, hp.z - 1.6 * sinH - 3.6 * cosH);
    const desiredLook = new THREE.Vector3(hp.x + 0.65 * sinH, hp.y + 1.32, hp.z + 0.65 * cosH);
    const followRate = 1.0 - Math.exp(-dt * 4.5);
    camera.position.lerp(desiredCam, followRate);
    controls.target.lerp(desiredLook, followRate);
  }

  // Prevent camera from clipping below terrain hills
  const minCamY = getTerrainHeight(camera.position.x, camera.position.z) + 0.25;
  if (camera.position.y < minCamY) camera.position.y = minCamY;

  controls.update();
  meadow.update(dt, elapsed, horse.group.position);

  if (speedReadout) {
    const kmh = horse.getSpeed() * 3.6;
    speedReadout.textContent = `${kmh.toFixed(0)} km/h`;
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
