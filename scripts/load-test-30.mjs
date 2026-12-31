import { io } from 'socket.io-client';

const URL = process.env.TEST_URL || 'http://localhost:3011';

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

async function run() {
  const t0 = Date.now();
  const host = await connect();
  let hostState = null;
  const latestStates = new Array(30).fill(null);
  host.on('room:state', (s) => {
    hostState = s;
    latestStates[0] = s;
  });

  const created = await emitAck(host, 'room:create', { name: 'Host', city: 'Bengaluru', avatar: '🥳' });
  if (!created.ok) throw new Error('Create failed');
  const code = created.code;

  // Connect 29 more players (total 30)
  const clients = [host];
    let burstsReceived = 0;

  host.on('reaction:burst', () => burstsReceived++);

  for (let i = 1; i < 30; i++) {
    const s = await connect();
    s.on('room:state', (st) => (latestStates[i] = st));
    s.on('reaction:burst', () => burstsReceived++);
    const j = await emitAck(s, 'room:join', {
      code,
      name: `Guest_${i}`,
      city: 'Remote',
      avatar: '',
    });
    if (!j.ok) throw new Error(`Guest ${i} failed to join: ${j.error}`);
    clients.push(s);
  }

  // Wait briefly for final broadcast
  await new Promise((r) => setTimeout(r, 300));
  if (hostState.players.length !== 30) {
    throw new Error(`Expected 30 players, got ${hostState.players.length}`);
  }
  if (hostState.maxPlayers !== 30) {
    throw new Error(`Expected maxPlayers=30, got ${hostState.maxPlayers}`);
  }

  // Verify 31st player is cleanly rejected
  const extra = await connect();
  const j31 = await emitAck(extra, 'room:join', { code, name: 'Guest_31', city: 'Remote', avatar: '🎉' });
  if (j31.ok) throw new Error('31st player should have been rejected!');
  extra.disconnect();

  // Verify Office Feud balanced teams: 15 Champagne vs 15 Confetti
  const aLen = hostState.feud.teamAIds.length;
  const bLen = hostState.feud.teamBIds.length;
  if (aLen !== 15 || bLen !== 15) {
    throw new Error(`Expected balanced 15v15 Feud teams, got ${aLen} vs ${bLen}`);
  }

  // Test reaction fan-out across all 30 clients
  burstsReceived = 0;
  clients[5].emit('reaction:send', '🎆');
  await new Promise((r) => setTimeout(r, 350));
  if (burstsReceived !== 30) {
    throw new Error(`Expected 30 clients to receive reaction burst, got ${burstsReceived}`);
  }

  // Test Tombola draw sync latency across all 30
  const drawStart = Date.now();
  host.emit('room:setGame', 'tombola');
  host.emit('tombola:draw');
  await new Promise((r) => setTimeout(r, 400));
  const allSynced = latestStates.every(
    (st) => st && st.activeGame === 'tombola' && st.tombola.calledNumbers.length === 1
  );
  if (!allSynced) {
    throw new Error('Not all 30 clients synced Tombola draw!');
  }

  for (const c of clients) c.disconnect();
  console.log(
    `✅ 30-player LOAD TEST PASSED in ${Date.now() - t0}ms! (30/30 joined, 31st blocked, Feud 15v15 balanced, 30/30 reaction fan-out, 30/30 Tombola draw synced)`
  );
}

run().catch((err) => {
  console.error('❌ 30-player load test FAILED:', err);
  process.exit(1);
});
