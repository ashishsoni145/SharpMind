// Zero-dependency Web Audio API synthesized focus soundscapes (works offline)
export type AmbientSoundId = 'off' | 'rain' | 'brown' | 'binaural' | 'white';

export const AMBIENT_SOUNDS: { id: AmbientSoundId; label: string; desc: string }[] = [
  { id: 'off', label: 'Off', desc: 'Silent deep work' },
  { id: 'brown', label: 'Brown Noise', desc: 'Warm low-frequency blanket' },
  { id: 'rain', label: 'Soft Rain', desc: 'Filtered pink rain texture' },
  { id: 'binaural', label: 'Alpha 10 Hz', desc: 'Calm focus binaural hum' },
  { id: 'white', label: 'White Noise', desc: 'Mask room chatter' },
];

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private sources: AudioNode[] = [];
  private activeId: AmbientSoundId = 'off';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public stop(): void {
    for (const s of this.sources) {
      try {
        if ('stop' in s && typeof (s as AudioScheduledSourceNode).stop === 'function') {
          (s as AudioScheduledSourceNode).stop();
        }
        s.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.sources = [];
    this.activeId = 'off';
  }

  public setVolume(vol: number): void {
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(Math.max(0, Math.min(0.6, vol * 0.45)), this.ctx.currentTime, 0.08);
    }
  }

  public play(soundId: AmbientSoundId, volume: number): void {
    if (soundId === 'off') {
      this.stop();
      return;
    }
    if (this.activeId === soundId) {
      this.setVolume(volume);
      return;
    }
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0, Math.min(0.6, volume * 0.45)), ctx.currentTime);
    gain.connect(ctx.destination);
    this.gain = gain;
    this.sources.push(gain);
    this.activeId = soundId;

    if (soundId === 'binaural') {
      const merger = ctx.createChannelMerger(2);
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 180;
      oscR.frequency.value = 190; // 10 Hz alpha beat
      oscL.connect(merger, 0, 0);
      oscR.connect(merger, 0, 1);
      merger.connect(gain);
      oscL.start();
      oscR.start();
      this.sources.push(merger, oscL, oscR);
      return;
    }

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (soundId === 'white') {
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
    } else if (soundId === 'brown') {
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * w) / 1.02;
        last = data[i];
        data[i] *= 2.4;
      }
    } else {
      // Soft rain (pink noise)
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
        b6 = w * 0.115926;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    if (soundId === 'rain') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      src.connect(filter);
      filter.connect(gain);
      this.sources.push(filter);
    } else {
      src.connect(gain);
    }

    src.start();
    this.sources.push(src);
  }
}

export const focusAudio = new FocusAudioEngine();
