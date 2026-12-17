import * as THREE from 'three';
import { SKIN_SEGMENTS } from './anatomy.js';

// ============================================================================
// Smooth SDF Primitives (zero allocations for fast voxel evaluation)
// ============================================================================

function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * h * k * (1.0 / 6.0);
}

function smax(a, b, k) {
  return -smin(-a, -b, k);
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function sdSphere(px, py, pz, cx, cy, cz, r) {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

function sdEllipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const x0 = dx / rx, y0 = dy / ry, z0 = dz / rz;
  const k0 = Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const x1 = x0 / rx, y1 = y0 / ry, z1 = z0 / rz;
  const k1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1);
  return (k0 * (k0 - 1.0)) / k1;
}

/** Ellipsoid rotated around X axis by pitch angle (cosP, sinP) */
function sdEllipsoidPitch(px, py, pz, cx, cy, cz, rx, ry, rz, cosP, sinP) {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const ry0 = dy * cosP + dz * sinP;
  const rz0 = -dy * sinP + dz * cosP;
  const x0 = dx / rx, y0 = ry0 / ry, z0 = rz0 / rz;
  const k0 = Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const x1 = x0 / rx, y1 = y0 / ry, z1 = z0 / rz;
  const k1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1);
  return (k0 * (k0 - 1.0)) / k1;
}

function sdTaperedCapsule(px, py, pz, ax, ay, az, ra, bx, by, bz, rb) {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const dotBA = bax * bax + bay * bay + baz * baz;
  let h = (pax * bax + pay * bay + paz * baz) / dotBA;
  if (h < 0.0) h = 0.0;
  else if (h > 1.0) h = 1.0;
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
}

/** Tapered capsule with flattened X width (lateral compression) */
function sdFlatCapsule(px, py, pz, ax, ay, az, ra, bx, by, bz, rb, xScale) {
  const pax = (px - ax) * xScale, pay = py - ay, paz = pz - az;
  const bax = (bx - ax) * xScale, bay = by - ay, baz = bz - az;
  const dotBA = bax * bax + bay * bay + baz * baz;
  let h = (pax * bax + pay * bay + paz * baz) / dotBA;
  if (h < 0.0) h = 0.0;
  else if (h > 1.0) h = 1.0;
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return (Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h)) / Math.max(1.0, xScale);
}

// Precomputed trigonometric constants for rotated anatomical masses
const C_BARREL = Math.cos(-0.04), S_BARREL = Math.sin(-0.04);
const C_WITHERS = Math.cos(0.28), S_WITHERS = Math.sin(0.28);
const C_CROUP = Math.cos(-0.18), S_CROUP = Math.sin(-0.18);
const C_NECK1 = Math.cos(-0.76), S_NECK1 = Math.sin(-0.76);
const C_NECK2 = Math.cos(-0.82), S_NECK2 = Math.sin(-0.82);
const C_HEAD = Math.cos(0.76), S_HEAD = Math.sin(0.76);
const C_NOSE = Math.cos(0.82), S_NOSE = Math.sin(0.82);
const C_CHEEK = Math.cos(0.78), S_CHEEK = Math.sin(0.78);
const C_JOWL = Math.cos(0.32), S_JOWL = Math.sin(0.32);
const C_GASKIN = Math.cos(-0.88), S_GASKIN = Math.sin(-0.88);

/**
 * Full Anatomical Thoroughbred Signed Distance Function (symmetric in X).
 * Returns distance in meters (negative inside horse, 0 on skin, positive outside).
 */
export function horseSDF(x, y, z) {
  const ax = x < 0 ? -x : x;

  // ==========================================================================
  // 1. TORSO: BARREL, WITHERS, CHEST, FLANK, CROUP
  // ==========================================================================
  // Deep heart-girth ribcage (classic athletic Thoroughbred barrel)
  let dTorso = sdEllipsoidPitch(ax, y, z, 0, 1.21, 0.14, 0.270, 0.325, 0.45, C_BARREL, S_BARREL);

  // Mid-abdomen / athletic flank tuck-up (tapers gracefully up & inward ahead of stifle!)
  const dFlank = sdEllipsoid(ax, y, z, 0, 1.26, -0.22, 0.232, 0.255, 0.34);
  dTorso = smin(dTorso, dFlank, 0.14);

  // Smooth dorsal back & loin bridge (gentle saddle hollow between withers and croup)
  const dSpine = sdTaperedCapsule(ax, y, z, 0, 1.415, 0.24, 0.135, 0, 1.435, -0.36, 0.145);
  dTorso = smin(dTorso, dSpine, 0.10);

  // Prominent Thoroughbred withers ridge flowing cleanly into neck crest
  const dWithers = sdEllipsoidPitch(ax, y, z, 0, 1.505, 0.32, 0.102, 0.112, 0.24, C_WITHERS, S_WITHERS);
  dTorso = smin(dTorso, dWithers, 0.11);

  // Sternum / Brisket keel sweeping continuously into deep heart girth
  const dBrisket = sdTaperedCapsule(ax, y, z, 0, 1.02, 0.49, 0.112, 0, 0.96, 0.02, 0.145);
  dTorso = smin(dTorso, dBrisket, 0.15);

  // Sleek muscular bilateral pectorals flowing seamlessly into neck and shoulder
  const dPec = sdEllipsoid(ax, y, z, 0.095, 1.17, 0.495, 0.132, 0.182, 0.195);
  dTorso = smin(dTorso, dPec, 0.135);

  // Subtle pectoral centerline cleft
  const dPecCleft = sdEllipsoid(ax, y, z, 0, 1.11, 0.680, 0.024, 0.105, 0.044);
  dTorso = smax(dTorso, -dPecCleft, 0.026);

  // Powerful rounded bilateral croup / gluteals
  const dCroup = sdEllipsoidPitch(ax, y, z, 0.116, 1.355, -0.49, 0.196, 0.218, 0.34, C_CROUP, S_CROUP);
  dTorso = smin(dTorso, dCroup, 0.13);

  // Lower buttock / hamstring curve (point of buttock at z=-0.81, y=1.22)
  const dButtock = sdTaperedCapsule(ax, y, z, 0.132, 1.30, -0.58, 0.168, 0.145, 1.15, -0.73, 0.118);
  dTorso = smin(dTorso, dButtock, 0.095);

  // Tail dock (base of tail emerging organically from croup)
  const dDock = sdTaperedCapsule(ax, y, z, 0, 1.43, -0.74, 0.058, 0, 1.37, -0.87, 0.036);
  dTorso = smin(dTorso, dDock, 0.05);

  // ==========================================================================
  // 2. NECK (Laterally compressed, deep at base, gracefully arched crest!)
  // ==========================================================================
  let dNeck = 1e6;
  if (z > 0.08 && y > 0.88) {
    // Upper arched crest (laterally refined)
    const dCrest1 = sdFlatCapsule(ax, y, z, 0, 1.49, 0.36, 0.118, 0, 1.73, 0.65, 0.095, 1.30);
    const dCrest2 = sdFlatCapsule(ax, y, z, 0, 1.73, 0.65, 0.095, 0, 1.96, 0.87, 0.068, 1.32);
    const dCrest3 = sdFlatCapsule(ax, y, z, 0, 1.96, 0.87, 0.068, 0, 2.005, 0.955, 0.064, 1.22);

    // Lower windpipe / trachea border
    const dWind1 = sdFlatCapsule(ax, y, z, 0, 1.21, 0.56, 0.128, 0, 1.50, 0.77, 0.092, 1.24);
    const dWind2 = sdFlatCapsule(ax, y, z, 0, 1.50, 0.77, 0.092, 0, 1.78, 0.93, 0.065, 1.24);

    // Mid-neck muscular body filling seamlessly between crest and windpipe
    const dNeckCore1 = sdEllipsoidPitch(ax, y, z, 0, 1.44, 0.57, 0.115, 0.16, 0.29, C_NECK1, S_NECK1);
    const dNeckCore2 = sdEllipsoidPitch(ax, y, z, 0, 1.72, 0.79, 0.086, 0.118, 0.25, C_NECK2, S_NECK2);

    dNeck = smin(dCrest1, dCrest2, 0.07);
    dNeck = smin(dNeck, dCrest3, 0.055);
    dNeck = smin(dNeck, dWind1, 0.08);
    dNeck = smin(dNeck, dWind2, 0.065);
    dNeck = smin(dNeck, dNeckCore1, 0.08);
    dNeck = smin(dNeck, dNeckCore2, 0.07);

    // Very subtle jugular groove along lower side of neck
    const dJugular = sdTaperedCapsule(ax, y, z, 0.125, 1.35, 0.64, 0.022, 0.092, 1.73, 0.88, 0.017);
    dNeck = smax(dNeck, -dJugular, 0.024);

    // Clean throatlatch curve behind jowl
    const dThroat = sdEllipsoid(ax, y, z, 0, 1.745, 0.942, 0.09, 0.022, 0.024);
    dNeck = smax(dNeck, -dThroat, 0.020);
  }

  let d = smin(dTorso, dNeck, 0.11);

  // ==========================================================================
  // 3. HEAD (Solid Sculpted Thoroughbred Skull, Full Cheeks, Jowl, Muzzle!)
  // ==========================================================================
  if (z > 0.70 && y > 1.36) {
    // Cranium & broad forehead
    let dHead = sdEllipsoidPitch(ax, y, z, 0, 1.94, 1.02, 0.094, 0.084, 0.128, C_HEAD, S_HEAD);

    // SOLID FULL CHEEK & MAXILLARY CORE (eliminates any cheek/mouth gap completely!)
    const dFaceSolid = sdFlatCapsule(ax, y, z, 0, 1.865, 1.065, 0.092, 0, 1.605, 1.305, 0.056, 1.32);
    dHead = smin(dHead, dFaceSolid, 0.048);

    // Tapered straight nasal bridge & face plane
    const dBridge = sdFlatCapsule(ax, y, z, 0, 1.925, 1.055, 0.076, 0, 1.640, 1.318, 0.048, 1.18);
    dHead = smin(dHead, dBridge, 0.040);

    // Refined flat-ish dorsal nasal bone ridge
    const dNoseRidge = sdEllipsoidPitch(ax, y, z, 0, 1.795, 1.192, 0.052, 0.044, 0.185, C_NOSE, S_NOSE);
    dHead = smin(dHead, dNoseRidge, 0.036);

    // Smooth lateral cheek wall connecting nasal bridge solidly down to lower jaw
    const dCheekWall = sdEllipsoidPitch(ax, y, z, 0.030, 1.735, 1.155, 0.044, 0.056, 0.165, C_CHEEK, S_CHEEK);
    dHead = smin(dHead, dCheekWall, 0.038);

    // Iconic rounded Jowl / Cheek (masseter muscle at back of mandible!)
    const dJowl = sdEllipsoidPitch(ax, y, z, 0.046, 1.795, 0.992, 0.056, 0.072, 0.078, C_JOWL, S_JOWL);
    dHead = smin(dHead, dJowl, 0.044);

    // Clean lower jawbones tapering gracefully to chin
    const dJawSide = sdTaperedCapsule(ax, y, z, 0.052, 1.775, 1.005, 0.048, 0.024, 1.568, 1.278, 0.028);
    dHead = smin(dHead, dJawSide, 0.036);

    // Subtle facial crest / cheekbone ridge running below eye
    const dCheekBone = sdTaperedCapsule(ax, y, z, 0.068, 1.855, 1.06, 0.028, 0.046, 1.750, 1.18, 0.024);
    dHead = smin(dHead, dCheekBone, 0.028);

    // Supraorbital brow ridge framing eye from above
    const dBrow = sdTaperedCapsule(ax, y, z, 0.074, 1.948, 1.038, 0.024, 0.078, 1.926, 1.084, 0.021);
    dHead = smin(dHead, dBrow, 0.022);

    // Soft velvety upper muzzle & upper lip
    const dMuzzleTop = sdEllipsoid(ax, y, z, 0, 1.602, 1.338, 0.056, 0.046, 0.054);
    dHead = smin(dHead, dMuzzleTop, 0.032);

    // Soft lower lip & rounded chin tucked cleanly beneath upper lip
    const dChin = sdEllipsoid(ax, y, z, 0, 1.552, 1.296, 0.042, 0.033, 0.044);
    dHead = smin(dHead, dChin, 0.026);

    // Raised crescent nostril alar wings
    const dNostrilWing = sdEllipsoid(ax, y, z, 0.044, 1.640, 1.320, 0.022, 0.026, 0.026);
    dHead = smin(dHead, dNostrilWing, 0.018);

    // --- DELICATE NEGATIVE FACIAL SCULPTING ---
    // Orbital eye sockets so our glossy 3D eyeballs sit snugly framed inside
    const dEyeSocket = sdSphere(ax, y, z, 0.088, 1.908, 1.060, 0.025);
    dHead = smax(dHead, -dEyeSocket, 0.012);

    // Recessed dark nostril dimple (clean anatomical pocket on outer alar wall, zero perforation)
    const dNostrilHole = sdSphere(ax, y, z, 0.056, 1.638, 1.344, 0.013);
    dHead = smax(dHead, -dNostrilHole, 0.008);

    // Delicate short mouth-parting crease ONLY at the soft lips (z > 1.275, never cutting into cheeks!)
    const dMouthLine = sdTaperedCapsule(ax, y, z, 0.000, 1.568, 1.362, 0.007, 0.042, 1.594, 1.282, 0.006);
    dHead = smax(dHead, -dMouthLine, 0.008);

    // Gentle chin groove under lower lip
    const dChinGroove = sdEllipsoid(ax, y, z, 0, 1.542, 1.248, 0.034, 0.014, 0.020);
    dHead = smax(dHead, -dChinGroove, 0.012);

    d = smin(d, dHead, 0.046);
  }

  // ==========================================================================
  // 4. FRONT LEGS (Sleek Integrated Shoulder, Powerful Forearm, Clean Tendons)
  // ==========================================================================
  if (z > 0.02 && y < 1.58) {
    // Smoothly integrated sloped Scapula (tucked flush against ribcage—no awkward shoulder ridge!)
    let dFL = sdTaperedCapsule(ax, y, z, 0.128, 1.43, 0.37, 0.095, 0.156, 1.18, 0.60, 0.105);

    // Humerus / Upper Arm (point of shoulder back to muscular elbow)
    const dUpperArm = sdTaperedCapsule(ax, y, z, 0.156, 1.18, 0.60, 0.102, 0.150, 0.94, 0.47, 0.092);
    dFL = smin(dFL, dUpperArm, 0.075);

    // Point of elbow (olecranon)
    const dElbow = sdSphere(ax, y, z, 0.146, 0.945, 0.434, 0.048);
    dFL = smin(dFL, dElbow, 0.036);

    // Athletic Muscular Forearm (Radius) tapering cleanly down to knee
    const dForearm = sdTaperedCapsule(ax, y, z, 0.150, 0.95, 0.478, 0.088, 0.140, 0.56, 0.474, 0.043);
    dFL = smin(dFL, dForearm, 0.050);

    // Bony Carpus (Front Knee) + accessory pisiform behind knee
    const dKnee = sdEllipsoid(ax, y, z, 0.140, 0.540, 0.476, 0.041, 0.048, 0.044);
    const dPisiform = sdSphere(ax, y, z, 0.140, 0.538, 0.442, 0.023);
    dFL = smin(dFL, dKnee, 0.026);
    dFL = smin(dFL, dPisiform, 0.018);

    // Front Cannon Bone + Flexor Tendon -> sculpted oval cross-section
    const dCannonBone = sdTaperedCapsule(ax, y, z, 0.140, 0.52, 0.480, 0.031, 0.135, 0.215, 0.470, 0.028);
    const dCannonTendon = sdTaperedCapsule(ax, y, z, 0.140, 0.51, 0.454, 0.025, 0.135, 0.215, 0.446, 0.023);
    dFL = smin(dFL, dCannonBone, 0.020);
    dFL = smin(dFL, dCannonTendon, 0.020);

    // Distinct Fetlock Joint + Ergot
    const dFetlock = sdEllipsoid(ax, y, z, 0.135, 0.200, 0.460, 0.036, 0.037, 0.041);
    const dErgot = sdSphere(ax, y, z, 0.135, 0.186, 0.435, 0.017);
    dFL = smin(dFL, dFetlock, 0.018);
    dFL = smin(dFL, dErgot, 0.012);

    // Sloped Front Pastern (~50 deg down-forward into hoof coronary band)
    const dPastern = sdTaperedCapsule(ax, y, z, 0.135, 0.198, 0.465, 0.030, 0.135, 0.095, 0.532, 0.038);
    dFL = smin(dFL, dPastern, 0.018);

    // Clean cut inside top of sculpted hoof
    const dHoofCut = 0.088 - y;
    dFL = smax(dFL, dHoofCut, 0.012);

    // Smooth continuous blend at shoulder/chest (no step discontinuities!)
    const blendShoulder = 0.02 + 0.115 * smoothstep(0.86, 1.18, y);
    d = smin(d, dFL, blendShoulder);
  }

  // ==========================================================================
  // 5. HIND LEGS (Powerful Thigh, Solid Gaskin-to-Achilles Web, Crisp Hock!)
  // ==========================================================================
  if (z < -0.02 && y < 1.56) {
    // Massive Muscular Thigh / Femur (Hip down-forward to Stifle)
    let dHL = sdTaperedCapsule(ax, y, z, 0.162, 1.31, -0.56, 0.158, 0.172, 1.02, -0.38, 0.114);

    // Stifle patella prominence tucked smoothly beside flank
    const dStifle = sdEllipsoid(ax, y, z, 0.170, 1.01, -0.36, 0.080, 0.088, 0.086);
    dHL = smin(dHL, dStifle, 0.060);

    // Muscular Gaskin (Tibia: Stifle down-back to Hock)
    const dGaskin = sdTaperedCapsule(ax, y, z, 0.168, 1.02, -0.40, 0.104, 0.148, 0.59, -0.662, 0.044);
    dHL = smin(dHL, dGaskin, 0.060);

    // Sleek laterally-compressed fascia web filling thigh-to-hock cleanly (vertical axis along leg, zero hole, zero bulge!)
    const dGaskinWeb = sdEllipsoidPitch(ax, y, z, 0.155, 0.94, -0.59, 0.052, 0.125, 0.265, C_GASKIN, S_GASKIN);
    dHL = smin(dHL, dGaskinWeb, 0.058);

    // Iconic taut Thoroughbred Hamstring -> Achilles Tendon sweep to point of hock
    const dHamstring = sdTaperedCapsule(ax, y, z, 0.154, 1.18, -0.72, 0.095, 0.148, 0.612, -0.706, 0.027);
    dHL = smin(dHL, dHamstring, 0.050);

    // Crisp Hind Hock Joint (Tarsus) + sharp Point of Hock (calcaneus)
    const dHock = sdEllipsoid(ax, y, z, 0.148, 0.580, -0.665, 0.041, 0.054, 0.048);
    const dPointHock = sdSphere(ax, y, z, 0.148, 0.610, -0.710, 0.027);
    dHL = smin(dHL, dHock, 0.026);
    dHL = smin(dHL, dPointHock, 0.018);

    // Hind Cannon Bone + Tendon (vertical plumb line directly below point of hock!)
    const dHCannonBone = sdTaperedCapsule(ax, y, z, 0.146, 0.56, -0.648, 0.032, 0.145, 0.215, -0.650, 0.028);
    const dHCannonTendon = sdTaperedCapsule(ax, y, z, 0.146, 0.56, -0.676, 0.026, 0.145, 0.215, -0.674, 0.024);
    dHL = smin(dHL, dHCannonBone, 0.020);
    dHL = smin(dHL, dHCannonTendon, 0.020);

    // Hind Fetlock Joint + Ergot
    const dHFetlock = sdEllipsoid(ax, y, z, 0.145, 0.205, -0.660, 0.036, 0.037, 0.041);
    const dHErgot = sdSphere(ax, y, z, 0.145, 0.190, -0.686, 0.017);
    dHL = smin(dHL, dHFetlock, 0.018);
    dHL = smin(dHL, dHErgot, 0.012);

    // Sloped Hind Pastern (~54 deg down-forward into hind hoof coronet)
    const dHPastern = sdTaperedCapsule(ax, y, z, 0.145, 0.202, -0.656, 0.030, 0.145, 0.095, -0.592, 0.038);
    dHL = smin(dHL, dHPastern, 0.018);

    // Clean cut inside top of sculpted hind hoof
    const dHoofCut = 0.088 - y;
    dHL = smax(dHL, dHoofCut, 0.012);

    // Smooth continuous blend into croup/haunch
    const blendHip = 0.02 + 0.12 * smoothstep(0.86, 1.18, y);
    d = smin(d, dHL, blendHip);
  }

  return d;
}

/** Central-difference analytical gradient of the SDF */
function sdfGradient(x, y, z, out) {
  const e = 0.0025;
  const gx = horseSDF(x + e, y, z) - horseSDF(x - e, y, z);
  const gy = horseSDF(x, y + e, z) - horseSDF(x, y - e, z);
  const gz = horseSDF(x, y, z + e) - horseSDF(x, y, z - e);
  const len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1.0;
  out[0] = gx / len;
  out[1] = gy / len;
  out[2] = gz / len;
}

// ============================================================================
// Narrow-Band Naive Surface Nets + Taubin Smoothing + Exact SDF Winding
// ============================================================================

const CUBE_EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CORNER_OFFSETS = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

/**
 * Generates a high-resolution, manifold, smooth, continuously skinned BufferGeometry
 * from the equine SDF using 2-level narrow-band Naive Surface Nets.
 */
export function buildHorseBodyGeometry(boneIndex, voxelSize = 0.0155) {
  const minX = -0.38, maxX = 0.38;
  const minY = 0.05,  maxY = 2.12;
  const minZ = -0.96, maxZ = 1.44;

  const nx = Math.ceil((maxX - minX) / voxelSize) + 2;
  const ny = Math.ceil((maxY - minY) / voxelSize) + 2;
  const nz = Math.ceil((maxZ - minZ) / voxelSize) + 2;
  const strideY = nx;
  const strideZ = nx * ny;
  const totalNodes = nx * ny * nz;

  // 1. Coarse block culling (4x4x4 blocks)
  const B = 4;
  const bnx = Math.ceil(nx / B);
  const bny = Math.ceil(ny / B);
  const bnz = Math.ceil(nz / B);
  const blockRadius = B * voxelSize * 0.87 + voxelSize * 2.5;

  const field = new Float32Array(totalNodes);
  field.fill(10.0);

  const activeBlocks = [];
  for (let bz = 0; bz < bnz; bz++) {
    const cz = minZ + (bz * B + B * 0.5) * voxelSize;
    for (let by = 0; by < bny; by++) {
      const cy = minY + (by * B + B * 0.5) * voxelSize;
      for (let bx = 0; bx < bnx; bx++) {
        const cx = minX + (bx * B + B * 0.5) * voxelSize;
        if (Math.abs(horseSDF(cx, cy, cz)) <= blockRadius) {
          activeBlocks.push(bx, by, bz);
        }
      }
    }
  }

  const evalMask = new Uint8Array(totalNodes);
  for (let i = 0; i < activeBlocks.length; i += 3) {
    const x0 = activeBlocks[i] * B;
    const y0 = activeBlocks[i + 1] * B;
    const z0 = activeBlocks[i + 2] * B;
    const x1 = Math.min(nx - 1, x0 + B);
    const y1 = Math.min(ny - 1, y0 + B);
    const z1 = Math.min(nz - 1, z0 + B);
    for (let z = z0; z <= z1; z++) {
      const zOff = z * strideZ;
      for (let y = y0; y <= y1; y++) {
        const yzOff = zOff + y * strideY;
        for (let x = x0; x <= x1; x++) {
          evalMask[yzOff + x] = 1;
        }
      }
    }
  }

  for (let z = 0; z < nz; z++) {
    const pz = minZ + z * voxelSize;
    const zOff = z * strideZ;
    for (let y = 0; y < ny; y++) {
      const py = minY + y * voxelSize;
      const yzOff = zOff + y * strideY;
      for (let x = 0; x < nx; x++) {
        const idx = yzOff + x;
        if (evalMask[idx]) {
          field[idx] = horseSDF(minX + x * voxelSize, py, pz);
        }
      }
    }
  }

  // 2. Surface Nets Vertex Placement
  const cellToVert = new Int32Array(totalNodes);
  cellToVert.fill(-1);

  const positions = [];
  const cornerVals = new Float32Array(8);

  for (let z = 0; z < nz - 1; z++) {
    const pz = minZ + z * voxelSize;
    const zOff = z * strideZ;
    for (let y = 0; y < ny - 1; y++) {
      const py = minY + y * voxelSize;
      const yzOff = zOff + y * strideY;
      for (let x = 0; x < nx - 1; x++) {
        const idx = yzOff + x;
        if (!evalMask[idx]) continue;

        const v0 = field[idx];
        const v1 = field[idx + 1];
        const v2 = field[idx + strideY];
        const v3 = field[idx + strideY + 1];
        const v4 = field[idx + strideZ];
        const v5 = field[idx + strideZ + 1];
        const v6 = field[idx + strideZ + strideY];
        const v7 = field[idx + strideZ + strideY + 1];

        let mask = 0;
        if (v0 < 0) mask |= 1;
        if (v1 < 0) mask |= 2;
        if (v2 < 0) mask |= 4;
        if (v3 < 0) mask |= 8;
        if (v4 < 0) mask |= 16;
        if (v5 < 0) mask |= 32;
        if (v6 < 0) mask |= 64;
        if (v7 < 0) mask |= 128;

        if (mask === 0 || mask === 255) continue;

        cornerVals[0] = v0; cornerVals[1] = v1; cornerVals[2] = v2; cornerVals[3] = v3;
        cornerVals[4] = v4; cornerVals[5] = v5; cornerVals[6] = v6; cornerVals[7] = v7;

        let cx = 0, cy = 0, cz = 0, crossings = 0;
        for (let e = 0; e < 12; e++) {
          const c0 = CUBE_EDGES[e][0];
          const c1 = CUBE_EDGES[e][1];
          const val0 = cornerVals[c0];
          const val1 = cornerVals[c1];
          if ((val0 < 0) !== (val1 < 0)) {
            const t = val0 / (val0 - val1);
            const o0 = CORNER_OFFSETS[c0];
            const o1 = CORNER_OFFSETS[c1];
            cx += o0[0] + t * (o1[0] - o0[0]);
            cy += o0[1] + t * (o1[1] - o0[1]);
            cz += o0[2] + t * (o1[2] - o0[2]);
            crossings++;
          }
        }

        const invC = 1.0 / crossings;
        const vertId = positions.length / 3;
        cellToVert[idx] = vertId;
        positions.push(
          minX + (x + cx * invC) * voxelSize,
          py + (cy * invC) * voxelSize,
          pz + (cz * invC) * voxelSize
        );
      }
    }
  }

  // 3. Emit Quads (using deterministic right-handed Surface Nets topology!)
  const indices = [];

  function emitOrientedQuad(a, b, c, d, flip) {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // Choose shorter diagonal for cleaner triangulation
    const dx1 = positions[c * 3] - positions[a * 3];
    const dy1 = positions[c * 3 + 1] - positions[a * 3 + 1];
    const dz1 = positions[c * 3 + 2] - positions[a * 3 + 2];
    const dx2 = positions[d * 3] - positions[b * 3];
    const dy2 = positions[d * 3 + 1] - positions[b * 3 + 1];
    const dz2 = positions[d * 3 + 2] - positions[b * 3 + 2];
    const diagAC = dx1 * dx1 + dy1 * dy1 + dz1 * dz1;
    const diagBD = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;

    if (!flip) {
      if (diagAC <= diagBD) indices.push(a, b, c, a, c, d);
      else indices.push(a, b, d, b, c, d);
    } else {
      if (diagAC <= diagBD) indices.push(a, c, b, a, d, c);
      else indices.push(a, d, b, b, d, c);
    }
  }

  for (let z = 1; z < nz - 1; z++) {
    const zOff = z * strideZ;
    for (let y = 1; y < ny - 1; y++) {
      const yzOff = zOff + y * strideY;
      for (let x = 1; x < nx - 1; x++) {
        const idx = yzOff + x;
        if (!evalMask[idx]) continue;
        const in0 = field[idx] < 0;

        // Edge +X: (y-1,z-1)->(y,z-1)->(y,z)->(y-1,z) curls along +X by right-hand rule!
        if (in0 !== (field[idx + 1] < 0)) {
          emitOrientedQuad(
            cellToVert[idx - strideY - strideZ],
            cellToVert[idx - strideZ],
            cellToVert[idx],
            cellToVert[idx - strideY],
            !in0
          );
        }

        // Edge +Y: (x-1,z-1)->(x-1,z)->(x,z)->(x,z-1) curls along +Y!
        if (in0 !== (field[idx + strideY] < 0)) {
          emitOrientedQuad(
            cellToVert[idx - 1 - strideZ],
            cellToVert[idx - 1],
            cellToVert[idx],
            cellToVert[idx - strideZ],
            !in0
          );
        }

        // Edge +Z: (x-1,y-1)->(x,y-1)->(x,y)->(x-1,y) curls along +Z!
        if (in0 !== (field[idx + strideZ] < 0)) {
          emitOrientedQuad(
            cellToVert[idx - 1 - strideY],
            cellToVert[idx - strideY],
            cellToVert[idx],
            cellToVert[idx - 1],
            !in0
          );
        }
      }
    }
  }

  const numVerts = positions.length / 3;
  const posArr = new Float32Array(positions);

  // 4. Taubin Smoothing (3 passes, zero shrinkage) + Newton projection to exact SDF = 0
  const adjSum = new Float32Array(numVerts * 3);
  const adjCnt = new Uint16Array(numVerts);

  function laplacianStep(factor) {
    adjSum.fill(0);
    adjCnt.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const ax = posArr[a * 3], ay = posArr[a * 3 + 1], az = posArr[a * 3 + 2];
      const bx = posArr[b * 3], by = posArr[b * 3 + 1], bz = posArr[b * 3 + 2];
      const cx = posArr[c * 3], cy = posArr[c * 3 + 1], cz = posArr[c * 3 + 2];

      adjSum[a * 3] += bx + cx; adjSum[a * 3 + 1] += by + cy; adjSum[a * 3 + 2] += bz + cz; adjCnt[a] += 2;
      adjSum[b * 3] += ax + cx; adjSum[b * 3 + 1] += ay + cy; adjSum[b * 3 + 2] += az + cz; adjCnt[b] += 2;
      adjSum[c * 3] += ax + bx; adjSum[c * 3 + 1] += ay + by; adjSum[c * 3 + 2] += az + bz; adjCnt[c] += 2;
    }
    for (let i = 0; i < numVerts; i++) {
      const cnt = adjCnt[i];
      if (!cnt) continue;
      const inv = 1.0 / cnt;
      const i3 = i * 3;
      posArr[i3]     += factor * (adjSum[i3]     * inv - posArr[i3]);
      posArr[i3 + 1] += factor * (adjSum[i3 + 1] * inv - posArr[i3 + 1]);
      posArr[i3 + 2] += factor * (adjSum[i3 + 2] * inv - posArr[i3 + 2]);
    }
  }

  for (let pass = 0; pass < 3; pass++) {
    laplacianStep(0.42);
    laplacianStep(-0.44);
  }

  // Project vertices onto exact SDF=0 and compute exact outward analytical gradient normals
  const normals = new Float32Array(numVerts * 3);
  const grad = new Float32Array(3);
  for (let i = 0; i < numVerts; i++) {
    const i3 = i * 3;
    let vx = posArr[i3], vy = posArr[i3 + 1], vz = posArr[i3 + 2];
    const dist = horseSDF(vx, vy, vz);
    sdfGradient(vx, vy, vz, grad);
    const step = Math.max(-voxelSize * 0.55, Math.min(voxelSize * 0.55, dist));
    vx -= step * grad[0];
    vy -= step * grad[1];
    vz -= step * grad[2];
    posArr[i3] = vx;
    posArr[i3 + 1] = vy;
    posArr[i3 + 2] = vz;

    sdfGradient(vx, vy, vz, grad);
    normals[i3] = grad[0];
    normals[i3 + 1] = grad[1];
    normals[i3 + 2] = grad[2];
  }

  // Final per-triangle outward winding guarantee against analytical vertex normals!
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const ax = posArr[a * 3], ay = posArr[a * 3 + 1], az = posArr[a * 3 + 2];
    const e1x = posArr[b * 3] - ax, e1y = posArr[b * 3 + 1] - ay, e1z = posArr[b * 3 + 2] - az;
    const e2x = posArr[c * 3] - ax, e2y = posArr[c * 3 + 1] - ay, e2z = posArr[c * 3 + 2] - az;
    const fnx = e1y * e2z - e1z * e2y;
    const fny = e1z * e2x - e1x * e2z;
    const fnz = e1x * e2y - e1y * e2x;
    const anX = normals[a * 3] + normals[b * 3] + normals[c * 3];
    const anY = normals[a * 3 + 1] + normals[b * 3 + 1] + normals[c * 3 + 1];
    const anZ = normals[a * 3 + 2] + normals[b * 3 + 2] + normals[c * 3 + 2];
    if (fnx * anX + fny * anY + fnz * anZ < 0) {
      indices[i + 1] = c;
      indices[i + 2] = b;
    }
  }

  // 5. SMOOTH CONTINUOUS Anatomical Skinning Weights (ZERO hard cutoffs or tears!)
  const skinIndices = new Uint16Array(numVerts * 4);
  const skinWeights = new Float32Array(numVerts * 4);
  const restPosAttr = new Float32Array(posArr);

  const segs = SKIN_SEGMENTS.map((s) => ({
    idx: boneIndex[s.bone],
    ax: s.a[0], ay: s.a[1], az: s.a[2],
    bx: s.b[0], by: s.b[1], bz: s.b[2],
    radius: s.radius,
    stiffness: s.stiffness,
    group: s.group,
  }));

  const topIdx = new Int32Array(4);
  const topW = new Float32Array(4);

  for (let v = 0; v < numVerts; v++) {
    const v3 = v * 3;
    const vx = posArr[v3], vy = posArr[v3 + 1], vz = posArr[v3 + 2];

    // Smooth continuous anatomical region envelopes (NO abrupt discontinuities!)
    const leftSideW = smoothstep(-0.02, 0.02, vx);
    const rightSideW = 1.0 - leftSideW;
    const torsoVerticalW = smoothstep(0.78, 1.08, vy);      // fades torso out smoothly descending into legs
    const lowerLegVerticalW = smoothstep(1.12, 0.80, vy);   // fades lower legs out smoothly rising into torso
    const frontRegionW = smoothstep(-0.15, 0.18, vz);       // smoothly separates forehand from hindquarters
    const hindRegionW = 1.0 - frontRegionW;
    const neckHeadW = smoothstep(0.32, 0.62, vz) * smoothstep(1.05, 1.35, vy);
    const headOnlyW = smoothstep(0.84, 1.00, vz) * smoothstep(1.48, 1.65, vy);
    const tailW = smoothstep(-0.68, -0.78, vz) * smoothstep(1.26, 1.38, vy) * smoothstep(0.11, 0.04, Math.abs(vx));

    topIdx[0] = topIdx[1] = topIdx[2] = topIdx[3] = 0;
    topW[0] = topW[1] = topW[2] = topW[3] = 0;

    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s];
      const g = seg.group;

      // Multiply by smooth continuous domain mask
      let domainMult = 1.0;
      if (g === 'body') {
        domainMult = torsoVerticalW * (1.0 - headOnlyW * 0.98);
      } else if (g === 'neck') {
        domainMult = neckHeadW * (1.0 - headOnlyW * 0.72);
      } else if (g === 'head') {
        domainMult = smoothstep(0.80, 0.96, vz) * smoothstep(1.42, 1.56, vy);
      } else if (g === 'tail') {
        domainMult = tailW;
      } else if (g === 'FL_upper') {
        domainMult = leftSideW * frontRegionW * smoothstep(0.68, 0.96, vy);
      } else if (g === 'FR_upper') {
        domainMult = rightSideW * frontRegionW * smoothstep(0.68, 0.96, vy);
      } else if (g === 'FL_lower') {
        domainMult = leftSideW * frontRegionW * lowerLegVerticalW;
      } else if (g === 'FR_lower') {
        domainMult = rightSideW * frontRegionW * lowerLegVerticalW;
      } else if (g === 'HL_upper') {
        domainMult = leftSideW * hindRegionW * smoothstep(0.68, 0.98, vy);
      } else if (g === 'HR_upper') {
        domainMult = rightSideW * hindRegionW * smoothstep(0.68, 0.98, vy);
      } else if (g === 'HL_lower') {
        domainMult = leftSideW * hindRegionW * smoothstep(1.20, 0.82, vy);
      } else if (g === 'HR_lower') {
        domainMult = rightSideW * hindRegionW * smoothstep(1.20, 0.82, vy);
      }

      if (domainMult < 1e-4) continue;

      const bax = seg.bx - seg.ax, bay = seg.by - seg.ay, baz = seg.bz - seg.az;
      const pax = vx - seg.ax, pay = vy - seg.ay, paz = vz - seg.az;
      const lenSq = bax * bax + bay * bay + baz * baz || 1e-6;
      let t = (pax * bax + pay * bay + paz * baz) / lenSq;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const dx = pax - bax * t;
      const dy = pay - bay * t;
      const dz = paz - baz * t;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      const normDist = dist / seg.radius;
      let w = Math.exp(-normDist * normDist * 1.95 * seg.stiffness) * domainMult;

      // Keep jaw gently restricted to lower lip/chin only
      if (seg.idx === boneIndex.jaw) {
        const belowMouth = (vy - (1.568 + (1.36 - vz) * 0.45)) < 0.012;
        if (!belowMouth || vz < 1.12) w *= 0.02;
      }

      if (w < 1e-6) continue;

      let minSlot = 0;
      for (let k = 1; k < 4; k++) {
        if (topW[k] < topW[minSlot]) minSlot = k;
      }
      if (w > topW[minSlot]) {
        topW[minSlot] = w;
        topIdx[minSlot] = seg.idx;
      }
    }

    let sum = topW[0] + topW[1] + topW[2] + topW[3];
    if (sum < 1e-6) {
      topIdx[0] = boneIndex.root;
      topW[0] = 1.0;
      sum = 1.0;
    }
    const v4 = v * 4;
    for (let k = 0; k < 4; k++) {
      skinIndices[v4 + k] = topIdx[k];
      skinWeights[v4 + k] = topW[k] / sum;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('aRestPos', new THREE.BufferAttribute(restPosAttr, 3));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();

  return geometry;
}
