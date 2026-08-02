let audioCtx: AudioContext | null = null;

function getContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

function playChimeA(ctx: AudioContext, time: number): void {
  // Bright bell: D5 + A5 — a bright fifth
  const freqs = [587.33, 880];
  for (const freq of freqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.45, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 1.0);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + 1.0);
  }
}

function playChimeB(ctx: AudioContext, time: number): void {
  // Warm tone: A4 + E5 — a mellow fifth
  const freqs = [440, 659.25];
  for (const freq of freqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.5, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 1.0);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + 1.0);
  }
}

/**
 * Plays a triumphant ascending fanfare when the entire series is complete.
 * Three rising major chord tones with harmonics — clearly distinct from
 * the between-timer chimes.
 */
export function playSeriesComplete(): void {
  const ctx = getContext();

  const schedule = () => {
    const now = ctx.currentTime;

    // Rising major triad: C5 → E5 → G5, each with an octave harmonic
    const notes = [
      { freq: 523.25, harmonic: 1046.5, time: now },        // C5 + C6
      { freq: 659.25, harmonic: 1318.5, time: now + 0.3 },  // E5 + E6
      { freq: 783.99, harmonic: 1567.98, time: now + 0.6 }, // G5 + G6
    ];

    for (const note of notes) {
      // Main tone (sine, sustained)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.value = note.freq;
      gain1.gain.setValueAtTime(0, note.time);
      gain1.gain.linearRampToValueAtTime(0.5, note.time + 0.04);
      gain1.gain.setValueAtTime(0.5, note.time + 0.8);
      gain1.gain.exponentialRampToValueAtTime(0.001, note.time + 1.8);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(note.time);
      osc1.stop(note.time + 1.8);

      // Octave harmonic (triangle, softer shimmer)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.value = note.harmonic;
      gain2.gain.setValueAtTime(0, note.time);
      gain2.gain.linearRampToValueAtTime(0.2, note.time + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.001, note.time + 1.4);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(note.time);
      osc2.stop(note.time + 1.4);
    }

    // Final sustained chord (all three notes together) for a big finish
    const chordTime = now + 1.0;
    const chordFreqs = [523.25, 659.25, 783.99, 1046.5];
    for (const freq of chordFreqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, chordTime);
      gain.gain.linearRampToValueAtTime(0.35, chordTime + 0.05);
      gain.gain.setValueAtTime(0.35, chordTime + 1.0);
      gain.gain.exponentialRampToValueAtTime(0.001, chordTime + 2.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(chordTime);
      osc.stop(chordTime + 2.5);
    }
  };

  if (ctx.state === "suspended") {
    ctx.resume().then(schedule);
  } else {
    schedule();
  }
}

export function playAlarm(timerIndex: number = 0): void {
  const ctx = getContext();
  const playChime = timerIndex % 2 === 0 ? playChimeA : playChimeB;

  const scheduleChimes = () => {
    const now = ctx.currentTime;
    playChime(ctx, now);
    playChime(ctx, now + 1.0);
    playChime(ctx, now + 2.0);
  };

  // Browsers suspend AudioContext in background tabs.
  // Resume it first so the chimes actually play.
  if (ctx.state === "suspended") {
    ctx.resume().then(scheduleChimes);
  } else {
    scheduleChimes();
  }
}

export const ALARM_DURATION_MS = 3000;
