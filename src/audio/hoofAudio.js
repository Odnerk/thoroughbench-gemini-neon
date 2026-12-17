/**
 * Procedural Web Audio Hoofbeat Synthesizer.
 * Generates realistic layered earthy turf thuds synced directly to equine hoof strikes!
 */
export class HoofAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.noiseBuffer = null;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this._ensureContext();
    return this.enabled;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      // Pre-generate 0.25s white noise buffer for turf impact texture
      const length = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.28));
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playStrike(legIdx, speed) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const intensity = Math.min(1.0, 0.25 + speed / 12.0);
    // Subtle pitch variance per hoof (front hooves slightly crisper than hind!)
    const isFront = legIdx === 1 || legIdx === 3;
    const baseFreq = (isFront ? 135 : 108) + (Math.random() - 0.5) * 18;

    // 1. Deep earthy turf thump (damped sine drop)
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.085);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.28 * intensity, now + 0.008);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(oscGain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // 2. Crisp hoof/grass crunch (bandpass-filtered noise)
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isFront ? 520 : 410, now);
      filter.Q.setValueAtTime(1.4, now);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.24 * intensity, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      src.connect(filter).connect(nGain).connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.11);
    }
  }
}
