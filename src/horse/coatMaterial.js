import * as THREE from 'three';

export const COAT_PRESETS = {
  bay: {
    name: 'Mahogany Bay',
    swatch: '#6b3019',
    baseColor: new THREE.Color('#6e3018'),
    highlightColor: new THREE.Color('#9e4c24'),
    shadowColor: new THREE.Color('#3c170b'),
    pointColor: new THREE.Color('#14100e'),
    pointStrength: 0.96,
    blazeStrength: 1.0,
    sockStrength: 1.0,
    dappleStrength: 0.0,
    dorsalStripe: 0.0,
    muzzleColor: new THREE.Color('#231d1b'),
    maneColor: new THREE.Color('#120e0d'),
    maneTipColor: new THREE.Color('#271d18'),
    hoofColor: new THREE.Color('#201c1a'),
    sheenColor: new THREE.Color('#c87e4b'),
    roughness: 0.44,
  },
  dappleGrey: {
    name: 'Dapple Grey',
    swatch: '#b8bcc2',
    baseColor: new THREE.Color('#cfd3d8'),
    highlightColor: new THREE.Color('#eaedf0'),
    shadowColor: new THREE.Color('#8e949d'),
    pointColor: new THREE.Color('#4a4e55'),
    pointStrength: 0.62,
    blazeStrength: 0.0,
    sockStrength: 0.0,
    dappleStrength: 1.0,
    dorsalStripe: 0.0,
    muzzleColor: new THREE.Color('#3b3d42'),
    maneColor: new THREE.Color('#aeb2b8'),
    maneTipColor: new THREE.Color('#73777e'),
    hoofColor: new THREE.Color('#2a2a2c'),
    sheenColor: new THREE.Color('#f4f6fa'),
    roughness: 0.46,
  },
  chestnut: {
    name: 'Copper Chestnut',
    swatch: '#9c4820',
    baseColor: new THREE.Color('#96421d'),
    highlightColor: new THREE.Color('#c46830'),
    shadowColor: new THREE.Color('#5c230d'),
    pointColor: new THREE.Color('#733015'),
    pointStrength: 0.35,
    blazeStrength: 1.0,
    sockStrength: 0.85,
    dappleStrength: 0.0,
    dorsalStripe: 0.0,
    muzzleColor: new THREE.Color('#5a3525'),
    maneColor: new THREE.Color('#a45828'),
    maneTipColor: new THREE.Color('#d49054'),
    hoofColor: new THREE.Color('#3d3229'),
    sheenColor: new THREE.Color('#e08b4c'),
    roughness: 0.43,
  },
  black: {
    name: 'Friesian Black',
    swatch: '#1c1d22',
    baseColor: new THREE.Color('#18191e'),
    highlightColor: new THREE.Color('#2d313a'),
    shadowColor: new THREE.Color('#0c0c0f'),
    pointColor: new THREE.Color('#0d0d10'),
    pointStrength: 0.45,
    blazeStrength: 0.35,
    sockStrength: 0.0,
    dappleStrength: 0.0,
    dorsalStripe: 0.0,
    muzzleColor: new THREE.Color('#17181c'),
    maneColor: new THREE.Color('#0d0e12'),
    maneTipColor: new THREE.Color('#20232b'),
    hoofColor: new THREE.Color('#19191b'),
    sheenColor: new THREE.Color('#5c677d'),
    roughness: 0.36,
  },
  palomino: {
    name: 'Golden Palomino',
    swatch: '#c89b52',
    baseColor: new THREE.Color('#c29148'),
    highlightColor: new THREE.Color('#e2b86d'),
    shadowColor: new THREE.Color('#8e632b'),
    pointColor: new THREE.Color('#b68b4d'),
    pointStrength: 0.15,
    blazeStrength: 0.9,
    sockStrength: 0.75,
    dappleStrength: 0.18,
    dorsalStripe: 0.0,
    muzzleColor: new THREE.Color('#4d4039'),
    maneColor: new THREE.Color('#ede4cf'),
    maneTipColor: new THREE.Color('#fbf7ec'),
    hoofColor: new THREE.Color('#473c32'),
    sheenColor: new THREE.Color('#ffe2a8'),
    roughness: 0.42,
  },
  buckskin: {
    name: 'Dun Buckskin',
    swatch: '#b8945e',
    baseColor: new THREE.Color('#b9925a'),
    highlightColor: new THREE.Color('#d8b67d'),
    shadowColor: new THREE.Color('#7f5e34'),
    pointColor: new THREE.Color('#151210'),
    pointStrength: 0.98,
    blazeStrength: 0.0,
    sockStrength: 0.0,
    dappleStrength: 0.1,
    dorsalStripe: 1.0,
    muzzleColor: new THREE.Color('#241f1c'),
    maneColor: new THREE.Color('#141110'),
    maneTipColor: new THREE.Color('#2c2520'),
    hoofColor: new THREE.Color('#1c1a18'),
    sheenColor: new THREE.Color('#ebd0a0'),
    roughness: 0.45,
  },
};

/**
 * Creates a MeshPhysicalMaterial enhanced via onBeforeCompile with rest-pose 3D
 * procedural horse coat fur sheen, black points, facial blaze, white socks,
 * dappled grey patterns, velvety muzzle, and subtle anatomical crease AO.
 */
export function createCoatMaterial(initialKey = 'bay') {
  const preset = COAT_PRESETS[initialKey];

  const uniforms = {
    uBaseColor: { value: preset.baseColor.clone() },
    uHighlightColor: { value: preset.highlightColor.clone() },
    uShadowColor: { value: preset.shadowColor.clone() },
    uPointColor: { value: preset.pointColor.clone() },
    uMuzzleColor: { value: preset.muzzleColor.clone() },
    uPointStrength: { value: preset.pointStrength },
    uBlazeStrength: { value: preset.blazeStrength },
    uSockStrength: { value: preset.sockStrength },
    uDappleStrength: { value: preset.dappleStrength },
    uDorsalStripe: { value: preset.dorsalStripe },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: preset.roughness,
    metalness: 0.0,
    sheen: 0.65,
    sheenRoughness: 0.52,
    sheenColor: preset.sheenColor.clone(),
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aRestPos;
        varying vec3 vRestPos;
        varying vec3 vRestNormal;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vRestNormal = normal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRestPos = aRestPos;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uBaseColor;
        uniform vec3 uHighlightColor;
        uniform vec3 uShadowColor;
        uniform vec3 uPointColor;
        uniform vec3 uMuzzleColor;
        uniform float uPointStrength;
        uniform float uBlazeStrength;
        uniform float uSockStrength;
        uniform float uDappleStrength;
        uniform float uDorsalStripe;
        varying vec3 vRestPos;
        varying vec3 vRestNormal;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
          float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
          return mix(
            mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
            mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
            f.z
          );
        }

        float fbm3(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise3(p);
            p = p * 2.07 + vec3(13.1, 7.4, 5.2);
            a *= 0.5;
          }
          return v;
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 rp = vRestPos;
        vec3 rn = normalize(vRestNormal);
        float ax = abs(rp.x);

        // Directional short-hair fur grain flowing naturally along body
        vec3 furCoord = rp.y < 0.85
          ? vec3(rp.x * 95.0, rp.y * 24.0, rp.z * 95.0)
          : vec3(rp.x * 78.0, rp.y * 78.0, rp.z * 26.0);
        float furGrain = noise3(furCoord) * 0.65 + noise3(furCoord * 2.4) * 0.35;
        float broadVar = fbm3(rp * 3.4);

        // Base horse coat with sunlit dorsal warmth and deeper ventral countershading
        float dorsalMix = smoothstep(-0.35, 0.78, rn.y) * smoothstep(0.82, 1.48, rp.y);
        float bellyDark = smoothstep(1.18, 0.86, rp.y) * smoothstep(0.1, -0.85, rn.y);
        vec3 coat = mix(uBaseColor, uHighlightColor, clamp(dorsalMix * 0.65 + (broadVar - 0.5) * 0.35, 0.0, 1.0));
        coat = mix(coat, uShadowColor, clamp(bellyDark * 0.65, 0.0, 1.0));

        // Subtle muscular gleam modulation
        coat *= (0.91 + furGrain * 0.18);

        // Dapple Grey organic cellular ring dapples across barrel, croup & shoulder
        if (uDappleStrength > 0.01) {
          float dNoise1 = noise3(rp * 11.5 + vec3(0.0, 2.3, 1.1));
          float dNoise2 = noise3(rp * 21.0 + vec3(4.1, 0.7, 3.2));
          float ring = smoothstep(0.32, 0.52, dNoise1) * (1.0 - smoothstep(0.56, 0.74, dNoise1));
          float spot = smoothstep(0.42, 0.68, dNoise2);
          float dappleZone = smoothstep(0.82, 1.25, rp.y) * smoothstep(1.05, 0.65, rp.z);
          float dappleAmt = clamp((ring * 1.15 + spot * 0.25) * dappleZone * uDappleStrength, 0.0, 1.0);
          coat = mix(coat, uShadowColor * 0.74, dappleAmt * 0.68);
          // Lighter inner centers of dapples
          float centerBright = smoothstep(0.58, 0.76, dNoise1) * dappleZone * uDappleStrength;
          coat = mix(coat, uHighlightColor, centerBright * 0.45);
        }

        // Authentic dorsal eel stripe (Buckskin / Dun)
        if (uDorsalStripe > 0.01) {
          float stripe = smoothstep(0.045, 0.012, ax) * smoothstep(0.45, 0.85, rn.y)
            * smoothstep(0.38, 0.22, rp.z) * smoothstep(-0.86, -0.70, rp.z);
          coat = mix(coat, uPointColor, stripe * uDorsalStripe * 0.88);
        }

        // Authentic dark points on lower legs (knees/hocks down to hooves)
        float legEdgeNoise = (fbm3(rp * 14.0) - 0.5) * 0.14;
        float legHeightCutoff = rp.z > 0.0 ? 0.62 : 0.66;
        float lowerLegMask = smoothstep(legHeightCutoff + legEdgeNoise + 0.16, legHeightCutoff + legEdgeNoise - 0.10, rp.y);
        // Subtle darker shading around knee/hock and ear tips
        float earBaseDark = smoothstep(1.98, 2.05, rp.y) * smoothstep(0.03, 0.065, ax) * smoothstep(0.88, 0.96, rp.z);
        float pointMask = clamp(max(lowerLegMask, earBaseDark * 0.7) * uPointStrength, 0.0, 1.0);
        coat = mix(coat, uPointColor, pointMask);

        // Crisp organic white socks on hind legs (plus small coronet accent on front-left)
        if (uSockStrength > 0.01) {
          float sockNoise = (fbm3(rp * 22.0 + vec3(2.1, 0.0, 5.4)) - 0.5) * 0.075;
          float hindSock = smoothstep(0.32 + sockNoise, 0.24 + sockNoise, rp.y) * step(rp.z, -0.2);
          float frontCoronet = smoothstep(0.17 + sockNoise * 0.7, 0.11 + sockNoise * 0.7, rp.y)
            * step(0.1, rp.z) * step(0.0, rp.x);
          float sockMask = clamp(max(hindSock, frontCoronet * 0.85) * uSockStrength, 0.0, 1.0);
          vec3 whiteHair = vec3(0.88, 0.86, 0.82) * (0.93 + furGrain * 0.14);
          coat = mix(coat, whiteHair, sockMask);
        }

        // Velvety dark muzzle & soft lip transition
        float muzzleDist = length((rp - vec3(0.0, 1.59, 1.33)) * vec3(1.1, 1.05, 0.95));
        float muzzleMask = smoothstep(0.145, 0.065, muzzleDist);
        coat = mix(coat, uMuzzleColor * (0.92 + furGrain * 0.14), muzzleMask * 0.88);

        // Subtle warm pinkish-grey skin near lower lip & inner nostril rim
        float lipHint = smoothstep(0.055, 0.022, length(rp - vec3(0.0, 1.565, 1.345)));
        coat = mix(coat, vec3(0.32, 0.23, 0.22), lipHint * 0.35);

        // Darken inside recessed nostril cavities & mouth cleft for deep anatomical contrast
        float nostrilL = length(rp - vec3(0.044, 1.636, 1.334));
        float nostrilR = length(rp - vec3(-0.044, 1.636, 1.334));
        float nostrilDark = smoothstep(0.024, 0.013, min(nostrilL, nostrilR));
        coat = mix(coat, vec3(0.04, 0.025, 0.025), nostrilDark * 0.92);

        // Darken eye socket shadow ring around glossy eyes
        float eyeDist = length(vec3(ax - 0.088, rp.y - 1.908, rp.z - 1.060));
        float eyeRing = smoothstep(0.044, 0.024, eyeDist);
        coat = mix(coat, uPointColor * 0.55 + vec3(0.02), eyeRing * 0.72);

        // Organic White Blaze running down forehead & nasal bridge
        if (uBlazeStrength > 0.01) {
          // Project onto nasal bridge line from forehead (1.97, 1.04) to muzzle (1.64, 1.33)
          vec2 bridgeA = vec2(1.97, 1.04);
          vec2 bridgeB = vec2(1.65, 1.32);
          vec2 ba = bridgeB - bridgeA;
          vec2 pa = vec2(rp.y, rp.z) - bridgeA;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          float distToBridge = length(pa - ba * h);
          // Star widens on forehead (h ~ 0.08), tapers on bridge, flares gently into snip near nose
          float blazeW = mix(0.028, 0.014, smoothstep(0.05, 0.55, h))
            + 0.016 * exp(-pow((h - 0.08) * 6.0, 2.0))
            + 0.010 * exp(-pow((h - 0.92) * 7.0, 2.0));
          float bNoise = (fbm3(rp * 32.0) - 0.5) * 0.012;
          float onFaceFront = smoothstep(0.35, 0.75, rn.z * 0.65 + rn.y * 0.75);
          float blazeMask = smoothstep(blazeW + bNoise + 0.008, blazeW + bNoise - 0.004, ax)
            * smoothstep(0.06, 0.02, distToBridge)
            * smoothstep(0.0, 0.04, h) * smoothstep(1.02, 0.94, h)
            * onFaceFront * uBlazeStrength;
          vec3 blazeWhite = vec3(0.91, 0.89, 0.86) * (0.94 + furGrain * 0.12);
          coat = mix(coat, blazeWhite, clamp(blazeMask, 0.0, 1.0));
        }

        // Subtle anatomical cavity ambient occlusion (inner legs, under jaw, groin)
        float innerLegAO = (1.0 - smoothstep(0.04, 0.14, ax)) * smoothstep(1.05, 0.72, rp.y) * smoothstep(0.2, -0.5, rn.y);
        float underJawAO = smoothstep(1.86, 1.66, rp.y) * smoothstep(0.94, 1.15, rp.z) * smoothstep(-0.1, -0.8, rn.y);
        float ao = 1.0 - clamp(innerLegAO * 0.34 + underJawAO * 0.25, 0.0, 0.45);
        coat *= ao;

        diffuseColor.rgb *= coat;
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Velvety matte muzzle, sleek groomed coat, slightly glossier nostrils
        float mDistR = length((vRestPos - vec3(0.0, 1.59, 1.33)) * vec3(1.1, 1.05, 0.95));
        float mMaskR = smoothstep(0.14, 0.055, mDistR);
        float hairRoughNoise = (noise3(vRestPos * 60.0) - 0.5) * 0.10;
        roughnessFactor = clamp(roughnessFactor + hairRoughNoise + mMaskR * 0.32, 0.26, 0.88);
        `
      );
  };

  material.userData.uniforms = uniforms;
  material.userData.applyPreset = (key) => {
    const p = COAT_PRESETS[key];
    if (!p) return;
    uniforms.uBaseColor.value.copy(p.baseColor);
    uniforms.uHighlightColor.value.copy(p.highlightColor);
    uniforms.uShadowColor.value.copy(p.shadowColor);
    uniforms.uPointColor.value.copy(p.pointColor);
    uniforms.uMuzzleColor.value.copy(p.muzzleColor);
    uniforms.uPointStrength.value = p.pointStrength;
    uniforms.uBlazeStrength.value = p.blazeStrength;
    uniforms.uSockStrength.value = p.sockStrength;
    uniforms.uDappleStrength.value = p.dappleStrength;
    uniforms.uDorsalStripe.value = p.dorsalStripe;
    material.sheenColor.copy(p.sheenColor);
    material.roughness = p.roughness;
  };

  return material;
}
