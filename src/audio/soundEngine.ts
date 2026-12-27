import type { SoundCue } from '../types/game';

type AudioContextConstructor = new () => AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) {
      return null;
    }
    const Ctor = getAudioContextConstructor();
    if (!Ctor) {
      return null;
    }
    try {
      if (!this.ctx) {
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore autoplay restriction errors until next interaction.
        });
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    startOffsetSec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      const start = ctx.currentTime + startOffsetSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec + 0.02);
    } catch {
      // Audio playback must never break gameplay.
    }
  }

  private playNoiseBurst(durationSec: number, volume: number, startOffsetSec = 0, centerFreq = 1600): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = centerFreq;
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      const start = ctx.currentTime + startOffsetSec;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(start);
      source.stop(start + durationSec + 0.01);
    } catch {
      // Audio playback must never break gameplay.
    }
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          // Ignore resume errors.
        });
      }
    } catch {
      // No-op.
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  playDiceShake(): void {
    for (let i = 0; i < 4; i += 1) {
      this.playNoiseBurst(0.045, 0.14, i * 0.065, 1300 + i * 240);
      this.playTone(320 + i * 55, 0.035, 'triangle', 0.04, i * 0.065, 180);
    }
  }

  playStep(stepIndex = 0): void {
    const pitch = 240 + (Math.abs(stepIndex) % 8) * 18;
    this.playTone(pitch, 0.055, 'triangle', 0.08, 0, pitch * 0.65);
  }

  playGain(): void {
    this.playTone(587.33, 0.1, 'sine', 0.11, 0);
    this.playTone(783.99, 0.12, 'sine', 0.11, 0.07);
    this.playTone(1046.5, 0.22, 'sine', 0.12, 0.14);
  }

  playPay(): void {
    this.playTone(440, 0.11, 'triangle', 0.1, 0, 311.13);
    this.playTone(293.66, 0.18, 'triangle', 0.1, 0.09, 220);
  }

  playJail(): void {
    this.playTone(196, 0.18, 'sawtooth', 0.08, 0, 146.83);
    this.playTone(146.83, 0.28, 'sawtooth', 0.09, 0.16, 110);
    this.playNoiseBurst(0.08, 0.1, 0.02, 700);
  }

  playCardFlip(): void {
    this.playNoiseBurst(0.09, 0.11, 0, 2400);
    this.playTone(620, 0.07, 'sine', 0.05, 0.02, 920);
  }

  playBuild(): void {
    this.playTone(261.63, 0.08, 'square', 0.06, 0, 329.63);
    this.playTone(392, 0.11, 'triangle', 0.09, 0.07, 523.25);
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, idx === notes.length - 1 ? 0.45 : 0.16, 'triangle', 0.12, idx * 0.11);
    });
  }

  play(cue: SoundCue): void {
    switch (cue) {
      case 'dice':
        this.playDiceShake();
        break;
      case 'step':
        this.playStep();
        break;
      case 'gain':
        this.playGain();
        break;
      case 'pay':
        this.playPay();
        break;
      case 'jail':
        this.playJail();
        break;
      case 'card':
        this.playCardFlip();
        break;
      case 'build':
        this.playBuild();
        break;
      case 'victory':
        this.playVictory();
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
