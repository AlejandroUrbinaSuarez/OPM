export class EffectsManager {
    constructor() {
        this.particles = [];
        this.damageNumbers = [];
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeTimer = 0;
        this.shakeOffset = { x: 0, y: 0 };
        this.flashColor = null;
        this.flashDuration = 0;
        this.flashTimer = 0;
        this.zoomScale = 1;
        this.zoomTarget = { x: 640, y: 360 };
        this.zoomDuration = 0;
        this.zoomTimer = 0;
        this.zoomBaseScale = 1;
    }

    spawnParticles(x, y, color, count = 10, speed = 200) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = (Math.random() * 0.7 + 0.3) * speed;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 50,
                life: 1.0,
                maxLife: 0.5 + Math.random() * 0.5,
                color,
                size: 2 + Math.random() * 4
            });
        }
    }

    spawnDamageNumber(x, y, value, color = '#fff') {
        this.damageNumbers.push({
            x: x + (Math.random() - 0.5) * 30,
            y,
            vy: -120,
            text: typeof value === 'string' ? value : `-${Math.round(value)}`,
            life: 1.0,
            color,
            fontSize: Math.min(28 + Math.abs(typeof value === 'number' ? value : 30) * 0.3, 48)
        });
    }

    screenShake(intensity = 4, duration = 0.2) {
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
        this.shakeTimer = duration;
    }

    flash(color = 'rgba(255,255,255,0.8)', duration = 0.15) {
        this.flashColor = color;
        this.flashDuration = duration;
        this.flashTimer = duration;
    }

    zoom(targetX, targetY, duration = 0.4, scale = 1.2) {
        this.zoomTarget = { x: targetX, y: targetY };
        this.zoomDuration = duration;
        this.zoomTimer = duration;
        this.zoomBaseScale = scale;
    }

    update(delta) {
        // Particles (swap-and-pop to avoid GC pressure from splice)
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.vy += 300 * delta; // gravity
            p.life -= delta / p.maxLife;
            if (p.life <= 0) {
                this.particles[i] = this.particles[this.particles.length - 1];
                this.particles.pop();
                i--;
            }
        }

        // Damage numbers (swap-and-pop)
        for (let i = 0; i < this.damageNumbers.length; i++) {
            const d = this.damageNumbers[i];
            d.y += d.vy * delta;
            d.vy += 80 * delta;
            d.life -= delta * 1.2;
            if (d.life <= 0) {
                this.damageNumbers[i] = this.damageNumbers[this.damageNumbers.length - 1];
                this.damageNumbers.pop();
                i--;
            }
        }

        // Screen shake
        if (this.shakeTimer > 0) {
            this.shakeTimer -= delta;
            const t = this.shakeTimer / this.shakeDuration;
            this.shakeOffset.x = (Math.random() - 0.5) * 2 * this.shakeIntensity * t;
            this.shakeOffset.y = (Math.random() - 0.5) * 2 * this.shakeIntensity * t;
        } else {
            this.shakeOffset.x = 0;
            this.shakeOffset.y = 0;
        }

        // Flash
        if (this.flashTimer > 0) {
            this.flashTimer -= delta;
        }

        // Zoom
        if (this.zoomTimer > 0) {
            this.zoomTimer -= delta;
            const t = this.zoomTimer / this.zoomDuration;
            this.zoomScale = 1 + (this.zoomBaseScale - 1) * t;
        } else {
            this.zoomScale = 1;
        }
    }

    render(ctx) {
        // Particles
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = `rgb(${p.color.r}, ${p.color.g}, ${p.color.b})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Damage numbers
        for (const d of this.damageNumbers) {
            const alpha = Math.max(0, d.life);
            ctx.globalAlpha = alpha;
            ctx.font = `bold ${Math.round(d.fontSize)}px 'Segoe UI', Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3;
            ctx.strokeText(d.text, d.x, d.y);
            ctx.fillStyle = d.color;
            ctx.fillText(d.text, d.x, d.y);
        }
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
    }

    renderFlash(ctx, width, height) {
        if (this.flashTimer > 0) {
            const alpha = this.flashTimer / this.flashDuration;
            ctx.globalAlpha = alpha * 0.8;
            ctx.fillStyle = this.flashColor || '#fff';
            ctx.fillRect(0, 0, width, height);
            ctx.globalAlpha = 1;
        }
    }

    applyShake(ctx) {
        if (this.shakeTimer > 0) {
            ctx.translate(this.shakeOffset.x, this.shakeOffset.y);
        }
    }

    applyZoom(ctx, centerX, centerY) {
        if (this.zoomScale !== 1) {
            const tx = this.zoomTarget.x;
            const ty = this.zoomTarget.y;
            ctx.translate(tx, ty);
            ctx.scale(this.zoomScale, this.zoomScale);
            ctx.translate(-tx, -ty);
        }
    }
}
