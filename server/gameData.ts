import type { HuntClue, LikelyPrompt, MoviePuzzle, SahSlidePrompt, TombolaClaimType } from './types.js';

export const AVATAR_POOL = ['🥳', '🥂', '🦊', '🐼', '🐯', '🦉', '🐧', '🐨', '🦋', '🐙', '🦄', '🐸'];

export const MIC_PROMPTS = [
  'Drop your 2027 office resolution that you will definitely break by January 4th!',
  'Sum up your 2026 work year in exactly 3 words — dramatic head tilt optional.',
  'What is one thing from 2026 you are happily leaving behind in Drafts?',
];

export const TOMBOLA_CLAIM_CONFIG: Record<TombolaClaimType, { label: string; points: number }> = {
  early5: { label: 'Early 5 (Fastest 2027 Start)', points: 150 },
  top: { label: 'Top Line (Q1 Survived)', points: 200 },
  mid: { label: 'Middle Line (Mid-Year Crisis)', points: 200 },
  bottom: { label: 'Bottom Line (Year-End Bonus)', points: 200 },
  corners: { label: 'Four Corners (All-Hands Grid)', points: 180 },
  house: { label: 'Full House (Happy New Year Jackpot!)', points: 400 },
};

const CUSTOM_CALLOUTS: Record<number, string> = {
  1: 'Lone survivor — first resolution broken by noon!',
  2: 'Two coffees before the first 9 AM call!',
  3: 'Three "You go ahead, no you go ahead"s on mute!',
  4: 'Four days until Jan 5 when everyone actually works!',
  5: 'High-five — Friday feeling on a Tuesday!',
  6: 'Six a.m. gym plan? Already rescheduled to Feb.',
  7: 'Seven unread Slack channels marked as "Later".',
  8: 'Eight tabs open that you swear you still need.',
  9: 'Nine minutes late — "Sorry, Zoom was updating!"',
  10: '10… 9… 8… somebody check if they are muted!',
  11: 'Twin champagne flutes — double trouble!',
  12: 'Midnight! Happy New Year — who brought samosas?',
  13: 'Unlucky 13 — Friday production deploy energy!',
  14: 'Two weeks into January — gym membership retired!',
  15: 'Fifteen-minute standup (actually 62 minutes).',
  16: 'Sweet sixteen — remember when we used whiteboards?',
  18: 'Eighteen — old enough to survive a reply-all storm!',
  20: 'Twenty — "2026 was just a warmup, trust me."',
  21: 'Pop the sparkling juice — officially party time!',
  24: '24×7? Nice try, turn Slack notifications off!',
  25: 'Quarter-century vibes — still writing last year on docs!',
  26: 'Bye-bye 2026! Don’t let the door hit your roadmap!',
  27: 'Welcome 2027! Fresh calendar, same coffee addiction!',
  29: 'Countdown almost over — hide the leftover cake!',
  30: 'Thirty — "Can everyone see my screen?"',
  31: 'Dec 31st night — only legends push to prod now!',
  33: 'Dirty thirties — two cups of chai at once!',
  40: '404: 2026 Motivation Not Found!',
  42: 'Meaning of life, universe & the sprint backlog.',
  44: 'Double fours — HR is typing in #general...',
  50: 'Halfway to 100 — take a celebratory chai sip!',
  55: 'All the fives — fingers crossed for a smooth Q1!',
  60: 'Sixty seconds left in 2026 — hug your laptop!',
  66: 'Clickety-six — clicking "Remind Me Tomorrow" forever.',
  69: 'Nice — even the spreadsheets are blushing.',
  75: 'Three-quarters done — your mug needs a refill!',
  77: 'Sunset sevens — OOO auto-reply activated!',
  80: 'Gandhi’s favorite number? Nope, 80% battery panic!',
  88: 'Two snowmen dancing past midnight!',
  90: 'Top of the shop — the boss finally logged off!',
};

export function getTombolaCallout(num: number): string {
  if (CUSTOM_CALLOUTS[num]) return CUSTOM_CALLOUTS[num];
  const jokes = [
    `Number ${num} — straight from the 2027 confetti cannon!`,
    ` Lucky ${num} — may your Jan emails be surprisingly short!`,
    `Calling ${num} — hydrate between celebration sips!`,
    `Fresh ${num} — nobody whisper "retrospective"!`,
    `Sparkling ${num} — worth at least one dramatic head nod!`,
  ];
  return jokes[num % jokes.length];
}

export const SAH_SLIDES: SahSlidePrompt[] = [
  {
    id: 'sah-1',
    round: 1,
    multiplier: 1,
    prompt: 'What is the #1 lie everyone puts on their 2027 New Year’s resolution list?',
  },
  {
    id: 'sah-2',
    round: 1,
    multiplier: 1,
    prompt: 'If 2026 at our office was a Bollywood or Hollywood movie title, what would it be?',
  },
  {
    id: 'sah-3',
    round: 1,
    multiplier: 1,
    prompt: 'What actually happened during that mysterious “quick year-end sync”?',
  },
  {
    id: 'sah-4',
    round: 2,
    multiplier: 2,
    prompt: 'Invent a new unofficial office holiday for January 2027 so we can dodge emails.',
  },
  {
    id: 'sah-5',
    round: 2,
    multiplier: 2,
    prompt: 'What is the most suspicious excuse for skipping the January 2nd 9 AM standup?',
  },
  {
    id: 'sah-6',
    round: 3,
    multiplier: 3,
    prompt: 'FINAL ROUND: Caption this New Year’s Eve office disaster cartoon!',
    cartoonKey: 'nye_cc_all',
  },
  {
    id: 'sah-7',
    round: 3,
    multiplier: 3,
    prompt: 'BONUS FINAL: Caption our team’s 2027 Q1 Resolution Meeting!',
    cartoonKey: 'resolution_fire',
  },
];

export const LIKELY_PROMPTS: LikelyPrompt[] = [
  {
    id: 'lik-1',
    prompt: 'Who is most likely to say “New Year, New Me!” at 12:00 AM and order midnight biryani / pizza at 12:04 AM?',
    sublabel: 'Type a colleague’s name to grow the live word cloud!',
  },
  {
    id: 'lik-2',
    prompt: 'Who is most likely to keep writing “2026” on every single document until April 2027?',
    sublabel: 'Muscle memory is undefeated.',
  },
  {
    id: 'lik-3',
    prompt: 'Who is most likely to channel SRK’s “Picture abhi baaki hai mere dost” during a Dec 31st deploy?',
    sublabel: 'Bollywood main-character energy.',
  },
  {
    id: 'lik-4',
    prompt: 'Who is most likely to show up to the first January call wearing leftover party glasses and claiming it’s “a filter”?',
    sublabel: 'Bonus points for sparkling attitude.',
  },
  {
    id: 'lik-5',
    prompt: 'Who is most likely to say “Yaar, I’m already waiting for 2028” on Monday morning, January 4th?',
    sublabel: 'Countdown speedrunner.',
  },
];

export const MOVIE_PUZZLES: MoviePuzzle[] = [
  {
    id: 'mov-1',
    emoji: '🏔️ 🎉 🥂 📸',
    hintMeta: 'Hindi · Friendship & New Year Party · 2013',
    tagline: 'Manali snow, New Year’s Eve campfire, and unforgettable Bunny energy.',
    silhouetteKey: 'yjhd',
    answer: 'Yeh Jawaani Hai Deewani',
    aliases: ['yjhd', 'yeh jawani hai deewani'],
    funFact: 'The iconic New Year trek made half of India book Manali trips every December!',
  },
  {
    id: 'mov-2',
    emoji: '🚗 🌊 🪂 🍅',
    hintMeta: 'Hindi · Bucket List Fresh Start · 2011',
    tagline: 'Three friends, one Spanish road trip, zero work emails allowed.',
    silhouetteKey: 'znmd',
    answer: 'Zindagi Na Milegi Dobara',
    aliases: ['znmd', 'zindagi na milegi dobara'],
    funFact: 'The ultimate “quit procrastinating in 2027” movie!',
  },
  {
    id: 'mov-3',
    emoji: '🏍️ 🔥 🤝 🌉',
    hintMeta: 'Telugu · High-Voltage Party Energy · 2022',
    tagline: 'Motorcycle, rope, burning bridge — pure unstoppable team synergy!',
    silhouetteKey: 'rrr',
    answer: 'RRR',
    aliases: ['rrr', 'rise roar revolt'],
    funFact: 'The exact vibe we want for our 2027 sprint launches!',
  },
  {
    id: 'mov-4',
    emoji: '🎓 ⚙️ 😂 🛵',
    hintMeta: 'Hindi · Chaos & Friendship · 2009',
    tagline: 'Three seats, one chaotic motto: “All is well!” (especially in Q1).',
    silhouetteKey: 'three_idiots',
    answer: '3 Idiots',
    aliases: ['3 idiots', 'three idiots', '3idiots'],
    funFact: 'Basically every corporate Slack channel after a surprise deadline.',
  },
  {
    id: 'mov-5',
    emoji: '🐅 💍 🥂 😎',
    hintMeta: 'Hollywood · Morning-After Party Chaos · 2009',
    tagline: 'What happens at the New Year’s party definitely stays off the company wiki.',
    silhouetteKey: 'hangover',
    answer: 'The Hangover',
    aliases: ['hangover', 'the hangover'],
    funFact: 'Hopefully nobody finds a tiger in the Zoom background on Jan 2nd.',
  },
  {
    id: 'mov-6',
    emoji: '🚆 ✋ 🌼 🎻',
    hintMeta: 'Hindi · Iconic Finale Classic · 1995',
    tagline: 'Running to catch the train before the clock strikes midnight!',
    silhouetteKey: 'ddlj',
    answer: 'Dilwale Dulhania Le Jayenge',
    aliases: ['ddlj', 'dilwale dulhania le jayenge', 'dilwale dulhaniya le jayenge'],
    funFact: 'Me racing to click "Leave Meeting" at 5:59 PM on December 31st.',
  },
  {
    id: 'mov-7',
    emoji: '🏠 😱 🎄 🍕',
    hintMeta: 'Hollywood · Holiday Classic · 1990',
    tagline: 'When the whole team takes PTO and leaves you alone on call.',
    silhouetteKey: 'home_alone',
    answer: 'Home Alone',
    aliases: ['home alone', 'homealone'],
    funFact: 'Every on-call engineer during the last week of December.',
  },
  {
    id: 'mov-8',
    emoji: '👑 🗼 🕺 ✈️',
    hintMeta: 'Hindi · Fresh Start Solo Adventure · 2013',
    tagline: 'Cancelled plans turned into the best celebration of the year!',
    silhouetteKey: 'queen',
    answer: 'Queen',
    aliases: ['queen'],
    funFact: 'Proof that going solo to Paris (or solo on lunch break) rocks.',
  },
];

export const HUNT_CLUES: HuntClue[] = [
  {
    id: 'hunt-1',
    type: 'cam',
    points: 150,
    prompt: 'Show something SPARKLY, SHINY, or party-ready within arm’s reach (yes, a biscuit wrapper counts!).',
    hint: 'Check your snack drawer, watch, charger foil, or desk lamp!',
  },
  {
    id: 'hunt-2',
    type: 'cam',
    points: 150,
    prompt: 'Hold up the mug, bottle, or cup that emotionally carried you through all of 2026.',
    hint: 'Extra applause from the call if it still has cold chai/coffee in it.',
  },
  {
    id: 'hunt-3',
    type: 'riddle',
    points: 200,
    prompt: 'Riddle: I arrive once a year with fireworks, swear I’ll wake up at 6 AM, and vanish by January 3rd. What am I?',
    hint: 'Two words — starts with "New Year’s..."',
    answers: ['resolution', 'new year resolution', 'new years resolution', "new year's resolution", 'resolutions'],
  },
  {
    id: 'hunt-4',
    type: 'riddle',
    points: 200,
    prompt: 'Riddle: For the first 3 weeks of January, everyone accidentally types the wrong version of me. What am I?',
    hint: 'You’ll erase 2026 and fix it to this 4-digit number!',
    answers: ['2027', 'year', 'the year', 'date', 'the date'],
  },
  {
    id: 'hunt-5',
    type: 'photo',
    points: 250,
    prompt: 'Photo Hunt: Snap something you bought in 2026 and barely used (unread book, gym gear, planner — safe space!).',
    hint: 'Upload a quick photo or mark Ready on Cam to confess!',
  },
  {
    id: 'hunt-6',
    type: 'riddle',
    points: 220,
    prompt: 'Riddle: What goes up at midnight on Dec 31st and drops straight onto your desk floor as a cleaning problem on Jan 1st?',
    hint: 'Tiny colorful paper chaos!',
    answers: ['confetti', 'balloon', 'balloons', 'streamer', 'streamers', 'glitter'],
  },
];
