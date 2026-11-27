'use client';

export type SfxKind =
 | 'click'
 | 'flip'
 | 'nav'
 | 'open'
 | 'close'
 | 'verify'
 | 'success'
 | 'error'
 | 'victory'
 | 'copy';

class SoundEngine {
 private ctx: AudioContext | null = null;
 private sfxEnabled = true;
 private musicEnabled = false;
 private musicTimer: ReturnType<typeof setInterval> | null = null;
 private musicGain: GainNode | null = null;
 private step = 0;
 private nextNoteTime = 0;
 private visibilityBound = false;

 private ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!this.ctx) {
   const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
   if (!Ctx) return null;
   this.ctx = new Ctx();
  }
  if (this.ctx.state === 'suspended') {
   void this.ctx.resume().catch(() => {});
  }
  return this.ctx;
 }

 setSfxEnabled(enabled: boolean) {
  this.sfxEnabled = enabled;
 }

 setMusicEnabled(enabled: boolean) {
  this.musicEnabled = enabled;
  if (typeof document !== 'undefined' && !this.visibilityBound) {
   this.visibilityBound = true;
   document.addEventListener('visibilitychange', () => {
    if (document.hidden) this.pauseMusic();
    else if (this.musicEnabled) this.startMusic();
   });
  }
  if (enabled) {
   this.startMusic();
  } else {
   this.stopMusic();
  }
 }

 unlockAudio() {
  if (!this.musicEnabled && !this.sfxEnabled) return;
  const ctx = this.ensureContext();
  if (ctx && this.musicEnabled && !this.musicTimer && !document.hidden) {
   this.startMusic();
  }
 }

 play(kind: SfxKind) {
  if (!this.sfxEnabled) return;
  const ctx = this.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  switch (kind) {
   case 'click':
    this.tone(ctx, now, 520, 340, 0.045, 0.055, 'triangle');
    break;
   case 'nav':
    this.tone(ctx, now, 360, 480, 0.065, 0.045, 'sine');
    break;
   case 'open':
    this.tone(ctx, now, 420, 580, 0.08, 0.05, 'sine');
    this.tone(ctx, now + 0.045, 620, 740, 0.09, 0.045, 'sine');
    break;
   case 'close':
    this.tone(ctx, now, 460, 310, 0.075, 0.045, 'sine');
    break;
   case 'flip':
    this.noiseSwish(ctx, now, 0.11, 0.075, 1600, 900);
    this.tone(ctx, now + 0.02, 260, 410, 0.06, 0.04, 'triangle');
    break;
   case 'copy':
    this.tone(ctx, now, 660, 880, 0.07, 0.05, 'sine');
    break;
   case 'verify':
    this.tone(ctx, now, 523.25, 523.25, 0.09, 0.065, 'triangle');
    this.tone(ctx, now + 0.085, 783.99, 783.99, 0.15, 0.075, 'triangle');
    break;
   case 'success': {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
     this.tone(ctx, now + i * 0.065, freq, freq, 0.18, 0.065, 'triangle');
    });
    break;
   }
   case 'error':
    this.tone(ctx, now, 210, 175, 0.11, 0.07, 'triangle');
    this.tone(ctx, now + 0.11, 170, 135, 0.14, 0.07, 'triangle');
    break;
   case 'victory': {
    const fanfare = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    fanfare.forEach((freq, i) => {
     this.tone(ctx, now + i * 0.085, freq, freq, 0.28, 0.075, 'triangle');
    });
    break;
   }
  }
 }

 private tone(
  ctx: AudioContext,
  start: number,
  f0: number,
  f1: number,
  dur: number,
  vol: number,
  type: OscillatorType
 ) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, start);
  if (f1 !== f0) {
   osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), start + dur);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
 }

 private noiseSwish(
  ctx: AudioContext,
  start: number,
  dur: number,
  vol: number,
  fStart: number,
  fEnd: number
 ) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
   data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(fStart, start);
  filter.frequency.exponentialRampToValueAtTime(fEnd, start + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + dur + 0.02);
 }

 // Classic 5/4 spy-thriller groove (10 eighth-note steps per bar, 4-bar phrase)
 private startMusic() {
  if (typeof window === 'undefined') return;
  if (this.musicTimer) return;
  const ctx = this.ensureContext();
  if (!ctx) return;

  if (!this.musicGain) {
   this.musicGain = ctx.createGain();
   this.musicGain.gain.value = 0.0001;
   this.musicGain.connect(ctx.destination);
  }
  const now = ctx.currentTime;
  this.musicGain.gain.cancelScheduledValues(now);
  this.musicGain.gain.setTargetAtTime(0.15, now, 0.25);

  this.nextNoteTime = now + 0.06;
  const stepDur = 0.175; // ~171 BPM eighth-note (5/4 espionage tempo)

  // 10-step (5/4) iconic espionage bass ostinato in G minor (Hz)
  const G2 = 98.0;
  const F2 = 87.31;
  const Gb2 = 92.5;
  const Bb2 = 116.54;
  const C3 = 130.81;

  // 4-bar (40-step) spy lead motif
  const D5 = 587.33, Bb4 = 466.16, G4 = 392.0, Gb4 = 369.99, F4 = 349.23, E4 = 329.63;
  const leadMap: Record<number, [number, number]> = {
   0: [Bb4, 0.3], 3: [G4, 0.28], 6: [D5, 0.65],
   10: [Bb4, 0.3], 13: [G4, 0.28], 16: [D5, 0.55],
   20: [Bb4, 0.3], 23: [G4, 0.28], 26: [Gb4, 0.62],
   30: [Bb4, 0.26], 33: [F4, 0.28], 36: [E4, 0.58]
  };

  const scheduleStep = (stepIdx: number, t: number) => {
   if (!this.musicGain) return;
   const barStep = stepIdx % 10;
   const phraseStep = stepIdx % 40;

   // Bassline (3 + 3 + 2 + 2 feel in 5/4)
   let bassFreq = 0;
   let bassDur = 0.24;
   if (barStep === 0) { bassFreq = G2; bassDur = 0.36; }
   else if (barStep === 3) { bassFreq = G2; bassDur = 0.34; }
   else if (barStep === 6) { bassFreq = phraseStep >= 30 ? F2 : Bb2; bassDur = 0.24; }
   else if (barStep === 8) { bassFreq = phraseStep >= 30 ? Gb2 : C3; bassDur = 0.24; }

   if (bassFreq) {
    this.musicNote(ctx, t, bassFreq, bassDur, 0.42, 'sawtooth', 420);
   }

   // Subtle brushed spy percussion pulse
   if (barStep === 0 || barStep === 3 || barStep === 6 || barStep === 8) {
    this.musicHat(ctx, t, barStep === 0 ? 0.08 : 0.045);
   } else if (barStep % 2 === 1) {
    this.musicHat(ctx, t, 0.025);
   }

   // Mellow stealth lead (plays on bars 5-8 of every 8-bar cycle so it breathes)
   const cycleBar = Math.floor((stepIdx % 80) / 10);
   if (cycleBar >= 2 && leadMap[phraseStep]) {
    const [freq, dur] = leadMap[phraseStep];
    this.musicNote(ctx, t, freq, dur, 0.16, 'triangle', 1400);
   }
  };

  this.musicTimer = setInterval(() => {
   if (!this.ctx || !this.musicEnabled || document.hidden || this.ctx.state !== 'running') return;
   if (this.nextNoteTime < this.ctx.currentTime) {
    this.nextNoteTime = this.ctx.currentTime + 0.04;
   }
   while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
    scheduleStep(this.step, this.nextNoteTime);
    this.nextNoteTime += stepDur;
    this.step = (this.step + 1) % 80;
   }
  }, 50);
 }

 private musicNote(
  ctx: AudioContext,
  start: number,
  freq: number,
  dur: number,
  vol: number,
  type: OscillatorType,
  cutoff: number
 ) {
  if (!this.musicGain) return;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.45), start + dur);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(this.musicGain);
  osc.start(start);
  osc.stop(start + dur + 0.03);
 }

 private musicHat(ctx: AudioContext, start: number, vol: number) {
  if (!this.musicGain) return;
  const len = Math.floor(ctx.sampleRate * 0.04);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 5200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.04);
  src.connect(hp);
  hp.connect(gain);
  gain.connect(this.musicGain);
  src.start(start);
  src.stop(start + 0.045);
 }

 private pauseMusic() {
  if (this.musicTimer) {
   clearInterval(this.musicTimer);
   this.musicTimer = null;
  }
  if (this.ctx && this.musicGain) {
   const now = this.ctx.currentTime;
   this.musicGain.gain.cancelScheduledValues(now);
   this.musicGain.gain.setTargetAtTime(0.0001, now, 0.08);
  }
 }

 private stopMusic() {
  this.pauseMusic();
  this.step = 0;
 }
}

export const sound = new SoundEngine();
