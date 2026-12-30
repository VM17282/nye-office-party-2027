import { useState } from 'react';
import type { PublicRoomState } from '../../server/types';
import { MovieSilhouette } from './Artworks';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  hostPanelOpen: boolean;
  onStage: (stage: 1 | 2 | 3) => void;
  onMove: (index: number) => void;
  onGuess: (text: string) => void;
}

export function MoviesView({ state, isHost, hostPanelOpen, onStage, onMove, onGuess }: Props) {
  const [guess, setGuess] = useState('');
  const { movies } = state;
  const cur = movies.current;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim()) return;
    onGuess(guess);
    setGuess('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-2 deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] font-semibold">
              Cinema Trivia · Vintage Poster Edition
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
              Guess the Party Classic
            </h2>
            <p className="text-xs text-[#c6b793] mt-0.5">
              Poster {movies.index + 1}/{movies.total} · Typo-tolerant matching!
            </p>
          </div>
          {isHost && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onMove(movies.index - 1)}
                className="btn-velvet text-xs px-3 py-1.5 rounded-full cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => onMove(movies.index + 1)}
                className="btn-velvet text-xs px-3 py-1.5 rounded-full cursor-pointer"
              >
                Next →
              </button>
            </div>
          )}
        </div>

        {/* Framed Poster Stage */}
        <div className="relative overflow-hidden rounded-2xl border border-[#e7c275]/40 bg-[#08161e] p-5 sm:p-7 flex flex-col items-center justify-center space-y-4 text-center">
          <div className="ribbon bg-[#e7c275] text-[#1c1304]">
            {movies.stage === 1 ? '250 pts!' : movies.stage === 2 ? '150 pts!' : 'Revealed'}
          </div>
          <MovieSilhouette kind={cur.silhouetteKey} />
          {movies.stage >= 2 && (
            <>
              <div className="text-2xl tracking-widest">{cur.emoji}</div>
              <div className="text-xs font-semibold px-3 py-1 rounded-full bg-[#e7c275]/15 border border-[#e7c275]/40 text-[#fae3a8]">
                {cur.hintMeta}
              </div>
              <p className="text-xs text-[#d8cbb0] max-w-md italic">“{cur.tagline}”</p>
            </>
          )}
          {movies.stage === 3 && movies.revealedAnswer && (
            <div className="space-y-1 pt-2 border-t border-[#e7c275]/30 w-full max-w-md">
              <div className="font-display text-2xl font-bold text-[#fae3a8]">{movies.revealedAnswer}</div>
              <div className="text-xs text-[#d8cbb0]">{cur.funFact}</div>
            </div>
          )}
        </div>

        {isHost && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-[#e7c275]/40 bg-[#08151d]/80">
            <span className="text-xs uppercase tracking-widest font-bold text-[#e7c275] mr-1">Host Hint Stage</span>
            {([1, 2, 3] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStage(st)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer ${
                  movies.stage === st ? 'btn-gold' : 'btn-velvet'
                }`}
              >
                {st === 1 ? '1. Poster Only' : st === 2 ? '2. +Emoji/Hint' : '3. Reveal Title'}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={guess}
            disabled={movies.myCorrect || movies.stage === 3}
            onChange={(e) => setGuess(e.target.value)}
            placeholder={
              movies.myCorrect
                ? 'Locked in! Waiting for the next poster…'
                : 'Type movie title (Bollywood & Hollywood mix)…'
            }
            className="flex-1 text-sm px-4 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d]/90 text-[#fff6e0] placeholder:text-[#98a8a8] focus:outline-none focus:border-[#fae3a8] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={movies.myCorrect || movies.stage === 3}
            className="btn-gold text-sm font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
          >
            {movies.myCorrect ? '✓ Correct' : 'Guess'}
          </button>
        </form>
      </section>

      <aside className="deco-frame rounded-2xl bg-[#0e242c]/94 p-5 space-y-3 h-fit">
        <h3 className="font-display text-xl text-[#fae3a8] border-b border-[#e7c275]/30 pb-2">
          Fastest Cinephiles
        </h3>
        {movies.winners.length === 0 ? (
          <p className="text-xs text-[#c6b793] italic">No correct guesses yet — claim the +60 speed bonus!</p>
        ) : (
          <ul className="space-y-2">
            {movies.winners.map((w, idx) => (
              <li
                key={`${w.name}-${idx}`}
                className="flex items-center justify-between text-xs p-2.5 rounded-lg border border-[#e7c275]/35 bg-[#08151d]/75"
              >
                <span className="font-bold text-[#fff5dc]">#{idx + 1} {w.name}</span>
                <span className="font-mono text-[#fae3a8] font-bold">+{w.points}</span>
              </li>
            ))}
          </ul>
        )}

        {isHost && hostPanelOpen && movies.hostAnswer && (
          <div className="p-3.5 rounded-xl border border-[#f59e0b] bg-[#2a1d06]/70 text-xs space-y-1">
            <div className="uppercase tracking-widest font-bold text-[#fde68a]">🔒 Private Answer Key</div>
            <div className="font-display text-xl font-bold text-white">{movies.hostAnswer}</div>
            <div className="text-[#d8cbb0]">Hidden whenever Host Controls is toggled off.</div>
          </div>
        )}
      </aside>
    </div>
  );
}
