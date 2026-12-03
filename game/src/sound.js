// Tiny synthesized sounds: no audio files, no network — short WebAudio beeps.
// Created lazily on the first user gesture, so browsers allow it. M toggles mute.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function beep(freq, seconds, type = 'sine', gain = 0.08) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    select() {
      beep(520, 0.06, 'sine', 0.05);
    },
    good() {
      beep(660, 0.09, 'sine', 0.08);
      setTimeout(() => beep(880, 0.12, 'sine', 0.08), 70);
    },
    bad() {
      beep(180, 0.16, 'square', 0.05);
    },
    chain() {
      beep(660, 0.07, 'triangle', 0.08);
      setTimeout(() => beep(990, 0.1, 'triangle', 0.08), 60);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
