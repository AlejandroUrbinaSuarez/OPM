import { GameLoop } from './gameLoop.js';
import { CHARACTERS } from './characters.js';
import { AudioManager } from './audio.js';
import { EffectsManager } from './effects.js';
import { Fighter } from './animation.js';
import { CombatEngine } from './combat.js';
import { Renderer } from './renderer.js';
import { UIManager } from './ui.js';
import { Tournament } from './tournament.js';

const STATES = {
    LOADING: 'LOADING',
    MENU: 'MENU',
    SELECT: 'SELECT',
    FIGHTING: 'FIGHTING',
    RESULT: 'RESULT',
    TOURNAMENT_BRACKET: 'TOURNAMENT_BRACKET',
    TOURNAMENT_FIGHT: 'TOURNAMENT_FIGHT',
    TOURNAMENT_RESULT: 'TOURNAMENT_RESULT',
    TOURNAMENT_CHAMPION: 'TOURNAMENT_CHAMPION'
};

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 1280;
        this.canvas.height = 720;

        this.state = STATES.LOADING;
        this.gameLoop = new GameLoop();
        this.audioManager = new AudioManager();
        this.effectsManager = new EffectsManager();
        this.renderer = new Renderer(this.ctx, this.canvas);
        this.ui = new UIManager(this.ctx, this.canvas);

        this.images = {};
        this.mousePos = { x: 0, y: 0 };
        this.mouseClicked = false;
        this.mouseButton = 0;

        // Combat state
        this.fighter1 = null;
        this.fighter2 = null;
        this.combat = null;
        this.speedLevel = 0; // 0=x1, 1=x2, 2=x4
        this.speeds = [1, 2, 4];

        // Selection memory for rematch
        this.lastP1Index = null;
        this.lastP2Index = null;

        // Tournament state
        this.tournament = null;

        // Game mode ('auto' or 'pvscpu')
        this.gameMode = 'auto';
        this.pendingSkillKey = null;

        // Audio initialized flag
        this.audioInitialized = false;

        // Store actual delta for render methods
        this.lastDelta = 0.016;

        this.setupEvents();
        this.loadAssets();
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

            // Init audio on first interaction
            if (!this.audioInitialized) {
                this.audioManager.init();
                this.audioInitialized = true;
            }
        });
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Keyboard input for P1 skills in pvscpu mode
        window.addEventListener('keydown', (e) => {
            if (this.state === STATES.FIGHTING && this.gameMode === 'pvscpu') {
                if (['1', '2', '3'].includes(e.key)) {
                    this.pendingSkillKey = parseInt(e.key) - 1;
                }
            }
        });
    }

    async loadAssets() {
        let loaded = 0;
        const total = CHARACTERS.length;

        const promises = CHARACTERS.map(c => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => {
                    this.images[c.id] = img;
                    loaded++;
                    resolve();
                };
                img.onerror = () => {
                    console.warn(`Failed to load: ${c.file}`);
                    loaded++;
                    resolve(); // Continue even if image fails
                };
                img.src = `assets/characters/${c.file}`;
            });
        });

        // Start game loop while loading
        this.loadProgress = () => loaded / total;
        this.gameLoop.start(
            (delta) => this.update(delta),
            () => this.render()
        );

        await Promise.all(promises);
        this.state = STATES.MENU;
    }

    consumeClick() {
        if (this.mouseClicked) {
            this.mouseClicked = false;
            return true;
        }
        return false;
    }

    update(delta) {
        this.lastDelta = delta;
        switch (this.state) {
            case STATES.LOADING:
                break;

            case STATES.MENU:
                if (this.consumeClick()) {
                    const clicked = this.ui.getClickedButton(this.mousePos);
                    if (clicked === 'quick') {
                        this.gameMode = 'auto';
                        this.ui.resetSelection();
                        this.state = STATES.SELECT;
                    } else if (clicked === 'pvscpu') {
                        this.gameMode = 'pvscpu';
                        this.ui.resetSelection();
                        this.state = STATES.SELECT;
                    } else if (clicked === 'tournament') {
                        this.tournament = new Tournament(CHARACTERS);
                        this.state = STATES.TOURNAMENT_BRACKET;
                    }
                }
                break;

            case STATES.SELECT: {
                if (this.consumeClick()) {
                    const result = this.ui.updateSelect(this.mousePos, true, this.mouseButton, CHARACTERS);
                    if (result === 'back') {
                        this.state = STATES.MENU;
                    } else if (result && result.p1 !== undefined) {
                        this.lastP1Index = result.p1;
                        this.lastP2Index = result.p2;
                        this.startFight(CHARACTERS[result.p1], CHARACTERS[result.p2], STATES.FIGHTING);
                    }
                }
                break;
            }

            case STATES.FIGHTING:
                this.updateCombat(delta);
                if (this.combat && this.combat.isOver()) {
                    this.state = STATES.RESULT;
                    this.audioManager.playFanfare();
                }
                // Player input for pvscpu mode
                if (this.gameMode === 'pvscpu' && this.combat && !this.combat.finished) {
                    if (this.pendingSkillKey !== null) {
                        const idx = this.pendingSkillKey;
                        // Visual feedback if skill is on cooldown
                        if (idx >= 0 && idx < this.fighter1.char.skills.length && this.fighter1.cooldowns[idx] > 0) {
                            this.renderer.triggerSkillFlash(idx);
                        }
                        this.combat.setPlayerSkill(idx);
                        this.pendingSkillKey = null;
                    }
                }
                if (this.consumeClick()) {
                    // Check skill button clicks in pvscpu mode
                    if (this.gameMode === 'pvscpu' && this.combat && !this.combat.finished) {
                        const skillIdx = this.renderer.getClickedSkillButton(this.mousePos);
                        if (skillIdx >= 0) {
                            // Check if skill is on cooldown for visual feedback
                            if (this.fighter1.cooldowns[skillIdx] > 0) {
                                this.renderer.triggerSkillFlash(skillIdx);
                            }
                            this.combat.setPlayerSkill(skillIdx);
                        }
                        // Speed button disabled in pvscpu mode
                    } else {
                        this.checkSpeedClick();
                    }
                }
                break;

            case STATES.RESULT:
                if (this.consumeClick()) {
                    const clicked = this.ui.getClickedButton(this.mousePos);
                    if (clicked === 'rematch') {
                        this.startFight(CHARACTERS[this.lastP1Index], CHARACTERS[this.lastP2Index], STATES.FIGHTING);
                    } else if (clicked === 'menu') {
                        this.state = STATES.MENU;
                    }
                }
                break;

            case STATES.TOURNAMENT_BRACKET:
                if (this.consumeClick()) {
                    const clicked = this.ui.getClickedButton(this.mousePos);
                    if (clicked === 'next_match') {
                        const match = this.tournament.getCurrentMatch();
                        if (match && match.fighter1 && match.fighter2) {
                            this.startFight(match.fighter1, match.fighter2, STATES.TOURNAMENT_FIGHT);
                        }
                    } else if (clicked === 'back') {
                        this.state = STATES.MENU;
                    }
                }
                break;

            case STATES.TOURNAMENT_FIGHT:
                this.updateCombat(delta);
                if (this.combat && this.combat.isOver()) {
                    this.state = STATES.TOURNAMENT_RESULT;
                    this.audioManager.playFanfare();
                }
                if (this.consumeClick()) {
                    this.checkSpeedClick();
                }
                break;

            case STATES.TOURNAMENT_RESULT:
                if (this.consumeClick()) {
                    const clicked = this.ui.getClickedButton(this.mousePos);
                    if (clicked === 'next_match') {
                        // Record winner
                        const winner = this.combat.getWinner();
                        this.tournament.setMatchWinner(winner.char);

                        if (this.tournament.isComplete()) {
                            this.state = STATES.TOURNAMENT_CHAMPION;
                            this.audioManager.playFanfare();
                        } else {
                            // Check if next match exists
                            const nextMatch = this.tournament.getCurrentMatch();
                            if (nextMatch && nextMatch.fighter1 && nextMatch.fighter2) {
                                this.startFight(nextMatch.fighter1, nextMatch.fighter2, STATES.TOURNAMENT_FIGHT);
                            } else if (this.tournament.isComplete()) {
                                this.state = STATES.TOURNAMENT_CHAMPION;
                                this.audioManager.playFanfare();
                            } else {
                                this.state = STATES.TOURNAMENT_BRACKET;
                            }
                        }
                    }
                }
                break;

            case STATES.TOURNAMENT_CHAMPION:
                if (this.consumeClick()) {
                    const clicked = this.ui.getClickedButton(this.mousePos);
                    if (clicked === 'menu') {
                        this.state = STATES.MENU;
                    }
                }
                break;
        }
    }

    startFight(char1, char2, nextState) {
        this.effectsManager = new EffectsManager();
        const p1X = 300;
        const p2X = 980;
        const floorY = 520;

        this.fighter1 = new Fighter(char1, this.images[char1.id], p1X, floorY, true);
        this.fighter2 = new Fighter(char2, this.images[char2.id], p2X, floorY, false);
        const combatMode = (nextState === STATES.FIGHTING) ? this.gameMode : 'auto';
        this.combat = new CombatEngine(this.fighter1, this.fighter2, this.effectsManager, this.audioManager, this.gameLoop, combatMode);
        this.speedLevel = 0;
        this.gameLoop.setSpeed(1);
        this.state = nextState;
    }

    updateCombat(delta) {
        if (this.combat) {
            this.combat.update(delta);
            this.effectsManager.update(delta);
        }
    }

    checkSpeedClick() {
        if (this.renderer.isSpeedButtonClicked(this.mousePos.x, this.mousePos.y)) {
            this.speedLevel = (this.speedLevel + 1) % 3;
            this.gameLoop.setSpeed(this.speeds[this.speedLevel]);
        }
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        switch (this.state) {
            case STATES.LOADING:
                this.ui.renderLoading(this.loadProgress ? this.loadProgress() : 0);
                break;

            case STATES.MENU:
                this.ui.renderMenu(this.mousePos, this.lastDelta);
                break;

            case STATES.SELECT:
                this.ui.renderSelect(CHARACTERS, this.images, this.mousePos);
                break;

            case STATES.FIGHTING:
            case STATES.TOURNAMENT_FIGHT:
                if (this.combat) {
                    this.renderer.renderCombat(
                        this.fighter1,
                        this.fighter2,
                        this.combat.getLog(),
                        this.effectsManager,
                        this.speeds[this.speedLevel],
                        this.state === STATES.FIGHTING ? this.gameMode : 'auto',
                        this.mousePos
                    );
                }
                break;

            case STATES.RESULT:
                if (this.combat) {
                    this.ui.renderResult(
                        this.combat.getWinner(),
                        this.combat.getLoser(),
                        this.images,
                        false
                    );
                    this.ui.drawResultButtons(this.mousePos);
                }
                break;

            case STATES.TOURNAMENT_BRACKET: {
                this.tournament.renderBracket(this.ctx, this.canvas, this.images, this.mousePos);

                // Draw buttons
                this.ui.clearButtons();
                const match = this.tournament.getCurrentMatch();
                if (match) {
                    this.ui.addButton('next_match', this.canvas.width / 2 - 110, this.canvas.height - 60, 220, 45, 'Siguiente Pelea', '#e63946');
                }
                this.ui.addButton('back', 30, this.canvas.height - 60, 120, 45, 'Volver', '#555');
                this.ui.drawResultButtons(this.mousePos);
                break;
            }

            case STATES.TOURNAMENT_RESULT:
                if (this.combat) {
                    this.ui.renderResult(
                        this.combat.getWinner(),
                        this.combat.getLoser(),
                        this.images,
                        true
                    );
                    this.ui.drawResultButtons(this.mousePos);
                }
                break;

            case STATES.TOURNAMENT_CHAMPION:
                if (this.tournament && this.tournament.champion) {
                    this.ui.renderChampion(this.tournament.champion, this.images);
                    this.ui.drawResultButtons(this.mousePos);
                }
                break;
        }
    }
}

// Start the game
const game = new Game();
