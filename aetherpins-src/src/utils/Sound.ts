export class Sound {
  enabled = true; private ctx: AudioContext | null = null;
  unlock() { try { this.ctx ??= new AudioContext(); void this.ctx.resume(); } catch { /* no audio */ } }
  play(freq: number, dur = 0.12, type: OscillatorType = 'sine') {
    if (!this.enabled || !this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
}
 
