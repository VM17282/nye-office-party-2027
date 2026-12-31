export type SfxKind = 'draw' | 'win' | 'pop' | 'ding' | 'strike' | 'buzz';

const REACTION_SOUND_MAP: Record<string, string> = {
  '🥂': '/sounds/clink.mp3',
  '🎆': '/sounds/fireworks.mp3',
  '🍾': '/sounds/cork_pop.mp3',
  '😂': '/sounds/laugh.mp3',
  '🎉': '/sounds/celebration.mp3',
  '🔥': '/sounds/fire.mp3',
  '👏': '/sounds/applause.mp3',
  '🥳': '/sounds/cheer.mp3',
};

const SFX_SOUND_MAP: Record<SfxKind, string> = {
  draw: '/sounds/ding.mp3',
  win: '/sounds/win.mp3',
  pop: '/sounds/cork_pop.mp3',
  ding: '/sounds/ding.mp3',
  strike: '/sounds/strike.mp3',
  buzz: '/sounds/celebration.mp3',
};

const audioCache = new Map<string, HTMLAudioElement>();
const activePlaying = new Map<string, HTMLAudioElement>();

function playMp3(url: string, volume = 0.72) {
  try {
    let base = audioCache.get(url);
    if (!base) {
      base = new Audio(url);
      base.preload = 'auto';
      audioCache.set(url, base);
    }
    // Keep overlapping bursts polite so 30 people clicking won't clip speakers
    const prev = activePlaying.get(url);
    if (prev && !prev.paused && prev.currentTime < 0.25) {
      return;
    }
    const node = base.cloneNode() as HTMLAudioElement;
    node.volume = volume;
    activePlaying.set(url, node);
    const p = node.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Ignore browser autoplay block until user interacts
      });
    }
  } catch {
    // ignore audio errors
  }
}

export function preloadPartyAudio() {
  if (typeof window === 'undefined') return;
  const urls = new Set<string>([...Object.values(REACTION_SOUND_MAP), ...Object.values(SFX_SOUND_MAP)]);
  for (const url of urls) {
    if (!audioCache.has(url)) {
      const a = new Audio(url);
      a.preload = 'auto';
      audioCache.set(url, a);
    }
  }
}

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled) return;
  const url = SFX_SOUND_MAP[kind];
  if (url) playMp3(url, kind === 'strike' ? 0.68 : 0.65);
}

export function playReactionSound(emoji: string, enabled: boolean) {
  if (!enabled) return;
  const url = REACTION_SOUND_MAP[emoji] || '/sounds/celebration.mp3';
  playMp3(url, emoji === 'cheer' || emoji === '🥳' ? 0.6 : 0.72);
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
