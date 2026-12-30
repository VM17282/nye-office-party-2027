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

export type SfxKind = 'draw' | 'win' | 'pop' | 'ding' | 'strike' | 'buzz';

function tone(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  gainPeak = 0.08,
  type: OscillatorType = 'triangle'
) {
  const now = c.currentTime;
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
}

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;

  if (kind === 'draw') {
    tone(c, 523.25, 0, 0.11, 0.07);
    tone(c, 659.25, 0.08, 0.14, 0.07);
  } else if (kind === 'win') {
    tone(c, 523.25, 0, 0.14, 0.09);
    tone(c, 659.25, 0.1, 0.14, 0.09);
    tone(c, 783.99, 0.2, 0.18, 0.1);
    tone(c, 1046.5, 0.32, 0.34, 0.11);
  } else if (kind === 'ding') {
    // Family Feud answer reveal ding
    tone(c, 880, 0, 0.12, 0.1, 'sine');
    tone(c, 1174.66, 0.08, 0.28, 0.1, 'triangle');
  } else if (kind === 'strike') {
    // Classic buzzer X sound
    tone(c, 145, 0, 0.42, 0.14, 'sawtooth');
    tone(c, 110, 0.04, 0.42, 0.1, 'square');
  } else if (kind === 'buzz') {
    tone(c, 660, 0, 0.16, 0.1, 'square');
    tone(c, 880, 0.06, 0.18, 0.08, 'triangle');
  } else {
    tone(c, 420, 0, 0.08, 0.05, 'sine');
  }
}

export function playReactionSound(emoji: string, enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;

  switch (emoji) {
    case '🥂': // Crystal glass clink
      tone(c, 1975.5, 0, 0.35, 0.07, 'sine');
      tone(c, 2637.0, 0.02, 0.42, 0.05, 'sine');
      break;
    case '🎆': // Firework sparkle arpeggio
      tone(c, 587.3, 0, 0.1, 0.06, 'sine');
      tone(c, 880, 0.06, 0.12, 0.07, 'triangle');
      tone(c, 1174.6, 0.12, 0.16, 0.08, 'sine');
      tone(c, 1760, 0.18, 0.24, 0.06, 'sine');
      break;
    case '🍾': // Cork pop + fizz
      tone(c, 260, 0, 0.08, 0.12, 'triangle');
      tone(c, 740, 0.05, 0.12, 0.08, 'sine');
      tone(c, 1280, 0.1, 0.2, 0.05, 'sine');
      break;
    case '😂': // Playful bounce
      tone(c, 523.2, 0, 0.08, 0.07, 'triangle');
      tone(c, 698.5, 0.08, 0.08, 0.07, 'triangle');
      tone(c, 784, 0.16, 0.14, 0.08, 'sine');
      break;
    case '🎉': // Mini party fanfare
      tone(c, 523.2, 0, 0.09, 0.08, 'triangle');
      tone(c, 659.2, 0.07, 0.09, 0.08, 'triangle');
      tone(c, 784, 0.14, 0.1, 0.09, 'triangle');
      tone(c, 1046.5, 0.22, 0.28, 0.1, 'sine');
      break;
    case '🔥': // Rising hype chord
      tone(c, 329.6, 0, 0.12, 0.08, 'sawtooth');
      tone(c, 493.8, 0.08, 0.16, 0.07, 'triangle');
      tone(c, 659.2, 0.16, 0.22, 0.08, 'sine');
      break;
    case '👏': // Quick rhythmic taps
      tone(c, 920, 0, 0.05, 0.06, 'square');
      tone(c, 1050, 0.1, 0.05, 0.06, 'square');
      tone(c, 1180, 0.2, 0.06, 0.06, 'square');
      break;
    default: // Festive cheer chord 🥳
      tone(c, 440, 0, 0.18, 0.07, 'triangle');
      tone(c, 554.37, 0.06, 0.2, 0.07, 'triangle');
      tone(c, 659.25, 0.12, 0.26, 0.08, 'sine');
      break;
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
