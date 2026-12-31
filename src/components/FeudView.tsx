import { useState } from 'react';
import type { PublicRoomState } from '../../server/types';

interface Props {
  state: PublicRoomState;
  showHostControls: boolean;
  onReveal: (answerId: number) => void;
  onGuess: (text: string) => void;
  onStrike: () => void;
  onClearStrikes: () => void;
  onActiveTeam: (team: 'A' | 'B') => void;
  onSwitchTeam: (playerId: string) => void;
  onBuzz: () => void;
  onAward: (team: 'A' | 'B') => void;
  onMove: (index: number) => void;
  onReset: () => void;
}

export function FeudView({
  state,
  showHostControls,
  onReveal,
  onGuess,
  onStrike,
  onClearStrikes,
  onActiveTeam,
  onSwitchTeam,
  onBuzz,
  onAward,
  onMove,
  onReset,
}: Props) {
  const [guess, setGuess] = useState('');
  const { feud } = state;

  const teamAPlayers = state.players.filter((p) => feud.teamAIds.includes(p.id));
  const teamBPlayers = state.players.filter((p) => feud.teamBIds.includes(p.id));

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim()) return;
    onGuess(guess);
    setGuess('');
  };

  const TeamSidebar = (side: 'A' | 'B') => {
    const isA = side === 'A';
    const members = isA ? teamAPlayers : teamBPlayers;
    const score = isA ? feud.teamAScore : feud.teamBScore;
    const name = isA ? feud.teamAName : feud.teamBName;
    const active = feud.activeTeam === side;
    const accent = isA ? '#fae3a8' : '#f4a261';
    const borderActive = isA ? 'border-[#fae3a8] bg-[#e7c275]/15' : 'border-[#f4a261] bg-[#d95d39]/15';

    return (
      <aside
        className={`deco-frame rounded-2xl p-4 space-y-3 h-fit transition ${
          active ? `border-2 ${borderActive} shadow-xl` : 'bg-[#0e242c]/95'
        }`}
      >
        <div className="text-center border-b border-[#e7c275]/25 pb-2.5 space-y-1">
          <div className="text-xs uppercase tracking-[0.18em] font-extrabold" style={{ color: accent }}>
            {isA ? '🥂' : '🎊'} {name}
          </div>
          <div className="font-display text-4xl font-bold text-[#fff5dc] tabular-nums leading-none">
            {score}
          </div>
          {active && (
            <span
              className="inline-block text-[11px] uppercase tracking-widest font-extrabold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: isA ? '#e7c275' : '#d95d39',
                color: isA ? '#1c1304' : '#ffffff',
              }}
            >
              In Control
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#c6b793] font-semibold">
            <span>Members</span>
            <span>{members.length}</span>
          </div>
          {members.length === 0 ? (
            <p className="text-xs text-[#8ea09d] italic text-center py-2">No players yet</p>
          ) : (
            <ul className="space-y-1.5 max-h-[360px] overflow-y-auto pr-0.5">
              {members.map((p) => {
                const isBuzzed = feud.lastBuzzer?.playerName === p.name;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={!showHostControls}
                      onClick={() => showHostControls && onSwitchTeam(p.id)}
                      title={showHostControls ? 'Click to move player to the other team' : p.name}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left text-xs transition ${
                        isBuzzed
                          ? 'border-[#f43f5e] bg-[#a82034]/40 text-white font-bold'
                          : 'border-[#e7c275]/20 bg-[#08151d]/75 text-[#fff5dc]'
                      } ${showHostControls ? 'cursor-pointer hover:border-[#fae3a8]' : 'cursor-default'}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{p.avatar}</span>
                        <span className="truncate font-semibold">{p.name}</span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        {isBuzzed && <span aria-label="Buzzed in">🔔</span>}
                        <span
                          className={`w-2 h-2 rounded-full ${p.online ? 'bg-[#34d399]' : 'bg-[#64748b]'}`}
                          title={p.online ? 'Online' : 'Offline'}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {showHostControls && (
          <div className="pt-2 border-t border-[#e7c275]/20 space-y-1.5">
            <button
              type="button"
              onClick={() => onActiveTeam(side)}
              className="btn-velvet w-full text-[11px] font-bold py-1.5 rounded-full cursor-pointer"
            >
              Give Control
            </button>
            <button
              type="button"
              disabled={Boolean(feud.awardedTo)}
              onClick={() => onAward(side)}
              className={`w-full text-[11px] font-extrabold py-1.5 rounded-full cursor-pointer disabled:opacity-45 ${
                isA ? 'btn-gold' : 'bg-[#d95d39] text-white'
              }`}
            >
              Award Pot (+{feud.pot})
            </button>
          </div>
        )}
      </aside>
    );
  };

  return (
    <div className="space-y-4">
      {/* 3-Column Game-Show Stage: Team Champagne (Left) | Survey Board (Center) | Team Confetti (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr_210px] gap-4 items-start">
        {TeamSidebar('A')}

        {/* Center Board */}
        <section className="deco-frame rounded-2xl bg-[#0e242c]/95 p-4 sm:p-6 space-y-5">
          {/* Round Pot Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-[#e7c275] font-semibold">
                ◆ Survey Says · NYE Office Feud ◆
              </div>
              <div className="text-xs text-[#c6b793] mt-0.5">
                Survey {feud.index + 1} of {feud.total}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#e7c275] bg-gradient-to-b from-[#173944] to-[#08151d] px-5 py-2 text-center">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#e7c275] font-bold">Round Pot</div>
              <div className="font-display text-3xl sm:text-4xl font-bold gold-text tabular-nums leading-none">
                {feud.pot}
              </div>
            </div>
          </div>

          {/* Question Card */}
          <div className="ivory-card rounded-2xl p-5 text-center space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14252b] leading-snug max-w-2xl mx-auto">
              {feud.prompt}
            </h2>
            {feud.lastBuzzer && (
              <div className="inline-block text-xs font-extrabold px-3 py-1 rounded-full bg-[#a82034] text-[#fff6dc]">
                🔔 Buzzed: {feud.lastBuzzer.playerName} ({feud.lastBuzzer.team === 'A' ? 'Champagne' : 'Confetti'})
              </div>
            )}
          </div>

          {/* Brass Survey Flip Board */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {feud.answers.map((ans) => (
              <button
                key={ans.id}
                type="button"
                disabled={!showHostControls}
                onClick={() => showHostControls && onReveal(ans.id)}
                className={`relative flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition ${
                  showHostControls ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
                } ${
                  ans.revealed
                    ? 'ivory-card border-2 border-[#e7c275]'
                    : 'border border-[#e7c275]/55 bg-gradient-to-b from-[#13313b] to-[#08151d]'
                }`}
              >
                {ans.revealed ? (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-[#0e242c] text-[#fae3a8] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {ans.id}
                      </span>
                      <span className="font-display text-base font-bold text-[#14252b] truncate">
                        {ans.text}
                      </span>
                    </div>
                    <span className="font-display text-xl font-extrabold text-[#a82034] tabular-nums shrink-0">
                      {ans.points}
                    </span>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-center gap-2 py-0.5">
                    <span className="w-8 h-8 rounded-full border-2 border-[#e7c275] bg-[#08151d] font-display text-lg font-bold text-[#fae3a8] flex items-center justify-center">
                      {ans.id}
                    </span>
                    {showHostControls && feud.hostAnswers && (
                      <span className="text-xs text-[#c6b793] italic truncate">
                        ({feud.hostAnswers.find((h) => h.id === ans.id)?.text})
                      </span>
                    )}
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Strikes + Player Buzzer Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e7c275]/25">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-widest text-[#e7c275] font-bold">Strikes</span>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`w-9 h-9 rounded-lg border-2 flex items-center justify-center font-extrabold text-lg transition ${
                    i < feud.strikes
                      ? 'border-[#f43f5e] bg-[#a82034] text-white scale-105'
                      : 'border-[#e7c275]/30 bg-[#08151d]/60 text-[#5b6d6c]'
                  }`}
                >
                  ✕
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={onBuzz}
              className="px-6 py-2.5 rounded-full bg-gradient-to-b from-[#e11d48] to-[#9f1239] border-2 border-[#fae3a8] text-white text-sm font-extrabold uppercase tracking-wider shadow-lg hover:scale-105 transition cursor-pointer"
            >
              🔔 Buzz In!
            </button>
          </div>

          {feud.lastEvent && (
            <div className="text-xs sm:text-sm text-[#fae3a8] text-center font-semibold">
              {feud.lastEvent}
            </div>
          )}
        </section>

        {TeamSidebar('B')}
      </div>

      {/* Private Host Console (HIDDEN in Stage Mode!) */}
      {showHostControls && (
        <section className="deco-frame rounded-2xl bg-[#0b1b22]/95 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7c275]/30 pb-2.5">
            <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#fde68a]">
              🔒 Host Console — Tap any player in either team column to swap teams
            </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onMove(feud.index - 1)} className="btn-velvet text-xs px-3 py-1 rounded-full cursor-pointer">← Prev</button>
              <button type="button" onClick={() => onMove(feud.index + 1)} className="btn-velvet text-xs px-3 py-1 rounded-full cursor-pointer">Next →</button>
              <button type="button" onClick={onReset} className="btn-velvet text-xs px-3 py-1 rounded-full cursor-pointer text-[#fda4af]">Reset Board</button>
            </div>
          </div>

          <form onSubmit={submitGuess} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Type a team’s spoken answer (auto-flips match or adds Strike X)…"
              className="flex-1 text-sm px-4 py-2 rounded-xl border border-[#e7c275]/45 bg-[#08151d] text-[#fff6e0] placeholder:text-[#98a8a8]"
            />
            <button type="submit" className="btn-gold text-xs font-extrabold uppercase tracking-wider px-5 py-2 rounded-xl cursor-pointer">
              Check Answer
            </button>
            <button type="button" onClick={onStrike} className="px-4 py-2 rounded-xl border border-[#f43f5e] bg-[#a82034] text-white text-xs font-extrabold uppercase cursor-pointer">
              ✕ Strike
            </button>
            <button type="button" onClick={onClearStrikes} className="btn-velvet text-xs px-3 py-2 rounded-xl cursor-pointer">
              Clear X
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
