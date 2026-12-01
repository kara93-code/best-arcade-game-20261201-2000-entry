// Tiny WebAudio bleeps: shoot, hit, pickup, wave clear. Created lazily on
// the first input so browsers allow it; every call is guarded, so a game
// with no audio device plays exactly the same.
let ctx = null;

function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gain) {
  const audio = ac();
  if (!audio) return;
  try {
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type || 'square';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.03, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch {
    // Sound is garnish; a failure never stops the game.
  }
}

export const sfx = {
  shoot() { blip(880, 0.06, 'square', 0.015); },
  hit() { blip(160, 0.15, 'sawtooth', 0.04); },
  pickup() { blip(1320, 0.08, 'sine', 0.03); },
  wave() { blip(523, 0.12, 'sine', 0.04); setTimeout(() => blip(784, 0.18, 'sine', 0.04), 110); },
};
