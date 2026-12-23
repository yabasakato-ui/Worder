type SoundEvent =
  | 'click'
  | 'valid'
  | 'invalid'
  | 'turn'
  | 'join'
  | 'match'
  | 'challenge'
  | 'victory'
  | 'draw'
  | 'achievement';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.6;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, durationMs: number, type: OscillatorType = 'sine', delayMs = 0, gainScale = 0.2) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const peak = Math.max(0.001, gainScale * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  play(event: SoundEvent) {
    if (!this.enabled || this.volume <= 0) return;
    switch (event) {
      case 'click':
        this.tone(540, 50, 'triangle', 0, 0.09);
        break;
      case 'valid':
        this.tone(523.25, 110, 'sine', 0, 0.16);
        this.tone(659.25, 140, 'sine', 65, 0.18);
        break;
      case 'invalid':
        this.tone(210, 140, 'sawtooth', 0, 0.11);
        this.tone(165, 180, 'sawtooth', 90, 0.11);
        break;
      case 'turn':
        this.tone(440, 90, 'triangle', 0, 0.1);
        break;
      case 'join':
        this.tone(493.88, 120, 'sine', 0, 0.14);
        this.tone(739.99, 160, 'sine', 85, 0.15);
        break;
      case 'match':
        this.tone(440, 110, 'triangle', 0, 0.16);
        this.tone(554.37, 110, 'triangle', 90, 0.16);
        this.tone(659.25, 220, 'triangle', 180, 0.18);
        break;
      case 'challenge':
        this.tone(330, 150, 'square', 0, 0.1);
        this.tone(440, 150, 'square', 110, 0.1);
        this.tone(330, 200, 'square', 220, 0.1);
        break;
      case 'victory':
        this.tone(523.25, 140, 'triangle', 0, 0.18);
        this.tone(659.25, 140, 'triangle', 110, 0.18);
        this.tone(783.99, 180, 'triangle', 220, 0.19);
        this.tone(1046.5, 320, 'sine', 340, 0.22);
        break;
      case 'draw':
        this.tone(392, 160, 'sine', 0, 0.14);
        this.tone(349.23, 220, 'sine', 140, 0.14);
        break;
      case 'achievement':
        this.tone(659.25, 100, 'sine', 0, 0.16);
        this.tone(783.99, 100, 'sine', 80, 0.16);
        this.tone(987.77, 120, 'sine', 160, 0.17);
        this.tone(1318.5, 280, 'sine', 240, 0.2);
        break;
    }
  }
}

export const soundFx = new SoundEngine();
