import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { RoomStore } from './roomStore.js';
import type { GameId, TombolaClaimType } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, credentials: true },
  maxHttpBufferSize: 2 * 1024 * 1024, // allow small Treasure Hunt photo previews
  pingInterval: 15000,
  pingTimeout: 30000,
});

const store = new RoomStore();
const socketSessions = new Map<string, { roomCode: string; playerId: string }>();

function attachSession(socketId: string, roomCode: string, playerId: string) {
  for (const [sid, sess] of socketSessions.entries()) {
    if (sid !== socketId && sess.roomCode === roomCode && sess.playerId === playerId) {
      socketSessions.delete(sid);
    }
  }
  socketSessions.set(socketId, { roomCode, playerId });
}

function broadcastRoom(roomCode: string) {
  const room = store.getRoom(roomCode);
  if (!room) return;
  for (const [sid, sess] of socketSessions.entries()) {
    if (sess.roomCode === room.code) {
      io.to(sid).emit('room:state', store.toPublicState(room, sess.playerId));
    }
  }
}

io.on('connection', (socket) => {
  socket.on('room:create', (payload: { name: string; city: string; avatar: string }, cb) => {
    const { room, player } = store.createRoom(
      payload?.name || 'Host',
      payload?.city || 'Remote',
      payload?.avatar || '🥳',
      socket.id
    );
    attachSession(socket.id, room.code, player.id);
    socket.join(room.code);
    cb?.({ ok: true, code: room.code, playerId: player.id, token: player.token });
    broadcastRoom(room.code);
  });

  socket.on(
    'room:join',
    (payload: { code: string; name: string; city: string; avatar: string; token?: string }, cb) => {
      const res = store.joinRoom(
        payload?.code || '',
        payload?.name || '',
        payload?.city || 'Remote',
        payload?.avatar || '',
        payload?.token,
        socket.id
      );
      if (res.error || !res.room || !res.player) {
        cb?.({ ok: false, error: res.error || 'Could not join room.' });
        return;
      }
      attachSession(socket.id, res.room.code, res.player.id);
      socket.join(res.room.code);
      cb?.({ ok: true, code: res.room.code, playerId: res.player.id, token: res.player.token });
      broadcastRoom(res.room.code);
    }
  );

  socket.on('room:sync', () => {
    const sess = socketSessions.get(socket.id);
    if (!sess) return;
    const room = store.getRoom(sess.roomCode);
    if (!room) return;
    socket.emit('room:state', store.toPublicState(room, sess.playerId));
  });

  const withSession = (fn: (room: NonNullable<ReturnType<RoomStore['getRoom']>>, playerId: string, isHost: boolean) => void) => {
    const sess = socketSessions.get(socket.id);
    if (!sess) return;
    const room = store.getRoom(sess.roomCode);
    if (!room) return;
    fn(room, sess.playerId, room.hostId === sess.playerId);
  };

  socket.on('room:setGame', (game: GameId) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.setActiveGame(room, game);
      broadcastRoom(room.code);
    });
  });

  socket.on('room:pause', (paused?: boolean) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.togglePause(room, paused);
      broadcastRoom(room.code);
    });
  });

  socket.on('room:lock', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.toggleLock(room);
      broadcastRoom(room.code);
    });
  });

  socket.on('room:ready', () => {
    withSession((room, pid) => {
      store.toggleReady(room, pid);
      broadcastRoom(room.code);
    });
  });

  socket.on('room:adjustScore', (payload: { playerId: string; delta: number }) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.adjustScore(room, payload.playerId, Number(payload.delta) || 0);
      broadcastRoom(room.code);
    });
  });

  socket.on('reaction:send', (emoji: string) => {
    withSession((room, pid) => {
      const allowed = ['🥂', '🎆', '🍾', '😂', '🎉', '🔥', '👏', '🥳'];
      const safe = allowed.includes(emoji) ? emoji : '🎉';
      store.recordReaction(room, pid);
      io.to(room.code).emit('reaction:burst', { emoji: safe, id: `${Date.now()}-${Math.random()}` });
    });
  });

  // Warm-up
  socket.on('warmup:mood', (moodIdx: number) => {
    withSession((room, pid) => {
      store.setMood(room, pid, moodIdx);
      broadcastRoom(room.code);
    });
  });

  socket.on('warmup:nextSpeaker', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.nextMicSpeaker(room);
      broadcastRoom(room.code);
    });
  });

  socket.on('warmup:nextPrompt', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.nextMicPrompt(room);
      broadcastRoom(room.code);
    });
  });

  // Tombola
  socket.on('tombola:draw', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      const num = store.drawTombolaNumber(room);
      broadcastRoom(room.code);
      if (num) io.to(room.code).emit('sfx', 'draw');
    });
  });

  socket.on('tombola:auto', (payload: { enabled: boolean; intervalSec: number }) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.setTombolaAutoCall(room, payload.enabled, payload.intervalSec, () => broadcastRoom(room.code));
      broadcastRoom(room.code);
    });
  });

  socket.on('tombola:reset', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.resetTombola(room);
      broadcastRoom(room.code);
    });
  });

  socket.on('tombola:daub', (num: number) => {
    withSession((room, pid) => {
      store.toggleDaub(room, pid, Number(num));
      broadcastRoom(room.code);
    });
  });

  socket.on('tombola:claim', (type: TombolaClaimType, cb) => {
    withSession((room, pid) => {
      const res = store.claimTombola(room, pid, type);
      cb?.(res);
      broadcastRoom(room.code);
      if (res.ok) io.to(room.code).emit('confetti', { reason: res.message });
    });
  });

  // Slides Against Humanity
  socket.on('slides:submit', (text: string, cb) => {
    withSession((room, pid) => {
      const res = store.submitSah(room, pid, text);
      cb?.(res);
      broadcastRoom(room.code);
    });
  });

  socket.on('slides:phase', (phase: 'write' | 'vote' | 'reveal') => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.setSahPhase(room, phase);
      broadcastRoom(room.code);
      if (phase === 'reveal') io.to(room.code).emit('confetti', { reason: 'Votes revealed!' });
    });
  });

  socket.on('slides:vote', (submissionId: string, cb) => {
    withSession((room, pid) => {
      const res = store.voteSah(room, pid, submissionId);
      cb?.(res);
      broadcastRoom(room.code);
    });
  });

  socket.on('slides:move', (index: number) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.moveSahSlide(room, Number(index));
      broadcastRoom(room.code);
    });
  });

  // Most Likely To
  socket.on('likely:submit', (label: string) => {
    withSession((room, pid) => {
      store.submitLikely(room, pid, label);
      broadcastRoom(room.code);
    });
  });

  socket.on('likely:move', (index: number) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.moveLikelyPrompt(room, Number(index));
      broadcastRoom(room.code);
    });
  });

  socket.on('likely:award', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.awardLikelyTop(room);
      broadcastRoom(room.code);
      io.to(room.code).emit('confetti', { reason: 'Crown awarded!' });
    });
  });

  // Movies
  socket.on('movies:stage', (stage: 1 | 2 | 3) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.setMovieStage(room, stage);
      broadcastRoom(room.code);
    });
  });

  socket.on('movies:move', (index: number) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.moveMovie(room, Number(index));
      broadcastRoom(room.code);
    });
  });

  socket.on('movies:guess', (text: string, cb) => {
    withSession((room, pid) => {
      const res = store.guessMovie(room, pid, text);
      cb?.(res);
      broadcastRoom(room.code);
      if (res.correct) io.to(room.code).emit('sfx', 'win');
    });
  });

  // Office Feud ("Survey Says!")
  socket.on('feud:reveal', (answerId: number) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      const revealed = store.feudRevealAnswer(room, Number(answerId));
      broadcastRoom(room.code);
      if (revealed) io.to(room.code).emit('sfx', 'ding');
    });
  });

  socket.on('feud:guess', (text: string, cb) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      const res = store.feudGuess(room, text);
      cb?.(res);
      broadcastRoom(room.code);
      io.to(room.code).emit('sfx', res.matched ? 'ding' : 'strike');
      if (!res.matched) io.to(room.code).emit('feud:strikeFlash');
    });
  });

  socket.on('feud:strike', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudAddStrike(room);
      broadcastRoom(room.code);
      io.to(room.code).emit('sfx', 'strike');
      io.to(room.code).emit('feud:strikeFlash');
    });
  });

  socket.on('feud:clearStrikes', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudClearStrikes(room);
      broadcastRoom(room.code);
    });
  });

  socket.on('feud:activeTeam', (team: 'A' | 'B') => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudSetActiveTeam(room, team === 'B' ? 'B' : 'A');
      broadcastRoom(room.code);
    });
  });

  socket.on('feud:switchTeam', (playerId: string) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudSwitchPlayerTeam(room, playerId);
      broadcastRoom(room.code);
    });
  });

  socket.on('feud:buzz', () => {
    withSession((room, pid) => {
      store.feudBuzz(room, pid);
      broadcastRoom(room.code);
      io.to(room.code).emit('sfx', 'buzz');
    });
  });

  socket.on('feud:award', (team: 'A' | 'B') => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      const ok = store.feudAwardPot(room, team === 'B' ? 'B' : 'A');
      broadcastRoom(room.code);
      if (ok) io.to(room.code).emit('confetti', { reason: `${team === 'A' ? 'Team Champagne' : 'Team Confetti'} wins the round!` });
    });
  });

  socket.on('feud:move', (index: number) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudMoveQuestion(room, Number(index));
      broadcastRoom(room.code);
    });
  });

  socket.on('feud:reset', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.feudResetQuestion(room);
      broadcastRoom(room.code);
    });
  });

  // Hunt
  socket.on('hunt:hint', (clueId: string) => {
    withSession((room, pid) => {
      store.unlockHuntHint(room, pid, clueId);
      broadcastRoom(room.code);
    });
  });

  socket.on('hunt:submit', (payload: { clueId: string; value: string; photoDataUrl?: string }, cb) => {
    withSession((room, pid) => {
      const res = store.submitHunt(room, pid, payload.clueId, payload.value, payload.photoDataUrl);
      cb?.(res);
      broadcastRoom(room.code);
      if (res.status === 'approved') io.to(room.code).emit('confetti', { reason: res.message });
    });
  });

  socket.on('hunt:review', (payload: { entryId: string; decision: 'approved' | 'rejected'; note?: string }) => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      store.reviewHuntEntry(room, payload.entryId, payload.decision, payload.note);
      broadcastRoom(room.code);
      if (payload.decision === 'approved') io.to(room.code).emit('sfx', 'win');
    });
  });

  socket.on('confetti:fire', () => {
    withSession((room, _pid, isHost) => {
      if (!isHost) return;
      io.to(room.code).emit('confetti', { reason: 'Happy New Year 2027!' });
    });
  });

  socket.on('disconnect', () => {
    socketSessions.delete(socket.id);
    const left = store.markDisconnected(socket.id);
    if (left) broadcastRoom(left.room.code);
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nye-office-party-2027' });
});

const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const PORT = Number(process.env.PORT || 3001);
server.listen(PORT, () => {
  console.log(`🎉 NYE 2027 Office Party server listening on http://localhost:${PORT}`);
});
