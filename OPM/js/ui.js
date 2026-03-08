export class UIManager {
    constructor(ctx, canvas) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.W = canvas.width;
        this.H = canvas.height;
        this.buttons = [];
        this.titleGlow = 0;
        this.titleGlowDir = 1;

        // Selection state
        this.selectedP1 = null;
        this.selectedP2 = null;
        this.hoveredChar = -1;
    }

    // --- BUTTON HELPERS ---

    clearButtons() {
        this.buttons = [];
    }

    addButton(id, x, y, w, h, label, color = '#e63946') {
        this.buttons.push({ id, x, y, w, h, label, color });
    }

    drawButton(btn, mousePos, highlight = false) {
        const ctx = this.ctx;
        const hover = this.isInside(mousePos, btn);

        ctx.fillStyle = hover ? this.lightenColor(btn.color, 30) : btn.color;
        if (highlight) {
            ctx.shadowColor = btn.color;
            ctx.shadowBlur = 15;
        }

        // Rounded rect
        this.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Border
        ctx.strokeStyle = hover ? '#fff' : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = hover ? 2 : 1;
        this.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
        ctx.stroke();

        // Text
        ctx.font = `bold ${btn.h > 40 ? 20 : 16}px "Segoe UI", Arial, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
    }

    roundRect(x, y, w, h, r) {
        const ctx = this.ctx;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    isInside(pos, rect) {
        return pos.x >= rect.x && pos.x <= rect.x + rect.w &&
               pos.y >= rect.y && pos.y <= rect.y + rect.h;
    }

    lightenColor(hex, amount) {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = Math.min(255, (num >> 16) + amount);
        const g = Math.min(255, ((num >> 8) & 0xff) + amount);
        const b = Math.min(255, (num & 0xff) + amount);
        return `rgb(${r}, ${g}, ${b})`;
    }

    getClickedButton(mousePos) {
        for (const btn of this.buttons) {
            if (this.isInside(mousePos, btn)) {
                return btn.id;
            }
        }
        return null;
    }

    // --- MAIN MENU ---

    renderMenu(mousePos, delta) {
        const ctx = this.ctx;

        // Background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.H);
        gradient.addColorStop(0, '#0a0a15');
        gradient.addColorStop(0.5, '#1a1a2e');
        gradient.addColorStop(1, '#0a0a15');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.W, this.H);

        // Decorative lines
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 20; i++) {
            const ly = 100 + i * 30;
            ctx.beginPath();
            ctx.moveTo(0, ly);
            ctx.lineTo(this.W, ly);
            ctx.stroke();
        }

        // Title glow animation
        this.titleGlow += delta * this.titleGlowDir * 2;
        if (this.titleGlow > 1) { this.titleGlow = 1; this.titleGlowDir = -1; }
        if (this.titleGlow < 0.3) { this.titleGlow = 0.3; this.titleGlowDir = 1; }

        // Title
        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 15 + this.titleGlow * 20;
        ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('ONE PUNCH MAN', this.W / 2, 230);
        ctx.restore();

        ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#e63946';
        ctx.textAlign = 'center';
        ctx.fillText('AUTO BATTLE', this.W / 2, 280);

        // Subtitle
        ctx.font = '16px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#666';
        ctx.fillText('Jugador vs CPU | CPU vs CPU - 12 Luchadores', this.W / 2, 320);
        ctx.textAlign = 'left';

        // Buttons
        this.clearButtons();
        const btnW = 260;
        const btnH = 55;
        const bx = (this.W - btnW) / 2;

        this.addButton('quick', bx, 380, btnW, btnH, 'Pelea Rapida', '#e63946');
        this.addButton('pvscpu', bx, 460, btnW, btnH, 'Jugador vs CPU', '#2a9d8f');
        this.addButton('tournament', bx, 540, btnW, btnH, 'Torneo', '#457b9d');

        for (const btn of this.buttons) {
            this.drawButton(btn, mousePos, true);
        }
    }

    // --- CHARACTER SELECTION ---

    renderSelect(characters, images, mousePos) {
        const ctx = this.ctx;

        // Background
        ctx.fillStyle = '#0d0d1a';
        ctx.fillRect(0, 0, this.W, this.H);

        // Title
        ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('SELECCIONAR LUCHADORES', this.W / 2, 40);
        ctx.font = '14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText('Click izquierdo = P1 (Azul)  |  Click derecho = P2 (Rojo)', this.W / 2, 62);
        ctx.textAlign = 'left';

        // Character grid: 6 columns x 2 rows
        const cols = 6;
        const rows = 2;
        const cellW = 140;
        const cellH = 170;
        const gapX = 15;
        const gapY = 15;
        const gridW = cols * cellW + (cols - 1) * gapX;
        const startX = (this.W - gridW) / 2;
        const startY = 85;

        this.hoveredChar = -1;

        for (let i = 0; i < characters.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = startX + col * (cellW + gapX);
            const cy = startY + row * (cellH + gapY);
            const char = characters[i];
            const img = images[char.id];

            // Check hover
            const hovered = mousePos.x >= cx && mousePos.x <= cx + cellW &&
                           mousePos.y >= cy && mousePos.y <= cy + cellH;
            if (hovered) this.hoveredChar = i;

            // Cell background
            ctx.fillStyle = hovered ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
            ctx.fillRect(cx, cy, cellW, cellH);

            // Selection border
            if (this.selectedP1 === i) {
                ctx.strokeStyle = '#4a9eff';
                ctx.lineWidth = 3;
                ctx.strokeRect(cx - 1, cy - 1, cellW + 2, cellH + 2);
                ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
                ctx.fillStyle = '#4a9eff';
                ctx.textAlign = 'center';
                ctx.fillText('P1', cx + cellW / 2, cy + cellH + 14);
            } else if (this.selectedP2 === i) {
                ctx.strokeStyle = '#e63946';
                ctx.lineWidth = 3;
                ctx.strokeRect(cx - 1, cy - 1, cellW + 2, cellH + 2);
                ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
                ctx.fillStyle = '#e63946';
                ctx.textAlign = 'center';
                ctx.fillText('P2', cx + cellW / 2, cy + cellH + 14);
            } else if (hovered) {
                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.lineWidth = 1;
                ctx.strokeRect(cx, cy, cellW, cellH);
            }

            // Character image
            if (img) {
                const aspect = img.naturalWidth / img.naturalHeight;
                const drawH = cellH - 35;
                const drawW = drawH * aspect;
                const ix = cx + (cellW - drawW) / 2;
                const iy = cy + 5;
                ctx.drawImage(img, ix, iy, drawW, drawH);
            }

            // Name
            ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#ddd';
            ctx.textAlign = 'center';
            ctx.fillText(char.name, cx + cellW / 2, cy + cellH - 8);
            ctx.textAlign = 'left';
        }

        // Stats preview panels
        const panelY = startY + rows * (cellH + gapY) + 25;
        if (this.selectedP1 !== null) {
            this.drawStatsPanel(characters[this.selectedP1], 80, panelY, '#4a9eff', 'P1');
        }
        if (this.selectedP2 !== null) {
            this.drawStatsPanel(characters[this.selectedP2], this.W - 380, panelY, '#e63946', 'P2');
        }

        // Buttons
        this.clearButtons();
        const bottomY = this.H - 70;

        this.addButton('random', this.W / 2 - 250, bottomY, 180, 45, 'Aleatorio', '#457b9d');
        this.addButton('fight', this.W / 2 + 70, bottomY, 180, 45, 'Pelear!', '#e63946');
        this.addButton('back', 30, bottomY, 120, 45, 'Volver', '#555');

        for (const btn of this.buttons) {
            const canFight = btn.id !== 'fight' || (this.selectedP1 !== null && this.selectedP2 !== null);
            if (btn.id === 'fight' && !canFight) {
                ctx.globalAlpha = 0.4;
            }
            this.drawButton(btn, mousePos);
            ctx.globalAlpha = 1;
        }
    }

    drawStatsPanel(char, x, y, color, label) {
        const ctx = this.ctx;
        const w = 300;
        const h = 130;

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        // Header
        ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(`${label} - ${char.name}`, x + 10, y + 22);

        ctx.font = '12px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(char.class, x + 10, y + 38);

        // Stat bars
        const stats = [
            { label: 'HP', value: char.stats.hp, max: 100, color: '#4caf50' },
            { label: 'ATK', value: char.stats.atk, max: 100, color: '#f44336' },
            { label: 'DEF', value: char.stats.def, max: 100, color: '#2196f3' },
            { label: 'SPD', value: char.stats.spd, max: 100, color: '#ff9800' }
        ];

        for (let i = 0; i < stats.length; i++) {
            const s = stats[i];
            const sy = y + 50 + i * 20;
            ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#aaa';
            ctx.fillText(s.label, x + 10, sy + 10);

            // Bar background
            const barX = x + 50;
            const barW = 180;
            const barH = 10;
            ctx.fillStyle = '#222';
            ctx.fillRect(barX, sy + 2, barW, barH);

            // Bar fill
            ctx.fillStyle = s.color;
            ctx.fillRect(barX, sy + 2, barW * (s.value / s.max), barH);

            // Value
            ctx.font = '11px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#ddd';
            ctx.fillText(s.value, barX + barW + 8, sy + 11);
        }
    }

    updateSelect(mousePos, mouseClicked, mouseButton, characters) {
        if (!mouseClicked) return null;

        // Check character clicks
        if (this.hoveredChar >= 0 && this.hoveredChar < characters.length) {
            if (mouseButton === 0) {
                // Left click = P1
                if (this.selectedP2 === this.hoveredChar) this.selectedP2 = null;
                this.selectedP1 = this.hoveredChar;
            } else if (mouseButton === 2) {
                // Right click = P2
                if (this.selectedP1 === this.hoveredChar) this.selectedP1 = null;
                this.selectedP2 = this.hoveredChar;
            }
            return null;
        }

        // Check buttons
        const clicked = this.getClickedButton(mousePos);
        if (clicked === 'random') {
            const idx1 = Math.floor(Math.random() * characters.length);
            let idx2 = Math.floor(Math.random() * characters.length);
            while (idx2 === idx1) idx2 = Math.floor(Math.random() * characters.length);
            this.selectedP1 = idx1;
            this.selectedP2 = idx2;
            return null;
        }
        if (clicked === 'fight' && this.selectedP1 !== null && this.selectedP2 !== null) {
            return { p1: this.selectedP1, p2: this.selectedP2 };
        }
        if (clicked === 'back') {
            return 'back';
        }

        return null;
    }

    resetSelection() {
        this.selectedP1 = null;
        this.selectedP2 = null;
        this.hoveredChar = -1;
    }

    // --- RESULT SCREEN ---

    renderResult(winner, loser, images, isTournament) {
        const ctx = this.ctx;

        // Background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.H);
        gradient.addColorStop(0, '#0a0a15');
        gradient.addColorStop(0.5, '#1a1a2e');
        gradient.addColorStop(1, '#0a0a15');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.W, this.H);

        // Winner title
        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 20;
        ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('GANADOR!', this.W / 2, 70);
        ctx.restore();

        // Winner portrait
        const winImg = images[winner.char.id];
        if (winImg) {
            const aspect = winImg.naturalWidth / winImg.naturalHeight;
            const drawH = 350;
            const drawW = drawH * aspect;
            ctx.drawImage(winImg, (this.W - drawW) / 2, 90, drawW, drawH);
        }

        // Winner name
        ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(winner.char.name, this.W / 2, 470);

        // Stats
        ctx.font = '16px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#aaa';
        const statsY = 510;
        ctx.fillText(`HP Restante: ${Math.max(0, Math.round(winner.currentHp))}/${winner.maxHp}`, this.W / 2, statsY);
        ctx.fillText(`Golpes: ${winner.hits}  |  Dano Total: ${winner.totalDamage}`, this.W / 2, statsY + 25);

        // Loser info
        ctx.font = '14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#666';
        ctx.fillText(`Derrotado: ${loser.char.name}`, this.W / 2, statsY + 55);
        ctx.textAlign = 'left';

        // Buttons
        this.clearButtons();
        const bottomY = this.H - 80;

        if (isTournament) {
            this.addButton('next_match', (this.W - 200) / 2, bottomY, 200, 50, 'Siguiente', '#457b9d');
        } else {
            this.addButton('rematch', this.W / 2 - 220, bottomY, 180, 50, 'Revancha', '#e63946');
            this.addButton('menu', this.W / 2 + 40, bottomY, 180, 50, 'Menu', '#457b9d');
        }

        return this.buttons;
    }

    drawResultButtons(mousePos) {
        for (const btn of this.buttons) {
            this.drawButton(btn, mousePos);
        }
    }

    // --- TOURNAMENT CHAMPION ---

    renderChampion(champion, images) {
        const ctx = this.ctx;

        // Background
        const gradient = ctx.createLinearGradient(0, 0, 0, this.H);
        gradient.addColorStop(0, '#1a0a00');
        gradient.addColorStop(0.5, '#2e1a0a');
        gradient.addColorStop(1, '#1a0a00');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.W, this.H);

        // Champion title
        ctx.save();
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 30;
        ctx.font = 'bold 50px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('CAMPEON DEL TORNEO!', this.W / 2, 80);
        ctx.restore();

        // Champion portrait
        const img = images[champion.id];
        if (img) {
            const aspect = img.naturalWidth / img.naturalHeight;
            const drawH = 380;
            const drawW = drawH * aspect;
            ctx.save();
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 40;
            ctx.drawImage(img, (this.W - drawW) / 2, 110, drawW, drawH);
            ctx.restore();
        }

        ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(champion.name, this.W / 2, 530);

        ctx.font = '18px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.fillText(champion.class, this.W / 2, 560);
        ctx.textAlign = 'left';

        // Button
        this.clearButtons();
        this.addButton('menu', (this.W - 200) / 2, this.H - 80, 200, 50, 'Menu Principal', '#457b9d');
    }

    // --- LOADING SCREEN ---

    renderLoading(progress) {
        const ctx = this.ctx;
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, this.W, this.H);

        ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ffd700';
        ctx.textAlign = 'center';
        ctx.fillText('Cargando...', this.W / 2, this.H / 2 - 20);

        // Progress bar
        const barW = 300;
        const barH = 8;
        const bx = (this.W - barW) / 2;
        const by = this.H / 2 + 10;
        ctx.fillStyle = '#222';
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(bx, by, barW * progress, barH);
        ctx.textAlign = 'left';
    }
}
