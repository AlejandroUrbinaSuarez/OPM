export class AudioManager {
    constructor() {
        this.ctx = null;
        this.masterVolume = 0.3;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    createNoise(duration) {
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    createGain(volume, attackTime, decayTime, startTime) {
        const gain = this.ctx.createGain();
        const t = startTime || this.ctx.currentTime;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume * this.masterVolume, t + attackTime);
        gain.gain.linearRampToValueAtTime(0, t + attackTime + decayTime);
        return gain;
    }

    playHit() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.05);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1500;
        const gain = this.createGain(0.4, 0.005, 0.045, now);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.05);
    }

    playStrongHit() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.1);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1200;
        const noiseGain = this.createGain(0.4, 0.005, 0.095, now);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.1);

        const osc = this.ctx.createOscillator();
        osc.frequency.value = 80;
        osc.type = 'sine';
        const oscGain = this.createGain(0.3, 0.005, 0.095, now);
        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playExplosion() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.3);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3000, now);
        filter.frequency.exponentialRampToValueAtTime(100, now + 0.3);
        const gain = this.createGain(0.5, 0.01, 0.29, now);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.3);

        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.3);
        osc.type = 'sawtooth';
        const oscGain = this.createGain(0.3, 0.01, 0.29, now);
        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
    }

    playSlash() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(2000, now);
        osc.frequency.exponentialRampToValueAtTime(500, now + 0.03);
        osc.type = 'sawtooth';
        const gain = this.createGain(0.25, 0.003, 0.027, now);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
    }

    playPsychic() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(400, now);
        osc.type = 'sine';

        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 8;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 50;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        const gain = this.createGain(0.25, 0.02, 0.18, now);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.2);
        lfo.stop(now + 0.2);
    }

    playEnergyCharge() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.5);
        osc.type = 'sine';
        const gain = this.createGain(0.2, 0.05, 0.45, now);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
    }

    playKO() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        osc.frequency.value = 60;
        osc.type = 'sine';
        const oscGain = this.createGain(0.4, 0.01, 0.19, now);
        osc.connect(oscGain);
        oscGain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.1);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 800;
        const noiseGain = this.createGain(0.3, 0.005, 0.095, now + 0.3);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noise.start(now + 0.3);
        noise.stop(now + 0.4);
    }

    playSeriousPunch() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Charge
        const chargeOsc = this.ctx.createOscillator();
        chargeOsc.frequency.setValueAtTime(200, now);
        chargeOsc.frequency.exponentialRampToValueAtTime(1200, now + 0.3);
        chargeOsc.type = 'sine';
        const chargeGain = this.createGain(0.3, 0.05, 0.25, now);
        chargeOsc.connect(chargeGain);
        chargeGain.connect(this.ctx.destination);
        chargeOsc.start(now);
        chargeOsc.stop(now + 0.3);

        // Silence gap 0.3s, then massive explosion at 0.6s
        const t = now + 0.6;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.5);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(4000, t);
        filter.frequency.exponentialRampToValueAtTime(50, t + 0.5);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.6 * this.masterVolume, t + 0.02);
        gain.gain.linearRampToValueAtTime(0, t + 0.5);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(t);
        noise.stop(t + 0.5);

        const bassOsc = this.ctx.createOscillator();
        bassOsc.frequency.setValueAtTime(100, t);
        bassOsc.frequency.exponentialRampToValueAtTime(20, t + 0.5);
        bassOsc.type = 'sawtooth';
        const bassGain = this.ctx.createGain();
        bassGain.gain.setValueAtTime(0, t);
        bassGain.gain.linearRampToValueAtTime(0.4 * this.masterVolume, t + 0.02);
        bassGain.gain.linearRampToValueAtTime(0, t + 0.5);
        bassOsc.connect(bassGain);
        bassGain.connect(this.ctx.destination);
        bassOsc.start(t);
        bassOsc.stop(t + 0.5);
    }

    playDodge() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoise(0.04);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 2;
        const gain = this.createGain(0.2, 0.005, 0.035, now);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.04);
    }

    playFanfare() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const notes = [261.63, 329.63, 392.00]; // C4, E4, G4
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            osc.frequency.value = freq;
            osc.type = 'triangle';
            const t = now + i * 0.2;
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.3 * this.masterVolume, t + 0.02);
            gain.gain.linearRampToValueAtTime(0.2 * this.masterVolume, t + 0.15);
            gain.gain.linearRampToValueAtTime(0, t + 0.4);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.4);
        });
    }

    playSoundForType(type, isStrong) {
        if (isStrong) {
            if (type === 'slash') this.playSlash();
            else if (type === 'psychic') this.playPsychic();
            else if (type === 'energy') this.playExplosion();
            else if (type === 'fire') this.playExplosion();
            else this.playStrongHit();
        } else {
            if (type === 'slash') this.playSlash();
            else if (type === 'psychic') this.playPsychic();
            else this.playHit();
        }
    }
}
