# Chameleon Bolometer

A 5-level 2D chromatic jungle arcade game built with HTML5 Canvas, CSS3, Vanilla ES6+ JavaScript, and the Web Audio API.

## Overview

Navigate five dark bioluminescent jungle chambers as a chameleon bio-engineer operating a **Pigment-Shift Bolometer**. Tune your scanner to matching thermal spectra, reposition across scanning zones to shoot around solid ruin walls and moving vine barriers, time temporary thermal windows, balance a fragile crystal payload atop a tilting beam, evade camouflage canopy predators, and awaken **The Chameleon Heart**.

## Controls

| Action | Control |
| --- | --- |
| Aim Bolometer | Mouse cursor |
| Activate Scan Beam | Hold **Left Click** or **Space** |
| Switch Pigment Spectrum | Keys **1** (Cyan), **2** (Green), **3** (Amber), **4** (Magenta), **Mouse Wheel**, or HUD spectrum buttons |
| Move Between Scanning Zones (Chambers 3–5) | **Q / E** or **Click** a glowing Scanning Pad (cycles spectrum in Chambers 1–2) |
| Balance Crystal Beam | **A / D** or **← / →** |
| Enter Unlocked Exit Portal | **W**, **↑**, **Enter**, or **Click** the glowing Exit Portal |
| Pause / Resume | **Esc** or **P** |
| Restart Chamber | **R** |
| Toggle Fullscreen | **F** or Fullscreen button |
| Toggle Sound | **M** or Sound button |

## The Five Chambers

1. **Chamber 1 — The Sleeping Canopy (Easy):** 3 steady heat sources (Cyan, Green, Amber), calm crystal beam, minimal predator activity, and guided instructions.
2. **Chamber 2 — Eyes in the Vines (Easy–Medium):** 5 heat sources across all 4 spectra, 4 camouflage stalkers, canopy gusts, and a 2:00 timer.
3. **Chamber 3 — The Thermal Maze (Medium):** 6 heat sources, 3 Scanning Zones (`West Alcove`, `Ruin Bridge`, `East Alcove`), 2 solid ruin pillars blocking beams, a horizontal moving vine barrier, and temporary heat signatures.
4. **Chamber 4 — The Predator's Domain (Hard):** 7 heat sources with steady, temporary, and phasing visibility windows, central obsidian crystal wall, dual vertical moving vine curtains, 5 active predators, and faster danger buildup.
5. **Chamber 5 — The Chameleon Heart (Very Hard):** 6 outer thermal conduits guarded by twin crystal pillars and counter-sweeping vine barriers, unlocking the central **Chameleon Heart** core (`Stage 2`) and culminating in the animated **"THE CHROMATIC JUNGLE IS REVEALED"** victory sequence.

## Running Locally

Serve the directory over HTTP (required for native ES6 modules):

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/` in any modern desktop browser.

## Running Automated Tests

Run the built-in Node.js test suite and syntax check (zero external dependencies):

```bash
npm run check:syntax
npm test
```

## Architecture

- `src/core/`: Canvas viewport (`devicePixelRatio` & fullscreen), `requestAnimationFrame` loop, and keyboard/mouse input.
- `src/entities/`: Pure data models for `player`, `bolometer`, `heatSource`, `predator`, `crystal`, and `balanceBeam`.
- `src/systems/`: `pigmentSystem`, `scanning` (range, obstacle ray-blocking, temporary windows), `balancePhysics`, `predatorAI`, `progression`, and `saveManager`.
- `src/levels/`: Distinct configs (`level1.js`–`level5.js`) and `levelData.js` builder.
- `src/rendering/` & `src/audio/`: 2D Canvas renderer, parallax jungle background, particles, toasts, HUD, menus, and Web Audio synthesizer.
