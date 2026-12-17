import * as THREE from 'three';

/**
 * Exact 16-hand Thoroughbred anatomical landmark coordinates (meters).
 * Coordinate convention: +X = horse's left, +Y = up, +Z = forward, ground at Y = 0.
 */
export const LANDMARKS = {
  root: [0, 1.28, -0.10],
  spineBack: [0, 1.32, 0.02],
  spineMid: [0, 1.34, 0.25],
  chest: [0, 1.30, 0.48],

  neck1: [0, 1.42, 0.60],
  neck2: [0, 1.66, 0.76],
  neck3: [0, 1.88, 0.89],
  head: [0, 1.98, 0.96],
  jaw: [0, 1.78, 1.00],
  earL: [0.062, 2.045, 0.945],
  earR: [-0.062, 2.045, 0.945],

  pelvis: [0, 1.35, -0.44],
  tail1: [0, 1.42, -0.77],
  tail2: [0, 1.36, -0.90],
  tail3: [0, 1.18, -0.98],
  tail4: [0, 0.96, -1.03],
  tail5: [0, 0.74, -1.05],

  // Front Left (+X)
  shoulderL: [0.155, 1.44, 0.37],
  upperArmL: [0.165, 1.18, 0.62],
  forearmL: [0.150, 0.94, 0.47],
  frontCannonL: [0.140, 0.54, 0.47],
  frontPasternL: [0.135, 0.20, 0.462],
  frontHoofL: [0.135, 0.095, 0.530],

  // Front Right (-X)
  shoulderR: [-0.155, 1.44, 0.37],
  upperArmR: [-0.165, 1.18, 0.62],
  forearmR: [-0.150, 0.94, 0.47],
  frontCannonR: [-0.140, 0.54, 0.47],
  frontPasternR: [-0.135, 0.20, 0.462],
  frontHoofR: [-0.135, 0.095, 0.530],

  // Hind Left (+X)
  hipL: [0.165, 1.31, -0.56],
  stifleL: [0.172, 1.02, -0.37],
  hockL: [0.148, 0.58, -0.668],
  hindCannonL: [0.145, 0.205, -0.660],
  hindPasternL: [0.145, 0.095, -0.592],
  hindHoofL: [0.145, 0.04, -0.582],

  // Hind Right (-X)
  hipR: [-0.165, 1.31, -0.56],
  stifleR: [-0.172, 1.02, -0.37],
  hockR: [-0.148, 0.58, -0.668],
  hindCannonR: [-0.145, 0.205, -0.660],
  hindPasternR: [-0.145, 0.095, -0.592],
  hindHoofR: [-0.145, 0.04, -0.582],
};

/**
 * Bone hierarchy definition: [name, parentName, regionTag, endPointOffset]
 * regionTag is used to enforce clean anatomical limb/torso skinning isolation.
 */
export const BONE_DEFS = [
  ['root', null, 'body'],
  ['spineBack', 'root', 'body'],
  ['spineMid', 'spineBack', 'body'],
  ['chest', 'spineMid', 'body'],

  ['neck1', 'chest', 'neck'],
  ['neck2', 'neck1', 'neck'],
  ['neck3', 'neck2', 'neck'],
  ['head', 'neck3', 'head'],
  ['jaw', 'head', 'jaw'],
  ['earL', 'head', 'earL'],
  ['earR', 'head', 'earR'],

  ['pelvis', 'root', 'body'],
  ['tail1', 'pelvis', 'tail'],
  ['tail2', 'tail1', 'tail'],
  ['tail3', 'tail2', 'tail'],
  ['tail4', 'tail3', 'tail'],
  ['tail5', 'tail4', 'tail'],

  ['shoulderL', 'chest', 'FL_upper'],
  ['upperArmL', 'shoulderL', 'FL_upper'],
  ['forearmL', 'upperArmL', 'FL_lower'],
  ['frontCannonL', 'forearmL', 'FL_lower'],
  ['frontPasternL', 'frontCannonL', 'FL_lower'],
  ['frontHoofL', 'frontPasternL', 'FL_lower'],

  ['shoulderR', 'chest', 'FR_upper'],
  ['upperArmR', 'shoulderR', 'FR_upper'],
  ['forearmR', 'upperArmR', 'FR_lower'],
  ['frontCannonR', 'forearmR', 'FR_lower'],
  ['frontPasternR', 'frontCannonR', 'FR_lower'],
  ['frontHoofR', 'frontPasternR', 'FR_lower'],

  ['hipL', 'pelvis', 'HL_upper'],
  ['stifleL', 'hipL', 'HL_upper'],
  ['hockL', 'stifleL', 'HL_lower'],
  ['hindCannonL', 'hockL', 'HL_lower'],
  ['hindPasternL', 'hindCannonL', 'HL_lower'],
  ['hindHoofL', 'hindPasternL', 'HL_lower'],

  ['hipR', 'pelvis', 'HR_upper'],
  ['stifleR', 'hipR', 'HR_upper'],
  ['hockR', 'stifleR', 'HR_lower'],
  ['hindCannonR', 'hockR', 'HR_lower'],
  ['hindPasternR', 'hindCannonR', 'HR_lower'],
  ['hindHoofR', 'hindPasternR', 'HR_lower'],
];

/**
 * Bone segment capsules in rest pose for computing clean smooth skin weights.
 * Each entry: { bone, a, b, radius, stiffness, group }
 */
export const SKIN_SEGMENTS = [
  // Torso / Spine
  { bone: 'pelvis', a: [0, 1.35, -0.74], b: [0, 1.32, -0.32], radius: 0.34, stiffness: 1.0, group: 'body' },
  { bone: 'root', a: [0, 1.24, -0.34], b: [0, 1.22, 0.04], radius: 0.32, stiffness: 1.0, group: 'body' },
  { bone: 'spineBack', a: [0, 1.24, -0.05], b: [0, 1.26, 0.24], radius: 0.34, stiffness: 1.0, group: 'body' },
  { bone: 'spineMid', a: [0, 1.30, 0.16], b: [0, 1.36, 0.44], radius: 0.33, stiffness: 1.0, group: 'body' },
  { bone: 'chest', a: [0, 1.22, 0.38], b: [0, 1.24, 0.66], radius: 0.30, stiffness: 1.0, group: 'body' },

  // Neck
  { bone: 'neck1', a: [0, 1.34, 0.52], b: [0, 1.62, 0.72], radius: 0.24, stiffness: 1.25, group: 'neck' },
  { bone: 'neck2', a: [0, 1.60, 0.70], b: [0, 1.84, 0.85], radius: 0.20, stiffness: 1.35, group: 'neck' },
  { bone: 'neck3', a: [0, 1.82, 0.84], b: [0, 1.98, 0.94], radius: 0.16, stiffness: 1.45, group: 'neck' },

  // Head & Jaw (head is crisp and rigid from poll to muzzle)
  { bone: 'head', a: [0, 2.00, 0.94], b: [0, 1.60, 1.34], radius: 0.17, stiffness: 2.2, group: 'head' },
  { bone: 'jaw', a: [0, 1.76, 1.00], b: [0, 1.54, 1.29], radius: 0.085, stiffness: 1.7, group: 'head' },

  // Tail dock (only tail1 sits inside the SDF body dock; tail hair uses tail1..tail5)
  { bone: 'tail1', a: [0, 1.43, -0.76], b: [0, 1.37, -0.89], radius: 0.075, stiffness: 2.0, group: 'tail' },

  // Front Left
  { bone: 'shoulderL', a: [0.155, 1.45, 0.37], b: [0.165, 1.19, 0.61], radius: 0.16, stiffness: 1.35, group: 'FL_upper' },
  { bone: 'upperArmL', a: [0.165, 1.18, 0.61], b: [0.150, 0.95, 0.47], radius: 0.135, stiffness: 1.55, group: 'FL_upper' },
  { bone: 'forearmL', a: [0.150, 0.94, 0.47], b: [0.140, 0.55, 0.47], radius: 0.095, stiffness: 2.2, group: 'FL_lower' },
  { bone: 'frontCannonL', a: [0.140, 0.54, 0.47], b: [0.135, 0.21, 0.462], radius: 0.068, stiffness: 2.8, group: 'FL_lower' },
  { bone: 'frontPasternL', a: [0.135, 0.20, 0.462], b: [0.135, 0.10, 0.525], radius: 0.056, stiffness: 3.1, group: 'FL_lower' },
  { bone: 'frontHoofL', a: [0.135, 0.095, 0.530], b: [0.135, 0.02, 0.555], radius: 0.052, stiffness: 3.5, group: 'FL_lower' },

  // Front Right
  { bone: 'shoulderR', a: [-0.155, 1.45, 0.37], b: [-0.165, 1.19, 0.61], radius: 0.16, stiffness: 1.35, group: 'FR_upper' },
  { bone: 'upperArmR', a: [-0.165, 1.18, 0.61], b: [-0.150, 0.95, 0.47], radius: 0.135, stiffness: 1.55, group: 'FR_upper' },
  { bone: 'forearmR', a: [-0.150, 0.94, 0.47], b: [-0.140, 0.55, 0.47], radius: 0.095, stiffness: 2.2, group: 'FR_lower' },
  { bone: 'frontCannonR', a: [-0.140, 0.54, 0.47], b: [-0.135, 0.21, 0.462], radius: 0.068, stiffness: 2.8, group: 'FR_lower' },
  { bone: 'frontPasternR', a: [-0.135, 0.20, 0.462], b: [-0.135, 0.10, 0.525], radius: 0.056, stiffness: 3.1, group: 'FR_lower' },
  { bone: 'frontHoofR', a: [-0.135, 0.095, 0.530], b: [-0.135, 0.02, 0.555], radius: 0.052, stiffness: 3.5, group: 'FR_lower' },

  // Hind Left
  { bone: 'hipL', a: [0.165, 1.32, -0.57], b: [0.172, 1.03, -0.38], radius: 0.20, stiffness: 1.30, group: 'HL_upper' },
  { bone: 'stifleL', a: [0.165, 1.04, -0.44], b: [0.148, 0.59, -0.68], radius: 0.155, stiffness: 1.85, group: 'HL_lower' },
  { bone: 'hockL', a: [0.148, 0.58, -0.668], b: [0.145, 0.21, -0.660], radius: 0.072, stiffness: 2.8, group: 'HL_lower' },
  { bone: 'hindCannonL', a: [0.145, 0.205, -0.660], b: [0.145, 0.10, -0.595], radius: 0.058, stiffness: 3.1, group: 'HL_lower' },
  { bone: 'hindPasternL', a: [0.145, 0.095, -0.592], b: [0.145, 0.02, -0.575], radius: 0.052, stiffness: 3.5, group: 'HL_lower' },

  // Hind Right
  { bone: 'hipR', a: [-0.165, 1.32, -0.57], b: [-0.172, 1.03, -0.38], radius: 0.20, stiffness: 1.30, group: 'HR_upper' },
  { bone: 'stifleR', a: [-0.165, 1.04, -0.44], b: [-0.148, 0.59, -0.68], radius: 0.155, stiffness: 1.85, group: 'HR_lower' },
  { bone: 'hockR', a: [-0.148, 0.58, -0.668], b: [-0.145, 0.21, -0.660], radius: 0.072, stiffness: 2.8, group: 'HR_lower' },
  { bone: 'hindCannonR', a: [-0.145, 0.205, -0.660], b: [-0.145, 0.10, -0.595], radius: 0.058, stiffness: 3.1, group: 'HR_lower' },
  { bone: 'hindPasternR', a: [-0.145, 0.095, -0.592], b: [-0.145, 0.02, -0.575], radius: 0.052, stiffness: 3.5, group: 'HR_lower' },
];

/**
 * Builds the Three.js Bone hierarchy and Skeleton in rest pose.
 */
export function createEquineSkeleton() {
  const bones = [];
  const boneMap = {};
  const boneIndex = {};

  for (let i = 0; i < BONE_DEFS.length; i++) {
    const [name, parentName] = BONE_DEFS[i];
    const bone = new THREE.Bone();
    bone.name = name;
    const worldPos = LANDMARKS[name];

    if (parentName) {
      const parentPos = LANDMARKS[parentName];
      bone.position.set(
        worldPos[0] - parentPos[0],
        worldPos[1] - parentPos[1],
        worldPos[2] - parentPos[2]
      );
      boneMap[parentName].add(bone);
    } else {
      bone.position.set(worldPos[0], worldPos[1], worldPos[2]);
    }

    bones.push(bone);
    boneMap[name] = bone;
    boneIndex[name] = i;
  }

  boneMap.root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  return { bones, boneMap, boneIndex, skeleton, rootBone: boneMap.root };
}
