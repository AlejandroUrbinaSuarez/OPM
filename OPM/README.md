# One Punch Man — Auto Battle

A browser-based fighting game featuring 12 One Punch Man characters. Play manually against the CPU or watch epic auto-battles unfold with cinematic effects, synthetic audio, and unique fighter abilities.

## Quick Start

1. Serve the project with any local HTTP server (required for ES modules):
   ```bash
   # Option A: Python
   python -m http.server 8000

   # Option B: Node
   npx serve .

   # Option C: VS Code Live Server extension
   ```
2. Open `http://localhost:8000` in your browser
3. Choose **Pelea Rapida** (auto 1v1), **Jugador vs CPU** (manual control), or **Torneo** (elimination bracket)

> Opening `index.html` directly via `file://` will not work due to CORS restrictions on ES modules.

## Game Modes

**Pelea Rapida** — Select two characters. Left-click assigns Player 1, right-click assigns Player 2. Hit "Pelear!" and watch the CPU battle it out. Speed control (x1 / x2 / x4) available via the bottom-right button.

**Jugador vs CPU** — Control Player 1 manually against a CPU opponent. Use keyboard keys `1`, `2`, `3` or click the skill buttons at the bottom of the screen to attack. Skills have cooldowns — a red flash indicates the skill isn't ready yet. Speed control is disabled for fair gameplay.

**Torneo** — All 12 characters enter a random elimination bracket. Fights play automatically until a champion is crowned.

## Roster (12 Characters)

| Character | Class | HP | ATK | DEF | SPD | Special |
|-----------|-------|-----|-----|-----|-----|---------|
| Saitama | Heroe S | 100 | 90 | 80 | 70 | Serious Punch (8% instant KO) |
| Genos | Heroe S | 85 | 85 | 60 | 80 | Autodestruccion (high damage, hurts self) |
| Tatsumaki | Heroe S | 70 | 95 | 50 | 85 | Barrera (50% damage reduction) |
| Boros | Villano | 95 | 90 | 70 | 85 | Canon Estrella Colapsante (3.5x damage) |
| Garou | Villano | 90 | 88 | 75 | 90 | Evolucionar (+20% all stats at 50% HP) |
| Bang | Heroe S | 80 | 82 | 85 | 75 | Deflectar (counter-attack) |
| Fubuki | Heroe B | 65 | 70 | 55 | 70 | Escudo Psiquico (blocks next hit) |
| Sonic | Neutral | 60 | 75 | 45 | 99 | Imagen Residual (dodge next attack) |
| Metal Bat | Heroe S | 85 | 80 | 65 | 70 | Espiritu de Lucha (+50% ATK at low HP) |
| Atomic Samurai | Heroe S | 75 | 92 | 55 | 80 | Corte Atomico Enfocado (3.0x damage) |
| King | Heroe S | 50 | 30 | 30 | 40 | Suerte Suprema (15% instant KO) |
| Darkshine | Heroe S | 95 | 78 | 95 | 55 | Musculo Superaleacion (+50% DEF) |

## Tech Stack

- HTML5 Canvas (1280x720)
- Vanilla ES6 JavaScript modules
- Web Audio API (synthetic sound effects, no audio files)
- CSS3
- Zero external dependencies

## Project Structure

```
OPM/
├── index.html              Entry point
├── css/styles.css          Dark theme styling
├── js/
│   ├── main.js             Game state machine, integration
│   ├── gameLoop.js          requestAnimationFrame loop
│   ├── characters.js        12 character definitions
│   ├── combat.js            Combat engine, AI, damage calc
│   ├── renderer.js          Canvas rendering, HUD
│   ├── animation.js         Puppet animation on PNGs
│   ├── effects.js           Particles, screen shake, flash
│   ├── audio.js             Synthetic SFX via Web Audio API
│   ├── ui.js                Menu, selection, result screens
│   └── tournament.js        Elimination bracket logic
├── assets/characters/       12 character PNGs
├── tests/test.html          Browser-based test suite
└── docs/plans/              Design and implementation docs
```

## Character Images

Character PNGs were generated with AI image tools. To replace them, add side-view PNG sprites (transparent background, facing right) to `assets/characters/` with the exact filenames referenced in `js/characters.js`.
