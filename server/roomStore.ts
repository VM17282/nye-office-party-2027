import crypto from 'node:crypto';
import {
  AVATAR_POOL,
  FEUD_QUESTIONS,
  HUNT_CLUES,
  LIKELY_PROMPTS,
  MIC_PROMPTS,
  MOVIE_PUZZLES,
  SAH_SLIDES,
  TOMBOLA_CLAIM_CONFIG,
  getTombolaCallout,
} from './gameData.js';
import type {
  GameId,
  HuntEntryPublic,
  PlayerPublic,
  PublicRoomState,
  TombolaClaimRecord,
  TombolaClaimType,
  TombolaTicket,
} from './types.js';

export const MAX_PLAYERS = 30;

interface InternalPlayer extends PlayerPublic {
  token: string;
  socketId: string | null;
}

interface InternalSahSubmission {
  id: string;
  authorId: string;
  text: string;
  voterIds: Set<string>;
}

interface InternalMovieGuess {
  text: string;
  correct: boolean;
  points: number;
  at: number;
}

interface RoomInternal {
  code: string;
  hostId: string;
  activeGame: GameId;
  paused: boolean;
  locked: boolean;
  players: Map<string, InternalPlayer>;
  // Warm-up
  moodByPlayer: Map<string, number>;
  micPromptIdx: number;
  micSpeakerId: string | null;
  // Tombola
  tombolaCalled: number[];
  tombolaClaims: Record<TombolaClaimType, TombolaClaimRecord | null>;
  tombolaTickets: Map<string, TombolaTicket>;
  tombolaAutoCall: boolean;
  tombolaIntervalSec: number;
  tombolaLastEvent: string | null;
  // Slides Against Humanity
  sahIndex: number;
  sahPhase: 'write' | 'vote' | 'reveal';
  sahSubmissions: Map<string, InternalSahSubmission[]>;
  sahVotesBySlide: Map<string, Map<string, string>>; // slideId -> playerId -> submissionId
  // Most Likely To (Word Cloud)
  likelyIndex: number;
  likelyEntries: Map<string, Map<string, string>>; // promptId -> playerId -> label
  likelyLastWinner: string | null;
  // Movie Quiz
  movieIndex: number;
  movieStage: 1 | 2 | 3;
  movieGuesses: Map<string, Map<string, InternalMovieGuess>>; // movieId -> playerId -> guess
  // Office Feud
  feudIndex: number;
  feudRevealed: Map<string, Set<number>>; // questionId -> revealed answer ids
  feudStrikes: number;
  feudActiveTeam: 'A' | 'B';
  feudTeamAScore: number;
  feudTeamBScore: number;
  feudTeams: Map<string, 'A' | 'B'>; // playerId -> team
  feudAwardedByQ: Map<string, 'A' | 'B'>;
  feudLastBuzzer: { playerName: string; team: 'A' | 'B'; at: number } | null;
  feudLastEvent: string | null;
  // Treasure Hunt
  unlockedHints: Set<string>;
  huntEntries: HuntEntryPublic[];
  huntAutoAwarded: Set<string>; // `${playerId}:${clueId}`
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function fuzzyMatches(guess: string, target: string): boolean {
  const g = normalize(guess);
  const t = normalize(target);
  if (!g || !t) return false;
  if (g === t) return true;
  if (t.length <= 3) return g === t;
  const dist = levenshtein(g, t);
  const allowed = t.length <= 6 ? 1 : 2;
  return dist <= allowed;
}

export function generateValidTombolaTicket(): TombolaTicket {
  const ranges: [number, number][] = [
    [1, 9],
    [10, 19],
    [20, 29],
    [30, 39],
    [40, 49],
    [50, 59],
    [60, 69],
    [70, 79],
    [80, 90],
  ];

  // Guarantee 5 items per row AND every column used at least once (total 15)
  const rowMasks: number[][] = [
    Array(9).fill(0),
    Array(9).fill(0),
    Array(9).fill(0),
  ];
  const rowCounts = [0, 0, 0];

  // 1. Place 1 in every column (random row)
  const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
  for (const c of cols) {
    const eligible = [0, 1, 2].filter((r) => rowCounts[r] < 5);
    const r = eligible[Math.floor(Math.random() * eligible.length)];
    rowMasks[r][c] = 1;
    rowCounts[r]++;
  }

  // 2. Fill remaining 6 spots (each row hits exactly 5, each col max 3)
  for (let r = 0; r < 3; r++) {
    while (rowCounts[r] < 5) {
      const openCols = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => rowMasks[r][c] === 0);
      const c = openCols[Math.floor(Math.random() * openCols.length)];
      rowMasks[r][c] = 1;
      rowCounts[r]++;
    }
  }

  // 3. Sample sorted unique numbers for each column
  const grid: (number | null)[][] = Array.from({ length: 3 }, () => Array(9).fill(null));
  for (let c = 0; c < 9; c++) {
    const [lo, hi] = ranges[c];
    const pool: number[] = [];
    for (let n = lo; n <= hi; n++) pool.push(n);
    pool.sort(() => Math.random() - 0.5);
    const activeRows = [0, 1, 2].filter((r) => rowMasks[r][c] === 1);
    const chosen = pool.slice(0, activeRows.length).sort((a, b) => a - b);
    activeRows.forEach((r, idx) => {
      grid[r][c] = chosen[idx];
    });
  }

  return { grid, daubed: [] };
}

export class RoomStore {
  private rooms = new Map<string, RoomInternal>();
  private autoTimers = new Map<string, NodeJS.Timeout>();

  private clearTimer(code: string) {
    const t = this.autoTimers.get(code);
    if (t) {
      clearInterval(t);
      this.autoTimers.delete(code);
    }
  }

  createRoom(hostName: string, city: string, avatar: string, socketId: string) {
    let code = makeRoomCode();
    while (this.rooms.has(code)) code = makeRoomCode();

    const hostId = crypto.randomUUID();
    const hostToken = crypto.randomBytes(16).toString('hex');
    const host: InternalPlayer = {
      id: hostId,
      name: hostName.trim().slice(0, 24) || 'Host',
      avatar: avatar || '🥳',
      city: city.trim().slice(0, 24) || 'Remote',
      isHost: true,
      online: true,
      ready: true,
      score: 0,
      stats: { tombolaWins: 0, movieHits: 0, slideVotes: 0, huntApproved: 0, reactionsSent: 0 },
      token: hostToken,
      socketId,
    };

    const room: RoomInternal = {
      code,
      hostId,
      activeGame: 'warmup',
      paused: false,
      locked: false,
      players: new Map([[hostId, host]]),
      moodByPlayer: new Map(),
      micPromptIdx: 0,
      micSpeakerId: hostId,
      tombolaCalled: [],
      tombolaClaims: { early5: null, top: null, mid: null, bottom: null, corners: null, house: null },
      tombolaTickets: new Map([[hostId, generateValidTombolaTicket()]]),
      tombolaAutoCall: false,
      tombolaIntervalSec: 5,
      tombolaLastEvent: 'Ready to call 1–90! Happy New Year 2027!',
      sahIndex: 0,
      sahPhase: 'write',
      sahSubmissions: new Map(),
      sahVotesBySlide: new Map(),
      likelyIndex: 0,
      likelyEntries: new Map(),
      likelyLastWinner: null,
      movieIndex: 0,
      movieStage: 1,
      movieGuesses: new Map(),
      feudIndex: 0,
      feudRevealed: new Map(),
      feudStrikes: 0,
      feudActiveTeam: 'A',
      feudTeamAScore: 0,
      feudTeamBScore: 0,
      feudTeams: new Map([[hostId, 'A']]),
      feudAwardedByQ: new Map(),
      feudLastBuzzer: null,
      feudLastEvent: 'Face-Off! Buzz in or flip answers to start the Feud.',
      unlockedHints: new Set(),
      huntEntries: [],
      huntAutoAwarded: new Set(),
    };

    this.rooms.set(code, room);
    return { room, player: host };
  }

  joinRoom(
    rawCode: string,
    name: string,
    city: string,
    avatar: string,
    existingToken: string | undefined,
    socketId: string
  ): { room?: RoomInternal; player?: InternalPlayer; error?: string } {
    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return { error: `Room "${code}" not found. Check the 6-character code!` };

    // Reconnect existing player by token
    if (existingToken) {
      for (const p of room.players.values()) {
        if (p.token === existingToken) {
          p.online = true;
          p.socketId = socketId;
          if (name.trim()) p.name = name.trim().slice(0, 24);
          return { room, player: p };
        }
      }
    }

    if (room.locked) return { error: 'This room is locked by the host.' };
    if (room.players.size >= MAX_PLAYERS) {
      return { error: `Room is full (${MAX_PLAYERS}/${MAX_PLAYERS} players).` };
    }

    const id = crypto.randomUUID();
    const token = crypto.randomBytes(16).toString('hex');
    const chosenAvatar = avatar || AVATAR_POOL[room.players.size % AVATAR_POOL.length];
    const player: InternalPlayer = {
      id,
      name: name.trim().slice(0, 24) || `Guest ${room.players.size + 1}`,
      avatar: chosenAvatar,
      city: city.trim().slice(0, 24) || 'Remote',
      isHost: false,
      online: true,
      ready: false,
      score: 0,
      stats: { tombolaWins: 0, movieHits: 0, slideVotes: 0, huntApproved: 0, reactionsSent: 0 },
      token,
      socketId,
    };

    room.players.set(id, player);
    room.tombolaTickets.set(id, generateValidTombolaTicket());
    // Balance Team A (Champagne) vs Team B (Confetti)
    let aCount = 0;
    let bCount = 0;
    for (const t of room.feudTeams.values()) {
      if (t === 'A') aCount++;
      else bCount++;
    }
    room.feudTeams.set(id, aCount <= bCount ? 'A' : 'B');
    return { room, player };
  }

  getRoom(code: string): RoomInternal | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  markDisconnected(socketId: string): { room: RoomInternal; player: InternalPlayer } | null {
    for (const room of this.rooms.values()) {
      for (const p of room.players.values()) {
        if (p.socketId === socketId) {
          p.online = false;
          p.socketId = null;
          return { room, player: p };
        }
      }
    }
    return null;
  }

  // ---- Shared Host Actions ----
  setActiveGame(room: RoomInternal, game: GameId) {
    room.activeGame = game;
    if (game !== 'tombola') {
      room.tombolaAutoCall = false;
      this.clearTimer(room.code);
    }
  }

  togglePause(room: RoomInternal, paused?: boolean) {
    room.paused = typeof paused === 'boolean' ? paused : !room.paused;
    if (room.paused) {
      room.tombolaAutoCall = false;
      this.clearTimer(room.code);
    }
  }

  toggleLock(room: RoomInternal) {
    room.locked = !room.locked;
  }

  toggleReady(room: RoomInternal, playerId: string) {
    const p = room.players.get(playerId);
    if (p) p.ready = !p.ready;
  }

  adjustScore(room: RoomInternal, playerId: string, delta: number) {
    const p = room.players.get(playerId);
    if (p) p.score = Math.max(0, p.score + delta);
  }

  recordReaction(room: RoomInternal, playerId: string) {
    const p = room.players.get(playerId);
    if (p) p.stats.reactionsSent += 1;
  }

  // ---- Warm-Up ----
  setMood(room: RoomInternal, playerId: string, moodIndex: number) {
    if (moodIndex >= 0 && moodIndex <= 4) {
      room.moodByPlayer.set(playerId, moodIndex);
    }
  }

  nextMicSpeaker(room: RoomInternal) {
    const list = [...room.players.values()];
    if (!list.length) return;
    const idx = list.findIndex((p) => p.id === room.micSpeakerId);
    room.micSpeakerId = list[(idx + 1) % list.length].id;
  }

  nextMicPrompt(room: RoomInternal) {
    room.micPromptIdx = (room.micPromptIdx + 1) % MIC_PROMPTS.length;
  }

  // ---- Tombola ----
  drawTombolaNumber(room: RoomInternal): number | null {
    if (room.tombolaClaims.house || room.tombolaCalled.length >= 90) {
      room.tombolaAutoCall = false;
      this.clearTimer(room.code);
      return null;
    }
    const calledSet = new Set(room.tombolaCalled);
    const rem: number[] = [];
    for (let i = 1; i <= 90; i++) if (!calledSet.has(i)) rem.push(i);
    const num = rem[Math.floor(Math.random() * rem.length)];
    room.tombolaCalled.push(num);
    room.tombolaLastEvent = `Called #${num}: ${getTombolaCallout(num)}`;
    return num;
  }

  setTombolaAutoCall(room: RoomInternal, enabled: boolean, intervalSec: number, onTick: () => void) {
    room.tombolaIntervalSec = Math.max(3, Math.min(15, intervalSec || 5));
    room.tombolaAutoCall =
      enabled && !room.paused && !room.tombolaClaims.house && room.tombolaCalled.length < 90;
    this.clearTimer(room.code);
    if (room.tombolaAutoCall) {
      const timer = setInterval(() => {
        if (
          room.paused ||
          !room.tombolaAutoCall ||
          room.tombolaClaims.house ||
          room.tombolaCalled.length >= 90
        ) {
          this.clearTimer(room.code);
          room.tombolaAutoCall = false;
          onTick();
          return;
        }
        this.drawTombolaNumber(room);
        onTick();
      }, room.tombolaIntervalSec * 1000);
      this.autoTimers.set(room.code, timer);
    }
  }

  resetTombola(room: RoomInternal) {
    this.clearTimer(room.code);
    room.tombolaAutoCall = false;
    room.tombolaCalled = [];
    room.tombolaClaims = { early5: null, top: null, mid: null, bottom: null, corners: null, house: null };
    for (const pid of room.players.keys()) {
      room.tombolaTickets.set(pid, generateValidTombolaTicket());
    }
    room.tombolaLastEvent = 'Fresh 2027 tickets dealt! Game reset.';
  }

  toggleDaub(room: RoomInternal, playerId: string, num: number) {
    const ticket = room.tombolaTickets.get(playerId);
    if (!ticket) return;
    const flat = ticket.grid.flat().filter((x): x is number => x !== null);
    if (!flat.includes(num)) return;
    const set = new Set(ticket.daubed);
    if (set.has(num)) set.delete(num);
    else set.add(num);
    ticket.daubed = [...set];
  }

  claimTombola(room: RoomInternal, playerId: string, type: TombolaClaimType): { ok: boolean; message: string } {
    const player = room.players.get(playerId);
    const ticket = room.tombolaTickets.get(playerId);
    if (!player || !ticket) return { ok: false, message: 'Player or ticket missing.' };
    if (room.tombolaClaims[type]) {
      return { ok: false, message: `${TOMBOLA_CLAIM_CONFIG[type].label} already won by ${room.tombolaClaims[type]!.winnerName}!` };
    }

    const called = new Set(room.tombolaCalled);
    const daubed = new Set(ticket.daubed);
    const isHit = (n: number | null) => n !== null && called.has(n) && daubed.has(n);

    const allNums = ticket.grid.flat().filter((x): x is number => x !== null);
    const validCount = allNums.filter((n) => called.has(n) && daubed.has(n)).length;

    const rowOk = (r: number) => ticket.grid[r].filter((x): x is number => x !== null).every((n) => called.has(n) && daubed.has(n));
    const cornerNums: number[] = [];
    const topNums = ticket.grid[0].filter((x): x is number => x !== null);
    const botNums = ticket.grid[2].filter((x): x is number => x !== null);
    if (topNums.length) cornerNums.push(topNums[0], topNums[topNums.length - 1]);
    if (botNums.length) cornerNums.push(botNums[0], botNums[botNums.length - 1]);

    let valid = false;
    if (type === 'early5') valid = validCount >= 5;
    if (type === 'top') valid = rowOk(0);
    if (type === 'mid') valid = rowOk(1);
    if (type === 'bottom') valid = rowOk(2);
    if (type === 'corners') valid = cornerNums.length === 4 && cornerNums.every((n) => isHit(n));
    if (type === 'house') valid = validCount === 15;

    if (!valid) {
      return {
        ok: false,
        message: `Boogey saved! You have ${validCount} called & daubed numbers verified — keep playing!`,
      };
    }

    const cfg = TOMBOLA_CLAIM_CONFIG[type];
    room.tombolaClaims[type] = {
      type,
      label: cfg.label,
      winnerId: player.id,
      winnerName: player.name,
      points: cfg.points,
      claimedAt: Date.now(),
    };
    player.score += cfg.points;
    player.stats.tombolaWins += 1;
    if (type === 'house') {
      room.tombolaAutoCall = false;
      this.clearTimer(room.code);
      room.tombolaLastEvent = `🏆 FULL HOUSE won by ${player.name} (+${cfg.points} pts)! Round complete — see final scores on the side!`;
      return {
        ok: true,
        message: `🏆 FULL HOUSE! ${player.name} wins (+${cfg.points} pts)! Tambola round ended!`,
      };
    }
    room.tombolaLastEvent = `🎉 ${player.name} won ${cfg.label} (+${cfg.points} pts)!`;
    return { ok: true, message: `Verified! You won ${cfg.label} (+${cfg.points} pts)!` };
  }

  // ---- Slides Against Humanity ----
  submitSah(room: RoomInternal, playerId: string, text: string): { ok: boolean; error?: string } {
    const clean = text.trim().slice(0, 180);
    if (!clean) return { ok: false, error: 'Write something funny first!' };
    const slide = SAH_SLIDES[room.sahIndex];
    let list = room.sahSubmissions.get(slide.id);
    if (!list) {
      list = [];
      room.sahSubmissions.set(slide.id, list);
    }
    const existing = list.find((s) => s.authorId === playerId);
    if (existing) {
      existing.text = clean;
    } else {
      list.push({ id: crypto.randomUUID(), authorId: playerId, text: clean, voterIds: new Set() });
    }
    return { ok: true };
  }

  setSahPhase(room: RoomInternal, phase: 'write' | 'vote' | 'reveal') {
    room.sahPhase = phase;
    if (phase === 'reveal') {
      // Score voters' picks into player scores once on reveal
      const slide = SAH_SLIDES[room.sahIndex];
      const subs = room.sahSubmissions.get(slide.id) || [];
      const awardKey = `__scored_${slide.id}`;
      if (!room.unlockedHints.has(awardKey)) {
        room.unlockedHints.add(awardKey);
        const ptsPerVote = 50 * slide.multiplier;
        for (const sub of subs) {
          const author = room.players.get(sub.authorId);
          if (author) {
            author.score += sub.voterIds.size * ptsPerVote;
            author.stats.slideVotes += sub.voterIds.size;
          }
        }
      }
    }
  }

  voteSah(room: RoomInternal, playerId: string, submissionId: string): { ok: boolean; error?: string } {
    if (room.sahPhase !== 'vote') return { ok: false, error: 'Voting is not open right now.' };
    const slide = SAH_SLIDES[room.sahIndex];
    const subs = room.sahSubmissions.get(slide.id) || [];
    const target = subs.find((s) => s.id === submissionId);
    if (!target) return { ok: false, error: 'Submission not found.' };
    if (target.authorId === playerId) return { ok: false, error: 'Nice try! You cannot vote for your own answer!' };

    // Remove previous vote by this player
    for (const s of subs) s.voterIds.delete(playerId);
    target.voterIds.add(playerId);

    let voteMap = room.sahVotesBySlide.get(slide.id);
    if (!voteMap) {
      voteMap = new Map();
      room.sahVotesBySlide.set(slide.id, voteMap);
    }
    voteMap.set(playerId, submissionId);
    return { ok: true };
  }

  moveSahSlide(room: RoomInternal, nextIndex: number) {
    room.sahIndex = Math.max(0, Math.min(SAH_SLIDES.length - 1, nextIndex));
    room.sahPhase = 'write';
  }

  // ---- Most Likely To (Word Cloud) ----
  submitLikely(room: RoomInternal, playerId: string, label: string) {
    const clean = label.trim().slice(0, 28);
    if (!clean) return;
    const prompt = LIKELY_PROMPTS[room.likelyIndex];
    let map = room.likelyEntries.get(prompt.id);
    if (!map) {
      map = new Map();
      room.likelyEntries.set(prompt.id, map);
    }
    map.set(playerId, clean);
  }

  moveLikelyPrompt(room: RoomInternal, nextIndex: number) {
    room.likelyIndex = (nextIndex + LIKELY_PROMPTS.length) % LIKELY_PROMPTS.length;
    room.likelyLastWinner = null;
  }

  awardLikelyTop(room: RoomInternal) {
    const cloud = this.computeCloud(room);
    if (!cloud.length) return;
    const topLabel = cloud[0].label;
    room.likelyLastWinner = `${topLabel} (${cloud[0].count} votes)`;
    const normTop = normalize(topLabel);
    for (const p of room.players.values()) {
      if (normalize(p.name) === normTop || normalize(p.name).includes(normTop)) {
        p.score += 100;
        break;
      }
    }
  }

  private computeCloud(room: RoomInternal): { label: string; count: number }[] {
    const prompt = LIKELY_PROMPTS[room.likelyIndex];
    const map = room.likelyEntries.get(prompt.id);
    if (!map) return [];
    const counts = new Map<string, { label: string; count: number }>();
    for (const raw of map.values()) {
      const key = normalize(raw) || raw.toLowerCase();
      const prev = counts.get(key);
      if (prev) prev.count += 1;
      else counts.set(key, { label: raw, count: 1 });
    }
    return [...counts.values()].sort((a, b) => b.count - a.count);
  }

  // ---- Movie Quiz ----
  setMovieStage(room: RoomInternal, stage: 1 | 2 | 3) {
    room.movieStage = stage;
  }

  moveMovie(room: RoomInternal, nextIndex: number) {
    room.movieIndex = (nextIndex + MOVIE_PUZZLES.length) % MOVIE_PUZZLES.length;
    room.movieStage = 1;
  }

  guessMovie(room: RoomInternal, playerId: string, text: string): { correct: boolean; points: number; message: string } {
    const player = room.players.get(playerId);
    const puzzle = MOVIE_PUZZLES[room.movieIndex];
    if (!player) return { correct: false, points: 0, message: 'Player missing.' };

    let gmap = room.movieGuesses.get(puzzle.id);
    if (!gmap) {
      gmap = new Map();
      room.movieGuesses.set(puzzle.id, gmap);
    }

    const prev = gmap.get(playerId);
    if (prev?.correct) {
      return { correct: true, points: 0, message: `Already locked in for +${prev.points} pts!` };
    }

    const isCorrect =
      fuzzyMatches(text, puzzle.answer) || puzzle.aliases.some((alias) => fuzzyMatches(text, alias));

    if (!isCorrect) {
      gmap.set(playerId, { text: text.trim().slice(0, 60), correct: false, points: 0, at: Date.now() });
      return { correct: false, points: 0, message: 'Not quite! Wait for a hint or try again.' };
    }

    const base = room.movieStage === 1 ? 250 : room.movieStage === 2 ? 150 : 50;
    const earlierCorrect = [...gmap.values()].filter((g) => g.correct).length;
    const speedBonus = Math.max(0, 60 - earlierCorrect * 15);
    const points = base + speedBonus;

    gmap.set(playerId, { text: text.trim().slice(0, 60), correct: true, points, at: Date.now() });
    player.score += points;
    player.stats.movieHits += 1;
    return { correct: true, points, message: `Nailed it! +${points} pts locked in!` };
  }

  // ---- Office Feud ("Survey Says!") ----
  private getFeudRevealedSet(room: RoomInternal, qId: string): Set<number> {
    let s = room.feudRevealed.get(qId);
    if (!s) {
      s = new Set();
      room.feudRevealed.set(qId, s);
    }
    return s;
  }

  private getFeudPot(room: RoomInternal, qIdx: number): number {
    const q = FEUD_QUESTIONS[qIdx];
    const rev = room.feudRevealed.get(q.id);
    if (!rev) return 0;
    return q.answers.reduce((sum, a) => sum + (rev.has(a.id) ? a.points : 0), 0);
  }

  feudRevealAnswer(room: RoomInternal, answerId: number) {
    const q = FEUD_QUESTIONS[room.feudIndex];
    const ans = q.answers.find((a) => a.id === answerId);
    if (!ans) return false;
    const rev = this.getFeudRevealedSet(room, q.id);
    const wasRevealed = rev.has(answerId);
    if (wasRevealed) rev.delete(answerId);
    else rev.add(answerId);
    room.feudLastEvent = wasRevealed
      ? `Hidden #${answerId}`
      : `Survey says: "${ans.text}" (+${ans.points} pts)!`;
    return !wasRevealed;
  }

  feudGuess(room: RoomInternal, text: string): { matched: boolean; message: string; answerId?: number } {
    const q = FEUD_QUESTIONS[room.feudIndex];
    const rev = this.getFeudRevealedSet(room, q.id);
    const g = text.toLowerCase().trim();
    if (!g) return { matched: false, message: 'Type an answer first!' };

    for (const ans of q.answers) {
      if (rev.has(ans.id)) continue;
      const normAns = normalize(ans.text);
      const normG = normalize(g);
      const keywordHit = ans.keywords.some((kw) => g.includes(kw.toLowerCase()) || normalize(kw) === normG);
      const textHit = normG.length >= 3 && (normAns.includes(normG) || fuzzyMatches(g, ans.text));
      if (keywordHit || textHit) {
        rev.add(ans.id);
        room.feudLastEvent = `✓ "${ans.text}" — +${ans.points} pts in the pot!`;
        return { matched: true, message: `Survey says: "${ans.text}" (+${ans.points} pts)!`, answerId: ans.id };
      }
    }
    this.feudAddStrike(room);
    return { matched: false, message: 'Not on the board! Strike X!' };
  }

  feudAddStrike(room: RoomInternal) {
    room.feudStrikes = Math.min(3, room.feudStrikes + 1);
    room.feudLastEvent = `❌ STRIKE ${room.feudStrikes}/3!`;
    if (room.feudStrikes >= 3) {
      room.feudLastEvent = '❌ THREE STRIKES! Other team can STEAL!';
    }
  }

  feudClearStrikes(room: RoomInternal) {
    room.feudStrikes = 0;
    room.feudLastEvent = 'Strikes cleared!';
  }

  feudSetActiveTeam(room: RoomInternal, team: 'A' | 'B') {
    room.feudActiveTeam = team;
    room.feudLastEvent = `${team === 'A' ? 'Team Champagne' : 'Team Confetti'} has control of the board!`;
  }

  feudSwitchPlayerTeam(room: RoomInternal, playerId: string) {
    const cur = room.feudTeams.get(playerId) || 'A';
    room.feudTeams.set(playerId, cur === 'A' ? 'B' : 'A');
  }

  feudBuzz(room: RoomInternal, playerId: string) {
    const p = room.players.get(playerId);
    if (!p) return;
    const team = room.feudTeams.get(playerId) || 'A';
    room.feudLastBuzzer = { playerName: p.name, team, at: Date.now() };
    room.feudActiveTeam = team;
    room.feudLastEvent = `🔔 ${p.name} (${team === 'A' ? 'Champagne' : 'Confetti'}) buzzed in first!`;
  }

  feudAwardPot(room: RoomInternal, team: 'A' | 'B') {
    const q = FEUD_QUESTIONS[room.feudIndex];
    if (room.feudAwardedByQ.has(q.id)) {
      room.feudLastEvent = 'This round’s pot was already awarded.';
      return false;
    }
    const pot = this.getFeudPot(room, room.feudIndex);
    if (pot <= 0) {
      room.feudLastEvent = 'Flip at least one answer before awarding the pot!';
      return false;
    }
    room.feudAwardedByQ.set(q.id, team);
    if (team === 'A') room.feudTeamAScore += pot;
    else room.feudTeamBScore += pot;
    // Also add points to each player on the winning team for the Gala Grand Standings
    for (const [pid, t] of room.feudTeams.entries()) {
      if (t === team) {
        const p = room.players.get(pid);
        if (p) p.score += pot;
      }
    }
    room.feudLastEvent = `🎉 ${team === 'A' ? 'Team Champagne' : 'Team Confetti'} won +${pot} pts!`;
    return true;
  }

  feudMoveQuestion(room: RoomInternal, nextIndex: number) {
    room.feudIndex = (nextIndex + FEUD_QUESTIONS.length) % FEUD_QUESTIONS.length;
    room.feudStrikes = 0;
    room.feudLastBuzzer = null;
    room.feudLastEvent = 'New survey on the board — Face-Off!';
  }

  feudResetQuestion(room: RoomInternal) {
    const q = FEUD_QUESTIONS[room.feudIndex];
    room.feudRevealed.delete(q.id);
    room.feudAwardedByQ.delete(q.id);
    room.feudStrikes = 0;
    room.feudLastBuzzer = null;
    room.feudLastEvent = 'Board reset!';
  }

  // ---- Remote Treasure Hunt ----
  unlockHuntHint(room: RoomInternal, playerId: string, clueId: string) {
    const key = `hint:${playerId}:${clueId}`;
    if (room.unlockedHints.has(key)) return;
    room.unlockedHints.add(key);
    const p = room.players.get(playerId);
    if (p) p.score = Math.max(0, p.score - 40);
  }

  submitHunt(
    room: RoomInternal,
    playerId: string,
    clueId: string,
    value: string,
    photoDataUrl?: string
  ): { ok: boolean; status: string; message: string } {
    const player = room.players.get(playerId);
    const clue = HUNT_CLUES.find((c) => c.id === clueId);
    if (!player || !clue) return { ok: false, status: 'error', message: 'Invalid clue.' };

    const safePhoto =
      photoDataUrl && photoDataUrl.startsWith('data:image/') && photoDataUrl.length < 1_500_000
        ? photoDataUrl
        : undefined;

    const awardKey = `${playerId}:${clueId}`;
    if (clue.type === 'riddle' && clue.answers) {
      const matched = clue.answers.some((a) => fuzzyMatches(value, a));
      if (matched && !room.huntAutoAwarded.has(awardKey)) {
        room.huntAutoAwarded.add(awardKey);
        const alreadySolved = [...room.huntAutoAwarded].filter((k) => k.endsWith(`:${clueId}`)).length;
        const speedBonus = Math.max(0, 50 - (alreadySolved - 1) * 10);
        const pts = clue.points + speedBonus;
        player.score += pts;
        player.stats.huntApproved += 1;
        room.huntEntries.unshift({
          id: crypto.randomUUID(),
          playerId,
          playerName: player.name,
          playerAvatar: player.avatar,
          clueId,
          type: clue.type,
          value: value.trim().slice(0, 120),
          status: 'approved',
          pointsAwarded: pts,
          note: `Auto-verified! (+${speedBonus} speed bonus)`,
          submittedAt: Date.now(),
        });
        return { ok: true, status: 'approved', message: `Riddle cracked! +${pts} pts!` };
      }
      if (!matched) {
        return { ok: false, status: 'wrong', message: 'Not the answer — try a hint or another guess!' };
      }
      return { ok: true, status: 'approved', message: 'You already solved this riddle!' };
    }

    const entry: HuntEntryPublic = {
      id: crypto.randomUUID(),
      playerId,
      playerName: player.name,
      playerAvatar: player.avatar,
      clueId,
      type: clue.type,
      value: value.trim().slice(0, 160) || (clue.type === 'cam' ? 'Ready to show on cam!' : 'Uploaded photo'),
      photoDataUrl: safePhoto,
      status: 'pending',
      pointsAwarded: 0,
      submittedAt: Date.now(),
    };
    room.huntEntries.unshift(entry);
    if (room.huntEntries.length > 40) room.huntEntries.pop();
    return { ok: true, status: 'pending', message: 'Sent to Host approval queue!' };
  }

  reviewHuntEntry(room: RoomInternal, entryId: string, decision: 'approved' | 'rejected', note?: string) {
    const entry = room.huntEntries.find((e) => e.id === entryId);
    if (!entry || entry.status !== 'pending') return;
    const clue = HUNT_CLUES.find((c) => c.id === entry.clueId);
    const player = room.players.get(entry.playerId);
    entry.status = decision;
    entry.note = note?.trim().slice(0, 80);
    if (decision === 'approved' && clue && player) {
      const awardKey = `${player.id}:${clue.id}`;
      if (!room.huntAutoAwarded.has(awardKey)) {
        room.huntAutoAwarded.add(awardKey);
        entry.pointsAwarded = clue.points;
        player.score += clue.points;
        player.stats.huntApproved += 1;
      }
    }
  }

  // ---- Build Player-Scoped Public State (Anti-Spoiler!) ----
  toPublicState(room: RoomInternal, viewerId: string): PublicRoomState {
    const isHost = viewerId === room.hostId;
    const playersSorted = [...room.players.values()]
      .map(({ token: _t, socketId: _s, ...pub }) => pub)
      .sort((a, b) => b.score - a.score);

    const moodCounts = [0, 0, 0, 0, 0];
    for (const m of room.moodByPlayer.values()) moodCounts[m] += 1;

    // SAH
    const slide = SAH_SLIDES[room.sahIndex];
    const sahList = room.sahSubmissions.get(slide.id) || [];
    const voteMap = room.sahVotesBySlide.get(slide.id) || new Map();

    // Movie
    const movie = MOVIE_PUZZLES[room.movieIndex];
    const gmap = room.movieGuesses.get(movie.id) || new Map();
    const myGuessObj = gmap.get(viewerId);
    const winners = [...gmap.entries()]
      .filter(([, g]) => g.correct)
      .sort((a, b) => a[1].at - b[1].at)
      .map(([pid, g]) => ({ name: room.players.get(pid)?.name || 'Player', points: g.points }));

    // Unlocked hints for this viewer
    const unlockedHints = HUNT_CLUES.filter((c) => room.unlockedHints.has(`hint:${viewerId}:${c.id}`)).map((c) => c.id);

    // Humorous 2027 Party Awards
    const awards: PublicRoomState['awards'] = [];
    if (playersSorted.length > 0) {
      const champ = playersSorted[0];
      awards.push({
        title: 'Supreme 2027 Party Legend',
        playerId: champ.id,
        playerName: champ.name,
        avatar: champ.avatar,
        badge: '🏆',
        reason: `Topped the board with ${champ.score} pts — bonus chai unlocked!`,
        roast: 'Valid for 1 (one) guilt-free camera-off meeting in Q1 2027. Not redeemable for actual appraisal hikes.',
      });
      const tombolaStar = [...playersSorted].sort((a, b) => b.stats.tombolaWins - a.stats.tombolaWins)[0];
      if (tombolaStar.stats.tombolaWins > 0) {
        awards.push({
          title: 'Tambola Luck Royalty',
          playerId: tombolaStar.id,
          playerName: tombolaStar.name,
          avatar: tombolaStar.avatar,
          badge: '🎱',
          reason: `${tombolaStar.stats.tombolaWins} verified Housie win${tombolaStar.stats.tombolaWins > 1 ? 's' : ''}!`,
          roast: 'Officially accused of having a lucky auntie whispering numbers off-camera.',
        });
      }
      const comedian = [...playersSorted].sort((a, b) => b.stats.slideVotes - a.stats.slideVotes)[0];
      if (comedian.stats.slideVotes > 0) {
        awards.push({
          title: 'Certified Meme Lord of 2027',
          playerId: comedian.id,
          playerName: comedian.name,
          avatar: comedian.avatar,
          badge: '😂',
          reason: `Collected ${comedian.stats.slideVotes} laugh votes in Slides Against Humanity!`,
          roast: 'HR has been politely asked to look the other way until January 2nd.',
        });
      }
      const cinephile = [...playersSorted].sort((a, b) => b.stats.movieHits - a.stats.movieHits)[0];
      if (cinephile.stats.movieHits > 0) {
        awards.push({
          title: 'Human IMDb Award',
          playerId: cinephile.id,
          playerName: cinephile.name,
          avatar: cinephile.avatar,
          badge: '🎬',
          reason: `Cracked ${cinephile.stats.movieHits} movie poster${cinephile.stats.movieHits > 1 ? 's' : ''}!`,
          roast: 'Proof that all those late-night Netflix marathons were technically career development.',
        });
      }
      const detective = [...playersSorted].sort((a, b) => b.stats.huntApproved - a.stats.huntApproved)[0];
      if (detective.stats.huntApproved > 0) {
        awards.push({
          title: 'Secret Agent of WFH',
          playerId: detective.id,
          playerName: detective.name,
          avatar: detective.avatar,
          badge: '🕵️',
          reason: `Cleared ${detective.stats.huntApproved} Treasure Hunt clue${detective.stats.huntApproved > 1 ? 's' : ''}!`,
          roast: 'Unmatched ability to locate mysterious objects within a 5-foot radius of a laptop.',
        });
      }
      const feudMax = Math.max(room.feudTeamAScore, room.feudTeamBScore);
      if (feudMax > 0 && room.feudTeamAScore !== room.feudTeamBScore) {
        const winningTeam = room.feudTeamAScore > room.feudTeamBScore ? 'Team Champagne' : 'Team Confetti';
        awards.push({
          title: 'Survey Says Champions',
          playerName: winningTeam,
          avatar: room.feudTeamAScore > room.feudTeamBScore ? '🥂' : '🎊',
          badge: '🎯',
          reason: `Won NYE Office Feud (${room.feudTeamAScore} – ${room.feudTeamBScore})!`,
          roast: 'Now legally entitled to say "Good answer! Good answer!" in every Monday standup.',
        });
      }
      const hyped = [...playersSorted].sort((a, b) => b.stats.reactionsSent - a.stats.reactionsSent)[0];
      if (hyped.stats.reactionsSent > 0) {
        awards.push({
          title: 'Chief Hype Officer',
          playerId: hyped.id,
          playerName: hyped.name,
          avatar: hyped.avatar,
          badge: '🎉',
          reason: `Launched ${hyped.stats.reactionsSent} emoji bursts during the call!`,
          roast: 'Single-handedly kept the Wi-Fi warm and the sparkle cannon working overtime.',
        });
      }
    }

    return {
      code: room.code,
      hostId: room.hostId,
      activeGame: room.activeGame,
      paused: room.paused,
      locked: room.locked,
      maxPlayers: MAX_PLAYERS,
      players: playersSorted,
      warmup: {
        moodCounts,
        myMood: room.moodByPlayer.has(viewerId) ? room.moodByPlayer.get(viewerId)! : null,
        micSpeakerId: room.micSpeakerId,
        micPrompt: MIC_PROMPTS[room.micPromptIdx],
      },
      tombola: (() => {
        const ptsByPlayer = new Map<string, number>();
        for (const rec of Object.values(room.tombolaClaims)) {
          if (rec) {
            ptsByPlayer.set(rec.winnerId, (ptsByPlayer.get(rec.winnerId) || 0) + rec.points);
          }
        }
        const roundScores = playersSorted
          .map((p) => ({
            playerId: p.id,
            name: p.name,
            avatar: p.avatar,
            roundPoints: ptsByPlayer.get(p.id) || 0,
            totalScore: p.score,
          }))
          .sort((a, b) => b.roundPoints - a.roundPoints || b.totalScore - a.totalScore);
        return {
          calledNumbers: room.tombolaCalled,
          currentNumber: room.tombolaCalled.length ? room.tombolaCalled[room.tombolaCalled.length - 1] : null,
          currentCallout: room.tombolaClaims.house
            ? `🏁 Round Complete! Full House won by ${room.tombolaClaims.house.winnerName}!`
            : room.tombolaCalled.length
            ? getTombolaCallout(room.tombolaCalled[room.tombolaCalled.length - 1])
            : 'Waiting for the first 2027 draw!',
          lastFive: room.tombolaCalled.slice(-5).reverse(),
          claims: room.tombolaClaims,
          autoCall: room.tombolaAutoCall,
          autoIntervalSec: room.tombolaIntervalSec,
          ended: Boolean(room.tombolaClaims.house),
          roundScores,
          myTicket: room.tombolaTickets.get(viewerId) || null,
          lastEvent: room.tombolaLastEvent,
        };
      })(),
      slides: {
        slideIndex: room.sahIndex,
        totalSlides: SAH_SLIDES.length,
        current: slide,
        phase: room.sahPhase,
        submittedCount: sahList.length,
        mySubmitted: sahList.some((s) => s.authorId === viewerId),
        myVotedId: voteMap.get(viewerId) || null,
        submissions:
          room.sahPhase === 'write' && !isHost
            ? []
            : sahList.map((s) => ({
                id: s.id,
                text: s.text,
                votes: room.sahPhase === 'reveal' || isHost ? s.voterIds.size : 0,
                authorName:
                  room.sahPhase === 'reveal' || isHost
                    ? room.players.get(s.authorId)?.name || 'Player'
                    : undefined,
                hasVoted: s.voterIds.has(viewerId),
              })),
      },
      likely: {
        promptIndex: room.likelyIndex,
        totalPrompts: LIKELY_PROMPTS.length,
        current: LIKELY_PROMPTS[room.likelyIndex],
        submittedCount: room.likelyEntries.get(LIKELY_PROMPTS[room.likelyIndex].id)?.size || 0,
        mySubmitted: Boolean(room.likelyEntries.get(LIKELY_PROMPTS[room.likelyIndex].id)?.has(viewerId)),
        cloud: this.computeCloud(room),
        lastWinner: room.likelyLastWinner,
      },
      movies: {
        index: room.movieIndex,
        total: MOVIE_PUZZLES.length,
        current: {
          id: movie.id,
          emoji: movie.emoji,
          hintMeta: movie.hintMeta,
          tagline: movie.tagline,
          silhouetteKey: movie.silhouetteKey,
          funFact: movie.funFact,
        },
        stage: room.movieStage,
        revealedAnswer: room.movieStage === 3 ? movie.answer : null,
        correctCount: winners.length,
        myCorrect: Boolean(myGuessObj?.correct),
        myGuess: myGuessObj?.text || null,
        winners,
        hostAnswer: isHost ? movie.answer : undefined,
      },
      feud: (() => {
        const q = FEUD_QUESTIONS[room.feudIndex];
        const rev = room.feudRevealed.get(q.id) || new Set<number>();
        const teamAIds: string[] = [];
        const teamBIds: string[] = [];
        for (const [pid, t] of room.feudTeams.entries()) {
          if (room.players.has(pid)) {
            if (t === 'A') teamAIds.push(pid);
            else teamBIds.push(pid);
          }
        }
        return {
          index: room.feudIndex,
          total: FEUD_QUESTIONS.length,
          prompt: q.prompt,
          answers: q.answers.map((a) => ({
            id: a.id,
            text: rev.has(a.id) ? a.text : '',
            points: a.points,
            revealed: rev.has(a.id),
          })),
          pot: this.getFeudPot(room, room.feudIndex),
          strikes: room.feudStrikes,
          activeTeam: room.feudActiveTeam,
          teamAScore: room.feudTeamAScore,
          teamBScore: room.feudTeamBScore,
          teamAName: 'Team Champagne',
          teamBName: 'Team Confetti',
          teamAIds,
          teamBIds,
          awardedTo: room.feudAwardedByQ.get(q.id) || null,
          lastBuzzer: room.feudLastBuzzer,
          lastEvent: room.feudLastEvent,
          hostAnswers: isHost
            ? q.answers.map((a) => ({ id: a.id, text: a.text, points: a.points, revealed: rev.has(a.id) }))
            : undefined,
        };
      })(),
      hunt: {
        clues: HUNT_CLUES.map(({ answers: _a, ...pub }) => pub),
        unlockedHints,
        entries: room.huntEntries,
      },
      awards,
    };
  }
}
