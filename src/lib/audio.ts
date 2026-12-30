let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

export function playSfx(kind: 'draw' | 'win' | 'pop', enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;
  const now = c.currentTime;

  const tone = (freq: number, start: number, dur: number, gainPeak = 0.08, type: OscillatorType = 'triangle') => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now + start);
    g.gain.setValueAtTime(0.001, now + start);
    g.gain.linearRampToValueAtTime(gainPeak, now + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now + start);
    o.stop(now + start + dur + 0.02);
  };

  if (kind === 'draw') {
    tone(523.25, 0, 0.11, 0.07);
    tone(659.25, 0.08, 0.14, 0.07);
  } else if (kind === 'win') {
    tone(523.25, 0, 0.14, 0.09);
    tone(659.25, 0.1, 0.14, 0.09);
    tone(783.99, 0.2, 0.18, 0.1);
    tone(1046.5, 0.32, 0.34, 0.11);
  } else {
    tone(420, 0, 0.08, 0.05, 'sine');
  }
}

export function speakNumber(num: number, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(num));
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}
