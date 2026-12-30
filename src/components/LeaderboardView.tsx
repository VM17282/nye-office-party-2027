import type { PublicRoomState } from '../../server/types';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  onAdjustScore: (playerId: string, delta: number) => void;
  onFireConfetti: () => void;
}

export function LeaderboardView({ state, isHost, onAdjustScore, onFireConfetti }: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-2 deco-frame rounded-2xl bg-[#0e242c]/94 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7c275]/30 pb-3">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275]">The Midnight Finale</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">Grand Standings</h2>
          </div>
          {isHost && (
            <button
              type="button"
              onClick={onFireConfetti}
              className="btn-gold text-xs font-extrabold uppercase tracking-wider px-4 py-2 rounded-full cursor-pointer"
            >
              ✦ Launch Fireworks
            </button>
          )}
        </div>

        <div className="space-y-2">
          {state.players.map((p, idx) => (
            <div
              key={p.id}
              className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border ${
                idx === 0
                  ? 'border-[#e7c275] bg-[#e7c275]/15'
                  : 'border-[#e7c275]/25 bg-[#08151d]/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-8 text-center text-lg font-extrabold">
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                </span>
                <span className="text-2xl">{p.avatar}</span>
                <div>
                  <div className="font-display text-base font-bold text-[#fff5dc]">{p.name}</div>
                  <div className="text-xs text-[#c6b793]">{p.city}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-bold tabular-nums text-[#fae3a8]">
                  {p.score} pts
                </span>
                {isHost && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onAdjustScore(p.id, 50)}
                      className="text-xs px-2 py-0.5 rounded border border-[#34d399]/60 text-[#34d399] cursor-pointer"
                    >
                      +50
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustScore(p.id, -50)}
                      className="text-xs px-2 py-0.5 rounded border border-[#f43f5e]/60 text-[#f43f5e] cursor-pointer"
                    >
                      -50
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="ivory-card rounded-2xl p-5 space-y-3 h-fit">
        <div className="text-center border-b border-[#c99d4a]/50 pb-2">
          <div className="text-xs uppercase tracking-[0.2em] text-[#8a5f1d] font-bold">
            Certificates of Honor
          </div>
          <h3 className="font-display text-2xl font-bold text-[#1a2226]">2027 Superlatives</h3>
        </div>
        {state.awards.length === 0 ? (
          <p className="text-xs text-[#6f5a38] text-center italic">
            Play a round to unlock humorous awards!
          </p>
        ) : (
          <div className="space-y-2.5 text-xs">
            {state.awards.map((a) => (
              <div
                key={a.title}
                className="p-3 rounded-lg border border-[#c99d4a]/50 bg-[#fffaf0]/80 text-[#1c1b18] space-y-0.5"
              >
                <div className="font-extrabold">
                  {a.badge} {a.title}
                </div>
                <div className="text-[#7c5920] font-bold">
                  {a.avatar} {a.playerName}
                </div>
                <div className="text-[#5d503a]">{a.reason}</div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
