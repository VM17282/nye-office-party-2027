import { useEffect, useRef, useState } from 'react';
import type { PublicRoomState, TombolaClaimType } from '../../server/types';
import { speakNumber } from '../lib/audio';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  onDraw: () => void;
  onAuto: (enabled: boolean, intervalSec: number) => void;
  onReset: () => void;
  onDaub: (num: number) => void;
  onClaim: (type: TombolaClaimType) => void;
}

const CLAIM_BUTTONS: { type: TombolaClaimType; label: string; pts: number }[] = [
  { type: 'early5', label: 'Early 5', pts: 150 },
  { type: 'top', label: 'Top Line', pts: 200 },
  { type: 'mid', label: 'Middle Line', pts: 200 },
  { type: 'bottom', label: 'Bottom Line', pts: 200 },
  { type: 'corners', label: '4 Corners', pts: 180 },
  { type: 'house', label: 'Full House', pts: 400 },
];

export function TombolaView({ state, isHost, onDraw, onAuto, onReset, onDaub, onClaim }: Props) {
  const [assist, setAssist] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [intervalSec, setIntervalSec] = useState(state.tombola.autoIntervalSec || 5);
  const lastSpoken = useRef<number | null>(null);

  useEffect(() => {
    const cur = state.tombola.currentNumber;
    if (cur && !state.tombola.ended && cur !== lastSpoken.current) {
      lastSpoken.current = cur;
      speakNumber(cur, voiceOn);
    }
  }, [state.tombola.currentNumber, state.tombola.ended, voiceOn]);

  const calledSet = new Set(state.tombola.calledNumbers);
  const ticket = state.tombola.myTicket;
  const daubedSet = new Set(ticket?.daubed || []);
  const ended = state.tombola.ended;
  const houseWinner = state.tombola.claims.house;

  const ScorecardPanel = (
    <div className="ivory-card rounded-2xl p-4 space-y-3">
      <div className="text-center border-b border-[#c99d4a]/50 pb-2">
        <div className="text-[11px] uppercase tracking-[0.2em] text-[#8a5f1d] font-bold">
          {ended ? '🏁 Round Complete' : 'Live Prize Board'}
        </div>
        <h3 className="font-display text-xl font-bold text-[#1a2226]">
          {ended ? 'Final Tombola Scores' : 'Winning Metrics'}
        </h3>
      </div>

      {/* Prize Metrics */}
      <div className="space-y-1.5 text-xs">
        {CLAIM_BUTTONS.map(({ type, label, pts }) => {
          const rec = state.tombola.claims[type];
          return (
            <div
              key={type}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                rec
                  ? 'border-[#0f766e]/50 bg-[#0f766e]/10 text-[#0f5156]'
                  : 'border-[#c99d4a]/40 bg-[#fffaf0]/60 text-[#5c4a2a]'
              }`}
            >
              <span className="font-bold truncate">
                {rec ? '✓ ' : ''}
                {label}
              </span>
              <span className="text-right font-semibold truncate">
                {rec ? `${rec.winnerName} (+${rec.points})` : `${pts} pts`}
              </span>
            </div>
          );
        })}
      </div>

      {/* Round Score Breakdown (highlighted once Full House is achieved or any prize won) */}
      {(ended || state.tombola.roundScores.some((s) => s.roundPoints > 0)) && (
        <div className="pt-2 border-t border-[#c99d4a]/40 space-y-1.5">
          <div className="text-[11px] uppercase tracking-[0.18em] font-bold text-[#8a5f1d]">
            {ended ? 'Player Final Scores' : 'Round Leaders'}
          </div>
          {state.tombola.roundScores.map((s, idx) => (
            <div
              key={s.playerId}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs ${
                idx === 0 && s.roundPoints > 0
                  ? 'bg-[#e7c275]/45 border border-[#b28331] font-bold'
                  : 'bg-[#fffaf0]/70 border border-[#c99d4a]/30'
              }`}
            >
              <span className="truncate text-[#1a2226]">
                {idx === 0 && s.roundPoints > 0 ? '👑 ' : ''}
                {s.avatar} {s.name}
              </span>
              <span className="font-mono text-right shrink-0">
                <strong className="text-[#a82034]">+{s.roundPoints}</strong>
                <span className="text-[#6f5a38] ml-1">({s.totalScore} tot)</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-2 deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] font-semibold">
              The Midnight Club · Housie 1–90
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
              “Bye-Bye 2026” Tombola
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#e8dcc0]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={assist} onChange={(e) => setAssist(e.target.checked)} className="accent-[#e7c275]" />
              Highlight
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} className="accent-[#e7c275]" />
              Local voice
            </label>
          </div>
        </div>

        {/* Full House Completed Banner */}
        {ended && houseWinner && (
          <div className="rounded-2xl border-2 border-[#fae3a8] bg-gradient-to-r from-[#a82034] via-[#7c1d2b] to-[#a82034] p-4 text-center space-y-1 shadow-xl">
            <div className="text-xs uppercase tracking-[0.24em] text-[#fae3a8] font-bold">
              🏆 Round Complete · No More Calls Needed!
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-white">
              Full House: {houseWinner.winnerName} (+{houseWinner.points} pts)!
            </div>
            <div className="text-xs text-[#fde68a]">
              Finished in {state.tombola.calledNumbers.length} calls · Check the Final Tombola Scores on the side.
            </div>
          </div>
        )}

        {/* Brass Roulette Spotlight */}
        <div className="flex flex-wrap items-center gap-3.5 p-4 rounded-2xl border border-[#e7c275]/55 bg-[#07161e]/90">
          <div
            aria-live="polite"
            className="font-display w-16 h-16 rounded-full border-4 border-[#e7c275] bg-gradient-to-b from-[#fff8e2] to-[#d9b260] flex items-center justify-center text-2xl font-bold tabular-nums text-[#1f1606] shadow-lg shrink-0"
          >
            {ended ? '🏆' : state.tombola.currentNumber ?? '—'}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="font-display text-lg text-[#fae3a8]">{state.tombola.currentCallout}</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#c6b793]">Last 5:</span>
              {state.tombola.lastFive.map((n, idx) => (
                <span
                  key={n}
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                    idx === 0 ? 'bg-[#e7c275] text-[#1c1304]' : 'bg-[#0e242c] border border-[#e7c275]/40 text-[#fae3a8]'
                  }`}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
          {isHost && !ended && (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={onDraw}
                className="btn-gold text-xs font-extrabold uppercase tracking-wider px-4 py-2 rounded-full cursor-pointer"
              >
                Draw Ball
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAuto(!state.tombola.autoCall, intervalSec)}
                  className="btn-velvet text-xs px-2.5 py-1 rounded-full cursor-pointer"
                >
                  {state.tombola.autoCall ? 'Stop' : 'Auto'}
                </button>
                <select
                  value={intervalSec}
                  onChange={(e) => setIntervalSec(Number(e.target.value))}
                  className="text-xs rounded-full border border-[#e7c275]/40 bg-[#08151d] text-[#fae3a8] px-1.5 py-1"
                  aria-label="Auto call interval"
                >
                  <option value={3}>3s</option>
                  <option value={5}>5s</option>
                  <option value={8}>8s</option>
                </select>
              </div>
            </div>
          )}
          {isHost && ended && (
            <button
              type="button"
              onClick={onReset}
              className="btn-gold text-xs font-extrabold uppercase tracking-wider px-4 py-2 rounded-full cursor-pointer"
            >
              Play New Round
            </button>
          )}
        </div>

        {/* Vintage Cream Printed Housie Ticket */}
        {ticket && (
          <div className="overflow-x-auto py-2 px-1">
            <div className="ticket-paper rounded-xl p-3 sm:p-4 min-w-[460px] space-y-2.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.22em] font-bold text-[#7c5920] border-b border-dashed border-[#b28331] pb-1.5">
                <span>✦ Gala Ticket · {state.code} ✦</span>
                <span>{ended ? 'Round Closed · Thanks for Playing!' : 'Admit One · Happy 2027'}</span>
              </div>
              <div className="grid grid-cols-9 gap-1.5">
                {ticket.grid.flatMap((row, r) =>
                  row.map((num, c) => {
                    if (num === null) {
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="h-12 rounded bg-[#e7d6b1]/55 border border-[#c9b07c]/60 flex items-center justify-center text-[#b89a5a] text-xs"
                        >
                          ✦
                        </div>
                      );
                    }
                    const daubed = daubedSet.has(num);
                    const called = calledSet.has(num);
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => onDaub(num)}
                        className={`h-12 rounded-md text-base tabular-nums transition cursor-pointer ${
                          daubed
                            ? 'daub-stamp font-display font-bold'
                            : assist && called
                            ? 'bg-[#fffdf6] border-2 border-[#0f766e] text-[#0f5156] font-extrabold'
                            : 'bg-[#fffdf6] border border-[#c9aa71] text-[#2a1f10] font-bold hover:border-[#a82034]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e7c275]/25">
          <div className="flex flex-wrap gap-1.5">
            {CLAIM_BUTTONS.map(({ type, label }) => {
              const rec = state.tombola.claims[type];
              return (
                <button
                  key={type}
                  type="button"
                  disabled={Boolean(rec) || ended}
                  onClick={() => onClaim(type)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer disabled:cursor-default ${
                    rec
                      ? 'border border-[#34d399]/60 bg-[#34d399]/15 text-[#34d399]'
                      : ended
                      ? 'btn-velvet opacity-45'
                      : type === 'house'
                      ? 'btn-gold'
                      : 'btn-velvet'
                  }`}
                >
                  {rec ? `✓ ${label}: ${rec.winnerName}` : label}
                </button>
              );
            })}
          </div>
          {isHost && (
            <button type="button" onClick={onReset} className="text-xs text-[#e7c275] underline cursor-pointer">
              Reset Round
            </button>
          )}
        </div>

        {state.tombola.lastEvent && (
          <div className="text-xs text-[#d6c9aa] italic">{state.tombola.lastEvent}</div>
        )}
      </section>

      {/* Right Sidebar: Final Scorecard + Calling Board */}
      <aside className="space-y-4 h-fit">
        {ended ? (
          <>
            {ScorecardPanel}
            <div className="deco-frame rounded-2xl bg-[#0e242c]/94 p-4 space-y-2.5 opacity-80">
              <div className="flex items-center justify-between border-b border-[#e7c275]/30 pb-1.5">
                <h3 className="font-display text-lg text-[#fae3a8]">Calls Made</h3>
                <span className="text-xs font-mono text-[#c6b793]">{state.tombola.calledNumbers.length} / 90</span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 90 }, (_, i) => {
                  const n = i + 1;
                  const latest = state.tombola.currentNumber === n;
                  const called = calledSet.has(n);
                  return (
                    <div
                      key={n}
                      className={`h-6 rounded text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                        latest
                          ? 'bg-[#e7c275] text-[#1c1304] font-extrabold'
                          : called
                          ? 'bg-[#a82034]/85 text-[#fff6dc]'
                          : 'bg-[#08151d]/75 text-[#8ea09d]/60'
                      }`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#e7c275]/30 pb-2">
                <h3 className="font-display text-xl text-[#fae3a8]">Calling Board</h3>
                <span className="text-xs font-mono text-[#c6b793]">{state.tombola.calledNumbers.length} / 90</span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 90 }, (_, i) => {
                  const n = i + 1;
                  const latest = state.tombola.currentNumber === n;
                  const called = calledSet.has(n);
                  return (
                    <div
                      key={n}
                      className={`h-7 rounded text-xs font-semibold flex items-center justify-center tabular-nums ${
                        latest
                          ? 'bg-[#e7c275] text-[#1c1304] font-extrabold'
                          : called
                          ? 'bg-[#a82034]/85 text-[#fff6dc]'
                          : 'bg-[#08151d]/75 text-[#8ea09d]'
                      }`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            </div>
            {ScorecardPanel}
          </>
        )}
      </aside>
    </div>
  );
}
