# ThoroughBench — Gemini 4 Neon

An interactive, realistic 3D Thoroughbred horse built from scratch in **Three.js** as a **ThoroughBench** capability test.

## Benchmark & Model Details

- **Benchmark:** ThoroughBench
- **Prompt:** `Create a realistic, interactive 3D horse using Three.js.` *(single user prompt, no manual edits)*
- **Model:** **Gemini 4 Neon** — Google Antigravity's flagship Gemini reasoning model, configured at the **Extra High** thinking level
- **Platform / Harness:** Google Antigravity (agentic coding environment)
- **Run Type:** Agentic build with automated self-verification
  - Built 100% procedurally from scratch with Three.js and Vite (no external `.glb`/`.gltf` models, textures, or audio files).
  - Verified Three.js `MeshPhysicalMaterial` shader hooks and ran a multi-angle/multi-gait Node.js software-rasterized visual audit (Hero, Profile, Head close-up, Front, Gallop, and Rear + Tack) to inspect and refine the SDF anatomy and skeletal skinning.

## Technical Highlights

- **Geometry & Rigging:** ~76k-triangle anatomical Thoroughbred body generated via narrow-band Naive Surface Nets from a smooth-blended SDF, Taubin-smoothed with analytical gradient normals, and bound with continuous 4-bone skinning to a 39-bone equine skeleton (`THREE.SkinnedMesh`).
- **Materials & Details:** Custom GLSL coat shader in rest-pose space (fur grain, grazing sheen, black points, blaze, socks, 6 selectable coats), sculpted hooves with horseshoes, horizontal-pupil eyes with blinking eyelids, hollow tulip ears, wind-animated skinned mane/forelock/tail, and toggleable English tack.
- **Animation & Environment:** Biomechanical Idle, Walk, Trot, Canter, Gallop, and Rear salute animations, WASD steering with terrain slope alignment and turn banking, raycast petting interaction, synthesized Web Audio hoofbeats, procedural `Sky` + PMREM lighting (Golden Hour / Midday / Dawn), 18,000 instanced wind-swaying grass blades, paddock fence, and hoof-dust particles.

## Controls

- **Orbit / Zoom:** Left-click drag to orbit, scroll to zoom
- **Ride:** `WASD` or Arrow keys to steer and shift gaits
- **Rear Salute:** `Space` or double-click the horse
- **Pet:** Click the horse's neck or rump
- **Gaits:** `1`–`5` or bottom dock buttons (`Idle`, `Walk`, `Trot`, `Canter`, `Gallop`)
- **Customization:** Top-right panel for coat presets, lighting mood, English tack, and Web Audio hoofbeats

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser.
