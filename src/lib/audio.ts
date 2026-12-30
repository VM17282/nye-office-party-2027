let audioCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

function ctx(): AudioContext | null {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(c: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export type SfxKind = 'draw' | 'win' | 'pop' | 'ding' | 'strike' | 'buzz';

function tone(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  gainPeak = 0.09,
  type: OscillatorType = 'triangle',
  endFreq?: number
) {
  const now = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now + start);
  if (endFreq !== undefined) {
    o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + start + dur);
  }
  g.gain.setValueAtTime(0.0001, now + start);
  g.gain.linearRampToValueAtTime(gainPeak, now + start + Math.min(0.015, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(now + start);
  o.stop(now + start + dur + 0.03);
}

function noiseBurst(
  c: AudioContext,
  start: number,
  dur: number,
  filterType: BiquadFilterType,
  freq: number,
  q: number,
  gainPeak: number,
  endFreq?: number
) {
  const now = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(c);

  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, now + start);
  if (endFreq !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + start + dur);
  }
  filter.Q.setValueAtTime(q, now + start);

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, now + start);
  g.gain.linearRampToValueAtTime(gainPeak, now + start + Math.min(0.008, dur * 0.15));
  g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

  src.connect(filter);
  filter.connect(g);
  g.connect(c.destination);
  src.start(now + start, Math.random() * 0.6, dur + 0.02);
  src.stop(now + start + dur + 0.03);
}

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled) return;
  const c = ctx();
  if (!c) return;

  if (kind === 'draw') {
    tone(c, 523.25, 0, 0.11, 0.07);
    tone(c, 659.25, 0.08, 0.14, 0.07);
  } else if (kind === 'win') {
    // Festive celebration fanfare
    tone(c, 523.25, 0, 0.14, 0.09);
    tone(c, 659.25, 0.09, 0.14, 0.09);
    tone(c, 783.99, 0.18, 0.18, 0.1);
    tone(c, 1046.5, 0.29, 0.42, 0.11);
    // Light applause sparkle behind win
    for (let i = 0; i < 8; i++) {
      noiseBurst(c, 0.22 + i * 0.07 + Math.random() * 0.03, 0.06, 'bandpass', 1100 + Math.random() * 900, 1.4, 0.05);
    }
  } else if (kind === 'ding') {
    tone(c, 880, 0, 0.14, 0.1, 'sine');
    tone(c, 1174.66, 0.08, 0.3, 0.1, 'triangle');
  } else if (kind === 'strike') {
    tone(c, 150, 0, 0.44, 0.14, 'sawtooth', 105);
    tone(c, 112, 0.04, 0.42, 0.1, 'square', 92);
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
    case '🥂': {
      // Crystal champagne glasses clinking + shimmering ring
      tone(c, 2240, 0, 0.55, 0.09, 'sine');
      tone(c, 3360, 0.0, 0.45, 0.05, 'sine');
      tone(c, 2890, 0.015, 0.65, 0.04, 'triangle');
      tone(c, 2410, 0.22, 0.45, 0.05, 'sine');
      tone(c, 3610, 0.22, 0.35, 0.03, 'sine');
      break;
    }
    case '🎆': {
      // Fireworks: rising whistle -> deep boom -> sparkling crackle pops!
      tone(c, 480, 0, 0.36, 0.05, 'sine', 1650);
      noiseBurst(c, 0.36, 0.48, 'lowpass', 420, 0.8, 0.22, 85);
      tone(c, 110, 0.36, 0.3, 0.16, 'sine', 38);
      for (let i = 0; i < 10; i++) {
        noiseBurst(
          c,
          0.46 + i * 0.065 + Math.random() * 0.04,
          0.07,
          'highpass',
          2200 + Math.random() * 2400,
          1.2,
          0.07
        );
      }
      break;
    }
    case '🍾': {
      // Champagne cork THWOP! pop + effervescent fizz
      tone(c, 200, 0, 0.09, 0.18, 'sine', 680);
      noiseBurst(c, 0.0, 0.05, 'bandpass', 1400, 1.5, 0.16);
      noiseBurst(c, 0.08, 0.85, 'highpass', 3200, 0.8, 0.08, 5200);
      break;
    }
    case '😂': {
      // Playful rhythmic "ha-ha-ha-ha" chuckle bursts
      const pitches = [660, 620, 560, 510, 470];
      pitches.forEach((f, idx) => {
        const t = idx * 0.115;
        tone(c, f, t, 0.09, 0.09, 'triangle', f * 0.78);
        noiseBurst(c, t, 0.055, 'bandpass', 1200 + idx * -60, 3.0, 0.04);
      });
      break;
    }
    case '🎉': {
      // Celebration fanfare + confetti pop!
      noiseBurst(c, 0, 0.06, 'bandpass', 1800, 1.1, 0.12);
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, i) => tone(c, f, 0.04 + i * 0.065, 0.34, 0.08, 'triangle'));
      tone(c, 523.25, 0.3, 0.42, 0.07, 'sine');
      tone(c, 659.25, 0.3, 0.42, 0.07, 'sine');
      tone(c, 1046.5, 0.3, 0.48, 0.09, 'sine');
      break;
    }
    case '🔥': {
      // Fire flame whoosh + warm hype swell
      noiseBurst(c, 0, 0.55, 'bandpass', 260, 1.2, 0.18, 1750);
      tone(c, 220, 0.05, 0.42, 0.08, 'sawtooth', 440);
      tone(c, 330, 0.12, 0.4, 0.07, 'triangle', 660);
      break;
    }
    case '👏': {
      // Realistic multi-hand room applause (18 staggered handclaps!)
      for (let i = 0; i < 18; i++) {
        const t = i * 0.058 + Math.random() * 0.032;
        const env = i < 4 ? 0.08 + i * 0.015 : i > 13 ? 0.12 - (i - 13) * 0.02 : 0.12;
        noiseBurst(c, t, 0.065, 'bandpass', 950 + Math.random() * 1150, 1.35, Math.max(0.03, env));
      }
      break;
    }
    default: {
      // 🥳 Party blower trill + festive cheer chord
      for (let i = 0; i < 7; i++) {
        tone(c, i % 2 === 0 ? 520 : 610, i * 0.055, 0.065, 0.07, 'sawtooth');
      }
      tone(c, 523.25, 0.38, 0.4, 0.08, 'triangle');
      tone(c, 659.25, 0.38, 0.4, 0.08, 'triangle');
      tone(c, 783.99, 0.38, 0.45, 0.08, 'sine');
      break;
    }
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
