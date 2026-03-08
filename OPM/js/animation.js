export class Fighter {
    constructor(characterData, image, x, y, facingRight) {
        this.char = characterData;
        this.image = image;
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.facingRight = facingRight;
        this.state = 'idle';
        this.stateTimer = 0;
        this.animTime = 0;
        this.scale = 1.0;
        this.rotation = 0;
        this.opacity = 1.0;
        this.tintRed = 0;
        this.afterimages = [];
        this.drawHeight = 300;
        this.drawWidth = 300;

        // Combat state — HP scaled up for longer fights
        const HP_SCALE = 5;
        this.currentHp = characterData.stats.hp * HP_SCALE;
        this.maxHp = characterData.stats.hp * HP_SCALE;
        this.cooldowns = characterData.skills.map(() => 0);
        this.buffs = [];
        this.hits = 0;
        this.totalDamage = 0;
        this.passiveTriggered = false;

        // Calculate draw width from image aspect ratio
        if (image && image.naturalWidth && image.naturalHeight) {
            const aspect = image.naturalWidth / image.naturalHeight;
            this.drawWidth = this.drawHeight * aspect;
        }

        // Attack animation target
        this.attackTargetX = 0;
        this.attackPhase = 0; // 0=idle, 1=forward, 2=back
        this.knockbackX = 0;

        // Offscreen canvas for red tint compositing (avoids source-atop artifacts)
        this._tintCanvas = null;
        this._tintCtx = null;
    }

    setState(newState) {
        if (this.state === 'ko') return; // Don't override KO
        this.state = newState;
        this.stateTimer = 0;

        if (newState === 'dodging') {
            this.afterimages.push({
                x: this.x,
                y: this.y,
                opacity: 0.5,
                life: 0.3
            });
        }
    }

    update(delta) {
        this.animTime += delta;
        this.stateTimer += delta;

        // Update afterimages
        for (let i = this.afterimages.length - 1; i >= 0; i--) {
            this.afterimages[i].life -= delta;
            this.afterimages[i].opacity = Math.max(0, this.afterimages[i].life / 0.3) * 0.4;
            if (this.afterimages[i].life <= 0) {
                this.afterimages.splice(i, 1);
            }
        }

        // Knockback recovery
        if (this.knockbackX !== 0) {
            const recovery = 200 * delta;
            if (Math.abs(this.knockbackX) < recovery) {
                this.knockbackX = 0;
            } else {
                this.knockbackX -= Math.sign(this.knockbackX) * recovery;
            }
        }

        // Update buff timers
        for (let i = this.buffs.length - 1; i >= 0; i--) {
            this.buffs[i].timer -= delta;
            if (this.buffs[i].timer <= 0) {
                this.buffs.splice(i, 1);
            }
        }

        switch (this.state) {
            case 'idle':
                this.y = this.baseY + Math.sin(this.animTime * 3) * 3;
                this.x = this.baseX + this.knockbackX;
                this.scale = 1.0;
                this.rotation = 0;
                this.opacity = 1.0;
                break;

            case 'attacking': {
                const duration = 0.3;
                const half = duration / 2;
                if (this.stateTimer < half) {
                    // Move forward
                    const t = this.stateTimer / half;
                    const moveDir = this.facingRight ? 1 : -1;
                    this.x = this.baseX + moveDir * 100 * t + this.knockbackX;
                    this.scale = 1.0 + 0.1 * t;
                } else if (this.stateTimer < duration) {
                    // Return
                    const t = (this.stateTimer - half) / half;
                    const moveDir = this.facingRight ? 1 : -1;
                    this.x = this.baseX + moveDir * 100 * (1 - t) + this.knockbackX;
                    this.scale = 1.1 - 0.1 * t;
                } else {
                    this.state = 'idle';
                    this.x = this.baseX + this.knockbackX;
                    this.scale = 1.0;
                }
                break;
            }

            case 'special': {
                const duration = 0.5;
                const half = duration / 2;
                if (this.stateTimer < half) {
                    const t = this.stateTimer / half;
                    this.scale = 1.0 + 0.3 * t;
                    const moveDir = this.facingRight ? 1 : -1;
                    this.x = this.baseX + moveDir * 80 * t + this.knockbackX;
                } else if (this.stateTimer < duration) {
                    const t = (this.stateTimer - half) / half;
                    this.scale = 1.3 - 0.3 * t;
                    const moveDir = this.facingRight ? 1 : -1;
                    this.x = this.baseX + moveDir * 80 * (1 - t) + this.knockbackX;
                } else {
                    this.state = 'idle';
                    this.scale = 1.0;
                    this.x = this.baseX + this.knockbackX;
                }
                break;
            }

            case 'hit': {
                const duration = 0.25;
                if (this.stateTimer < duration) {
                    const t = this.stateTimer / duration;
                    // Shake
                    this.x = this.baseX + this.knockbackX + (Math.sin(this.stateTimer * 60) * 5 * (1 - t));
                    this.tintRed = 1 - t;
                } else {
                    this.state = 'idle';
                    this.tintRed = 0;
                    this.x = this.baseX + this.knockbackX;
                }
                break;
            }

            case 'dodging': {
                const duration = 0.3;
                if (this.stateTimer < duration * 0.4) {
                    const t = this.stateTimer / (duration * 0.4);
                    this.y = this.baseY - 60 * t;
                    const dodgeDir = this.facingRight ? -1 : 1;
                    this.x = this.baseX + dodgeDir * 40 * t + this.knockbackX;
                } else if (this.stateTimer < duration) {
                    const t = (this.stateTimer - duration * 0.4) / (duration * 0.6);
                    this.y = this.baseY - 60 * (1 - t);
                    const dodgeDir = this.facingRight ? -1 : 1;
                    this.x = this.baseX + dodgeDir * 40 * (1 - t) + this.knockbackX;
                } else {
                    this.state = 'idle';
                    this.y = this.baseY;
                    this.x = this.baseX + this.knockbackX;
                }
                break;
            }

            case 'ko': {
                const duration = 0.8;
                if (this.stateTimer < duration) {
                    const t = this.stateTimer / duration;
                    this.rotation = t * (Math.PI / 2);
                    this.y = this.baseY + 50 * t;
                    this.opacity = 1 - t * 0.8;
                } else {
                    this.opacity = 0.2;
                    this.rotation = Math.PI / 2;
                    this.y = this.baseY + 50;
                }
                break;
            }

            case 'buff': {
                const duration = 0.4;
                if (this.stateTimer < duration) {
                    const t = this.stateTimer / duration;
                    this.scale = 1.0 + 0.15 * Math.sin(t * Math.PI);
                } else {
                    this.state = 'idle';
                    this.scale = 1.0;
                }
                break;
            }
        }
    }

    render(ctx) {
        if (!this.image) return;

        // Draw afterimages
        for (const ai of this.afterimages) {
            ctx.save();
            ctx.globalAlpha = ai.opacity;
            ctx.translate(ai.x, ai.y);
            if (!this.facingRight) ctx.scale(-1, 1);
            ctx.drawImage(this.image, -this.drawWidth / 2, -this.drawHeight, this.drawWidth, this.drawHeight);
            ctx.restore();
        }

        // Draw character
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.scale(this.scale * (this.facingRight ? 1 : -1), this.scale);

        // Glow effect for special state
        if (this.state === 'special') {
            ctx.globalAlpha = 0.3;
            ctx.drawImage(this.image,
                -this.drawWidth / 2 - 10,
                -this.drawHeight - 10,
                this.drawWidth + 20,
                this.drawHeight + 20
            );
            ctx.globalAlpha = this.opacity;
        }

        // Glow for buff state
        if (this.state === 'buff') {
            ctx.shadowColor = '#ffdd44';
            ctx.shadowBlur = 20;
        }

        ctx.drawImage(this.image, -this.drawWidth / 2, -this.drawHeight, this.drawWidth, this.drawHeight);

        // Red tint overlay using offscreen canvas to avoid artifacts
        if (this.tintRed > 0 && this.image) {
            // Lazily create offscreen canvas, reuse it
            if (!this._tintCanvas) {
                this._tintCanvas = document.createElement('canvas');
                this._tintCtx = this._tintCanvas.getContext('2d');
            }
            // Resize if needed
            if (this._tintCanvas.width !== this.drawWidth || this._tintCanvas.height !== this.drawHeight) {
                this._tintCanvas.width = this.drawWidth;
                this._tintCanvas.height = this.drawHeight;
            }
            const tc = this._tintCtx;
            tc.clearRect(0, 0, this.drawWidth, this.drawHeight);
            // Draw character silhouette on offscreen canvas
            tc.drawImage(this.image, 0, 0, this.drawWidth, this.drawHeight);
            // Apply red tint only on the character pixels
            tc.globalCompositeOperation = 'source-atop';
            tc.fillStyle = `rgba(255, 0, 0, ${this.tintRed * 0.4})`;
            tc.fillRect(0, 0, this.drawWidth, this.drawHeight);
            tc.globalCompositeOperation = 'source-over';
            // Draw the tinted result onto the main canvas
            ctx.drawImage(this._tintCanvas, -this.drawWidth / 2, -this.drawHeight, this.drawWidth, this.drawHeight);
        }

        ctx.restore();
    }

    getEffectiveAtk() {
        let atk = this.char.stats.atk;

        // Metal Bat passive: ATK scales with low HP
        if (this.char.passive && this.char.passive.type === 'low_hp_boost') {
            const hpRatio = this.currentHp / this.maxHp;
            const boost = (1 - hpRatio) * this.char.passive.maxBoost;
            atk *= (1 + boost);
        }

        // Garou evolution boost
        if (this.passiveTriggered && this.char.passive && this.char.passive.type === 'evolve') {
            atk *= (1 + this.char.passive.boost);
        }

        // Buff modifiers
        for (const buff of this.buffs) {
            if (buff.stat === 'atk' || buff.stat === 'atk_spd') {
                atk *= (1 + buff.value);
            }
        }

        return atk;
    }

    getEffectiveDef() {
        let def = this.char.stats.def;

        if (this.passiveTriggered && this.char.passive && this.char.passive.type === 'evolve') {
            def *= (1 + this.char.passive.boost);
        }

        for (const buff of this.buffs) {
            if (buff.stat === 'def') {
                def *= (1 + buff.value);
            }
        }

        // Barrier effect
        for (const buff of this.buffs) {
            if (buff.type === 'barrier') {
                // Handled in combat engine during damage calculation
            }
        }

        return def;
    }

    getEffectiveSpd() {
        let spd = this.char.stats.spd;

        if (this.passiveTriggered && this.char.passive && this.char.passive.type === 'evolve') {
            spd *= (1 + this.char.passive.boost);
        }

        for (const buff of this.buffs) {
            if (buff.stat === 'spd' || buff.stat === 'atk_spd') {
                spd *= (1 + buff.value);
            }
        }

        return spd;
    }

    getSpeedFactor() {
        const spd = this.getEffectiveSpd();
        return 0.5 + (spd / 100) * 0.5;
    }

    hasActiveBuff(type) {
        return this.buffs.some(b => b.type === type);
    }

    addBuff(buff) {
        // Remove existing buff of same type
        this.buffs = this.buffs.filter(b => b.type !== buff.type);
        this.buffs.push({ ...buff });
    }

    takeDamage(amount) {
        this.currentHp = Math.max(0, this.currentHp - amount);
        this.knockbackX = (this.facingRight ? -1 : 1) * 20;
    }
}
