// Sound, synthesised with WebAudio — no audio files, nothing to load. A low
// thruster hum that follows speed, a rising sweep while a scan runs, a chime
// arpeggio when a discovery lands, a low warning pulse as the nova nears, and a
// fanfare for a finished survey. Created on the first user gesture, so a browser
// never blocks it; M mutes it.

export function createAudio() {
  let ctx = null;
  let thrust = null;
  let thrustGain = null;
  let thrustFilter = null;
  let scanOsc = null;
  let scanGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      thrust = ctx.createOscillator();
      thrust.type = 'sawtooth';
      thrust.frequency.value = 48;
      thrustFilter = ctx.createBiquadFilter();
      thrustFilter.type = 'lowpass';
      thrustFilter.frequency.value = 320;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0;
      thrust.connect(thrustFilter);
      thrustFilter.connect(thrustGain);
      thrustGain.connect(ctx.destination);
      thrust.start();
      scanOsc = ctx.createOscillator();
      scanOsc.type = 'sine';
      scanOsc.frequency.value = 520;
      scanGain = ctx.createGain();
      scanGain.gain.value = 0;
      scanOsc.connect(scanGain);
      scanGain.connect(ctx.destination);
      scanOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, when, dur, vol, type = 'sine') {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  }

  return {
    /** Call from any user gesture: unlocks the context. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    /** Thruster hum follows speed (0..1 of top speed); the scan sweep rises while scanning. */
    update(speedRatio, thrusting, scanning) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const target = thrusting ? 0.04 + speedRatio * 0.05 : 0;
      thrustGain.gain.setTargetAtTime(target, t, 0.08);
      thrust.frequency.setTargetAtTime(46 + speedRatio * 120, t, 0.06);
      thrustFilter.frequency.setTargetAtTime(280 + speedRatio * 1200, t, 0.1);
      if (scanning) {
        scanGain.gain.setTargetAtTime(0.05, t, 0.1);
        scanOsc.frequency.setTargetAtTime(520 + scanning * 520, t, 0.1);
      } else {
        scanGain.gain.setTargetAtTime(0, t, 0.05);
      }
    },
    countdown() {
      tone(440, 0, 0.12, 0.2);
      tone(440, 0.5, 0.12, 0.2);
      tone(880, 1, 0.35, 0.25);
    },
    /** Two low thuds for a rover touchdown. */
    touchdown() {
      tone(110, 0, 0.18, 0.25, 'triangle');
      tone(90, 0.18, 0.25, 0.22, 'triangle');
    },
    discovery() {
      tone(523, 0, 0.18, 0.2);
      tone(659, 0.12, 0.18, 0.2);
      tone(784, 0.24, 0.3, 0.22);
      tone(1047, 0.36, 0.45, 0.18);
    },
    novaWarning() {
      tone(220, 0, 0.3, 0.22, 'triangle');
      tone(220, 0.4, 0.3, 0.22, 'triangle');
      tone(220, 0.8, 0.5, 0.22, 'triangle');
    },
    finish() {
      tone(523, 0, 0.15, 0.2);
      tone(659, 0.15, 0.15, 0.2);
      tone(784, 0.3, 0.15, 0.2);
      tone(1047, 0.45, 0.5, 0.22);
    },
    toggleMute() {
      muted = !muted;
      if (ctx) {
        thrustGain.gain.value = 0;
        scanGain.gain.value = 0;
      }
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
