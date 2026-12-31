import { useState } from 'react';
import type { PublicRoomState } from '../../server/types';
import { SlideCartoon } from './Artworks';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  onSubmit: (text: string) => void;
  onPhase: (phase: 'write' | 'vote' | 'reveal') => void;
  onVote: (submissionId: string) => void;
  onMove: (index: number) => void;
}

export function SlidesView({ state, isHost, onSubmit, onPhase, onVote, onMove }: Props) {
  const [draft, setDraft] = useState('');
  const { slides } = state;
  const cur = slides.current;

  const ribbonColor =
    cur.multiplier === 3
      ? 'bg-[#a82034] text-[#fff6dc]'
      : cur.multiplier === 2
      ? 'bg-[#c48d29] text-[#1c1304]'
      : 'bg-[#0e4e5c] text-[#fff6dc]';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSubmit(draft);
    setDraft('');
  };

  return (
    <div className="deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] font-semibold">
            Slides Against Humanity · 2027 Edition
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
            “Oops, We Survived 2026!”
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-display text-base text-[#fae3a8]">
            {slides.slideIndex + 1} / {slides.totalSlides}
          </span>
          {isHost && (
            <>
              <button type="button" onClick={() => onMove(slides.slideIndex - 1)} disabled={slides.slideIndex === 0} className="btn-velvet px-3 py-1 rounded-full disabled:opacity-40 cursor-pointer">
                ← Prev
              </button>
              <button type="button" onClick={() => onMove(slides.slideIndex + 1)} disabled={slides.slideIndex >= slides.totalSlides - 1} className="btn-velvet px-3 py-1 rounded-full disabled:opacity-40 cursor-pointer">
                Next →
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tactile Cream Stationery Slide */}
      <div className="relative overflow-hidden ivory-card rounded-2xl p-6 sm:p-9 text-center space-y-4">
        <div className={`ribbon ${ribbonColor}`}>
          {cur.multiplier} pt{cur.multiplier > 1 ? 's' : ''}/vote!
        </div>
        <div className="text-xs uppercase tracking-[0.22em] font-bold text-[#8a5f1d]">
          Round {cur.round} · {slides.phase === 'write' ? 'Write-In Phase' : slides.phase === 'vote' ? 'Anonymous Ballot' : 'Results Revealed'}
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#14252b] max-w-2xl mx-auto leading-tight">
          {cur.prompt}
        </h3>
        {cur.cartoonKey && <SlideCartoon kind={cur.cartoonKey} />}
        <div className="text-xs text-[#6f5a38] font-semibold">
          {slides.submittedCount} / {state.players.length} guest{state.players.length === 1 ? '' : 's'} submitted
        </div>
      </div>

      {isHost && (
        <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-[#e7c275]/40 bg-[#08151d]/80">
          <span className="text-xs uppercase tracking-widest font-bold text-[#e7c275] mr-1">Host Phase</span>
          {(['write', 'vote', 'reveal'] as const).map((ph) => (
            <button
              key={ph}
              type="button"
              onClick={() => onPhase(ph)}
              className={`text-xs font-bold px-3.5 py-1.5 rounded-full cursor-pointer ${
                slides.phase === ph ? 'btn-gold' : 'btn-velvet'
              }`}
            >
              {ph === 'write' ? '1. Open Write-In' : ph === 'vote' ? '2. Start Ballot' : '3. Reveal & Score'}
            </button>
          ))}
        </div>
      )}

      {slides.phase === 'write' && (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={180}
            placeholder={slides.mySubmitted ? 'Update your card...' : 'Write your wittiest office-safe answer...'}
            className="flex-1 text-sm px-4 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d]/90 text-[#fff6e0] placeholder:text-[#98a8a8] focus:outline-none focus:border-[#fae3a8]"
          />
          <button type="submit" className="btn-gold text-sm font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-xl cursor-pointer">
            {slides.mySubmitted ? 'Update Card' : 'Submit Card'}
          </button>
        </form>
      )}

      {slides.submissions.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-[0.18em] font-semibold text-[#e7c275]">
            {slides.phase === 'vote' ? 'Tap Your Favorite Card (No Self-Votes):' : slides.phase === 'reveal' ? `Final Votes (${cur.multiplier * 50} pts/vote):` : 'Private Host Preview:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {slides.submissions.map((sub) => {
              const selected = slides.myVotedId === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  disabled={slides.phase !== 'vote'}
                  onClick={() => onVote(sub.id)}
                  className={`text-left p-4 rounded-xl transition ${
                    slides.phase === 'vote' ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    selected
                      ? 'ivory-card border-2 border-[#a82034]'
                      : 'bg-[#fcf5e6] text-[#1a1b1e] border border-[#c99d4a]'
                  }`}
                >
                  <div className="font-display text-lg font-bold leading-snug">“{sub.text}”</div>
                  <div className="flex items-center justify-between text-xs uppercase tracking-wider font-semibold text-[#6f5a38] mt-2">
                    <span>{sub.authorName ? `By ${sub.authorName}` : 'Anonymous'}</span>
                    {(slides.phase === 'reveal' || isHost) && (
                      <span className="text-[#a82034]">
                        {sub.votes} vote{sub.votes === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
