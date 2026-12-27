// Gentle synthesized winter music-box loop & tactile sound effects using Web Audio API.

const MELODY_HZ = [
  523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0,
  587.33, 0, 659.25, 0, 523.25, 0, 0, 0,
  440.0, 0, 523.25, 0, 659.25, 0, 587.33, 0,
  493.88, 0, 392.0, 0, 440.0, 0, 0, 0,
  523.25, 0, 783.99, 0, 880.0, 0, 783.99, 0,
  659.25, 0, 587.33, 0, 523.25, 0, 0, 0,
];

const STEP_DURATION_S = 0.39;
const SCHEDULER_INTERVAL_MS = 80;
const SCHEDULE_AHEAD_S = 0.18;

type ChimeType = 'unlock' | 'catch' | 'hit' | 'success' | 'tick' | 'firework' | 'page';

class WinterSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private suspendTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private enabled = true;
  private unlocked = false;
  private visibilityBound = false;

  private bindVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopLoop();
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (this.enabled && this.unlocked) {
        this.resumeAndStartLoop();
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindVisibilityListener();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.enabled ? 0.5 : 0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    this.unlocked = true;
    return this.ctx;
  }

  private resumeAndStartLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.enabled && (typeof document === 'undefined' || !document.hidden)) {
            this.startLoop();
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      this.startLoop();
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stopLoop();
      if (this.suspendTimer !== null) {
        window.clearTimeout(this.suspendTimer);
        this.suspendTimer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        this.suspendTimer = window.setTimeout(() => {
          this.suspendTimer = null;
          if (!this.enabled && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, 120);
      }
    } else {
      if (this.suspendTimer !== null) {
        window.clearTimeout(this.suspendTimer);
        this.suspendTimer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.5, now + 0.08);
      }
      if (this.unlocked && (typeof document === 'undefined' || !document.hidden)) {
        this.resumeAndStartLoop();
      }
    }
  }

  public isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public unlockAndStartIfEnabled(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (typeof document === 'undefined' || !document.hidden) {
      this.resumeAndStartLoop();
    }
  }

  private startLoop(): void {
    const ctx = this.ctx;
    if (!ctx || this.loopTimer !== null || !this.enabled || ctx.state !== 'running') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.scheduleNotes();
    this.loopTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || (typeof document !== 'undefined' && document.hidden)) {
        this.stopLoop();
        return;
      }
      if (this.ctx.state === 'running') {
        this.scheduleNotes();
      }
    }, SCHEDULER_INTERVAL_MS);
  }

  private stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private scheduleNotes(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    // Catch up cleanly if the tab was throttled briefly
    if (this.nextNoteTime < ctx.currentTime - 0.1) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }
    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
      this.scheduleStepAt(this.nextNoteTime);
      this.nextNoteTime += STEP_DURATION_S;
    }
  }

  private scheduleStepAt(when: number): void {
    const ctx = this.ctx;
    const out = this.masterGain ?? ctx?.destination;
    if (!ctx || !out) return;
    const freq = MELODY_HZ[this.stepIndex % MELODY_HZ.length];
    this.stepIndex += 1;
    if (!freq) return;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.028, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.15);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.006, when);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(out);

    osc.start(when);
    harm.start(when);
    osc.stop(when + 1.2);
    harm.stop(when + 1.2);
  }

  private playChimeNow(type: ChimeType): void {
    const ctx = this.ctx;
    const out = this.masterGain ?? ctx?.destination;
    if (!ctx || !out || ctx.state !== 'running' || !this.enabled) return;
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      startOffset: number,
      dur: number,
      vol: number,
      wave: OscillatorType = 'sine',
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.04);
    };

    if (type === 'unlock') {
      tone(523.25, 0, 0.35, 0.05);
      tone(659.25, 0.09, 0.4, 0.05);
      tone(783.99, 0.18, 0.6, 0.055);
    } else if (type === 'catch') {
      tone(740, 0, 0.14, 0.035);
      tone(987.77, 0.05, 0.2, 0.03);
    } else if (type === 'hit') {
      tone(190, 0, 0.18, 0.05, 'triangle');
      tone(140, 0.06, 0.22, 0.045, 'sawtooth');
    } else if (type === 'success') {
      tone(523.25, 0, 0.3, 0.045);
      tone(659.25, 0.08, 0.3, 0.045);
      tone(783.99, 0.16, 0.35, 0.045);
      tone(1046.5, 0.25, 0.7, 0.055);
    } else if (type === 'tick') {
      tone(620, 0, 0.05, 0.02, 'triangle');
    } else if (type === 'firework') {
      tone(320, 0, 0.18, 0.025, 'sine');
      tone(880, 0.12, 0.35, 0.03, 'triangle');
      tone(1174, 0.16, 0.45, 0.025, 'sine');
    } else if (type === 'page') {
      tone(290, 0, 0.11, 0.015, 'triangle');
      tone(440, 0.08, 0.16, 0.014, 'sine');
    }
  }

  public playChime(type: ChimeType): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      this.playChimeNow(type);
      return;
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.enabled) {
            this.playChimeNow(type);
            if (typeof document === 'undefined' || !document.hidden) {
              this.startLoop();
            }
          }
        })
        .catch(() => {});
    }
  }
}

export const soundEngine = new WinterSoundEngine();
