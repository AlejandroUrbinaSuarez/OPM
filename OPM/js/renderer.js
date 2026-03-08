export class Renderer {
    constructor(ctx, canvas) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.W = canvas.width;
        this.H = canvas.height;
    }

    renderCombat(fighter1, fighter2, combatLog, effectsManager, speedMultiplier) {
        const ctx = this.ctx;

        ctx.save();

        // Apply zoom
        effectsManager.applyZoom(ctx, this.W / 2, this.H / 2);

        // Apply screen shake
        effectsManager.applyShake(ctx);

        // Background
        this.drawBackground();

        // Floor
        this.drawFloor();

        // Draw fighters
        fighter1.render(ctx);
        fighter2.render(ctx);

        // Draw effects (particles, damage numbers)
        effectsManager.render(ctx);

        ctx.restore();

        // HUD (not affected by shake/zoom)
        this.drawHPBars(fighter1, fighter2);
        this.drawCooldowns(fighter1, fighter2);
        this.drawCombatLog(combatLog);
        this.drawSpeedButton(speedMultiplier);

        // Flash overlay (on top of everything)
        effectsManager.renderFlash(ctx, this.W, this.H);
    }

    drawBackground() {
        const ctx = this.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, this.H);
        gradient.addColorStop(0, '#0d0d1a');
        gradient.addColorStop(0.6, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.W, this.H);
    }

    drawFloor() {
        const ctx = this.ctx;
        const floorY = 520;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(50, floorY);
        ctx.lineTo(this.W - 50, floorY);
        ctx.stroke();

        // Floor gradient
        const gradient = ctx.createLinearGradient(0, floorY, 0, floorY + 40);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(50, floorY, this.W - 100, 40);
    }

    drawHPBars(f1, f2) {
        const ctx = this.ctx;
        const barW = 400;
        const barH = 25;
        const y = 30;

        // P1 - left
        this.drawSingleHPBar(f1, 40, y, barW, barH, false);

        // P2 - right
        this.drawSingleHPBar(f2, this.W - 40 - barW, y, barW, barH, true);

        // VS text
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#666';
        ctx.textAlign = 'center';
        ctx.fillText('VS', this.W / 2, y + barH / 2 + 7);
        ctx.textAlign = 'left';
    }

    drawSingleHPBar(fighter, x, y, w, h, isRight) {
        const ctx = this.ctx;
        const hpRatio = Math.max(0, fighter.currentHp / fighter.maxHp);

        // Name
        ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = isRight ? 'right' : 'left';
        ctx.fillText(fighter.char.name, isRight ? x + w : x, y - 5);

        // Class
        ctx.font = '12px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(fighter.char.class, isRight ? x + w : x, y - 20);
        ctx.textAlign = 'left';

        // Background bar
        ctx.fillStyle = '#222';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, h);

        // HP fill
        let color;
        if (hpRatio > 0.5) color = `rgb(${Math.round(255 * (1 - (hpRatio - 0.5) * 2))}, 200, 50)`;
        else if (hpRatio > 0.25) color = `rgb(255, ${Math.round(200 * ((hpRatio - 0.25) / 0.25))}, 50)`;
        else color = `rgb(255, ${Math.round(50 * (hpRatio / 0.25))}, 50)`;

        const fillW = w * hpRatio;
        if (isRight) {
            ctx.fillStyle = color;
            ctx.fillRect(x + w - fillW, y, fillW, h);
        } else {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, fillW, h);
        }

        // HP glow when low
        if (hpRatio < 0.25 && hpRatio > 0) {
            ctx.shadowColor = '#f44';
            ctx.shadowBlur = 10;
            ctx.fillStyle = color;
            if (isRight) ctx.fillRect(x + w - fillW, y, fillW, h);
            else ctx.fillRect(x, y, fillW, h);
            ctx.shadowBlur = 0;
        }

        // HP text
        ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.max(0, Math.round(fighter.currentHp))}/${fighter.maxHp}`, x + w / 2, y + h / 2 + 5);
        ctx.textAlign = 'left';
    }

    drawCooldowns(f1, f2) {
        const ctx = this.ctx;
        const y = 68;

        // P1 cooldowns - left
        this.drawFighterCooldowns(f1, 40, y, false);

        // P2 cooldowns - right
        this.drawFighterCooldowns(f2, this.W - 440, y, true);
    }

    drawFighterCooldowns(fighter, startX, y, isRight) {
        const ctx = this.ctx;
        const skills = fighter.char.skills;
        const barW = 130;
        const barH = 8;
        const gap = 3;

        for (let i = 0; i < skills.length; i++) {
            const skill = skills[i];
            const cd = fighter.cooldowns[i];
            const ratio = cd <= 0 ? 1 : 1 - (cd / skill.cooldown);
            const bx = startX + i * (barW + gap);
            const by = y;

            // Background
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(bx, by, barW, barH);

            // Fill
            if (ratio >= 1) {
                // Ready - glow
                ctx.shadowColor = '#4f4';
                ctx.shadowBlur = 4;
                ctx.fillStyle = '#4f4';
            } else {
                ctx.fillStyle = '#555';
            }
            ctx.fillRect(bx, by, barW * ratio, barH);
            ctx.shadowBlur = 0;

            // Skill name (abbreviated)
            ctx.font = '9px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = ratio >= 1 ? '#4f4' : '#777';
            ctx.textAlign = 'center';
            const shortName = skill.name.length > 16 ? skill.name.substring(0, 14) + '..' : skill.name;
            ctx.fillText(shortName, bx + barW / 2, by + barH + 11);
            ctx.textAlign = 'left';
        }
    }

    drawCombatLog(log) {
        const ctx = this.ctx;
        const boxW = 500;
        const boxH = 110;
        const x = (this.W - boxW) / 2;
        const y = this.H - boxH - 15;

        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(x, y, boxW, boxH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, boxW, boxH);

        // Title
        ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText('REGISTRO DE COMBATE', x + 10, y + 14);

        // Log entries
        const visible = log.slice(-5);
        ctx.font = '12px "Segoe UI", Arial, sans-serif';
        for (let i = 0; i < visible.length; i++) {
            const entry = visible[i];
            const alpha = 0.5 + (i / visible.length) * 0.5;
            const ey = y + 30 + i * 16;

            let color;
            switch (entry.type) {
                case 'ko': color = `rgba(255, 50, 50, ${alpha})`; break;
                case 'victory': color = `rgba(255, 215, 0, ${alpha})`; break;
                case 'dodge': color = `rgba(100, 200, 255, ${alpha})`; break;
                case 'buff': color = `rgba(100, 255, 100, ${alpha})`; break;
                case 'debuff': color = `rgba(200, 100, 255, ${alpha})`; break;
                case 'counter': color = `rgba(255, 150, 50, ${alpha})`; break;
                case 'block': color = `rgba(100, 200, 255, ${alpha})`; break;
                case 'special': color = `rgba(255, 200, 50, ${alpha})`; break;
                default: color = `rgba(255, 255, 255, ${alpha})`;
            }

            ctx.fillStyle = color;
            ctx.fillText(entry.text, x + 10, ey);
        }
    }

    drawSpeedButton(speedMultiplier) {
        const ctx = this.ctx;
        const bw = 50;
        const bh = 30;
        const bx = this.W - bw - 20;
        const by = this.H - bh - 20;

        // Store button position for click detection
        this.speedButtonRect = { x: bx, y: by, w: bw, h: bh };

        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(`x${speedMultiplier}`, bx + bw / 2, by + bh / 2 + 5);
        ctx.textAlign = 'left';
    }

    isSpeedButtonClicked(mx, my) {
        if (!this.speedButtonRect) return false;
        const r = this.speedButtonRect;
        return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
    }
}
