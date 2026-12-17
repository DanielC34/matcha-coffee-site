// Synthesized Web Audio API sound engine — zero external audio files required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastRattleTime = 0;
  private lastClickTime = 0;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Crisp subtle tapioca pearl tap/click */
  public playPearlClick(volume = 0.12) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastClickTime < 0.028) return;
    this.lastClickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 540 + Math.random() * 260;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Soft filtered pouring noise; returns stop handle */
  public startPour(type: 'tea' | 'milk'): () => void {
    const ctx = this.ensureContext();
    if (!ctx) return () => {};
    const now = ctx.currentTime;

    const buffer = this.createNoiseBuffer(ctx, 2.5);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(type === 'tea' ? 900 : 680, now);
    filter.frequency.linearRampToValueAtTime(type === 'tea' ? 1350 : 980, now + 1.4);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        src.stop(t + 0.16);
      } catch {
        // ignore already stopped
      }
    };
  }

  /** Heavy mechanical clunk + pressurized seal hiss */
  public playSealClunk() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Mechanical thud
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);

    oscGain.gain.setValueAtTime(0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Metallic latch click
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(420, now + 0.02);
    clickOsc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
    clickGain.gain.setValueAtTime(0.07, now + 0.02);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now + 0.02);
    clickOsc.stop(now + 0.08);

    // Short steam/heat hiss
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = this.createNoiseBuffer(ctx, 0.24);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, now + 0.08);
    hissGain.gain.linearRampToValueAtTime(0.09, now + 0.11);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    hissSrc.connect(hp);
    hp.connect(hissGain);
    hissGain.connect(ctx.destination);
    hissSrc.start(now + 0.08);
    hissSrc.stop(now + 0.31);
  }

  /** Subtle shaking rattle & ice/ticket rustle */
  public playShakeRattle(intensity: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastRattleTime < 0.075) return;
    this.lastRattleTime = now;

    const clamped = Math.min(1, Math.max(0.15, intensity));

    // Ice & pearl rattle
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.065);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600 + Math.random() * 900;
    bp.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 * clamped, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.065);

    // Subtle paper ticket flutter when shaking strongly
    if (clamped > 0.55) {
      const tick = ctx.createOscillator();
      const tickGain = ctx.createGain();
      tick.type = 'triangle';
      tick.frequency.setValueAtTime(320 + Math.random() * 140, now);
      tickGain.gain.setValueAtTime(0.03 * clamped, now);
      tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      tick.connect(tickGain);
      tickGain.connect(ctx.destination);
      tick.start(now);
      tick.stop(now + 0.035);
    }
  }

  /** Signature loud, crunchy, satisfying POP */
  public playPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Low-frequency acoustic thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(210, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    thudGain.gain.setValueAtTime(0.55, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.15);

    // 2. Bright burst of noise (plastic film burst)
    const burst = ctx.createBufferSource();
    burst.buffer = this.createNoiseBuffer(ctx, 0.12);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(750, now + 0.1);
    bp.Q.value = 0.9;
    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0.45, now);
    burstGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    burst.connect(bp);
    bp.connect(burstGain);
    burstGain.connect(ctx.destination);
    burst.start(now);
    burst.stop(now + 0.12);

    // 3. Crisp high-frequency transient snap
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1450, now);
    snap.frequency.exponentialRampToValueAtTime(340, now + 0.025);
    snapGain.gain.setValueAtTime(0.35, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    snap.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.032);
  }

  /** Soft playful slurp while sipping */
  public playSlurp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.16);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, now);
    bp.frequency.exponentialRampToValueAtTime(1800, now + 0.14);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
  }

  /** Tiny crisp ticket printer sound */
  public playTicketPrint() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.025);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }
}

export const soundEngine = new SoundEngine();
