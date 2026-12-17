import * as THREE from 'three';
import { createEquineSkeleton } from './anatomy.js';
import { buildHorseBodyGeometry } from './sdfHorse.js';
import { createCoatMaterial, COAT_PRESETS } from './coatMaterial.js';
import { attachHooves, attachEyes, attachEars, createHorseHair, attachEnglishTack } from './horseDetails.js';
import { EquineGaitAnimator } from './gaitAnimator.js';

/**
 * Complete Interactive Thoroughbred 3D Horse Entity.
 * Encapsulates the sculpted SDF SkinnedMesh, skeleton, procedural coat shader,
 * eyes, ears, hooves, flowing mane & tail, optional English tack, gait animator,
 * and smooth steering/terrain locomotion.
 */
export function createHorse(initialCoat = 'bay') {
  const group = new THREE.Group();
  group.name = 'ThoroughbredHorse';

  // Inner pivot handles smooth terrain pitch/roll alignment while outer group holds world position & heading
  const tiltGroup = new THREE.Group();
  group.add(tiltGroup);

  // 1. Skeleton & High-Resolution Sculpted SDF Body
  const { bones, boneMap, boneIndex, skeleton, rootBone } = createEquineSkeleton();
  const bodyGeo = buildHorseBodyGeometry(boneIndex, 0.0155);
  const coatMat = createCoatMaterial(initialCoat);

  const bodyMesh = new THREE.SkinnedMesh(bodyGeo, coatMat);
  bodyMesh.name = 'HorseBody';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.frustumCulled = false;

  tiltGroup.add(rootBone);
  tiltGroup.add(bodyMesh);
  bodyMesh.bind(skeleton);

  // 2. Sculpted Details: Hooves, Glossy Eyes, Hollow Tulip Ears, Flowing Hair, Optional Tack
  const { hoofMat } = attachHooves(boneMap, initialCoat);
  const { eyelids } = attachEyes(boneMap);
  const ears = attachEars(boneMap, initialCoat);
  const { maneMesh, tailMesh, hairMat } = createHorseHair(skeleton, boneIndex, initialCoat);
  tiltGroup.add(maneMesh);
  tiltGroup.add(tailMesh);

  const tack = attachEnglishTack(boneMap);

  // 3. Biomechanical Gait Animator
  const animator = new EquineGaitAnimator(boneMap, eyelids, hairMat.userData.uniforms);

  // Locomotion state
  let heading = 0.42; // start facing a flattering 3/4 angle toward the viewer
  let posX = 0;
  let posZ = 0;
  let terrainPitch = 0;
  let terrainRoll = 0;
  const paddockRadius = 42.0; // gentle pasture paddock boundary

  group.rotation.y = heading;

  // Interactive gait stepping for WASD steering
  const gaitOrder = ['idle', 'walk', 'trot', 'canter', 'gallop'];
  let currentGait = 'idle';
  let currentCoat = initialCoat;
  let tackEnabled = false;
  let autoGaitHold = 0;

  function setGait(gait) {
    if (!gaitOrder.includes(gait)) return;
    currentGait = gait;
    animator.setGait(gait);
  }

  function setCoat(key) {
    const p = COAT_PRESETS[key];
    if (!p) return;
    currentCoat = key;
    coatMat.userData.applyPreset(key);
    hairMat.userData.applyPreset(key);
    ears.applyPreset(key);
    hoofMat.color.copy(p.hoofColor);
  }

  function setTackVisible(visible) {
    tackEnabled = Boolean(visible);
    tack.setVisible(tackEnabled);
  }

  function update(dt, input, getTerrainHeight, onHoofEvent, onGaitAutoChange) {
    const safeDt = Math.min(dt, 0.05);

    // Handle keyboard steering (A/D or Left/Right turns; W/S or Up/Down accelerates/decelerates gaits)
    let turnRate = 0;
    if (input.left) turnRate += 1.0;
    if (input.right) turnRate -= 1.0;

    if (input.forward || input.backward) {
      autoGaitHold += safeDt;
      if (autoGaitHold > 0.28) {
        autoGaitHold = 0;
        const idx = gaitOrder.indexOf(currentGait);
        if (input.forward && idx < gaitOrder.length - 1) {
          const next = gaitOrder[idx + 1];
          setGait(next);
          if (onGaitAutoChange) onGaitAutoChange(next);
        } else if (input.backward && idx > 0) {
          const prev = gaitOrder[idx - 1];
          setGait(prev);
          if (onGaitAutoChange) onGaitAutoChange(prev);
        }
      }
    } else {
      autoGaitHold = 0.22; // respond snappily on fresh press
    }

    // Update skeleton & gait animation
    animator.update(safeDt, turnRate, onHoofEvent);

    // Advance horse across meadow terrain
    const speed = animator.getCurrentSpeed();
    if (speed > 0.02 || Math.abs(turnRate) > 0.01) {
      // Turn speed scales gracefully with speed so tight pirouettes work at walk and wide arcs at gallop
      const turnAngularVel = (0.75 + Math.min(speed, 8.0) * 0.085) * turnRate;
      heading += turnAngularVel * safeDt;
    }

    // Gentle automatic curve inside the paddock fence when running hands-free so horse stays in scenic pasture!
    const distFromCenter = Math.hypot(posX, posZ);
    if (distFromCenter > paddockRadius - 5.0 && speed > 0.2) {
      const toCenterAngle = Math.atan2(-posX, -posZ);
      let angleDiff = toCenterAngle - heading;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      const steerBack = THREE.MathUtils.clamp(angleDiff * 1.4, -1.0, 1.0);
      heading += steerBack * safeDt * (1.0 + speed * 0.12);
    }

    posX += Math.sin(heading) * speed * safeDt;
    posZ += Math.cos(heading) * speed * safeDt;

    // Sample terrain height & slope beneath front and hind hooves
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);
    const hCenter = getTerrainHeight(posX, posZ);
    const hFront = getTerrainHeight(posX + sinH * 0.75, posZ + cosH * 0.75);
    const hBack = getTerrainHeight(posX - sinH * 0.75, posZ - cosH * 0.75);
    const hLeft = getTerrainHeight(posX + cosH * 0.35, posZ - sinH * 0.35);
    const hRight = getTerrainHeight(posX - cosH * 0.35, posZ + sinH * 0.35);

    // Pitch nose up when climbing uphill (-X rotation pitches +Z upward!)
    const targetPitch = -Math.atan2(hFront - hBack, 1.5);
    const targetRoll = Math.atan2(hLeft - hRight, 0.7);
    const alignRate = 1.0 - Math.exp(-safeDt * 8.0);
    terrainPitch = THREE.MathUtils.lerp(terrainPitch, targetPitch, alignRate);
    terrainRoll = THREE.MathUtils.lerp(terrainRoll, targetRoll, alignRate);

    group.position.set(posX, hCenter, posZ);
    group.rotation.y = heading;
    tiltGroup.rotation.set(terrainPitch, 0, terrainRoll);
  }

  return {
    group,
    bodyMesh,
    boneMap,
    animator,
    setGait,
    setCoat,
    setTackVisible,
    triggerRear: () => animator.triggerRear(),
    triggerPet: (zone) => animator.triggerPet(zone),
    getGait: () => currentGait,
    getCoat: () => currentCoat,
    isTackVisible: () => tackEnabled,
    getSpeed: () => animator.getCurrentSpeed(),
    update,
  };
}
