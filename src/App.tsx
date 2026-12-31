import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { GameId, PublicRoomState, TombolaClaimType } from '../server/types';
import { HeaderBar } from './components/HeaderBar';
import { WarmupView } from './components/WarmupView';
import { TombolaView } from './components/TombolaView';
import { SlidesView } from './components/SlidesView';
import { LikelyView } from './components/LikelyView';
import { MoviesView } from './components/MoviesView';
import { FeudView } from './components/FeudView';
import { HuntView } from './components/HuntView';
import { LeaderboardView } from './components/LeaderboardView';
import { ReactionBar } from './components/ReactionBar';
import { clearSession, getSocket, loadSession, saveSession } from './lib/socket';
import { fireConfetti } from './lib/confetti';
import { playReactionSound, playSfx, preloadPartyAudio, type SfxKind } from './lib/audio';

const AVATARS = [
  '🥳', '🥂', '🦊', '🐼', '🐯', '🦉', '🐧', '🐨', '🦋', '🐙',
  '🦄', '🐸', '🦁', '🐻', '🐰', '🐶', '🐱', '🐵', '🦩', '🦚',
  '🐳', '🐬', '🐝', '🐞', '🦖', '🐲', '🚀', '⭐', '🍾', '🎆',
];

const TABS: { id: GameId; label: string }[] = [
  { id: 'warmup', label: '👋 Warm-Up' },
  { id: 'slides', label: '🃏 Slides' },
  { id: 'feud', label: '🎯 Feud' },
  { id: 'likely', label: '☁️ Most Likely' },
  { id: 'movies', label: '🎬 Movies' },
  { id: 'tombola', label: '🎱 Tambola' },
  { id: 'hunt', label: '🔍 Hunt' },
  { id: 'leaderboard', label: '🏆 Awards' },
];

interface ReactionItem {
  id: string;
  emoji: string;
  dx: string;
  dy: string;
  rot: string;
  delay: string;
  isSparkle?: boolean;
}

const FOUNTAIN_ARCS = [
  { dx: '-34vw', dy: '-58vh', rot: '-26deg', delay: '0s' },
  { dx: '-17vw', dy: '-70vh', rot: '-14deg', delay: '0.07s' },
  { dx: '0vw', dy: '-78vh', rot: '0deg', delay: '0.03s' },
  { dx: '17vw', dy: '-70vh', rot: '14deg', delay: '0.09s' },
  { dx: '34vw', dy: '-58vh', rot: '26deg', delay: '0.12s' },
];

export function App() {
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [connected, setConnected] = useState<boolean>(true);
  const [meId, setMeId] = useState<string>('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [avatar, setAvatar] = useState('🥳');
  const [joinCode, setJoinCode] = useState('');
  const [isHostLink, setIsHostLink] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [audioOn, setAudioOn] = useState(true);
  const [hostPanelOpen, setHostPanelOpen] = useState(true);
  const [reactions, setReactions] = useState<ReactionItem[]>([]);
  const [strikeFlash, setStrikeFlash] = useState(false);

  const audioOnRef = useRef(audioOn);
  useEffect(() => {
    audioOnRef.current = audioOn;
  }, [audioOn]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 2600);
  };

  useEffect(() => {
    preloadPartyAudio();

    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    if (codeParam) setJoinCode(codeParam.toUpperCase());

    // Host creation button is HIDDEN unless accessed with your secret ?host=2027 URL
    const hostParam = params.get('host');
    setIsHostLink(hostParam === '2027');

    const socket = getSocket();

    const rejoinSaved = () => {
      const saved = loadSession();
      if (saved && (!codeParam || codeParam.toUpperCase() === saved.code)) {
        socket.emit(
          'room:join',
          {
            code: saved.code,
            name: saved.name,
            city: saved.city,
            avatar: saved.avatar,
            token: saved.token,
          },
          (res: { ok: boolean; playerId?: string }) => {
            if (res?.ok && res.playerId) {
              setMeId(res.playerId);
              socket.emit('room:sync');
            } else {
              clearSession();
            }
          }
        );
      }
    };

    const onConnect = () => {
      setConnected(true);
      rejoinSaved();
    };
    const onDisconnect = () => setConnected(false);
    const onState = (next: PublicRoomState) => {
      setRoomState(next);
      setConnected(true);
    };
    const onBurst = (payload: { emoji: string; id: string }) => {
      playReactionSound(payload.emoji, audioOnRef.current);

      const newItems: ReactionItem[] = [];
      FOUNTAIN_ARCS.forEach((arc, i) => {
        newItems.push({
          id: `${payload.id}-e-${i}`,
          emoji: payload.emoji,
          dx: arc.dx,
          dy: arc.dy,
          rot: arc.rot,
          delay: arc.delay,
        });
      });
      // Golden twinkling sparkles fanning out from bottom center
      for (let s = 0; s < 8; s++) {
        const spread = -38 + s * 11 + (Math.random() * 6 - 3);
        const rise = -(42 + Math.random() * 34);
        newItems.push({
          id: `${payload.id}-sp-${s}`,
          emoji: '',
          dx: `${spread}vw`,
          dy: `${rise}vh`,
          rot: '0deg',
          delay: `${Math.random() * 0.16}s`,
          isSparkle: true,
        });
      }

      setReactions((prev) => [...prev.slice(-36), ...newItems]);
      setTimeout(() => {
        const ids = new Set(newItems.map((x) => x.id));
        setReactions((prev) => prev.filter((r) => !ids.has(r.id)));
      }, 2600);
    };
    const onConfetti = (payload?: { reason?: string }) => {
      fireConfetti();
      playSfx('win', audioOnRef.current);
      if (payload?.reason) showToast(payload.reason);
    };
    const onSfx = (kind: SfxKind) => playSfx(kind, audioOnRef.current);
    const onStrikeFlash = () => {
      setStrikeFlash(true);
      setTimeout(() => setStrikeFlash(false), 1050);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (!socket.connected) socket.connect();
        else rejoinSaved();
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onState);
    socket.on('reaction:burst', onBurst);
    socket.on('confetti', onConfetti);
    socket.on('sfx', onSfx);
    socket.on('feud:strikeFlash', onStrikeFlash);
    document.addEventListener('visibilitychange', onVisibility);

    setConnected(socket.connected);
    if (socket.connected) rejoinSaved();

    // Gentle 25s heartbeat resync (ultra-lightweight for 30 concurrent users)
    const syncTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && socket.connected && loadSession()) {
        socket.emit('room:sync');
      }
    }, 25000);

    return () => {
      clearInterval(syncTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onState);
      socket.off('reaction:burst', onBurst);
      socket.off('confetti', onConfetti);
      socket.off('sfx', onSfx);
      socket.off('feud:strikeFlash', onStrikeFlash);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const socket = getSocket();
    socket.emit(
      'room:create',
      { name: name || 'Host', city: city || 'Remote', avatar },
      (res: { ok: boolean; code?: string; playerId?: string; token?: string }) => {
        if (res.ok && res.code && res.playerId && res.token) {
          setMeId(res.playerId);
          saveSession({ code: res.code, playerId: res.playerId, token: res.token, name: name || 'Host', city: city || 'Remote', avatar });
          window.history.replaceState({}, '', `?room=${res.code}&host=2027`);
          showToast(`Room ${res.code} created! Share the ?room=${res.code} link with your team.`);
        }
      }
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!joinCode.trim()) {
      setError('Enter the 6-character room code shared by your host.');
      return;
    }
    const socket = getSocket();
    socket.emit(
      'room:join',
      { code: joinCode, name: name || 'Guest', city: city || 'Remote', avatar },
      (res: { ok: boolean; code?: string; playerId?: string; token?: string; error?: string }) => {
        if (res.ok && res.code && res.playerId && res.token) {
          setMeId(res.playerId);
          saveSession({ code: res.code, playerId: res.playerId, token: res.token, name: name || 'Guest', city: city || 'Remote', avatar });
          window.history.replaceState({}, '', `?room=${res.code}`);
        } else {
          setError(res.error || 'Could not join room.');
        }
      }
    );
  };

  if (!roomState) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-xl deco-frame rounded-3xl overflow-hidden bg-[#0e242c]/95 shadow-2xl">
          <div className="relative h-44 sm:h-52">
            <img
              src="/images/nye_hero_banner.jpg"
              alt="New Year's Eve Gala celebration"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e242c] via-[#0e242c]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-3 text-center px-4">
              <div className="text-xs uppercase tracking-[0.26em] text-[#fae3a8] font-semibold">
                ◆ Remote Office Gala · Up to 30 Guests ◆
              </div>
              <h1 className="font-display gold-text text-3xl sm:text-4xl font-bold tracking-tight">
                Cheers to 2027
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            <p className="text-xs sm:text-sm text-[#d8cbb0] text-center">
              Tambola, Slides Against Humanity, NYE Office Feud, Most Likely To, Vintage Cinema Quiz &amp; Resolution Raid — enter your name and room code to join!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#e7c275]">Your Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Priya S."
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d] text-[#fff6e0] focus:outline-none focus:border-[#fae3a8]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#e7c275]">City</span>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d] text-[#fff6e0] focus:outline-none focus:border-[#fae3a8]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-wider font-semibold text-[#e7c275]">Pick Avatar</span>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvatar(a)}
                    className={`text-lg w-9 h-9 rounded-xl border cursor-pointer transition ${
                      avatar === a ? 'border-2 border-[#fae3a8] bg-[#e7c275]/20 scale-105' : 'border-[#e7c275]/30 bg-[#08151d]'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-xs text-[#ffd6dc] bg-[#a82034]/35 border border-[#a82034] rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className={`grid grid-cols-1 gap-3 pt-2 border-t border-[#e7c275]/25 ${isHostLink ? 'sm:grid-cols-2' : ''}`}>
              {isHostLink && (
                <form onSubmit={handleCreate}>
                  <button
                    type="submit"
                    className="btn-gold w-full h-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    ✦ Host Party Room
                  </button>
                </form>
              )}

              <form onSubmit={handleJoin} className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  maxLength={6}
                  className="flex-1 min-w-[120px] text-center font-mono uppercase text-sm font-bold px-3 py-2.5 rounded-xl border border-[#e7c275]/45 bg-[#08151d] text-[#fae3a8] focus:outline-none focus:border-[#fae3a8]"
                />
                <button
                  type="submit"
                  className={`${isHostLink ? 'btn-velvet' : 'btn-gold'} px-6 py-2.5 rounded-xl text-sm font-extrabold uppercase tracking-wider cursor-pointer`}
                >
                  Join Party
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isHost = roomState.hostId === meId;
  const showHostControls = isHost && hostPanelOpen;
  const socket = getSocket();

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-5 space-y-4">
      {/* Bottom-center Sparkle Fountain Reaction Layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-50" aria-hidden="true">
        {reactions.map((r) => {
          const style = {
            '--dx': r.dx,
            '--dy': r.dy,
            '--rot': r.rot,
            animationDelay: r.delay,
          } as CSSProperties;
          return r.isSparkle ? (
            <span key={r.id} style={style} className="reaction-sparkle" />
          ) : (
            <span key={r.id} style={style} className="reaction-burst text-4xl sm:text-5xl">
              {r.emoji}
            </span>
          );
        })}
      </div>

      {/* Office Feud Red X Strike Flash Overlay */}
      {strikeFlash && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50" aria-hidden="true">
          <div className="strike-flash w-44 h-44 sm:w-56 sm:h-56 rounded-3xl border-8 border-[#f43f5e] bg-[#a82034]/95 shadow-2xl flex items-center justify-center text-white font-extrabold text-8xl sm:text-9xl">
            ✕
          </div>
        </div>
      )}

      <HeaderBar
        state={roomState}
        connected={connected}
        isHost={isHost}
        hostPanelOpen={hostPanelOpen}
        onToggleHostPanel={() => {
          setHostPanelOpen((v) => {
            const next = !v;
            showToast(next ? 'Host Mode ON — private controls & answers visible' : 'Stage Mode ON — clean view safe for screen-share');
            return next;
          });
        }}
        audioOn={audioOn}
        onToggleAudio={() => setAudioOn((v) => !v)}
        onTogglePause={() => {
          socket.emit('room:pause');
          showToast(roomState.paused ? 'Party resumed!' : 'Bio Break started for everyone!');
        }}
        onToggleLock={() => {
          socket.emit('room:lock');
          showToast(roomState.locked ? 'Room unlocked — new guests can join' : 'Room locked — no new joins');
        }}
        onCopyLink={() => {
          // Guests ALWAYS get the clean ?room=CODE link (never ?host=2027!)
          const url = `${window.location.origin}?room=${roomState.code}`;
          navigator.clipboard?.writeText(url).catch(() => {});
          showToast(`Guest invite link copied! Room: ${roomState.code}`);
        }}
        onFireConfetti={() => socket.emit('confetti:fire')}
      />

      <nav aria-label="Game chapters" className="deco-frame rounded-xl bg-[#0e242c]/92 backdrop-blur px-2">
        <div className="tab-scroller flex overflow-x-auto gap-1 whitespace-nowrap">
          {TABS.map((t) => {
            const active = roomState.activeGame === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={!isHost}
                onClick={() => socket.emit('room:setGame', t.id)}
                className={`relative flex-none px-3.5 py-3 text-xs uppercase tracking-[0.14em] font-bold transition ${
                  active ? 'text-[#fae3a8]' : 'text-[#b9c6c4]'
                } ${isHost ? 'cursor-pointer hover:text-[#fff6e0]' : 'cursor-default'}`}
              >
                {t.label}
                {active && (
                  <span className="absolute inset-x-2.5 bottom-0 h-[3px] rounded-full bg-[#e7c275]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Game View */}
      <main>
        {roomState.activeGame === 'warmup' && (
          <WarmupView
            state={roomState}
            isHost={showHostControls}
            meId={meId}
            onMood={(i) => socket.emit('warmup:mood', i)}
            onToggleReady={() => socket.emit('room:ready')}
            onNextSpeaker={() => socket.emit('warmup:nextSpeaker')}
            onNextPrompt={() => socket.emit('warmup:nextPrompt')}
            onSelectGame={(g) => socket.emit('room:setGame', g)}
          />
        )}
        {roomState.activeGame === 'tombola' && (
          <TombolaView
            state={roomState}
            isHost={showHostControls}
            onDraw={() => socket.emit('tombola:draw')}
            onAuto={(enabled, intervalSec) => socket.emit('tombola:auto', { enabled, intervalSec })}
            onReset={() => socket.emit('tombola:reset')}
            onDaub={(num) => socket.emit('tombola:daub', num)}
            onClaim={(type: TombolaClaimType) =>
              socket.emit('tombola:claim', type, (res: { ok: boolean; message: string }) => {
                showToast(res.message);
                if (!res.ok) playSfx('pop', audioOn);
              })
            }
          />
        )}
        {roomState.activeGame === 'slides' && (
          <SlidesView
            state={roomState}
            isHost={showHostControls}
            onSubmit={(text) =>
              socket.emit('slides:submit', text, (res: { ok: boolean; error?: string }) => {
                showToast(res.ok ? 'Answer locked in!' : res.error || 'Error');
              })
            }
            onPhase={(ph) => socket.emit('slides:phase', ph)}
            onVote={(id) =>
              socket.emit('slides:vote', id, (res: { ok: boolean; error?: string }) => {
                showToast(res.ok ? 'Vote counted!' : res.error || 'Vote rejected');
              })
            }
            onMove={(idx) => socket.emit('slides:move', idx)}
          />
        )}
        {roomState.activeGame === 'feud' && (
          <FeudView
            state={roomState}
            showHostControls={showHostControls}
            onReveal={(answerId) => socket.emit('feud:reveal', answerId)}
            onGuess={(text) =>
              socket.emit('feud:guess', text, (res: { matched: boolean; message: string }) => {
                showToast(res.message);
              })
            }
            onStrike={() => socket.emit('feud:strike')}
            onClearStrikes={() => socket.emit('feud:clearStrikes')}
            onActiveTeam={(team) => socket.emit('feud:activeTeam', team)}
            onSwitchTeam={(pid) => socket.emit('feud:switchTeam', pid)}
            onBuzz={() => socket.emit('feud:buzz')}
            onAward={(team) => socket.emit('feud:award', team)}
            onMove={(idx) => socket.emit('feud:move', idx)}
            onReset={() => socket.emit('feud:reset')}
          />
        )}
        {roomState.activeGame === 'likely' && (
          <LikelyView
            state={roomState}
            isHost={showHostControls}
            onSubmit={(label) => socket.emit('likely:submit', label)}
            onMove={(idx) => socket.emit('likely:move', idx)}
            onAwardTop={() => socket.emit('likely:award')}
          />
        )}
        {roomState.activeGame === 'movies' && (
          <MoviesView
            state={roomState}
            isHost={showHostControls}
            hostPanelOpen={hostPanelOpen}
            onStage={(st) => socket.emit('movies:stage', st)}
            onMove={(idx) => socket.emit('movies:move', idx)}
            onGuess={(text) =>
              socket.emit('movies:guess', text, (res: { correct: boolean; message: string }) => {
                showToast(res.message);
              })
            }
          />
        )}
        {roomState.activeGame === 'hunt' && (
          <HuntView
            state={roomState}
            isHost={showHostControls}
            onHint={(cid) => socket.emit('hunt:hint', cid)}
            onSubmit={(clueId, value, photoDataUrl) =>
              socket.emit('hunt:submit', { clueId, value, photoDataUrl }, (res: { message: string }) => {
                showToast(res.message);
              })
            }
            onReview={(entryId, decision) => socket.emit('hunt:review', { entryId, decision })}
          />
        )}
        {roomState.activeGame === 'leaderboard' && (
          <LeaderboardView
            state={roomState}
            myPlayerId={meId}
            isHost={showHostControls}
            onAdjustScore={(playerId, delta) => socket.emit('room:adjustScore', { playerId, delta })}
            onFireConfetti={() => socket.emit('confetti:fire')}
          />
        )}
      </main>

      <ReactionBar onReact={(emoji) => socket.emit('reaction:send', emoji)} />

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full border border-[#fae3a8] bg-[#0e242c] text-[#fae3a8] text-xs font-bold shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
