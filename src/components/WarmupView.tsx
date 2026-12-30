import type { GameId, PublicRoomState } from '../../server/types';

const MOODS = [
  { emoji: '😩', label: 'Surviving Q4' },
  { emoji: '🥱', label: 'Need Chai' },
  { emoji: '😐', label: 'Still 2026' },
  { emoji: '😄', label: 'Gala Ready' },
  { emoji: '🥳', label: 'All In!' },
];

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  meId: string;
  onMood: (idx: number) => void;
  onToggleReady: () => void;
  onNextSpeaker: () => void;
  onNextPrompt: () => void;
  onSelectGame: (game: GameId) => void;
}

export function WarmupView({
  state,
  isHost,
  meId,
  onMood,
  onToggleReady,
  onNextSpeaker,
  onNextPrompt,
  onSelectGame,
}: Props) {
  const speaker = state.players.find((p) => p.id === state.warmup.micSpeakerId) || state.players[0];
  const me = state.players.find((p) => p.id === meId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        {/* Mood Check-in Ivory Card */}
        <section className="ivory-card rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c99d4a]/40 pb-2.5">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#8a5f1d]">
                Act I · Pulse Check
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#15252b]">
                How hyped are we for 2027?
              </h2>
            </div>
            <button
              type="button"
              onClick={onToggleReady}
              className={`text-xs font-extrabold uppercase tracking-wider px-3.5 py-1.5 rounded-full cursor-pointer transition ${
                me?.ready
                  ? 'border border-[#0f766e] bg-[#0f766e]/15 text-[#0f5156]'
                  : 'btn-gold'
              }`}
            >
              {me?.ready ? '✓ Ready to Toast' : 'Mark Ready'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
            {MOODS.map((m, idx) => {
              const selected = state.warmup.myMood === idx;
              return (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => onMood(idx)}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                    selected
                      ? 'border-2 border-[#a82034] bg-[#fffaf0] shadow-md scale-[1.03]'
                      : 'border-[#c99d4a]/60 bg-[#fffaf0]/75 hover:border-[#a82034]'
                  }`}
                >
                  <div className="text-2xl">{m.emoji}</div>
                  <div className="text-xs font-bold text-[#1f2930] mt-1 leading-tight">{m.label}</div>
                  <div className="text-xs font-mono font-bold text-[#8a5f1d] mt-1 tabular-nums">
                    {state.warmup.moodCounts[idx]} vote{state.warmup.moodCounts[idx] === 1 ? '' : 's'}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pass the Mic */}
        <section className="deco-frame rounded-2xl bg-[#0e242c]/92 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#e7c275]">
              ◆ Pass the Mic · Icebreaker
            </span>
            {isHost && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onNextPrompt}
                  className="btn-velvet text-xs px-3 py-1 rounded-full cursor-pointer"
                >
                  New Prompt
                </button>
                <button
                  type="button"
                  onClick={onNextSpeaker}
                  className="btn-gold text-xs font-bold px-3 py-1 rounded-full cursor-pointer"
                >
                  Next Guest →
                </button>
              </div>
            )}
          </div>
          <p className="font-display text-xl sm:text-2xl text-[#fff5dc] leading-snug italic">
            “{state.warmup.micPrompt}”
          </p>
          {speaker && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#e7c275]/55 bg-[#08151d]/75">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{speaker.avatar}</span>
                <div>
                  <div className="font-display text-lg font-bold text-[#fae3a8]">{speaker.name}</div>
                  <div className="text-xs text-[#c6b793]">{speaker.city} · Unmute for 20 seconds!</div>
                </div>
              </div>
              <span className="text-[11px] uppercase tracking-widest font-extrabold px-2.5 py-1 rounded-full bg-[#a82034] text-[#fff6dc] border border-[#e7c275]/50">
                On Mic
              </span>
            </div>
          )}
        </section>

        {/* Guest Table Roster */}
        <section className="deco-frame rounded-2xl bg-[#0e242c]/92 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#e7c275]/30 pb-2">
            <h3 className="font-display text-xl text-[#fff5dc]">The Remote Table</h3>
            <span className="text-xs uppercase tracking-widest text-[#e7c275] font-semibold">
              {state.players.length}/{state.maxPlayers} Guests
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {state.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#08151d]/70 border border-[#e7c275]/20"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl w-8 h-8 rounded-full bg-[#0e242c] border border-[#e7c275]/35 flex items-center justify-center">
                    {p.avatar}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#fff5dc] truncate">
                      {p.name} {p.isHost && <span className="text-[#fae3a8]">★ Host</span>}
                    </div>
                    <div className="text-xs text-[#c6b793] truncate">
                      {p.city} · {p.online ? 'online' : 'reconnecting...'}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${
                    p.ready
                      ? 'border-[#34d399]/60 text-[#34d399]'
                      : 'border-[#e7c275]/30 text-[#c6b793]'
                  }`}
                >
                  {p.ready ? 'Ready' : 'Chilling'}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Evening Program Launcher */}
      <aside className="deco-frame rounded-2xl bg-[#0e242c]/92 p-4 sm:p-5 space-y-3 h-fit">
        <div className="text-center border-b border-[#e7c275]/30 pb-2.5">
          <div className="text-xs uppercase tracking-[0.22em] text-[#e7c275]">Evening Program</div>
          <h3 className="font-display text-xl text-[#fff5dc]">2027 Gala Lineup</h3>
        </div>
        <p className="text-xs text-[#c6b793] text-center">
          {isHost
            ? 'Select any act to move the entire table together.'
            : 'Host steers the evening — scores carry across every act!'}
        </p>
        <div className="space-y-2">
          {[
            { id: 'slides' as GameId, title: 'Slides Against Humanity', sub: '2027 Write-In · 1x / 2x / 3x' },
            { id: 'feud' as GameId, title: 'NYE Office Feud', sub: 'Survey Says · Champagne vs Confetti' },
            { id: 'likely' as GameId, title: 'Who Is Most Likely To?', sub: 'Live Word Cloud' },
            { id: 'movies' as GameId, title: 'Cinema Quiz', sub: 'Vintage Screenprint Posters' },
            { id: 'tombola' as GameId, title: 'Bye-Bye 2026 Tombola', sub: '1–90 Housie · Ink-Stamp Ticket' },
            { id: 'hunt' as GameId, title: 'Resolution Raid', sub: 'Cam / Photo / Riddles' },
            { id: 'leaderboard' as GameId, title: '2027 Awards Finale', sub: 'Standings & Certificates' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!isHost}
              onClick={() => onSelectGame(item.id)}
              className="w-full text-left p-3 rounded-xl border border-[#e7c275]/30 bg-[#08151d]/75 hover:border-[#fae3a8] disabled:opacity-75 disabled:cursor-default transition cursor-pointer"
            >
              <div className="font-display text-base font-bold text-[#fae3a8]">{item.title}</div>
              <div className="text-xs text-[#c6b793] mt-0.5">{item.sub}</div>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
