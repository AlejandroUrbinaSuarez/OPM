# OPM Auto Battle — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a browser-based CPU vs CPU auto-battle game with 12 One Punch Man characters, vanilla HTML5 Canvas + JS.

**Architecture:** Single-page app with Canvas rendering. Game state machine manages screens (menu, select, fight, result, tournament). Combat engine runs in requestAnimationFrame loop. Puppet animation on static PNGs. Synthetic audio via Web Audio API.

**Tech Stack:** HTML5 Canvas, vanilla ES6 JavaScript (ES modules), CSS3, Web Audio API. No dependencies.

**Design doc:** `docs/plans/2026-03-07-opm-auto-battle-design.md`

**Assets:** 12 character PNGs already in `img-personajes/` — filenames: saitama.png, Genos.png, Tatsumaki.png, Boros.png, Garou.png, Bang.png, Fubuki.png, Sonic.png, MetalBat.png, AtomicSamurai.png, King.png, Darkshine.png

---

## Task 1: Project Scaffolding

**Files:**
- Create: `index.html`
- Create: `css/styles.css`
- Create: `js/main.js`
- Create: `js/gameLoop.js`
- Move assets: `img-personajes/` → `assets/characters/`

**Step 1: Create index.html**

```html
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>One Punch Man — Auto Battle</title>
    <link rel="stylesheet" href="css/styles.css">
</head>
<body>
    <canvas id="gameCanvas"></canvas>
    <script type="module" src="js/main.js"></script>
</body>
</html>
```

**Step 2: Create css/styles.css**

Basic reset, fullscreen canvas, dark background:

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
    background: #0a0a0a;
    overflow: hidden;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    font-family: 'Segoe UI', Arial, sans-serif;
}
canvas {
    display: block;
    background: #111;
    cursor: default;
}
```

**Step 3: Create js/gameLoop.js**

Game loop with deltaTime, speed multiplier, and state-based update/render callbacks:

```javascript
export class GameLoop {
    constructor() {
        this.lastTime = 0;
        this.running = false;
        this.speedMultiplier = 1;
        this.updateFn = null;
        this.renderFn = null;
    }

    start(updateFn, renderFn) {
        this.updateFn = updateFn;
        this.renderFn = renderFn;
        this.running = true;
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    stop() {
        this.running = false;
    }

    setSpeed(multiplier) {
        this.speedMultiplier = multiplier;
    }

    loop(currentTime) {
        if (!this.running) return;
        const rawDelta = (currentTime - this.lastTime) / 1000;
        const delta = Math.min(rawDelta, 0.1) * this.speedMultiplier;
        this.lastTime = currentTime;
        this.updateFn(delta);
        this.renderFn();
        requestAnimationFrame((t) => this.loop(t));
    }
}
```

**Step 4: Create js/main.js**

Initialize canvas, game state machine, asset loader. Screens: MENU, SELECT, FIGHTING, RESULT, TOURNAMENT, TOURNAMENT_BRACKET.

```javascript
import { GameLoop } from './gameLoop.js';

// Game states
export const STATES = {
    MENU: 'MENU',
    SELECT: 'SELECT',
    FIGHTING: 'FIGHTING',
    RESULT: 'RESULT',
    TOURNAMENT_BRACKET: 'TOURNAMENT_BRACKET',
    TOURNAMENT_FIGHT: 'TOURNAMENT_FIGHT',
    TOURNAMENT_RESULT: 'TOURNAMENT_RESULT'
};

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = STATES.MENU;
        this.gameLoop = new GameLoop();
        this.images = {};
        this.mousePos = { x: 0, y: 0 };
        this.mouseClicked = false;
        this.mouseButton = 0;
        this.resize();
        this.setupEvents();
    }

    resize() {
        this.canvas.width = 1280;
        this.canvas.height = 720;
    }

    setupEvents() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            this.mousePos.x = (e.clientX - rect.left) * scaleX;
            this.mousePos.y = (e.clientY - rect.top) * scaleY;
        });
        this.canvas.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.mouseClicked = true;
            this.mouseButton = e.button;
        });
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    async loadAssets(characterList) {
        const promises = characterList.map(c => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => { this.images[c.id] = img; resolve(); };
                img.onerror = reject;
                img.src = `assets/characters/${c.file}`;
            });
        });
        await Promise.all(promises);
    }

    setState(newState) {
        this.state = newState;
    }

    update(delta) {
        // Delegated to current screen module
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        // Delegated to current screen module
    }

    consumeClick() {
        if (this.mouseClicked) {
            this.mouseClicked = false;
            return true;
        }
        return false;
    }

    start() {
        this.gameLoop.start(
            (delta) => this.update(delta),
            () => this.render()
        );
    }
}

// Global game instance
window.game = new Game();
```

**Step 5: Move assets directory**

Move `img-personajes/` to `assets/characters/` to match project structure.

```bash
mkdir -p assets/characters
cp img-personajes/* assets/characters/
```

**Step 6: Verify — open index.html in browser**

Expected: black canvas 1280x720 visible, no console errors.

**Step 7: Commit**

```bash
git add index.html css/ js/main.js js/gameLoop.js assets/
git commit -m "feat: project scaffolding with canvas, game loop, and asset loader"
```

---

## Task 2: Character Data

**Files:**
- Create: `js/characters.js`

**Step 1: Create characters.js**

Export array of all 12 characters with stats, skills, passives, particle color, and asset filename. All skill names in Spanish.

Each character object shape:
```javascript
{
    id: 'saitama',
    name: 'Saitama',
    class: 'Heroe S',
    file: 'saitama.png',
    stats: { hp: 100, atk: 90, def: 80, spd: 70 },
    skills: [
        { name: 'Golpe Normal', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
        { name: 'Golpes Consecutivos', cooldown: 5, multiplier: 1.8, type: 'physical', effect: null },
        // 3rd skill can be passive-only or active
    ],
    passive: { name: 'Serious Punch', type: 'instant_ko', chance: 0.08, description: '...' },
    particleColor: { r: 255, g: 200, b: 50 } // yellow/orange for physical
}
```

Include all 12 characters exactly as defined in design doc. Skills:
- Each has `name`, `cooldown` (seconds), `multiplier`, `type` (physical/fire/psychic/energy/slash), `effect` (null, self_damage, barrier, counter, buff, shield, dodge, debuff)
- Effect objects have properties like `{ type: 'self_damage', value: 0.2 }` or `{ type: 'barrier', duration: 4, reduction: 0.5 }`
- Passives are separate from skills, checked during combat

**Step 2: Verify — import in main.js and console.log character count**

Expected: `console.log` shows 12 characters loaded.

**Step 3: Commit**

```bash
git add js/characters.js
git commit -m "feat: add 12 character definitions with stats, skills, and passives"
```

---

## Task 3: Audio System

**Files:**
- Create: `js/audio.js`

**Step 1: Create audio.js**

Implement Web Audio API synthetic sound engine. Export an `AudioManager` class:

```javascript
export class AudioManager {
    constructor() {
        this.ctx = null; // Created on first user interaction
    }
    init() {
        if (!this.ctx) this.ctx = new AudioContext();
    }
    // Sound methods:
    playHit()           // White noise 50ms + low-pass filter
    playStrongHit()     // White noise 100ms + oscillator 80Hz
    playExplosion()     // White noise 300ms + freq sweep high→low
    playSlash()         // Oscillator 2kHz descending sweep 30ms
    playPsychic()       // Oscillator 400Hz vibrato + reverb
    playEnergyCharge()  // Ascending oscillator 200→800Hz, 500ms
    playKO()            // Low impact 60Hz 200ms + silence + noise
    playSeriousPunch()  // Charge + silence 300ms + massive explosion
    playDodge()         // Whoosh: band-pass noise, 40ms
    playFanfare()       // 3 ascending tones C-E-G
}
```

Helper: `createNoise(duration)` returns a buffer of white noise. All sounds use `GainNode` for volume envelope (attack/decay).

AudioContext must be created on user gesture (click) — call `init()` on first button click.

**Step 2: Verify — add temporary button test in main.js, click plays a hit sound**

**Step 3: Commit**

```bash
git add js/audio.js
git commit -m "feat: add synthetic audio system with Web Audio API"
```

---

## Task 4: Effects System

**Files:**
- Create: `js/effects.js`

**Step 1: Create effects.js**

Export an `EffectsManager` class that manages:

**Particles:**
- `spawnParticles(x, y, color, count, speed)` — creates particle objects
- Each particle: `{ x, y, vx, vy, life, maxLife, color, size }`
- `update(delta)` — moves particles, applies gravity, reduces life
- `render(ctx)` — draws circles with opacity based on remaining life

**Screen effects:**
- `screenShake(intensity, duration)` — sets shake state, returns offset each frame
- `flash(color, duration)` — white/red flash overlay
- `slowMotion(duration, factor)` — returns delta multiplier
- `zoom(target, duration, scale)` — zoom toward point

**Damage numbers:**
- `spawnDamageNumber(x, y, value, color)` — floating text
- Each: `{ x, y, vy, text, life, color }`
- Rises and fades over ~1s

All effects self-manage lifetime and auto-remove when expired.

**Step 2: Verify — spawn test particles on canvas click**

**Step 3: Commit**

```bash
git add js/effects.js
git commit -m "feat: add effects system with particles, screen shake, flash, slow-mo"
```

---

## Task 5: Animation System

**Files:**
- Create: `js/animation.js`

**Step 1: Create animation.js**

Export a `Fighter` class that wraps a character's visual state during combat:

```javascript
export class Fighter {
    constructor(characterData, image, x, y, facingRight) {
        this.char = characterData;
        this.image = image;
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.facingRight = facingRight;
        this.state = 'idle'; // idle, attacking, hit, special, ko, dodging
        this.stateTimer = 0;
        this.animTime = 0;
        this.scale = 1.0;
        this.rotation = 0;
        this.opacity = 1.0;
        this.tintRed = 0;
        this.afterimages = [];
        // Combat state
        this.currentHp = characterData.stats.hp;
        this.maxHp = characterData.stats.hp;
        this.cooldowns = characterData.skills.map(() => 0);
        this.buffs = [];
        this.hits = 0;
        this.totalDamage = 0;
        this.passiveTriggered = false; // for one-time passives like Garou
    }
}
```

Animation update method per state:
- **idle**: `y = baseY + sin(animTime * 3) * 3`, scale 1.0
- **attacking**: lerp x toward enemy by 100px over 0.15s, scale 1.1, then return over 0.15s
- **hit**: shake x ±5px rapidly for 0.2s, tintRed = 1 fading to 0, knockback 20px
- **special**: scale lerp to 1.3, glow (drawn as larger translucent copy behind), 0.5s
- **ko**: rotation lerp to 90deg, y drops 50px, opacity fades to 0 over 0.8s
- **dodging**: y jumps -60px rapidly, afterimage spawned at old position, returns in 0.3s

Render method:
- Save context, translate to (x, y), apply rotation, scale (and flip if !facingRight via scaleX=-1)
- Draw red tint overlay if tintRed > 0 (use `globalCompositeOperation = 'source-atop'`)
- Draw afterimages at reduced opacity
- Restore context

Target draw height: 300px, width proportional to image aspect ratio.

**Step 2: Verify — render two fighters on canvas in idle animation**

**Step 3: Commit**

```bash
git add js/animation.js
git commit -m "feat: add puppet animation system for fighter sprites"
```

---

## Task 6: Combat Engine

**Files:**
- Create: `js/combat.js`

**Step 1: Create combat.js**

Export a `CombatEngine` class:

```javascript
export class CombatEngine {
    constructor(fighter1, fighter2, effectsManager, audioManager) { ... }
    update(delta) { ... }    // Main combat tick
    isOver() { ... }         // Returns true when one fighter is KO
    getWinner() { ... }      // Returns winning fighter
    getLog() { ... }         // Returns combat log entries
}
```

**Combat tick logic:**
1. For each fighter, reduce all skill cooldowns by `delta * speedFactor` where `speedFactor = 0.5 + (spd / 100) * 0.5` (SPD 99 ≈ 1.0, SPD 40 ≈ 0.7)
2. Check if any skill cooldown <= 0. AI picks highest-cooldown skill that is ready.
3. When skill fires:
   a. Calculate damage: `(atk * multiplier) - (def * 0.5) + random(-5, +5)`, min 1
   b. Apply passive modifiers (Metal Bat ATK boost, Garou evolution check)
   c. Check instant KO passives (Saitama 8%, King 15%)
   d. Apply defender effects (barrier reduces damage, shield blocks, dodge avoids, counter reflects)
   e. Apply attacker effects (self_damage, buffs)
   f. Trigger animations on both fighters (attacker → attacking/special, defender → hit/dodging)
   g. Spawn particles, damage numbers, play sound
   h. Add combat log entry in Spanish
   i. Reset skill cooldown
4. Update buff/debuff timers, remove expired ones
5. Check for KO (hp <= 0)

**Combat log entries format:**
```javascript
{ text: "Saitama uso Golpe Normal! -32 HP", time: combatTime, type: 'attack' }
{ text: "SERIOUS PUNCH! KO INSTANTANEO!", time: combatTime, type: 'ko' }
{ text: "Sonic uso Imagen Residual! Esquivo el ataque!", time: combatTime, type: 'dodge' }
```

**Step 2: Verify — create two fighters, run combat engine, log output to console**

**Step 3: Commit**

```bash
git add js/combat.js
git commit -m "feat: add combat engine with AI, damage calc, passives, and buffs"
```

---

## Task 7: Renderer & HUD

**Files:**
- Create: `js/renderer.js`

**Step 1: Create renderer.js**

Export a `Renderer` class that draws the combat screen:

```javascript
export class Renderer {
    constructor(ctx, canvas) { ... }
    renderCombat(fighter1, fighter2, combatLog, effectsManager) { ... }
}
```

**Draws in order (back to front):**
1. **Background** — dark gradient or solid #1a1a2e
2. **Floor line** — subtle horizontal line at y=520
3. **Screen shake offset** — apply before drawing if active
4. **Fighters** — call fighter.render(ctx) for both (P1 left ~300px, P2 right ~980px)
5. **Effects** — particles, afterimages (from effectsManager)
6. **HUD — HP bars:**
   - P1 top-left, P2 top-right
   - Bar width 400px, height 25px
   - Background dark, fill green→yellow→red based on HP %
   - Character name above bar, HP text inside bar ("67/100")
7. **HUD — Cooldown indicators:**
   - Below HP bars, 3 small bars per fighter (one per skill)
   - Show skill name abbreviated, fill based on cooldown remaining
   - Glow when skill is ready
8. **HUD — Combat log:**
   - Bottom center, semi-transparent dark box
   - Last 4-5 log entries, newest at bottom
   - Fade older entries
9. **HUD — Speed button:**
   - Bottom-right corner, shows "x1" / "x2" / "x4"
   - Clickable to cycle speed
10. **Damage numbers** — floating from effectsManager
11. **Flash overlay** — full canvas rect if flash active
12. **Zoom** — apply canvas scale transform if zoom active

**Step 2: Verify — render mock combat screen with two idle fighters and HUD**

**Step 3: Commit**

```bash
git add js/renderer.js
git commit -m "feat: add combat renderer with HUD, HP bars, cooldowns, and combat log"
```

---

## Task 8: UI Screens

**Files:**
- Create: `js/ui.js`

**Step 1: Create ui.js**

Export a `UIManager` class with methods for each screen:

**Main Menu:**
- `renderMenu(ctx, canvas, mousePos)` — draws title with yellow glow (shadowBlur + shadowColor), two buttons
- `updateMenu(game)` — checks clicks on buttons, transitions to SELECT or TOURNAMENT_BRACKET
- Title: "ONE PUNCH MAN" large + "AUTO BATTLE" subtitle
- Buttons: "Pelea Rapida", "Torneo" — styled rectangles with hover highlight

**Character Selection:**
- `renderSelect(ctx, canvas, characters, images, selected, mousePos)` — grid of 12 portraits (4x3), stat previews for P1/P2, "Pelear!" and "Aleatorio" buttons
- `updateSelect(game, characters)` — left click assigns P1, right click assigns P2, tracks hover
- Portrait grid: 4 columns x 3 rows, each cell ~120x120 with character thumbnail + name below
- Selected characters highlighted with colored border (P1=blue, P2=red)
- Stats preview panel below grid for each selected character

**Result Screen:**
- `renderResult(ctx, canvas, winner, loser, images)` — winner portrait large center, stats, buttons
- `updateResult(game)` — "Revancha" restarts fight, "Menu" goes to MENU
- Stats shown: HP remaining, hits landed, total damage dealt

**All buttons:** check if `mousePos` is within button rect, highlight on hover, trigger on click.

**Step 2: Verify — navigate Menu → Select → see character grid**

**Step 3: Commit**

```bash
git add js/ui.js
git commit -m "feat: add UI screens for menu, character selection, and results"
```

---

## Task 9: Tournament System

**Files:**
- Create: `js/tournament.js`

**Step 1: Create tournament.js**

Export a `Tournament` class:

```javascript
export class Tournament {
    constructor(characters) {
        this.characters = [...characters];
        this.shuffle();
        this.rounds = [];
        this.currentRound = 0;
        this.currentMatch = 0;
        this.champion = null;
        this.generateBracket();
    }
    shuffle() { /* Fisher-Yates */ }
    generateBracket() { /* Create round-robin elimination structure */ }
    getCurrentMatch() { /* Returns { fighter1, fighter2 } for current match */ }
    advanceWinner(winner) { /* Move winner to next round */ }
    isComplete() { /* Returns true when champion determined */ }
}
```

**Bracket rendering:**
- `renderBracket(ctx, canvas, tournament, images)` — draws elimination tree
- Lines connecting matchups, character portraits/names at each position
- Winners shown advancing, losers grayed out
- Current match highlighted
- "Siguiente Pelea" button to start next match
- "Iniciar Torneo" button at the start

**Bracket structure for 12 characters:**
- Round 1: 4 byes (8 fight, 4 pass), or split as needed
- Semi-finals, then finals
- Adapt dynamically to character count

**Step 2: Verify — generate bracket with 12 characters, render bracket screen**

**Step 3: Commit**

```bash
git add js/tournament.js
git commit -m "feat: add tournament bracket system with elimination logic"
```

---

## Task 10: Full Integration

**Files:**
- Modify: `js/main.js` — wire all modules together

**Step 1: Integrate all modules into main.js**

Import all modules and wire the game state machine:

```javascript
import { GameLoop } from './gameLoop.js';
import { CHARACTERS } from './characters.js';
import { AudioManager } from './audio.js';
import { EffectsManager } from './effects.js';
import { Fighter } from './animation.js';
import { CombatEngine } from './combat.js';
import { Renderer } from './renderer.js';
import { UIManager } from './ui.js';
import { Tournament } from './tournament.js';
```

**State machine in update(delta):**
- `MENU` → UIManager.updateMenu() → transitions to SELECT or TOURNAMENT_BRACKET
- `SELECT` → UIManager.updateSelect() → on "Pelear!" creates fighters + combat engine → FIGHTING
- `FIGHTING` → CombatEngine.update(delta) + animations + effects → when over → RESULT
- `RESULT` → UIManager.updateResult() → "Revancha" → FIGHTING, "Menu" → MENU
- `TOURNAMENT_BRACKET` → Tournament screen → "Siguiente Pelea" → TOURNAMENT_FIGHT
- `TOURNAMENT_FIGHT` → same as FIGHTING but winner advances in tournament → TOURNAMENT_BRACKET or TOURNAMENT_RESULT
- `TOURNAMENT_RESULT` → champion screen with fanfare

**State machine in render():**
- Each state calls appropriate render methods from the modules

**Asset loading:**
- On startup, `loadAssets()` loads all 12 PNGs, shows loading text
- Once loaded, transition to MENU

**Audio init:**
- Call `audioManager.init()` on first click (any screen)

**Step 2: Full playthrough test**

Open `index.html` in browser:
1. Menu renders with title and buttons
2. Click "Pelea Rapida" → character select grid
3. Left-click Saitama (P1), right-click Boros (P2)
4. Click "Pelear!" → combat plays automatically
5. Verify: idle animations, attacks, damage numbers, HP bars decreasing, combat log updating, sounds playing
6. Fight ends → result screen with winner stats
7. Click "Menu" → back to menu
8. Click "Torneo" → bracket with 12 characters
9. Play through tournament → champion screen

**Step 3: Commit**

```bash
git add js/main.js
git commit -m "feat: integrate all modules into game state machine"
```

---

## Task 11: Polish & Balance Testing

**Files:**
- Modify: `js/characters.js` (if balance adjustments needed)
- Modify: various files for visual tweaks

**Step 1: Run 20 quick fights, check balance**

- No character should win >80% of fights against the roster
- Saitama's Serious Punch should trigger occasionally but not dominate
- King should be weak but get surprise wins from Suerte Suprema
- Sonic's speed advantage should be noticeable (attacks more frequently)
- Adjust stat values if needed

**Step 2: Visual polish**

- Ensure animations don't clip or look janky
- Combat log is readable and scrolls properly
- Tournament bracket renders correctly at all stages
- Speed button works at x1, x2, x4

**Step 3: Final commit**

```bash
git add -A
git commit -m "feat: balance tuning and visual polish"
```

---

## Execution Summary

| Task | Module | Depends On |
|------|--------|------------|
| 1 | Scaffolding | — |
| 2 | Characters | — |
| 3 | Audio | — |
| 4 | Effects | — |
| 5 | Animation | — |
| 6 | Combat | 2, 4, 5 |
| 7 | Renderer | 4, 5 |
| 8 | UI Screens | 2 |
| 9 | Tournament | 2 |
| 10 | Integration | ALL |
| 11 | Polish | 10 |

**Parallel groups:**
- Tasks 1-5 can all be done in parallel (independent modules)
- Tasks 6-9 can be parallelized (depend on earlier tasks but not each other)
- Tasks 10-11 are sequential

**Estimated agent flow for swarm orchestrator:**
1. Architect: already done (design doc)
2. Programmer: Tasks 1-10
3. Tester + Reviewer + Security: parallel verification
4. Programmer: Task 11 (fixes from review)
5. Documenter: final docs
