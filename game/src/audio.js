// The sound of Lullock, made, not played back: a soft two-tone pad through a low-pass filter,
// and one gentle chime each time a star settles. There are no audio files and no network.
// The pad starts quiet and gets quieter still as the scene dims; the chimes fade with it.
// Audio only starts after the player's first gesture, as browsers require.

import { DIM } from './config.js';

/** The pad's opening master volume; everything else is a share of it. */
const PAD_VOLUME = 0.11;

export function createAudio() {
  let context = null;
  let master = null;
  let padFilter = null;
  let muted = false;
  let progress = 0;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = muted ? 0 : PAD_VOLUME;
      master.connect(context.destination);

      // The pad: two low sines a fifth apart, breathing slowly through a soft filter.
      padFilter = context.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 620;
      padFilter.Q.value = 0.4;
      padFilter.connect(master);
      const padGain = context.createGain();
      padGain.gain.value = 0.5;
      padGain.connect(padFilter);
      for (const [freq, gain] of [[110, 0.5], [164.81, 0.34], [220, 0.16]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = context.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
      }
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  /** Call on the first gesture: unlocks audio and starts the pad. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') void context.resume();
  }

  /** A star settled: one soft chime, quieter as the session dims. */
  function chime() {
    if (!ensure() || muted) return;
    const t = context.currentTime;
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 659.25;
    const g = context.createGain();
    const peak = 0.16 * (1 - 0.6 * progress);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 2.5);
    const fifth = context.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = 987.77;
    const g2 = context.createGain();
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(peak * 0.4, t + 0.02);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    fifth.connect(g2);
    g2.connect(master);
    fifth.start(t);
    fifth.stop(t + 1.9);
  }

  /** The session's progress, 0 to 1: the pad quiets smoothly as the scene dims. */
  function setProgress(p) {
    progress = Math.max(0, Math.min(1, p));
    if (!context || !master) return;
    const target = muted ? 0 : PAD_VOLUME * (DIM.quietShare + (1 - DIM.quietShare) * (1 - progress));
    master.gain.setTargetAtTime(target, context.currentTime, 0.8);
  }

  function toggleMute() {
    muted = !muted;
    if (context && master) master.gain.setTargetAtTime(muted ? 0 : PAD_VOLUME, context.currentTime, 0.2);
    return muted;
  }

  return { unlock, chime, setProgress, toggleMute, isMuted: () => muted };
}
