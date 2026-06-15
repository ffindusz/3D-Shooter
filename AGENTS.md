# AGENTS.md

Compact guidance for future OpenCode sessions working on this 3D FPS game.

## Project Structure

**Entry point:** `src/main.js` (Game class coordinates all systems)

**Two-layer architecture:**
- `src/engine/` - Core rendering, controls, audio, texture generation
- `src/game/` - Game logic: Player, Enemy, Pickup, LevelManager

**Single-file HTML:** `index.html` contains all UI screens, HUD markup, and overlays.

## Key Commands

```bash
npm run dev     # Start Vite dev server
npm run build   # Build for production
npm run preview # Preview production build
```

No TypeScript, no linting, no tests configured.

## Important Architecture Notes

**Grid-based level system:**
- Levels defined in `LevelManager.js` as 2D arrays (hardcoded maps)
- Grid cell size: 2.0 units in Three.js space
- Grid codes: 0=empty, 1=brick wall, 2=mossy wall, 8=spawn, 9=key, 10=locked door, 11=door, 12=portal, 13=lava, 14-15=enemies, 16-18=pickups
- All 3 levels are in `levelMaps` array in LevelManager.js:29

**Weapon and combat:**
- Player weapons: 0=Mace (melee), 1=Crossbow, 2=Staff (magic)
- Weapon sprites drawn programmatically via `TextureGenerator.drawWeapon()`
- Projectiles are managed in `Player.projectiles[]` array
- Combat is simple raycasting for melee, projectile meshes for ranged

**State machine:**
- Game states: `title`, `playing`, `paused`, `game-over`, `victory`
- Pause/resume relies on pointer lock API (with fallback to keyboard-only mode)
- All screen transitions happen via `showScreen(id)` in main.js

**Save/load:**
- LocalStorage key: `'gothic-slayer-save-v1'`
- Saves player state (health, armor, ammo, position, level) as JSON
- Quicksave = F5, Quickload = F9

**Texture generation:**
- ALL visuals generated procedurally in `TextureGenerator.js`; nothing loads image files. `src/assets/hero.png` exists but is NOT referenced anywhere in code (dead asset).
- HUD face portrait drawn by `TextureGenerator.updateHUDPlayerFace()` onto `#hud-face-canvas`; updated on damage/health changes from Player.js

## Common Gotchas

- **No build config files**: Vite uses defaults. No `vite.config.js`, `tsconfig.json`, or linter config exists.
- **No TypeScript**: Despite `.js` extensions, this is pure JavaScript (ES modules).
- **Entity management**: Enemies and pickups are cleared/respawned on every level load. Check `clearEntities()` and `loadLevel()` in main.js.
- **Portal detection**: Uses grid position snapping (`Math.round(position / cellSize)`), checked every 150ms in `checkPortal()`.
- **Door interaction**: Doors have states (`closed`, `opening`, `open`, `closing`) and animate via `yOffset` in update loop.
- **Boss health bar**: Shown/hidden via DOM class `hidden` on `#boss-health-container`, updated in Enemy.js for boss type.

## File Ownership

- `src/main.js` - Game loop, state management, UI bindings, save/load
- `src/engine/Renderer.js` - Three.js scene, camera, renderer setup
- `src/engine/Controls.js` - First-person movement, pointer lock, raycasting
- `src/engine/Audio.js` - Web Audio API sounds (all procedural)
- `src/engine/TextureGenerator.js` - Procedural textures and weapon sprites
- `src/game/Player.js` - Health, weapons, shooting, HUD updates
- `src/game/Enemy.js` - AI, pathfinding, damage, loot drops
- `src/game/Pickup.js` - Collectibles (health, ammo, armor, keys)
- `src/game/LevelManager.js` - Level maps, wall/door generation, lava, portals
- `index.html` - All UI screens and HUD structure
- `src/style.css` - All styling (not investigated, but referenced from index.html)

## Workflow Notes

- **Adding levels:** Edit `levelMaps` array in LevelManager.js, update level names in `setLevelName()` in main.js
- **Adding enemies/pickups:** Add spawn codes to level maps, handle in `spawnEnemies()` or `spawnPickups()`
- **Changing weapons:** Modify `Player.weaponsUnlocked[]` / `activeWeaponIndex` / ammo object (`bolts`, `mana`) in Player.js and `TextureGenerator.drawWeapon()` sprite rendering (there is no `Player.weapons[]` array)
- **UI changes:** Edit `index.html` for markup, bind events in `bindUi()` in main.js

No CI, no pre-commit hooks, no monorepo structure. Single-package Vite app.
