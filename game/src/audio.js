// All sound is synthesised with WebAudio: short oscillator blips and sweeps, no audio
// files. The context is created on the first user gesture, so the title screen stays
// silent until the player starts. A quiet pentatonic step sequencer hums under play.

const PENTA = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3];
const BASE_FREQ = 220;

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicStep = 0;
  let musicTimer = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.05;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  /** Resume (and create) the context from a user gesture. */
  function unlock() {
    if (ensure() && ctx.state === 'suspended') void ctx.resume();
  }

  function tone(freq, duration, type, volume, slideTo, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  /** A soft filtered noise burst, for the dash whoosh and the shatter. */
  function noiseBurst(duration, volume, fromFreq, toFreq) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(fromFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t0 + duration);
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    /** Pickup blip: the pitch climbs with the combo, so a streak sounds like a climb. */
    pickup(combo) {
      const step = Math.min(combo, 12);
      const freq = 520 * Math.pow(2, step / 12);
      tone(freq, 0.14, 'sine', 0.22, freq * 1.5);
      tone(freq * 2, 0.1, 'triangle', 0.08);
    },
    bloom() {
      tone(660, 0.16, 'sine', 0.22, 990);
      tone(990, 0.2, 'sine', 0.18, 1320, 0.07);
      tone(1320, 0.24, 'sine', 0.14, 1760, 0.14);
    },
    dash() {
      noiseBurst(0.22, 0.3, 2400, 300);
    },
    shatter() {
      noiseBurst(0.16, 0.28, 1400, 200);
      tone(180, 0.12, 'square', 0.1, 60);
    },
    nearMiss() {
      tone(880, 0.07, 'sine', 0.1, 1180);
    },
    hit() {
      tone(160, 0.35, 'sawtooth', 0.3, 40);
      noiseBurst(0.3, 0.3, 900, 120);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, undefined, i * 0.09));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.2, undefined, i * 0.16));
    },
    click() {
      tone(700, 0.06, 'sine', 0.15, 900);
    },
    /** Advance the background sequencer; call once per frame while playing. */
    tick(dt, playing) {
      if (!ensure() || muted || !playing) return;
      musicTimer += dt;
      if (musicTimer < 0.32) return;
      musicTimer = 0;
      const note = PENTA[musicStep % PENTA.length];
      musicStep += 1;
      const freq = BASE_FREQ * Math.pow(2, note / 12);
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.5, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(t0);
      osc.stop(t0 + 0.65);
    },
  };
}
