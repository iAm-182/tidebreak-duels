// Synthesized sound effects for Tidebreak Duels: small WebAudio tones, no audio files.
// Every effect is optional and silent until the first user gesture unlocks the context.

let audioContext = null;

export function unlockAudio() {
  if (audioContext) return;
  try {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) audioContext = new Factory();
  } catch (error) {
    audioContext = null;
  }
}

function tone(frequency, seconds, type, gainValue, delay) {
  if (!audioContext) return;
  const start = audioContext.currentTime + (delay || 0);
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type || "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(gainValue || 0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export function playSelectSound() { tone(520, 0.07, "triangle", 0.05); }
export function playCardSound() { tone(300, 0.09, "square", 0.05); tone(450, 0.08, "triangle", 0.04, 0.04); }
export function playClashSound() { tone(140, 0.22, "sawtooth", 0.09); tone(90, 0.3, "sine", 0.1, 0.05); }
export function playComboSound() { tone(660, 0.1, "triangle", 0.06); tone(880, 0.12, "triangle", 0.06, 0.08); }
export function playWinSound() { tone(523, 0.16, "triangle", 0.08); tone(659, 0.16, "triangle", 0.08, 0.13); tone(784, 0.3, "triangle", 0.09, 0.26); }
export function playLossSound() { tone(392, 0.2, "sine", 0.08); tone(311, 0.2, "sine", 0.08, 0.16); tone(233, 0.34, "sine", 0.08, 0.32); }
