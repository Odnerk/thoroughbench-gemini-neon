import * as THREE from 'three';
import { LANDMARKS } from './anatomy.js';

/**
 * Authentic Equine Gait Parameters:
 * phases: [LH, LF, RH, RF] normalized cycle offsets in [0, 1)
 * duty: fraction of cycle each hoof spends in ground stance
 * freq: strides per second
 * speed: forward locomotion speed (m/s)
 */
export const GAITS = {
  idle: {
    name: 'Idle',
    speed: 0.0,
    freq: 0.35,
    dutyF: 1.0,
    dutyH: 1.0,
    phases: [0.0, 0.25, 0.5, 0.75],
    frontReach: 0.0,
    frontBack: 0.0,
    frontKneeLift: 0.0,
    hindReach: 0.0,
    hindPush: 0.0,
    hockFlex: 0.0,
    spineFlex: 0.0,
    bobAmp: 0.0,
    suspensionLift: 0.0,
    neckExtend: 0.0,
    tailCarry: 0.06,
  },
  walk: {
    name: 'Walk',
    speed: 1.85,
    freq: 0.92,
    dutyF: 0.63,
    dutyH: 0.63,
    phases: [0.0, 0.25, 0.50, 0.75], // 4-beat lateral walk
    frontReach: 0.34,
    frontBack: 0.30,
    frontKneeLift: 0.58,
    hindReach: 0.28,
    hindPush: 0.32,
    hockFlex: 0.42,
    spineFlex: 0.03,
    bobAmp: 0.025,
    suspensionLift: 0.0,
    neckExtend: 0.08,
    tailCarry: 0.16,
  },
  trot: {
    name: 'Trot',
    speed: 4.4,
    freq: 1.48,
    dutyF: 0.45,
    dutyH: 0.45,
    phases: [0.0, 0.50, 0.50, 0.0], // 2-beat diagonal trot (LH+RF, RH+LF)
    frontReach: 0.54,
    frontBack: 0.42,
    frontKneeLift: 1.05,
    hindReach: 0.44,
    hindPush: 0.48,
    hockFlex: 0.68,
    spineFlex: 0.05,
    bobAmp: 0.075,
    suspensionLift: 0.045,
    neckExtend: -0.04, // poised elevated carriage
    tailCarry: 0.38,
  },
  canter: {
    name: 'Canter',
    speed: 7.4,
    freq: 1.82,
    dutyF: 0.38,
    dutyH: 0.38,
    phases: [0.0, 0.24, 0.22, 0.46], // 3-beat right-lead canter + suspension
    frontReach: 0.72,
    frontBack: 0.52,
    frontKneeLift: 1.28,
    hindReach: 0.62,
    hindPush: 0.62,
    hockFlex: 0.88,
    spineFlex: 0.13,
    bobAmp: 0.11,
    suspensionLift: 0.11,
    neckExtend: 0.14,
    tailCarry: 0.56,
  },
  gallop: {
    name: 'Gallop',
    speed: 12.2,
    freq: 2.25,
    dutyF: 0.30,
    dutyH: 0.30,
    phases: [0.0, 0.36, 0.14, 0.50], // 4-beat rotary/transverse racing gallop + huge airborne suspension!
    frontReach: 0.90,
    frontBack: 0.64,
    frontKneeLift: 1.52,
    hindReach: 0.82,
    hindPush: 0.78,
    hockFlex: 1.08,
    spineFlex: 0.22,
    bobAmp: 0.14,
    suspensionLift: 0.19,
    neckExtend: 0.34, // stretches neck forward & low for racing speed!
    tailCarry: 0.78,
  },
};

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a realistic front leg cycle for local phase p in [0, 1).
 * p=0: hoof strike at forward reach; p in [0, duty]: stance sweep; p in [duty, 1): folded swing phase.
 */
function evalFrontLeg(p, g) {
  const duty = g.dutyF;
  let upper, forearm, knee, fetlock, hoof;

  if (p < duty) {
    // STANCE PHASE: leg sweeps smoothly from forward reach (-reach) to rear push-off (+back)
    const s = p / duty;
    const sweep = THREE.MathUtils.lerp(-g.frontReach, g.frontBack, smoothstep(0.0, 1.0, s) * 0.35 + s * 0.65);
    upper = sweep * 0.42;
    forearm = sweep * 0.58;
    // Knee stays straight/locked under load, beginning tiny bend right at breakover
    knee = Math.pow(Math.max(0, (s - 0.80) / 0.20), 2) * g.frontKneeLift * 0.28;
    // Fetlock springs/hyperextends under peak mid-stance load (negative X = dips toward ground!)
    const load = Math.sin(s * Math.PI);
    fetlock = -load * (0.20 + g.frontReach * 0.45);
    hoof = -sweep * 0.35 + load * 0.14;
  } else {
    // SWING PHASE: knee folds crisply backward (+X), lifts high, then snaps forward for landing!
    const f = (p - duty) / (1.0 - duty);
    const swingEase = smoothstep(0.0, 1.0, f);
    const sweep = THREE.MathUtils.lerp(g.frontBack, -g.frontReach, swingEase);
    // Slight extra forward reach overshoot right at f ~ 0.85 before ground contact
    const reachSnap = Math.sin(Math.pow(f, 1.35) * Math.PI) * (-g.frontReach * 0.22);
    upper = (sweep + reachSnap) * 0.44;
    forearm = (sweep + reachSnap) * 0.56;

    // Asymmetric knee fold: folds fast after lift-off (peaks around f=0.42), unfolds crisply by f=0.92
    const foldShape = Math.sin(Math.pow(f, 0.78) * Math.PI);
    knee = Math.pow(foldShape, 1.15) * g.frontKneeLift;

    // Fetlock relaxes and curls back during flight (+X), prepares for landing near f=1
    fetlock = Math.sin(f * Math.PI) * (0.35 + g.frontKneeLift * 0.28);
    hoof = Math.sin(f * Math.PI) * 0.25;
  }

  return { shoulder: upper * 0.55, upperArm: upper * 0.45, forearm, knee, fetlock, hoof };
}

/**
 * Evaluates a realistic hind leg cycle for local phase p in [0, 1).
 * Notice opposite hock sign: hock FLEXES with NEGATIVE X (swinging cannon forward under belly!).
 */
function evalHindLeg(p, g) {
  const duty = g.dutyH;
  let hip, stifle, hock, fetlock, hoof;

  if (p < duty) {
    // STANCE & DRIVE PHASE: hind leg pulls back powerfully to propel horse forward!
    const s = p / duty;
    const sweep = THREE.MathUtils.lerp(-g.hindReach, g.hindPush, s * 0.72 + smoothstep(0, 1, s) * 0.28);
    hip = sweep * 0.62;
    // Stifle extends (negative-to-positive transition) as hip pushes back
    stifle = THREE.MathUtils.lerp(0.18 * g.hindReach, -0.32 * g.hindPush, s);
    // Hock opens/extends powerfully (+X) on push-off!
    hock = THREE.MathUtils.lerp(-0.22 * g.hockFlex, 0.44 * g.hindPush, Math.pow(s, 1.15));
    const load = Math.sin(s * Math.PI);
    fetlock = -load * (0.18 + g.hindPush * 0.40);
    hoof = -sweep * 0.28 + load * 0.12;
  } else {
    // SWING PHASE: stifle & hock flex tightly to draw hind hoof forward underneath belly!
    const f = (p - duty) / (1.0 - duty);
    const swingEase = smoothstep(0.0, 1.0, f);
    const sweep = THREE.MathUtils.lerp(g.hindPush, -g.hindReach, swingEase);
    const fold = Math.sin(Math.pow(f, 0.82) * Math.PI);

    hip = sweep * 0.65 - fold * g.hindReach * 0.25;
    stifle = fold * (0.35 + g.hockFlex * 0.42) + THREE.MathUtils.lerp(-0.25 * g.hindPush, 0.16 * g.hindReach, swingEase);
    // Negative X = crisp forward hock flexion!
    hock = -fold * g.hockFlex + THREE.MathUtils.lerp(0.35 * g.hindPush, -0.22 * g.hockFlex, swingEase);
    fetlock = fold * (0.38 + g.hockFlex * 0.22);
    hoof = fold * 0.22;
  }

  return { hip, stifle, hock, fetlock, hoof };
}

export class EquineGaitAnimator {
  constructor(boneMap, eyelids, hairUniforms) {
    this.bones = boneMap;
    this.eyelids = eyelids;
    this.hairUniforms = hairUniforms;

    this.targetGait = 'idle';
    this.blended = { ...GAITS.idle, phases: [...GAITS.idle.phases] };
    this.cycle = 0;
    this.time = 0;

    // Track previous stance state per leg for exact hoof-strike & push-off callbacks
    this.wasGrounded = [true, true, true, true];
    this.hoofWorldPos = new THREE.Vector3();

    // Blinking state
    this.blinkTimer = 2.4;
    this.blinkProgress = 0;
    this.isBlinking = false;

    // Interactive Rear/Salute animation state
    this.rearProgress = -1; // -1 = inactive, 0..1 = active
    this.rearDuration = 2.35;

    // Interactive Petting / Attention reaction
    this.petTimer = 0;
    this.petType = 'neck';

    // Smoothed turning & root height tracking
    this.smoothTurn = 0;
    this.smoothRootY = LANDMARKS.root[1];

    // Idle subtle look-around & pawing
    this.idleLookYaw = 0;
    this.idleLookPitch = 0;
    this.nextLookTime = 1.5;
    this.targetLookYaw = 0;
    this.targetLookPitch = 0;
  }

  setGait(name) {
    if (GAITS[name]) this.targetGait = name;
  }

  triggerRear() {
    if (this.rearProgress < 0) {
      this.rearProgress = 0;
    }
  }

  triggerPet(zone = 'neck') {
    this.petTimer = 2.2;
    this.petType = zone;
  }

  getCurrentSpeed() {
    // Slow down cleanly during a rear
    if (this.rearProgress >= 0) {
      const rearFactor = Math.sin(this.rearProgress * Math.PI);
      return this.blended.speed * (1.0 - rearFactor * 0.92);
    }
    return this.blended.speed;
  }

  update(dt, turnRate = 0, onHoofEvent = null) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    // Smoothly blend gait parameters
    const tgt = GAITS[this.targetGait];
    const blendRate = 1.0 - Math.exp(-safeDt * 4.8);
    const b = this.blended;

    b.speed = THREE.MathUtils.lerp(b.speed, tgt.speed, blendRate);
    b.freq = THREE.MathUtils.lerp(b.freq, tgt.freq, blendRate);
    b.dutyF = THREE.MathUtils.lerp(b.dutyF, tgt.dutyF, blendRate);
    b.dutyH = THREE.MathUtils.lerp(b.dutyH, tgt.dutyH, blendRate);
    b.frontReach = THREE.MathUtils.lerp(b.frontReach, tgt.frontReach, blendRate);
    b.frontBack = THREE.MathUtils.lerp(b.frontBack, tgt.frontBack, blendRate);
    b.frontKneeLift = THREE.MathUtils.lerp(b.frontKneeLift, tgt.frontKneeLift, blendRate);
    b.hindReach = THREE.MathUtils.lerp(b.hindReach, tgt.hindReach, blendRate);
    b.hindPush = THREE.MathUtils.lerp(b.hindPush, tgt.hindPush, blendRate);
    b.hockFlex = THREE.MathUtils.lerp(b.hockFlex, tgt.hockFlex, blendRate);
    b.spineFlex = THREE.MathUtils.lerp(b.spineFlex, tgt.spineFlex, blendRate);
    b.bobAmp = THREE.MathUtils.lerp(b.bobAmp, tgt.bobAmp, blendRate);
    b.suspensionLift = THREE.MathUtils.lerp(b.suspensionLift, tgt.suspensionLift, blendRate);
    b.neckExtend = THREE.MathUtils.lerp(b.neckExtend, tgt.neckExtend, blendRate);
    b.tailCarry = THREE.MathUtils.lerp(b.tailCarry, tgt.tailCarry, blendRate);

    // Smoothly interpolate footfall phase offsets on the unit circle!
    for (let i = 0; i < 4; i++) {
      let diff = tgt.phases[i] - b.phases[i];
      if (diff > 0.5) diff -= 1.0;
      if (diff < -0.5) diff += 1.0;
      b.phases[i] = (b.phases[i] + diff * blendRate + 1.0) % 1.0;
    }

    this.smoothTurn = THREE.MathUtils.lerp(this.smoothTurn, turnRate, 1.0 - Math.exp(-safeDt * 6.0));
    this.cycle = (this.cycle + safeDt * b.freq) % 1.0;

    // Update interactive Rear progress
    let rearAmt = 0;
    if (this.rearProgress >= 0) {
      this.rearProgress += safeDt / this.rearDuration;
      if (this.rearProgress >= 1.0) {
        this.rearProgress = -1;
        rearAmt = 0;
      } else {
        // Quick energetic rise, dramatic peak hold, smooth controlled landing
        const r = this.rearProgress;
        if (r < 0.34) rearAmt = smoothstep(0.0, 0.34, r);
        else if (r < 0.66) rearAmt = 1.0 + Math.sin(((r - 0.34) / 0.32) * Math.PI) * 0.06;
        else rearAmt = 1.0 - smoothstep(0.66, 1.0, r);
      }
    }

    // Update interactive Pet reaction
    if (this.petTimer > 0) this.petTimer = Math.max(0, this.petTimer - safeDt);
    const petAmt = this.petTimer > 0 ? Math.sin(Math.min(1, this.petTimer / 2.2) * Math.PI) : 0;

    // Idle curious head look-around
    const moveFactor = Math.min(1.0, b.speed / 1.5);
    if (this.time > this.nextLookTime) {
      this.nextLookTime = this.time + 2.2 + Math.random() * 3.0;
      if (moveFactor < 0.3) {
        this.targetLookYaw = (Math.random() - 0.5) * 0.52;
        this.targetLookPitch = (Math.random() - 0.35) * 0.24;
      } else {
        this.targetLookYaw = 0;
        this.targetLookPitch = 0;
      }
    }
    this.idleLookYaw = THREE.MathUtils.lerp(this.idleLookYaw, this.targetLookYaw * (1 - moveFactor), safeDt * 2.0);
    this.idleLookPitch = THREE.MathUtils.lerp(this.idleLookPitch, this.targetLookPitch * (1 - moveFactor), safeDt * 2.0);

    // ========================================================================
    // 1. EVALUATE ALL 4 LEGS
    // ========================================================================
    const pLH = (this.cycle - b.phases[0] + 1.0) % 1.0;
    const pLF = (this.cycle - b.phases[1] + 1.0) % 1.0;
    const pRH = (this.cycle - b.phases[2] + 1.0) % 1.0;
    const pRF = (this.cycle - b.phases[3] + 1.0) % 1.0;

    const legLH = evalHindLeg(pLH, b);
    const legRH = evalHindLeg(pRH, b);
    const legLF = evalFrontLeg(pLF, b);
    const legRF = evalFrontLeg(pRF, b);

    const bn = this.bones;

    // Apply leg poses (with dramatic rearing override when rearAmt > 0!)
    const applyFront = (side, L, phase) => {
      const s = side === 'L' ? 'L' : 'R';
      const paw = rearAmt > 0.1 ? Math.sin(this.time * 9.0 + (side === 'L' ? 0 : 2.4)) * 0.38 * rearAmt : 0;
      const rearFold = rearAmt * 1.0;

      bn[`shoulder${s}`].rotation.set(L.shoulder * (1 - rearFold) - rearFold * 0.25, 0, 0);
      bn[`upperArm${s}`].rotation.set(L.upperArm * (1 - rearFold) - rearFold * 0.48 + paw * 0.45, 0, 0);
      bn[`forearm${s}`].rotation.set(L.forearm * (1 - rearFold) - rearFold * 0.32 + paw * 0.55, 0, 0);
      bn[`frontCannon${s}`].rotation.set(L.knee * (1 - rearFold) + rearFold * (1.28 - paw * 0.6), 0, 0);
      bn[`frontPastern${s}`].rotation.set(L.fetlock * (1 - rearFold) + rearFold * 0.55, 0, 0);
      bn[`frontHoof${s}`].rotation.set(L.hoof * (1 - rearFold) + rearFold * 0.25, 0, 0);
    };

    const applyHind = (side, H) => {
      const s = side === 'L' ? 'L' : 'R';
      const rf = rearAmt;
      // During rear, hind legs brace deeply underneath and hold weight on bent hocks!
      bn[`hip${s}`].rotation.set(H.hip * (1 - rf) + rf * 0.42, 0, 0);
      bn[`stifle${s}`].rotation.set(H.stifle * (1 - rf) + rf * 0.28, 0, 0);
      bn[`hock${s}`].rotation.set(H.hock * (1 - rf) - rf * 0.34, 0, 0);
      bn[`hindCannon${s}`].rotation.set(H.fetlock * (1 - rf) - rf * 0.12, 0, 0);
      bn[`hindPastern${s}`].rotation.set(H.hoof * (1 - rf) + rf * 0.36, 0, 0);
    };

    applyFront('L', legLF, pLF);
    applyFront('R', legRF, pRF);
    applyHind('L', legLH);
    applyHind('R', legRH);

    // Subtle weight-shift hip drop during idle
    const idleShift = (1.0 - moveFactor) * Math.sin(this.time * 0.55) * 0.025;

    // ========================================================================
    // 2. SPINE, PELVIS, CHEST, BREATHING & ROOT MOTION
    // ========================================================================
    const phaseRad = this.cycle * Math.PI * 2;
    // Double-frequency bounce for symmetrical gaits (walk/trot), single-frequency rock for asymmetrical (canter/gallop)!
    const isAsym = this.targetGait === 'canter' || this.targetGait === 'gallop';
    const asymMix = THREE.MathUtils.clamp((b.speed - 5.2) / 2.2, 0, 1);

    const symBounce = Math.cos(phaseRad * 2.0) * b.bobAmp;
    const asymBounce = -Math.sin(phaseRad - 0.55) * b.bobAmp;
    const verticalBob = THREE.MathUtils.lerp(symBounce, asymBounce, asymMix);

    // Rocking pitch during canter/gallop (forehand lifts during lead strike, pitches slightly down on hind drive)
    const gallopRock = Math.cos(phaseRad - 0.35) * b.spineFlex * 0.72 * asymMix;
    const spineCoil = Math.sin(phaseRad - 0.45) * b.spineFlex;

    // Organic ribcage breathing (always subtle, slightly deeper after gallop)
    const breathRate = 1.6 + b.speed * 0.25;
    const breath = Math.sin(this.time * breathRate) * (0.012 + b.speed * 0.0012);

    // Root pitch: gentle gait rock + dramatic upward pitch (-X tilts front UP!) during Rear!
    const rearPitch = -rearAmt * 0.76;
    const bankRoll = -this.smoothTurn * Math.min(0.24, 0.04 + b.speed * 0.018);

    bn.root.rotation.set(gallopRock + rearPitch, 0, bankRoll + idleShift);
    bn.pelvis.rotation.set(-spineCoil * 0.52 + rearAmt * 0.14, -this.smoothTurn * 0.08, -idleShift * 0.8);
    bn.spineBack.rotation.set(spineCoil * 0.48 - rearAmt * 0.10, this.smoothTurn * 0.10, 0);
    bn.spineMid.rotation.set(spineCoil * 0.42 + breath * 0.5, this.smoothTurn * 0.10, 0);
    bn.chest.rotation.set(spineCoil * 0.28 - breath * 0.6, this.smoothTurn * 0.08, 0);

    // Subtle breathing ribcage expansion on spineMid
    bn.spineMid.scale.set(1.0 + breath * 0.9, 1.0 + breath * 0.4, 1.0);

    // ========================================================================
    // 3. NECK, HEAD, JAW & EXPRESSIVE EARS
    // ========================================================================
    // Real horses counterbalance their stride with a rhythmic head & neck nod!
    const walkNod = Math.sin(phaseRad * 2.0 - 0.8) * 0.09 * (1.0 - asymMix) * moveFactor;
    const gallopNod = Math.sin(phaseRad - 0.9) * 0.16 * asymMix;
    const headNod = walkNod + gallopNod;

    // Neck stretches forward-down (+X) at high speed, arches proudly (-X) when rearing or trotting!
    const petNod = this.petType === 'neck' ? Math.sin(this.time * 5.2) * 0.14 * petAmt : 0;
    const neckPitchTotal = b.neckExtend + headNod * 0.65 - rearAmt * 0.26 + this.idleLookPitch * 0.5 + petNod * 0.5;
    const neckYawTotal = this.smoothTurn * 0.34 + this.idleLookYaw * 0.55;

    bn.neck1.rotation.set(neckPitchTotal * 0.42, neckYawTotal * 0.35, -this.smoothTurn * 0.06);
    bn.neck2.rotation.set(neckPitchTotal * 0.36, neckYawTotal * 0.35, 0);
    bn.neck3.rotation.set(neckPitchTotal * 0.22 + rearAmt * 0.22, neckYawTotal * 0.30, 0);

    // Head stays naturally poised toward horizontal even as neck arches or stretches
    const headPitch = -neckPitchTotal * 0.48 + headNod * 0.42 + rearAmt * 0.58 + this.idleLookPitch * 0.5 + petNod * 0.7;
    bn.head.rotation.set(headPitch, this.idleLookYaw * 0.45 + this.smoothTurn * 0.18, 0);

    // Subtle relaxed jaw breath/chew motion
    bn.jaw.rotation.set(Math.max(0, Math.sin(this.time * 1.1) * 0.015 + rearAmt * 0.08), 0, 0);

    // Expressive independent ears!
    // Idle: gently swivel listening; Gallop: angle subtly back for speed; Pet: perk forward happily!
    const earPinBack = THREE.MathUtils.clamp((b.speed - 6.0) / 7.0, 0, 1) * 0.42;
    const earSwivelL = Math.sin(this.time * 0.85) * 0.16 * (1 - moveFactor * 0.6) + (petAmt * 0.22);
    const earSwivelR = Math.cos(this.time * 0.71 + 1.2) * 0.16 * (1 - moveFactor * 0.6) + (petAmt * 0.22);
    bn.earL.rotation.set(-earPinBack + earSwivelL * 0.35 + rearAmt * 0.15, earSwivelL, -earPinBack * 0.35);
    bn.earR.rotation.set(-earPinBack + earSwivelR * 0.35 + rearAmt * 0.15, -earSwivelR, earPinBack * 0.35);

    // ========================================================================
    // 4. DYNAMIC 5-BONE TAIL STREAMING & SWISH PHYSICS
    // ========================================================================
    const tailSwish = Math.sin(this.time * 1.45) * (0.09 + (1 - moveFactor) * 0.06)
      + (this.petType === 'rump' ? Math.sin(this.time * 9.5) * 0.45 * petAmt : 0);
    const tailLift = b.tailCarry + rearAmt * 0.35 + Math.sin(phaseRad * (isAsym ? 1 : 2)) * 0.07 * moveFactor;

    bn.tail1.rotation.set(tailLift * 0.65, tailSwish * 0.5, 0);
    bn.tail2.rotation.set(tailLift * 0.42 + Math.sin(this.time * 4.0 - 0.6) * 0.04 * moveFactor, tailSwish * 0.65, 0);
    bn.tail3.rotation.set(tailLift * 0.28 + Math.sin(this.time * 4.5 - 1.2) * 0.06 * moveFactor, tailSwish * 0.75, 0);
    bn.tail4.rotation.set(tailLift * 0.18 + Math.sin(this.time * 5.0 - 1.8) * 0.08 * moveFactor, tailSwish * 0.80, 0);
    bn.tail5.rotation.set(tailLift * 0.10 + Math.sin(this.time * 5.5 - 2.4) * 0.10 * moveFactor, tailSwish * 0.85, 0);

    // ========================================================================
    // 5. GROUNDING & SUSPENSION HEIGHT (Keep hooves cleanly kissing terrain!)
    // ========================================================================
    // First place root at nominal height + suspension lift + rear lift
    const baseRootY = LANDMARKS.root[1] + verticalBob + b.suspensionLift * Math.max(0, Math.sin(phaseRad * (isAsym ? 1 : 2) + 0.6))
      + rearAmt * 0.38;
    bn.root.position.set(LANDMARKS.root[0], baseRootY, LANDMARKS.root[2] - rearAmt * 0.18);
    bn.root.updateMatrixWorld(true);

    // Measure lowest hoof sole point in horse-local space (root parent space) to prevent sinking into ground!
    const hoofBones = [bn.hindPasternL, bn.frontHoofL, bn.hindPasternR, bn.frontHoofR];
    const localSole = new THREE.Vector3(0, -0.095, 0.032);
    const invParent = bn.root.parent ? bn.root.parent.matrixWorld.clone().invert() : null;
    let minHoofY = Infinity;
    const hoofPositions = [];

    for (let i = 0; i < 4; i++) {
      const p = localSole.clone().applyMatrix4(hoofBones[i].matrixWorld);
      hoofPositions.push(p.clone()); // world pos
      if (invParent) p.applyMatrix4(invParent);
      if (p.y < minHoofY) minHoofY = p.y;
    }

    // Never let any hoof sink below local y = 0.002; in grounded gaits (idle/walk/rear) also pull down cleanly so it never floats!
    let correctionY = 0;
    if (minHoofY < 0.002) {
      correctionY = 0.002 - minHoofY;
    } else if (b.suspensionLift < 0.02 || rearAmt > 0.05) {
      correctionY = -minHoofY * 0.88;
    }
    bn.root.position.y += correctionY;
    bn.root.updateMatrixWorld(true);

    // ========================================================================
    // 6. HOOF-GROUND IMPACT & PUSH-OFF EVENTS (Dust particles + Hoofbeat audio)
    // ========================================================================
    if (onHoofEvent && b.speed > 0.25 && rearAmt < 0.2) {
      const legPhases = [pLH, pLF, pRH, pRF];
      const legDuties = [b.dutyH, b.dutyF, b.dutyH, b.dutyF];
      for (let i = 0; i < 4; i++) {
        const grounded = legPhases[i] < legDuties[i];
        if (grounded && !this.wasGrounded[i]) {
          // Hoof just struck the turf!
          this.hoofWorldPos.copy(localSole).applyMatrix4(hoofBones[i].matrixWorld);
          onHoofEvent('strike', i, this.hoofWorldPos, b.speed);
        } else if (!grounded && this.wasGrounded[i]) {
          // Hoof just pushed off the turf (kicks up dust/clods!)
          this.hoofWorldPos.copy(localSole).applyMatrix4(hoofBones[i].matrixWorld);
          onHoofEvent('lift', i, this.hoofWorldPos, b.speed);
        }
        this.wasGrounded[i] = grounded;
      }
    }

    // ========================================================================
    // 7. NATURAL EYELID BLINKING & HAIR WIND UNIFORMS
    // ========================================================================
    this.blinkTimer -= safeDt;
    if (!this.isBlinking && this.blinkTimer <= 0) {
      this.isBlinking = true;
      this.blinkProgress = 0;
      this.blinkTimer = 2.6 + Math.random() * 3.8;
    }
    let blinkClose = 0;
    if (this.isBlinking) {
      this.blinkProgress += safeDt / 0.18;
      if (this.blinkProgress >= 1.0) {
        this.isBlinking = false;
        blinkClose = 0;
      } else {
        blinkClose = Math.sin(this.blinkProgress * Math.PI);
      }
    }
    // Gentle contented half-blink when petted on neck
    const contentBlink = this.petType === 'neck' ? petAmt * 0.42 : 0;
    const lidAmt = Math.max(blinkClose, contentBlink);
    for (const lid of this.eyelids) {
      lid.upperLid.rotation.x = THREE.MathUtils.lerp(-0.32, 0.34, lidAmt);
      lid.lowerLid.rotation.x = THREE.MathUtils.lerp(0.08, -0.18, lidAmt);
    }

    // Update hair wind & flow shader uniforms
    if (this.hairUniforms) {
      this.hairUniforms.uTime.value = this.time;
      this.hairUniforms.uSpeed.value = this.getCurrentSpeed();
      this.hairUniforms.uWindStrength.value = 0.22 + Math.sin(this.time * 0.6) * 0.08;
    }
  }
}
