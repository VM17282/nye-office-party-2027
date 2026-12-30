import { useState } from 'react';
import type { PublicRoomState } from '../../server/types';

interface Props {
  state: PublicRoomState;
  isHost: boolean;
  onSubmit: (label: string) => void;
  onMove: (index: number) => void;
  onAwardTop: () => void;
}

const CLOUD_COLORS = ['#fae3a8', '#e7c275', '#f4a261', '#7fd1c7', '#fbf4e4', '#e76f51'];

export function LikelyView({ state, isHost, onSubmit, onMove, onAwardTop }: Props) {
  const [name, setName] = useState('');
  const { likely } = state;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name);
    setName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section className="lg:col-span-2 deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] font-semibold">
              Office Superlatives · Live Word Cloud
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
              Who Is Most Likely To?
            </h2>
            <p className="text-xs text-[#c6b793] mt-0.5">
              Prompt {likely.promptIndex + 1}/{likely.totalPrompts} · {likely.submittedCount} nominations live
            </p>
          </div>
          {isHost && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onMove(likely.promptIndex - 1)}
                className="btn-velvet text-xs px-3 py-1.5 rounded-full cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => onMove(likely.promptIndex + 1)}
                className="btn-velvet text-xs px-3 py-1.5 rounded-full cursor-pointer"
              >
                Next →
              </button>
              <button
                type="button"
                onClick={onAwardTop}
                className="btn-gold text-xs font-extrabold uppercase tracking-wider px-3.5 py-1.5 rounded-full cursor-pointer"
              >
                Crown Top (+100)
              </button>
            </div>
          )}
        </div>

        <div className="ivory-card rounded-2xl p-5 sm:p-6 text-center space-y-1.5">
          <p className="font-display text-xl sm:text-2xl font-bold text-[#15252b] leading-snug">
            {likely.current.prompt}
          </p>
          <p className="text-xs text-[#6f5a38] font-medium">{likely.current.sublabel}</p>
        </div>

        {/* Velvet Word Cloud */}
        <div className="rounded-2xl border border-[#e7c275]/45 bg-[#06131a]/85 p-7 min-h-[190px] flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-center">
          {likely.cloud.length === 0 ? (
            <span className="text-xs text-[#c6b793] italic">
              Waiting for the first brave colleague to drop a name…
            </span>
          ) : (
            likely.cloud.map((item, idx) => {
              const size =
                item.count >= 5
                  ? 'font-display text-4xl sm:text-5xl font-bold'
                  : item.count >= 3
                  ? 'font-display text-3xl font-bold'
                  : item.count >= 2
                  ? 'font-display text-2xl font-bold'
                  : 'font-display text-xl';
              return (
                <span
                  key={item.label}
                  className={`${size} transition-all`}
                  style={{ color: CLOUD_COLORS[idx % CLOUD_COLORS.length] }}
                >
                  {item.label}
                  <sup className="text-xs font-sans opacity-75 ml-0.5">{item.count}</sup>
                </span>
              );
            })
          )}
        </div>

        {likely.lastWinner && (
          <div className="text-xs font-bold text-[#fae3a8] text-center tracking-wide">
            👑 Crowned Winner: {likely.lastWinner} (+100 pts)
          </div>
        )}

        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={28}
            placeholder={likely.mySubmitted ? 'Change your nomination…' : 'Nominate a colleague…'}
            className="flex-1 text-sm px-4 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d]/90 text-[#fff6e0] placeholder:text-[#98a8a8] focus:outline-none focus:border-[#fae3a8]"
          />
          <button
            type="submit"
            className="btn-gold text-sm font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-xl cursor-pointer"
          >
            Drop Name
          </button>
        </form>
      </section>

      <aside className="deco-frame rounded-2xl bg-[#0e242c]/94 p-4 sm:p-5 space-y-3 h-fit">
        <h3 className="font-display text-xl text-[#fae3a8] border-b border-[#e7c275]/30 pb-2">
          Quick-Nominate
        </h3>
        <div className="flex flex-wrap gap-2">
          {state.players.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSubmit(p.name)}
              className="btn-velvet text-xs font-semibold px-3 py-1.5 rounded-full cursor-pointer"
            >
              {p.avatar} {p.name}
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
