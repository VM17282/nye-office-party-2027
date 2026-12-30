import { useEffect, useState } from 'react';
import { Copy, Pause, Play, Volume2, VolumeX, Lock, Unlock, Sparkles } from 'lucide-react';
import type { PublicRoomState } from '../../server/types';

interface Props {
  state: PublicRoomState;
  connected: boolean;
  isHost: boolean;
  hostPanelOpen: boolean;
  onToggleHostPanel: () => void;
  audioOn: boolean;
  onToggleAudio: () => void;
  onTogglePause: () => void;
  onToggleLock: () => void;
  onCopyLink: () => void;
  onFireConfetti: () => void;
}

function getCountdownParts() {
  const diff = new Date('2027-01-01T00:00:00').getTime() - Date.now();
  if (diff <= 0) return { done: true, d: '00', h: '00', m: '00', s: '00' };
  const pad = (n: number) => String(Math.max(0, n)).padStart(2, '0');
  return {
    done: false,
    d: pad(Math.floor(diff / 86400000)),
    h: pad(Math.floor((diff % 86400000) / 3600000)),
    m: pad(Math.floor((diff % 3600000) / 60000)),
    s: pad(Math.floor((diff % 60000) / 1000)),
  };
}

export function HeaderBar({
  state,
  connected,
  isHost,
  hostPanelOpen,
  onToggleHostPanel,
  audioOn,
  onToggleAudio,
  onTogglePause,
  onToggleLock,
  onCopyLink,
  onFireConfetti,
}: Props) {
  const [cd, setCd] = useState(getCountdownParts);
  useEffect(() => {
    const id = setInterval(() => setCd(getCountdownParts()), 1000);
    return () => clearInterval(id);
  }, []);

  const onlineCount = state.players.filter((p) => p.online).length;

  return (
    <header className="deco-frame rounded-2xl overflow-hidden bg-[#0a1b24]">
      <div className="relative">
        <img
          src="/images/nye_hero_banner.jpg"
          alt="New Year's Eve champagne coupes, golden disco ball, and fireworks"
          className="w-full h-48 sm:h-60 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08151d] via-[#08151d]/55 to-[#08151d]/25" />

        <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-2">
          <span
            className={`text-xs font-bold px-2.5 py-1.5 rounded-full border flex items-center gap-1.5 ${
              connected
                ? 'border-[#34d399]/60 bg-[#071f1d]/90 text-[#34d399]'
                : 'border-[#f59e0b]/70 bg-[#2a1d06]/90 text-[#fde68a]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#34d399]' : 'bg-[#f59e0b] animate-pulse'}`} />
            {connected ? 'Live' : 'Reconnecting…'}
          </span>
          <button
            type="button"
            onClick={onCopyLink}
            className="btn-velvet text-xs font-mono font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer"
          >
            <span className="font-sans font-normal text-[#d8cbb0]">Room</span>
            <span className="text-[#fae3a8]">{state.code}</span>
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleAudio}
            className="btn-velvet text-xs font-semibold px-2.5 py-1.5 rounded-full flex items-center gap-1 cursor-pointer"
          >
            {audioOn ? <Volume2 className="w-3.5 h-3.5 text-[#34d399]" /> : <VolumeX className="w-3.5 h-3.5" />}
            {audioOn ? 'SFX' : 'Muted'}
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.24em] text-[#fae3a8] font-semibold">
              ◆ Annual Remote Gala · {onlineCount}/{state.players.length} Online ◆
            </div>
            <h1 className="font-display gold-text text-3xl sm:text-5xl font-bold tracking-tight leading-none mt-1">
              Cheers to 2027
            </h1>
          </div>

          {cd.done ? (
            <div className="font-display text-2xl font-bold text-[#fae3a8]">Happy 2027! 🎆</div>
          ) : (
            <div className="flex items-center gap-1.5">
              {[
                { val: cd.d, lbl: 'Day' },
                { val: cd.h, lbl: 'Hrs' },
                { val: cd.m, lbl: 'Min' },
                { val: cd.s, lbl: 'Sec' },
              ].map((p) => (
                <div
                  key={p.lbl}
                  className="rounded-xl px-2.5 py-1.5 text-center min-w-[48px] border border-[#e7c275]/55 bg-[#07141b]/90"
                >
                  <div className="font-display text-lg font-bold text-[#fae3a8] tabular-nums leading-none">
                    {p.val}
                  </div>
                  <div className="text-[11px] uppercase tracking-widest text-[#b8c4c2] mt-1">{p.lbl}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-6 py-2.5 bg-[#0a1b24]/95 border-t border-[#e7c275]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={onToggleHostPanel}
                className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer transition ${
                  hostPanelOpen ? 'btn-gold' : 'btn-velvet border-[#38bdf8] text-[#bae6fd]'
                }`}
                title="Switch between private Host Controls and clean share-safe Stage View"
              >
                {hostPanelOpen ? '🔒 Host Mode (Private)' : '📺 Stage Mode (Questions Only)'}
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer transition ${
                  state.paused ? 'border border-[#34d399] bg-[#34d399]/20 text-[#34d399]' : 'btn-velvet'
                }`}
              >
                {state.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3 text-[#fae3a8]" />}
                {state.paused ? 'Resume Party' : 'Break'}
              </button>
              <button
                type="button"
                onClick={onToggleLock}
                className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer transition ${
                  state.locked ? 'border border-[#f43f5e] bg-[#a82034]/40 text-[#ffd6dc]' : 'btn-velvet'
                }`}
              >
                {state.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3 text-[#34d399]" />}
                {state.locked ? 'Room Locked' : 'Room Open'}
              </button>
              <button type="button" onClick={onFireConfetti} className="btn-gold text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer">
                <Sparkles className="w-3 h-3" /> Fireworks
              </button>
            </>
          ) : (
            <span className="text-[#d8cbb0]">Max {state.maxPlayers} guests · Keep beside Zoom/Meet or play on mobile</span>
          )}
        </div>
        {isHost && (
          <span className="text-[11px] text-[#c6b793]">
            {hostPanelOpen ? 'Switch to Stage Mode before screen-sharing' : 'Safe to screen-share — host controls hidden'}
          </span>
        )}
      </div>

      {state.paused && (
        <div className="px-4 sm:px-6 py-3 bg-[#a82034]/90 border-t border-[#fae3a8]/50 text-center text-sm font-bold text-[#fff6dc]">
          ⏸ Chai &amp; Bio Break — The host paused the party! Grab a drink and stretch.
        </div>
      )}
    </header>
  );
}
