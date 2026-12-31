export type GameId =
  | 'warmup'
  | 'tombola'
  | 'slides'
  | 'likely'
  | 'movies'
  | 'feud'
  | 'hunt'
  | 'leaderboard';

export type TombolaClaimType =
  | 'early5'
  | 'top'
  | 'mid'
  | 'bottom'
  | 'corners'
  | 'house';

export interface PlayerPublic {
  id: string;
  name: string;
  avatar: string;
  city: string;
  isHost: boolean;
  online: boolean;
  ready: boolean;
  score: number;
  stats: {
    tombolaWins: number;
    movieHits: number;
    slideVotes: number;
    huntApproved: number;
    reactionsSent: number;
  };
}

export interface TombolaClaimRecord {
  type: TombolaClaimType;
  label: string;
  winnerId: string;
  winnerName: string;
  points: number;
  claimedAt: number;
}

export interface TombolaTicket {
  grid: (number | null)[][]; // 3 x 9
  daubed: number[];
}

export interface SahSlidePrompt {
  id: string;
  round: 1 | 2 | 3;
  multiplier: 1 | 2 | 3;
  prompt: string;
  cartoonKey?: 'nye_cc_all' | 'resolution_fire';
}

export interface SahSubmissionPublic {
  id: string;
  text: string;
  votes: number;
  authorName?: string; // only sent during 'reveal' or to host
  hasVoted?: boolean;
}

export interface LikelyPrompt {
  id: string;
  prompt: string;
  sublabel: string;
}

export interface MoviePuzzle {
  id: string;
  emoji: string;
  hintMeta: string;
  tagline: string;
  silhouetteKey:
    | 'yjhd'
    | 'znmd'
    | 'three_idiots'
    | 'rrr'
    | 'ddlj'
    | 'hangover'
    | 'home_alone'
    | 'queen'
    | 'inception'
    | 'wolf'
    | 'inside_out'
    | 'jurassic';
  answer: string;
  aliases: string[];
  funFact: string;
}

export interface HuntClue {
  id: string;
  type: 'cam' | 'photo' | 'riddle';
  points: number;
  prompt: string;
  hint: string;
  answers?: string[]; // server-only (stripped from public view)
}

export interface HuntEntryPublic {
  id: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  clueId: string;
  type: 'cam' | 'photo' | 'riddle';
  value: string;
  photoDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  pointsAwarded: number;
  note?: string;
  submittedAt: number;
}

export interface FeudAnswerPublic {
  id: number;
  text: string;
  points: number;
  revealed: boolean;
}

export interface FeudQuestion {
  id: string;
  prompt: string;
  answers: { id: number; text: string; points: number; keywords: string[] }[];
}

export interface PublicRoomState {
  code: string;
  hostId: string;
  activeGame: GameId;
  paused: boolean;
  locked: boolean;
  maxPlayers: number;
  players: PlayerPublic[];
  warmup: {
    moodCounts: number[]; // length 5
    myMood: number | null;
    micSpeakerId: string | null;
    micPrompt: string;
  };
  tombola: {
    calledNumbers: number[];
    currentNumber: number | null;
    currentCallout: string;
    lastFive: number[];
    claims: Record<TombolaClaimType, TombolaClaimRecord | null>;
    autoCall: boolean;
    autoIntervalSec: number;
    ended: boolean;
    roundScores: { playerId: string; name: string; avatar: string; roundPoints: number; totalScore: number }[];
    myTicket: TombolaTicket | null;
    lastEvent: string | null;
  };
  slides: {
    slideIndex: number;
    totalSlides: number;
    current: SahSlidePrompt;
    phase: 'write' | 'vote' | 'reveal';
    submittedCount: number;
    mySubmitted: boolean;
    myVotedId: string | null;
    submissions: SahSubmissionPublic[];
  };
  likely: {
    promptIndex: number;
    totalPrompts: number;
    current: LikelyPrompt;
    submittedCount: number;
    mySubmitted: boolean;
    cloud: { label: string; count: number }[];
    lastWinner: string | null;
  };
  movies: {
    index: number;
    total: number;
    current: Omit<MoviePuzzle, 'answer' | 'aliases'>;
    stage: 1 | 2 | 3; // 1 silhouette, 2 +emoji/meta, 3 reveal
    revealedAnswer: string | null;
    correctCount: number;
    myCorrect: boolean;
    myGuess: string | null;
    winners: { name: string; points: number }[];
    hostAnswer?: string; // private to host only
  };
  feud: {
    index: number;
    total: number;
    prompt: string;
    answers: FeudAnswerPublic[]; // unrevealed texts are blanked for non-hosts
    pot: number;
    strikes: number; // 0..3
    activeTeam: 'A' | 'B';
    teamAScore: number;
    teamBScore: number;
    teamAName: string;
    teamBName: string;
    teamAIds: string[];
    teamBIds: string[];
    awardedTo: 'A' | 'B' | null;
    lastBuzzer: { playerName: string; team: 'A' | 'B'; at: number } | null;
    lastEvent: string | null;
    hostAnswers?: { id: number; text: string; points: number; revealed: boolean }[];
  };
  hunt: {
    clues: Omit<HuntClue, 'answers'>[];
    unlockedHints: string[];
    entries: HuntEntryPublic[];
  };
  awards: { title: string; playerId?: string; playerName: string; avatar: string; badge: string; reason: string; roast?: string }[];
}
