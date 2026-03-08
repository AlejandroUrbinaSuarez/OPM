export class GameLoop {
    constructor() {
        this.lastTime = 0;
        this.running = false;
        this.speedMultiplier = 1;
        this.slowMotionFactor = 1;
        this.slowMotionTimer = 0;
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

    setSlowMotion(duration, factor) {
        this.slowMotionTimer = duration;
        this.slowMotionFactor = factor;
    }

    loop(currentTime) {
        if (!this.running) return;
        const rawDelta = (currentTime - this.lastTime) / 1000;
        let delta = Math.min(rawDelta, 0.1) * this.speedMultiplier;

        if (this.slowMotionTimer > 0) {
            delta *= this.slowMotionFactor;
            this.slowMotionTimer -= rawDelta;
            if (this.slowMotionTimer <= 0) {
                this.slowMotionFactor = 1;
            }
        }

        this.lastTime = currentTime;
        this.updateFn(delta);
        this.renderFn();
        requestAnimationFrame((t) => this.loop(t));
    }
}
