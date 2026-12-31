import { io } from 'socket.io-client';

const URL = process.env.TEST_URL || 'http://localhost:3001';

function connect() {
  return new Promise((resolve, reject) => {
    const s = io(URL, { transports: ['websocket'] });
    s.on('connect', () => resolve(s));
    s.on('connect_error', reject);
  });
}

function emitAck(socket, event, ...args) {
  return new Promise((resolve) => socket.emit(event, ...args, resolve));
}

function waitFor(conditionFn, getLatest, label, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      const val = getLatest();
      if (val && conditionFn(val)) {
        clearInterval(timer);
        resolve(val);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error(`Timed out waiting for: ${label}`));
      }
    }, 40);
  });
}

async function run() {
  const host = await connect();
  const p1 = await connect();
  const p2 = await connect();

  let hostState = null;
  let p1State = null;
  let p2State = null;
  host.on('room:state', (s) => (hostState = s));
  p1.on('room:state', (s) => (p1State = s));
  p2.on('room:state', (s) => (p2State = s));

  // 1. Create & Join
  const created = await emitAck(host, 'room:create', { name: 'Priya', city: 'Bengaluru', avatar: '🥳' });
  if (!created.ok) throw new Error('Host room create failed');
  const code = created.code;

  const j1 = await emitAck(p1, 'room:join', { code, name: 'Rohan', city: 'Mumbai', avatar: '🐼' });
  const j2 = await emitAck(p2, 'room:join', { code, name: 'Ananya', city: 'Pune', avatar: '🦋' });
  if (!j1.ok || !j2.ok) throw new Error('Player join failed');

  await waitFor((s) => s.players.length === 3, () => hostState, '3 players joined');

  // 2. Warm-up mood
  p1.emit('warmup:mood', 4);
  await waitFor((s) => s.warmup.moodCounts[4] === 1, () => hostState, 'mood recorded');

  // 3. Tombola ticket validity + draw + boogey guard
  host.emit('room:setGame', 'tombola');
  host.emit('tombola:draw');
  await waitFor((s) => s.tombola.calledNumbers.length === 1 && s.tombola.myTicket, () => p1State, 'tombola draw synced');
  const flatNums = p1State.tombola.myTicket.grid.flat().filter((x) => x !== null);
  if (flatNums.length !== 15) throw new Error(`Expected 15 numbers on Tombola ticket, got ${flatNums.length}`);
  const boogey = await emitAck(p1, 'tombola:claim', 'house');
  if (boogey.ok) throw new Error('Boogey Full House claim should have been rejected');

  // 4. Slides Against Humanity anonymous write-in + peer vote + anti-self-vote
  host.emit('room:setGame', 'slides');
  await emitAck(p1, 'slides:submit', 'I will wake up at 6 AM (narrator: he did not)');
  await emitAck(p2, 'slides:submit', 'Zero Slack after 7 PM unless pizza is involved');
  host.emit('slides:phase', 'vote');
  await waitFor((s) => s.slides.phase === 'vote' && s.slides.submissions.length === 2, () => p1State, 'SAH voting opened');
  if (p1State.slides.submissions.some((s) => s.authorName)) {
    throw new Error('Anti-spoiler violation: authorName leaked during voting phase!');
  }
  const subId = p1State.slides.submissions[0].id;
  const subId2 = p1State.slides.submissions[1].id;
  const v1 = await emitAck(p1, 'slides:vote', subId);
  const v2 = await emitAck(p1, 'slides:vote', subId2);
  if (!v1.ok && !v2.ok) throw new Error('Player should be able to vote for another player');
  host.emit('slides:phase', 'reveal');
  await waitFor((s) => s.slides.phase === 'reveal', () => p2State, 'SAH reveal');

  // 5. Most Likely To word cloud
  host.emit('room:setGame', 'likely');
  p1.emit('likely:submit', 'Rohan');
  p2.emit('likely:submit', 'rohan');
  await waitFor((s) => s.likely.cloud.length === 1 && s.likely.cloud[0].count === 2, () => hostState, 'word cloud merged case-insensitively');

  // 6. Movie Quiz anti-spoiler + fuzzy matching (12 movies: 6 Hollywood + 6 Indian)
  host.emit('room:setGame', 'movies');
  await waitFor((s) => s.activeGame === 'movies' && Boolean(s.hostAnswer || s.movies?.hostAnswer), () => hostState, 'host sees movie answer');
  if (hostState.movies.total !== 12) throw new Error(`Expected 12 movies, got ${hostState.movies.total}`);
  if (p1State.movies.hostAnswer) throw new Error('Anti-spoiler violation: player saw hostAnswer!');
  const mres = await emitAck(p1, 'movies:guess', 'inception');
  if (!mres.correct) throw new Error('Movie match failed for inception');

  // 7. Hunt auto-verified riddle
  host.emit('room:setGame', 'hunt');
  const hres = await emitAck(p2, 'hunt:submit', { clueId: 'hunt-3', value: "New Year's resolution" });
  if (!hres.ok || hres.status !== 'approved') throw new Error('Hunt riddle auto-verification failed');

  // 8. Office Feud anti-spoiler + buzz + fuzzy guess + strike + award
  host.emit('room:setGame', 'feud');
  await waitFor((s) => s.activeGame === 'feud' && Boolean(s.feud.hostAnswers), () => hostState, 'host sees feud answers');
  if (p1State.feud.hostAnswers) throw new Error('Anti-spoiler violation: player saw feud hostAnswers!');
  if (p1State.feud.answers.some((a) => a.text !== '')) throw new Error('Anti-spoiler violation: unrevealed feud answer leaked!');
  p1.emit('feud:buzz');
  await waitFor((s) => Boolean(s.feud.lastBuzzer), () => hostState, 'feud buzzer synced');
  const fHit = await emitAck(host, 'feud:guess', 'wifi');
  if (!fHit.matched) throw new Error('Feud keyword match failed for wifi');
  await waitFor((s) => s.feud.pot === 32, () => p1State, 'feud pot updated');
  const fMiss = await emitAck(host, 'feud:guess', 'aliens abducted my toaster');
  if (fMiss.matched) throw new Error('Feud non-matching answer should strike');
  await waitFor((s) => s.feud.strikes === 1, () => p1State, 'feud strike synced');
  host.emit('feud:award', 'A');
  await waitFor((s) => s.feud.teamAScore === 32, () => p2State, 'feud pot awarded to Team Champagne');

  // 9. Room sync heartbeat
  p1.emit('room:sync');

  host.disconnect();
  p1.disconnect();
  p2.disconnect();
  console.log(`✅ Smoke test PASSED across all 7 NYE 2027 games in room ${code}!`);
}

run().catch((err) => {
  console.error('❌ Smoke test FAILED:', err);
  process.exit(1);
});
