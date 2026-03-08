export class CombatEngine {
    constructor(fighter1, fighter2, effectsManager, audioManager, gameLoop, mode = 'auto') {
        this.f1 = fighter1;
        this.f2 = fighter2;
        this.effects = effectsManager;
        this.audio = audioManager;
        this.gameLoop = gameLoop;
        this.mode = mode;
        this.log = [];
        this.combatTime = 0;
        this.finished = false;
        this.winner = null;
        this.loser = null;
        this.koAnimationTimer = 0;
        this.koAnimationDone = false;
        this.actionQueue = [];
        this.actionDelay = 0;
        this.pendingPlayerSkill = null;
    }

    update(delta) {
        if (this.koAnimationDone) return;

        if (this.finished) {
            this.koAnimationTimer += delta;
            if (this.koAnimationTimer > 1.5) {
                this.koAnimationDone = true;
            }
            this.f1.update(delta);
            this.f2.update(delta);
            return;
        }

        this.combatTime += delta;

        // Process action delay (prevents simultaneous attacks looking bad)
        if (this.actionDelay > 0) {
            this.actionDelay -= delta;
            this.f1.update(delta);
            this.f2.update(delta);
            return;
        }

        // Update cooldowns
        this.updateCooldowns(this.f1, delta);
        this.updateCooldowns(this.f2, delta);

        // Check Garou evolution
        this.checkEvolution(this.f1);
        this.checkEvolution(this.f2);

        // AI for fighters (P1 uses player input in pvscpu mode)
        if (this.mode === 'pvscpu') {
            this.processPlayerInput();
        } else {
            this.tryAttack(this.f1, this.f2);
        }
        this.tryAttack(this.f2, this.f1);

        // Update fighter animations
        this.f1.update(delta);
        this.f2.update(delta);

        // Check KO
        if (this.f1.currentHp <= 0 || this.f2.currentHp <= 0) {
            this.endCombat();
        }
    }

    updateCooldowns(fighter, delta) {
        const speedFactor = fighter.getSpeedFactor();
        for (let i = 0; i < fighter.cooldowns.length; i++) {
            if (fighter.cooldowns[i] > 0) {
                fighter.cooldowns[i] = Math.max(0, fighter.cooldowns[i] - delta * speedFactor);
            }
        }
    }

    checkEvolution(fighter) {
        if (!fighter.char.passive || fighter.char.passive.type !== 'evolve') return;
        if (fighter.passiveTriggered) return;
        if (fighter.currentHp / fighter.maxHp <= fighter.char.passive.threshold) {
            fighter.passiveTriggered = true;
            fighter.setState('buff');
            this.addLog(`${fighter.char.name} EVOLUCIONO! Todos los stats +${fighter.char.passive.boost * 100}%!`, 'special');
            this.effects.spawnParticles(fighter.x, fighter.y - 150, fighter.char.particleColor, 20, 250);
            this.effects.flash('rgba(255, 100, 100, 0.5)', 0.3);
            this.audio.playEnergyCharge();
        }
    }

    tryAttack(attacker, defender) {
        if (attacker.state !== 'idle') return;
        if (attacker.currentHp <= 0) return;

        // Find best available skill (highest cooldown value = strongest)
        let bestSkillIdx = -1;
        let bestCooldownValue = -1;

        for (let i = 0; i < attacker.char.skills.length; i++) {
            if (attacker.cooldowns[i] <= 0) {
                const skill = attacker.char.skills[i];
                if (skill.cooldown > bestCooldownValue) {
                    bestCooldownValue = skill.cooldown;
                    bestSkillIdx = i;
                }
            }
        }

        if (bestSkillIdx === -1) return;

        const skill = attacker.char.skills[bestSkillIdx];
        this.executeSkill(attacker, defender, skill, bestSkillIdx);
    }

    executeSkill(attacker, defender, skill, skillIdx) {
        // Reset cooldown
        attacker.cooldowns[skillIdx] = skill.cooldown;

        // Handle non-damage skills (buff/debuff/shield/dodge/counter)
        if (skill.effect && skill.multiplier === 0) {
            this.executeEffectSkill(attacker, defender, skill);
            return;
        }

        // Calculate damage
        const atk = attacker.getEffectiveAtk();
        let damage = (atk * skill.multiplier) - (defender.getEffectiveDef() * 0.5) + (Math.random() * 10 - 5);
        damage = Math.max(1, Math.round(damage));

        // Check instant KO passives
        if (attacker.char.passive && attacker.char.passive.type === 'instant_ko') {
            if (Math.random() < attacker.char.passive.chance) {
                this.instantKO(attacker, defender, skill);
                return;
            }
        }

        // Check defender dodge
        if (defender.hasActiveBuff('dodge')) {
            defender.buffs = defender.buffs.filter(b => b.type !== 'dodge');
            defender.setState('dodging');
            this.addLog(`${defender.char.name} esquivo el ataque de ${attacker.char.name}!`, 'dodge');
            this.audio.playDodge();
            this.effects.spawnParticles(defender.x, defender.y - 150, { r: 200, g: 200, b: 255 }, 5, 100);
            attacker.setState(skill.cooldown >= 8 ? 'special' : 'attacking');
            this.actionDelay = 0.4;
            return;
        }

        // Check dodge chance buff (King's Esquiva Afortunada)
        if (defender.hasActiveBuff('dodge_chance')) {
            const dodgeBuff = defender.buffs.find(b => b.type === 'dodge_chance');
            if (dodgeBuff && Math.random() < dodgeBuff.chance) {
                defender.buffs = defender.buffs.filter(b => b.type !== 'dodge_chance');
                defender.setState('dodging');
                this.addLog(`${defender.char.name} esquivo por suerte el ataque!`, 'dodge');
                this.audio.playDodge();
                attacker.setState(skill.cooldown >= 8 ? 'special' : 'attacking');
                this.actionDelay = 0.4;
                return;
            }
            defender.buffs = defender.buffs.filter(b => b.type !== 'dodge_chance');
        }

        // Check shield
        if (defender.hasActiveBuff('shield')) {
            defender.buffs = defender.buffs.filter(b => b.type !== 'shield');
            this.addLog(`${defender.char.name} bloqueo completamente el ataque con su escudo!`, 'block');
            this.audio.playHit();
            this.effects.spawnParticles(defender.x, defender.y - 150, { r: 100, g: 200, b: 255 }, 8, 150);
            this.effects.spawnDamageNumber(defender.x, defender.y - 200, 'BLOQUEADO', '#4af');
            attacker.setState(skill.cooldown >= 8 ? 'special' : 'attacking');
            this.actionDelay = 0.4;
            return;
        }

        // Check barrier (damage reduction)
        if (defender.hasActiveBuff('barrier')) {
            const barrier = defender.buffs.find(b => b.type === 'barrier');
            damage = Math.round(damage * (1 - barrier.reduction));
            damage = Math.max(1, damage);
        }

        // Check counter
        if (defender.hasActiveBuff('counter')) {
            const counter = defender.buffs.find(b => b.type === 'counter');
            const reflected = Math.round(damage * counter.reflection);
            defender.buffs = defender.buffs.filter(b => b.type !== 'counter');
            attacker.takeDamage(reflected);
            attacker.hits++;
            this.effects.spawnDamageNumber(attacker.x, attacker.y - 200, reflected, '#f80');
            this.addLog(`${defender.char.name} reflejo ${reflected} de dano a ${attacker.char.name}!`, 'counter');
            this.effects.spawnParticles(attacker.x, attacker.y - 150, { r: 255, g: 150, b: 50 }, 8, 150);
        }

        // Apply debuffs on defender ATK (King's Motor)
        for (const buff of defender.buffs) {
            if (buff.type === 'debuff' && buff.stat === 'atk') {
                // This is on defender's atk, already handled via getEffectiveAtk
            }
        }

        // Apply damage
        defender.takeDamage(damage);
        attacker.hits++;
        attacker.totalDamage += damage;

        // Self damage
        if (skill.effect && skill.effect.type === 'self_damage') {
            const selfDmg = Math.round(attacker.maxHp * skill.effect.value);
            attacker.takeDamage(selfDmg);
            this.addLog(`${attacker.char.name} recibio ${selfDmg} de dano propio!`, 'self_damage');
        }

        // Set animations
        const isStrong = skill.cooldown >= 8;
        const isMedium = skill.cooldown >= 5;
        attacker.setState(isStrong ? 'special' : 'attacking');
        defender.setState('hit');

        // Effects
        const defenderCenter = { x: defender.x, y: defender.y - 150 };
        this.effects.spawnParticles(defenderCenter.x, defenderCenter.y, attacker.char.particleColor, isMedium ? 15 : 8, isMedium ? 250 : 150);
        this.effects.spawnDamageNumber(defenderCenter.x, defenderCenter.y - 30, damage, isStrong ? '#f44' : isMedium ? '#fa0' : '#fff');

        if (isStrong) {
            this.effects.screenShake(6, 0.3);
            this.effects.zoom(defenderCenter.x, defenderCenter.y, 0.4, 1.15);
            this.effects.flash('rgba(255,255,255,0.3)', 0.1);
        } else if (isMedium) {
            this.effects.screenShake(3, 0.15);
        }

        // Audio
        this.audio.playSoundForType(skill.type, isMedium);

        // Log
        this.addLog(`${attacker.char.name} uso ${skill.name}! -${damage} HP`, 'attack');

        this.actionDelay = 0.35;
    }

    executeEffectSkill(attacker, defender, skill) {
        const effect = skill.effect;
        attacker.setState('buff');

        switch (effect.type) {
            case 'barrier': {
                attacker.addBuff({ type: 'barrier', reduction: effect.reduction, timer: effect.duration });
                this.addLog(`${attacker.char.name} activo ${skill.name}! Dano reducido ${effect.reduction * 100}%`, 'buff');
                this.effects.spawnParticles(attacker.x, attacker.y - 150, attacker.char.particleColor, 12, 100);
                this.audio.playPsychic();
                break;
            }

            case 'counter': {
                attacker.addBuff({ type: 'counter', reflection: effect.reflection, timer: 10 });
                this.addLog(`${attacker.char.name} uso ${skill.name}! Listo para contraatacar!`, 'buff');
                this.effects.spawnParticles(attacker.x, attacker.y - 150, attacker.char.particleColor, 8, 100);
                this.audio.playHit();
                break;
            }

            case 'buff': {
                attacker.addBuff({ type: 'buff', stat: effect.stat, value: effect.value, timer: effect.duration });
                const statName = effect.stat === 'def' ? 'DEF' : effect.stat === 'atk_spd' ? 'ATK y SPD' : 'ATK';
                this.addLog(`${attacker.char.name} uso ${skill.name}! ${statName} +${effect.value * 100}%`, 'buff');
                this.effects.spawnParticles(attacker.x, attacker.y - 150, { r: 255, g: 255, b: 100 }, 12, 100);
                this.audio.playEnergyCharge();
                break;
            }

            case 'shield': {
                attacker.addBuff({ type: 'shield', timer: 15 });
                this.addLog(`${attacker.char.name} activo ${skill.name}! Bloqueara el proximo ataque!`, 'buff');
                this.effects.spawnParticles(attacker.x, attacker.y - 150, attacker.char.particleColor, 10, 100);
                this.audio.playPsychic();
                break;
            }

            case 'dodge': {
                attacker.addBuff({ type: 'dodge', timer: 15 });
                this.addLog(`${attacker.char.name} uso ${skill.name}! Esquivara el proximo ataque!`, 'buff');
                this.effects.spawnParticles(attacker.x, attacker.y - 150, attacker.char.particleColor, 8, 150);
                this.audio.playDodge();
                break;
            }

            case 'debuff': {
                defender.addBuff({ type: 'debuff', stat: effect.stat, value: -effect.value, timer: effect.duration });
                const debuffStat = effect.stat === 'atk' ? 'ATK' : effect.stat === 'def' ? 'DEF' : effect.stat;
                this.addLog(`${attacker.char.name} uso ${skill.name}! ${defender.char.name} ${debuffStat} -${effect.value * 100}%`, 'debuff');
                this.effects.spawnParticles(defender.x, defender.y - 150, { r: 100, g: 0, b: 150 }, 8, 100);
                this.audio.playPsychic();
                break;
            }

            case 'dodge_chance': {
                attacker.addBuff({ type: 'dodge_chance', chance: effect.chance, timer: 15 });
                this.addLog(`${attacker.char.name} uso ${skill.name}! ${effect.chance * 100}% de esquivar!`, 'buff');
                this.audio.playDodge();
                break;
            }
        }

        this.actionDelay = 0.3;
    }

    instantKO(attacker, defender, skill) {
        defender.currentHp = 0;
        attacker.hits++;
        attacker.totalDamage += defender.maxHp;

        if (attacker.char.id === 'saitama') {
            this.addLog(`${attacker.char.name} uso SERIOUS PUNCH! KO INSTANTANEO!`, 'ko');
            this.audio.playSeriousPunch();
            this.effects.flash('rgba(255,255,255,0.9)', 0.4);
            this.effects.screenShake(10, 0.5);
            if (this.gameLoop) {
                this.gameLoop.setSlowMotion(1.0, 0.3);
            }
        } else {
            this.addLog(`${attacker.char.name} tuvo SUERTE SUPREMA! KO INSTANTANEO!`, 'ko');
            this.audio.playExplosion();
            this.effects.flash('rgba(255, 215, 0, 0.8)', 0.3);
            this.effects.screenShake(8, 0.4);
        }

        attacker.setState('special');
        defender.setState('ko');

        const defCenter = { x: defender.x, y: defender.y - 150 };
        this.effects.spawnParticles(defCenter.x, defCenter.y, attacker.char.particleColor, 30, 350);
        this.effects.spawnDamageNumber(defCenter.x, defCenter.y - 30, 'KO!', '#f00');
        this.effects.zoom(defCenter.x, defCenter.y, 0.6, 1.3);

        this.actionDelay = 0.5;
    }

    processPlayerInput() {
        if (this.pendingPlayerSkill === null) return;
        if (this.f1.state !== 'idle' || this.f1.currentHp <= 0) return;

        const skillIdx = this.pendingPlayerSkill;
        this.pendingPlayerSkill = null;

        if (skillIdx < 0 || skillIdx >= this.f1.char.skills.length) return;
        if (this.f1.cooldowns[skillIdx] > 0) return;

        const skill = this.f1.char.skills[skillIdx];
        this.executeSkill(this.f1, this.f2, skill, skillIdx);
    }

    setPlayerSkill(index) {
        if (index < 0 || index >= this.f1.char.skills.length) return false;
        this.pendingPlayerSkill = index;
        return true;
    }

    endCombat() {
        this.finished = true;
        if (this.f1.currentHp <= 0 && this.f2.currentHp <= 0) {
            // Double KO: last attacker wins (f2 attacked second in tryAttack order)
            // Since f1 attacks first in the update loop, if both die,
            // the second attacker (f2) landed the later blow — but conventionally
            // we give it to the attacker who initiated (f1 attacks first).
            // To resolve: f1 attacked first so f1 gets credit as winner.
            this.winner = this.f1;
            this.loser = this.f2;
            this.f1.currentHp = 1; // Survive with 1 HP
            this.f2.setState('ko');
        } else if (this.f1.currentHp <= 0) {
            this.winner = this.f2;
            this.loser = this.f1;
            this.f1.setState('ko');
        } else {
            this.winner = this.f1;
            this.loser = this.f2;
            this.f2.setState('ko');
        }

        this.audio.playKO();
        this.effects.screenShake(5, 0.3);
        this.addLog(`${this.loser.char.name} ha sido derrotado!`, 'ko');
        this.addLog(`${this.winner.char.name} GANA!`, 'victory');
    }

    isOver() {
        return this.koAnimationDone;
    }

    getWinner() {
        return this.winner;
    }

    getLoser() {
        return this.loser;
    }

    getLog() {
        return this.log;
    }

    addLog(text, type) {
        this.log.push({ text, time: this.combatTime, type });
        if (this.log.length > 50) {
            this.log.shift();
        }
    }
}
