# GOTHIC SLAYER: Retro 3D FPS

A retro, browser-based 3D first-person shooter with a gothic/medieval theme,
built with [Three.js](https://threejs.org/). Every texture, sprite, and sound
is generated **procedurally at runtime** — the game loads no image or audio
files.

## Features

- **3 hand-crafted grid levels:** Dungeon, Crypts, and Cathedral
- **3 weapons:** Mace (melee), Crossbow (spread shot), and Fire Staff (magic projectiles)
- **Fully procedural visuals & audio:** textures, weapon sprites, and Web Audio sound effects are all generated in code
- **Pickups:** health, armor, ammo, the gold key, and weapon unlocks
- **Level mechanics:** doors, locked doors, lava hazards, and exit portals
- **Boss encounter** with a dedicated health bar
- **Quicksave / quickload** to browser local storage
- **Doom-style animated HUD face portrait** that reacts to damage and health
- **Pointer-lock mouse look** with an automatic keyboard-only fallback

## Getting Started

Requires [Node.js](https://nodejs.org/).

```bash
npm install      # install dependencies
npm run dev      # start the Vite dev server
npm run build    # build for production (output in dist/)
npm run preview  # preview the production build
```

Then open the URL printed by the dev server and click the screen to lock the
mouse and start playing.

## Controls

| Input              | Action                |
| ------------------ | --------------------- |
| `WASD`             | Move                  |
| `Mouse`            | Look around           |
| `Left Click`       | Attack / shoot        |
| `Space`            | Jump                  |
| `1` `2` `3`        | Select weapon         |
| `E` or click door  | Interact / open doors |
| `F5` / `F9`        | Quicksave / quickload |
| `Esc`              | Pause menu            |

## Gameplay

Fight through each level, collect the **gold key** to open the locked door,
then reach the **exit portal** to advance. Survive all three levels to win.

## Project Structure

```
src/
  main.js               # Game loop, state machine, UI bindings, save/load
  style.css             # All styling
  engine/
    Renderer.js         # Three.js scene, camera, renderer setup
    Controls.js         # First-person movement, pointer lock, raycasting
    Audio.js            # Procedural Web Audio sound effects
    TextureGenerator.js # Procedural textures and weapon sprites
  game/
    Player.js           # Health, weapons, shooting, HUD updates
    Enemy.js            # AI, pathfinding, damage, loot drops
    Pickup.js           # Collectibles (health, ammo, armor, keys)
    LevelManager.js     # Level maps, walls, doors, lava, portals
index.html              # All UI screens and HUD markup
```

## Tech Notes

- Built with **Vite 8** and **Three.js 0.184**, using plain JavaScript ES modules (no TypeScript, no test/lint tooling).
- Saves are stored in browser local storage under the key `gothic-slayer-save-v1`.
- See [`AGENTS.md`](./AGENTS.md) for deeper architecture and contributor notes.
