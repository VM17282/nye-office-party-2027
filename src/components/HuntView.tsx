import { useState } from 'react';
import type { PublicRoomState } from '../../server/types';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  onHint: (clueId: string) => void;
  onSubmit: (clueId: string, value: string, photoDataUrl?: string) => void;
  onReview: (entryId: string, decision: 'approved' | 'rejected') => void;
}

export function HuntView({ state, isHost, onHint, onSubmit, onReview }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const handlePhoto = (clueId: string, file?: File) => {
    if (!file) return;
    if (file.size > 1_200_000) {
      alert('Please pick an image under 1.2 MB for fast remote sync!');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onSubmit(clueId, file.name, typeof reader.result === 'string' ? reader.result : undefined);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-2 deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-6 space-y-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] font-semibold">
            Remote Scavenger Sprint
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
            2027 Resolution Raid
          </h2>
          <p className="text-xs text-[#c6b793] mt-0.5">
            Show items on Zoom/Meet cam, upload photos, or crack New Year riddles!
          </p>
        </div>

        <div className="space-y-3">
          {state.hunt.clues.map((clue) => {
            const hintOpen = state.hunt.unlockedHints.includes(clue.id);
            return (
              <div key={clue.id} className="ivory-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="uppercase tracking-[0.18em] font-bold text-[#a82034]">
                    {clue.type === 'cam' ? '🎥 Show on Cam' : clue.type === 'photo' ? '📸 Photo Hunt' : '🧩 NYE Riddle'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full border border-dashed border-[#a82034] font-mono font-bold text-[#8a5f1d]">
                    +{clue.points} pts
                  </span>
                </div>
                <p className="font-display text-lg font-bold text-[#1a2226] leading-snug">{clue.prompt}</p>

                {hintOpen && (
                  <div className="text-xs text-[#5c3e0d] bg-[#fffaf0] px-3 py-1.5 rounded-lg border border-[#c99d4a]">
                    💡 Hint: {clue.hint}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {clue.type === 'riddle' ? (
                    <>
                      <input
                        type="text"
                        value={answers[clue.id] || ''}
                        onChange={(e) => setAnswers((p) => ({ ...p, [clue.id]: e.target.value }))}
                        placeholder="Type riddle answer…"
                        className="flex-1 min-w-[160px] text-xs px-3 py-2 rounded-lg border border-[#c99d4a] bg-[#fffdf6] text-[#1a1b1e]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!(answers[clue.id] || '').trim()) return;
                          onSubmit(clue.id, answers[clue.id]);
                          setAnswers((p) => ({ ...p, [clue.id]: '' }));
                        }}
                        className="btn-gold text-xs font-extrabold px-3.5 py-2 rounded-lg cursor-pointer"
                      >
                        Check Answer
                      </button>
                    </>
                  ) : clue.type === 'photo' ? (
                    <>
                      <label className="btn-gold text-xs font-extrabold px-3.5 py-2 rounded-lg cursor-pointer">
                        Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePhoto(clue.id, e.target.files?.[0])}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => onSubmit(clue.id, 'Ready to show on camera!')}
                        className="text-xs font-bold px-3 py-2 rounded-lg border border-[#c99d4a] bg-[#fffaf0] text-[#5c3e0d] cursor-pointer"
                      >
                        ✋ Show on Cam Instead
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSubmit(clue.id, 'Holding item up on camera!')}
                      className="btn-gold text-xs font-extrabold px-4 py-2 rounded-lg cursor-pointer"
                    >
                      Ready on Cam
                    </button>
                  )}

                  {!hintOpen && (
                    <button
                      type="button"
                      onClick={() => onHint(clue.id)}
                      className="text-xs font-semibold px-2.5 py-2 rounded-lg border border-[#c99d4a]/70 text-[#6f5a38] hover:text-[#1a1b1e] cursor-pointer"
                    >
                      Hint (-40 pts)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <aside className="deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-5 space-y-3 h-fit">
        <h3 className="font-display text-xl text-[#fae3a8] border-b border-[#e7c275]/30 pb-2">
          Approval Ledger
        </h3>
        {state.hunt.entries.length === 0 ? (
          <p className="text-xs text-[#c6b793] italic">
            Submissions appear here instantly for host verification.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {state.hunt.entries.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl border border-[#e7c275]/30 bg-[#08151d]/75 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#fff5dc]">
                    {entry.playerAvatar} {entry.playerName}
                  </span>
                  <span
                    className={`font-bold uppercase ${
                      entry.status === 'approved'
                        ? 'text-[#34d399]'
                        : entry.status === 'rejected'
                        ? 'text-[#f43f5e]'
                        : 'text-[#fae3a8]'
                    }`}
                  >
                    {entry.status}
                  </span>
                </div>
                <div className="text-[#c6b793]">{entry.value}</div>
                {entry.photoDataUrl && (
                  <img
                    src={entry.photoDataUrl}
                    alt="Hunt submission"
                    className="w-full max-h-40 object-cover rounded-lg border border-[#e7c275]/30"
                  />
                )}
                {entry.pointsAwarded > 0 && (
                  <div className="text-[#34d399] font-mono font-bold">+{entry.pointsAwarded} pts</div>
                )}
                {isHost && entry.status === 'pending' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onReview(entry.id, 'approved')}
                      className="flex-1 py-1 rounded border border-[#34d399] text-[#34d399] font-bold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onReview(entry.id, 'rejected')}
                      className="flex-1 py-1 rounded border border-[#f43f5e] text-[#f43f5e] font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
