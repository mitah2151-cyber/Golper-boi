import type { EpisodeMeta } from '../data/madamTypes';

export type AmbienceKind = EpisodeMeta['ambience'];

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeCleanup: (() => void) | null = null;
  private currentKind: AmbienceKind | null = null;
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean, kind: AmbienceKind): void {
    this.enabled = next;
    if (!next) {
      this.stop();
      return;
    }
    this.play(kind);
  }

  public setScene(kind: AmbienceKind): void {
    if (!this.enabled) {
      this.currentKind = kind;
      return;
    }
    if (this.currentKind === kind && this.activeCleanup) return;
    this.play(kind);
  }

  public stop(): void {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    this.currentKind = null;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private play(kind: AmbienceKind): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }

    this.currentKind = kind;
    const noiseBuffer = this.createPinkNoiseBuffer(ctx, 6);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const sceneGain = ctx.createGain();

    let targetLevel = 0.075;

    if (kind === 'classroom') {
      // Soft room tone with distant warm murmur filter
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 50;
      targetLevel = 0.045;
    } else if (kind === 'shore_dusk') {
      // Gentle Cox's Bazar ocean surf rolling in and out
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.9;
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 260;
      targetLevel = 0.09;
    } else if (kind === 'hotel_night') {
      // Quiet nocturnal hotel room + faint ceiling fan / distant tide
      filter.type = 'bandpass';
      filter.frequency.value = 240;
      filter.Q.value = 1.1;
      lfo.frequency.value = 0.06;
      lfoGain.gain.value = 40;
      targetLevel = 0.055;
    } else {
      // midnight_sea: deeper, slower nocturnal waves
      filter.type = 'lowpass';
      filter.frequency.value = 410;
      filter.Q.value = 1.0;
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 210;
      targetLevel = 0.095;
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(sceneGain);
    sceneGain.connect(this.masterGain);

    const now = ctx.currentTime;
    sceneGain.gain.setValueAtTime(0.001, now);
    sceneGain.gain.exponentialRampToValueAtTime(1, now + 0.8);

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetLevel, now, 0.5);

    source.start(now);
    lfo.start(now);

    this.activeCleanup = () => {
      try {
        source.stop();
        lfo.stop();
        source.disconnect();
        lfo.disconnect();
        filter.disconnect();
        sceneGain.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    };
  }
}

export const ambienceEngine = new AmbienceEngine();
