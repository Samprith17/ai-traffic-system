/**
 * Plays a two-tone emergency siren using the Web Audio API.
 * Respects the "soundAlerts" flag stored in localStorage.
 */
export function playEmergencySiren() {
  const enabled = localStorage.getItem("soundAlerts") !== "false";
  if (!enabled) return;

  const ctx = new (window.AudioContext || window.webkitAudioContext)();

  const DURATION = 1.6;   // total siren duration (seconds)
  const REPS = 2;          // how many wail cycles

  for (let i = 0; i < REPS; i++) {
    const offset = i * (DURATION / REPS);

    // Primary oscillator — wails between 600 Hz and 1000 Hz
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(600, ctx.currentTime + offset);
    osc.frequency.linearRampToValueAtTime(1000, ctx.currentTime + offset + 0.35);
    osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + offset + 0.7);

    gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + offset + 0.75);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + offset);
    osc.stop(ctx.currentTime + offset + 0.75);
  }

  // Clean up context after siren finishes
  setTimeout(() => ctx.close(), (DURATION + 0.5) * 1000);
}
