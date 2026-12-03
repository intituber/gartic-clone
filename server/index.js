const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 5e6,
});

const ROUND_DURATION = Number(process.env.ROUND_DURATION || 20);
const VOTE_DURATION = Number(process.env.VOTE_DURATION || 15);
const GRACE_MS = Number(process.env.GRACE_MS || 4000);
const LOBBY_GRACE_MS = Number(process.env.LOBBY_GRACE_MS || 45000);
const MAX_PLAYERS = 24;

const vocabularyUnits = {
  'Unit 1': {
    name: 'Introductions, Countries, Languages',
    words: ['France', 'Spanish', 'Hello', 'Passport', 'Culture', 'Language'],
  },
  'Unit 2': {
    name: 'Stories, TV, Films, Games, Prepositions',
    words: ['Movie', 'Controller', 'Story', 'Action', 'Preposition', 'Cinema'],
  },
  'Unit 3': {
    name: 'Everyday Objects, Life Events, History',
    words: ['Clock', 'History', 'Wedding', 'Phone', 'Event', 'Object'],
  },
  'Unit 4': {
    name: 'Goals, Success, Achievements, Word Families',
    words: ['Success', 'Goal', 'Diary', 'Achievement', 'Victory', 'Ambition'],
  },
  'Unit 5': {
    name: 'Money, Rooms, Furniture, Environment',
    words: ['Money', 'Chair', 'Table', 'Forest', 'Savings', 'Home'],
  },
};

const translations = {
  france: 'Francia',
  spanish: 'español',
  hello: 'hola',
  passport: 'pasaporte',
  culture: 'cultura',
  language: 'idioma',
  movie: 'película',
  controller: 'control / mando',
  story: 'cuento / relato',
  action: 'acción',
  preposition: 'preposición',
  cinema: 'cine',
  clock: 'reloj',
  history: 'historia (el pasado)',
  wedding: 'boda / casamiento',
  phone: 'teléfono',
  event: 'evento',
  object: 'objeto',
  success: 'éxito',
  goal: 'meta / objetivo',
  diary: 'diario personal',
  achievement: 'logro',
  victory: 'victoria',
  ambition: 'ambición',
  money: 'dinero',
  chair: 'silla',
  table: 'mesa',
  forest: 'bosque',
  savings: 'ahorros',
  home: 'hogar / casa',
};

/** @type {Record<string, any>} */
const rooms = {};
/** socket.id -> { roomId, role: 'host' | 'player', playerId? } */
const sessions = new Map();

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanWords(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const word = String(raw || '').trim().slice(0, 30);
    const key = word.toLowerCase();
    if (!word || seen.has(key)) continue;
    seen.add(key);
    out.push(word);
    if (out.length >= 40) break;
  }
  return out;
}

function connectedPlayers(room) {
  return room.players.filter((player) => player.connected);
}

function publicRoom(room) {
  const drawing = room.status === 'drawing';
  return {
    id: room.id,
    unitKey: room.unitKey,
    unitName: room.unitName,
    words: room.words,
    players: room.players.map(({ id, username, connected }) => ({ id, username, connected })),
    status: room.status, // lobby | drawing | gallery | voting | results
    currentRound: room.currentRound,
    totalRounds: room.totalRounds,
    duration: ROUND_DURATION,
    hintsEnabled: room.hintsEnabled,
    hint: drawing ? room.hint : null,
    currentWord: drawing ? room.currentWord : null,
    roundEndsIn: drawing ? Math.max(0, room.roundEndsAt - Date.now()) : 0,
    submittedCount: Object.keys(room.submissions).length,
    submittedIds: Object.keys(room.submissions),
    participantCount: room.participants.length,
  };
}

function broadcast(room) {
  io.to(room.id).emit('roomUpdate', publicRoom(room));
}

function touch(room) {
  room.lastSeen = Date.now();
}

function clearTimers(room) {
  for (const key of ['timer', 'hintTimer', 'voteTimer']) {
    if (room[key]) {
      clearTimeout(room[key]);
      room[key] = null;
    }
  }
}

function playerById(room, playerId) {
  return room.players.find((player) => player.id === playerId);
}

/* ------------------------------ drawing rounds ------------------------------ */

function checkRoundComplete(room) {
  if (room.status !== 'drawing') return;
  const pending = room.participants.filter((id) => {
    const player = playerById(room, id);
    return player && player.connected && !room.submissions[id];
  });
  if (pending.length === 0) endRound(room);
}

function endRound(room) {
  if (room.status !== 'drawing') return;
  clearTimers(room);
  room.status = 'gallery';

  room.drawings = room.participants
    .map((id) => room.submissions[id])
    .filter(Boolean)
    .map((submission) => ({
      key: `${room.currentRound}:${submission.playerId}`,
      round: room.currentRound,
      playerId: submission.playerId,
      username: submission.username,
      word: submission.word,
      image: submission.image,
    }));
  room.history.push(...room.drawings);

  io.to(room.id).emit('roundEnded', roundEndedPayload(room));
  broadcast(room);
}

function roundEndedPayload(room) {
  return {
    round: room.currentRound,
    totalRounds: room.totalRounds,
    isLast: room.currentRound >= room.totalRounds,
    drawings: room.drawings,
  };
}

function roundStartedPayload(room, player) {
  const remainingMs = Math.max(0, room.roundEndsAt - Date.now());
  return {
    round: room.currentRound,
    totalRounds: room.totalRounds,
    word: room.currentWord,
    duration: Math.ceil(remainingMs / 1000),
    total: ROUND_DURATION,
    submitted: Boolean(room.submissions[player.id]),
  };
}

function beginRound(room) {
  clearTimers(room);
  room.submissions = {};
  room.drawings = [];
  room.hint = null;
  room.status = 'drawing';

  let participants = connectedPlayers(room).map((player) => player.id);
  if (participants.length === 0) participants = room.players.map((player) => player.id);
  room.participants = participants;

  room.currentWord = room.words[(room.currentRound - 1) % room.words.length];
  room.roundEndsAt = Date.now() + ROUND_DURATION * 1000;

  broadcast(room);
  room.participants.forEach((id) => {
    const player = playerById(room, id);
    if (player && player.socketId) {
      io.to(player.socketId).emit('roundStarted', roundStartedPayload(room, player));
    }
  });

  const translation = translations[room.currentWord.toLowerCase()];
  if (room.hintsEnabled && translation) {
    room.hintTimer = setTimeout(() => {
      room.hint = { translation };
      broadcast(room);
    }, Math.floor((ROUND_DURATION * 1000) / 2));
  }

  room.timer = setTimeout(() => {
    io.to(room.id).emit('timeUp');
    room.timer = setTimeout(() => endRound(room), GRACE_MS);
  }, ROUND_DURATION * 1000);
}

/* --------------------------------- voting ---------------------------------- */

function eligibleVoters(room) {
  const drawing = room.vote.queue[room.vote.index];
  return connectedPlayers(room).filter((player) => player.id !== drawing.playerId);
}

function voteStatePayload(room) {
  const vote = room.vote;
  const drawing = vote.queue[vote.index];
  return {
    index: vote.index,
    total: vote.queue.length,
    drawing,
    endsIn: Math.max(0, vote.endsAt - Date.now()),
    duration: VOTE_DURATION,
    votedCount: Object.keys(vote.votes).length,
    eligibleCount: eligibleVoters(room).length,
  };
}

function startVoting(room) {
  clearTimers(room);
  if (room.history.length === 0) {
    showResults(room);
    return;
  }
  room.status = 'voting';
  room.voteTotals = {};
  room.vote = { index: 0, queue: room.history, votes: {}, endsAt: 0, advancing: false };
  broadcast(room);
  openVoteStep(room);
}

function openVoteStep(room) {
  clearTimers(room);
  room.vote.votes = {};
  room.vote.advancing = false;
  room.vote.endsAt = Date.now() + VOTE_DURATION * 1000;
  io.to(room.id).emit('voteState', voteStatePayload(room));
  room.voteTimer = setTimeout(() => advanceVote(room), VOTE_DURATION * 1000);
  checkVoteComplete(room);
}

function checkVoteComplete(room) {
  if (room.status !== 'voting' || room.vote.advancing) return;
  const eligible = eligibleVoters(room);
  const voted = Object.keys(room.vote.votes).filter((id) => eligible.some((p) => p.id === id));
  if (voted.length >= eligible.length) {
    room.vote.advancing = true;
    clearTimers(room);
    room.voteTimer = setTimeout(() => advanceVote(room), eligible.length === 0 ? 2500 : 1200);
  }
}

function advanceVote(room) {
  if (room.status !== 'voting') return;
  clearTimers(room);
  const drawing = room.vote.queue[room.vote.index];
  const stars = Object.values(room.vote.votes);
  room.voteTotals[drawing.key] = {
    sum: stars.reduce((acc, value) => acc + value, 0),
    count: stars.length,
  };
  room.vote.index += 1;
  if (room.vote.index >= room.vote.queue.length) {
    showResults(room);
  } else {
    openVoteStep(room);
  }
}

function showResults(room) {
  clearTimers(room);
  room.status = 'results';

  const scored = room.history.map((drawing) => {
    const totals = (room.voteTotals && room.voteTotals[drawing.key]) || { sum: 0, count: 0 };
    return {
      ...drawing,
      points: totals.sum,
      votes: totals.count,
      average: totals.count ? totals.sum / totals.count : 0,
    };
  });

  const ranking = room.players
    .map((player) => ({
      playerId: player.id,
      username: player.username,
      points: scored.filter((d) => d.playerId === player.id).reduce((acc, d) => acc + d.points, 0),
      drawings: scored.filter((d) => d.playerId === player.id).length,
    }))
    .sort((a, b) => b.points - a.points || a.username.localeCompare(b.username));

  const best =
    [...scored].sort((a, b) => b.average - a.average || b.points - a.points)[0] || null;

  room.results = { ranking, best: best && best.votes > 0 ? best : null, all: scored };
  io.to(room.id).emit('results', room.results);
  broadcast(room);
}

/* ------------------------------ state syncing ------------------------------ */

function syncState(socket, room, player) {
  if (room.status === 'drawing' && player && room.participants.includes(player.id)) {
    socket.emit('roundStarted', roundStartedPayload(room, player));
  } else if (room.status === 'gallery') {
    socket.emit('roundEnded', roundEndedPayload(room));
  } else if (room.status === 'voting') {
    socket.emit('voteState', voteStatePayload(room));
  } else if (room.status === 'results' && room.results) {
    socket.emit('results', room.results);
  }
}

function sessionRoom(socket) {
  const session = sessions.get(socket.id);
  if (!session) return {};
  const room = rooms[session.roomId];
  if (!room) return {};
  const player = session.role === 'player' ? playerById(room, session.playerId) : null;
  return { session, room, player };
}

/* --------------------------------- sockets --------------------------------- */

io.on('connection', (socket) => {
  console.log('Connected:', socket.id);

  socket.on('createRoom', ({ unitKey, words, rounds, hints } = {}) => {
    const unit = vocabularyUnits[unitKey];
    if (!unit) {
      socket.emit('error', 'Invalid vocabulary unit');
      return;
    }

    const custom = cleanWords(words);
    const pool = custom.length >= 2 ? custom : unit.words;
    const edited = custom.length >= 2 && custom.join('|') !== unit.words.join('|');

    const roomId = uuidv4().slice(0, 8).toUpperCase();
    const shuffled = shuffle(pool);
    const room = {
      id: roomId,
      hostToken: uuidv4(),
      hostSocket: socket.id,
      unitKey,
      unitName: edited ? `${unit.name} (custom words)` : unit.name,
      baseWords: pool,
      words: shuffled,
      totalRounds: Math.max(1, Math.min(Number(rounds) || 5, shuffled.length, 10)),
      requestedRounds: Number(rounds) || 5,
      hintsEnabled: hints !== false,
      players: [],
      status: 'lobby',
      currentRound: 1,
      currentWord: null,
      hint: null,
      roundEndsAt: 0,
      participants: [],
      submissions: {},
      drawings: [],
      history: [],
      vote: null,
      voteTotals: {},
      results: null,
      timer: null,
      hintTimer: null,
      voteTimer: null,
      lastSeen: Date.now(),
    };
    rooms[roomId] = room;

    sessions.set(socket.id, { roomId, role: 'host' });
    socket.join(roomId);
    socket.emit('roomCreated', { ...publicRoom(room), hostToken: room.hostToken });
    console.log(`Room ${roomId} created (${unitKey}, ${room.totalRounds} rounds)`);
  });

  socket.on('rejoinHost', ({ roomId, hostToken } = {}) => {
    const room = rooms[String(roomId || '').toUpperCase()];
    if (!room || room.hostToken !== hostToken) {
      socket.emit('sessionExpired');
      return;
    }
    if (room.hostSocket && room.hostSocket !== socket.id) sessions.delete(room.hostSocket);
    room.hostSocket = socket.id;
    sessions.set(socket.id, { roomId: room.id, role: 'host' });
    socket.join(room.id);
    touch(room);
    socket.emit('roomRejoined', { ...publicRoom(room), hostToken: room.hostToken });
    syncState(socket, room, null);
  });

  socket.on('joinRoom', ({ roomId, username } = {}) => {
    const room = rooms[String(roomId || '').toUpperCase()];
    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }
    if (room.status !== 'lobby' && room.status !== 'gallery') {
      socket.emit('error', 'A game is in progress. Please wait for the next one.');
      return;
    }
    if (room.players.length >= MAX_PLAYERS) {
      socket.emit('error', 'This room is full');
      return;
    }

    const name = String(username || '').trim().slice(0, 24) || `Player ${room.players.length + 1}`;
    const player = { id: uuidv4(), username: name, socketId: socket.id, connected: true, lastFrame: 0 };
    room.players.push(player);
    sessions.set(socket.id, { roomId: room.id, role: 'player', playerId: player.id });
    socket.join(room.id);
    touch(room);

    socket.emit('roomJoined', { ...publicRoom(room), playerId: player.id });
    syncState(socket, room, player);
    broadcast(room);
    console.log(`${name} joined ${room.id}`);
  });

  socket.on('rejoinPlayer', ({ roomId, playerId } = {}) => {
    const room = rooms[String(roomId || '').toUpperCase()];
    const player = room && playerById(room, playerId);
    if (!room || !player) {
      socket.emit('sessionExpired');
      return;
    }
    if (player.socketId && player.socketId !== socket.id) sessions.delete(player.socketId);
    player.socketId = socket.id;
    player.connected = true;
    if (player.dropTimer) {
      clearTimeout(player.dropTimer);
      player.dropTimer = null;
    }
    if (room.status === 'drawing' && !room.participants.includes(player.id)) {
      room.participants.push(player.id);
    }
    sessions.set(socket.id, { roomId: room.id, role: 'player', playerId: player.id });
    socket.join(room.id);
    touch(room);

    socket.emit('roomJoined', { ...publicRoom(room), playerId: player.id });
    syncState(socket, room, player);
    broadcast(room);
    console.log(`${player.username} rejoined ${room.id}`);
  });

  socket.on('startGame', () => {
    const { session, room } = sessionRoom(socket);
    if (!room || session.role !== 'host' || room.status !== 'lobby') return;
    if (connectedPlayers(room).length === 0) {
      socket.emit('error', 'Wait for at least one player to join');
      return;
    }
    room.currentRound = 1;
    room.history = [];
    room.results = null;
    beginRound(room);
  });

  socket.on('liveFrame', ({ image } = {}) => {
    const { room, player } = sessionRoom(socket);
    if (!room || !player || room.status !== 'drawing' || !room.hostSocket) return;
    if (!room.participants.includes(player.id) || room.submissions[player.id]) return;
    if (typeof image !== 'string' || image.length > 150_000) return;
    const now = Date.now();
    if (now - player.lastFrame < 400) return;
    player.lastFrame = now;
    io.to(room.hostSocket).emit('liveFrame', { playerId: player.id, image });
  });

  socket.on('submitDrawing', ({ image } = {}) => {
    const { room, player } = sessionRoom(socket);
    if (!room || !player || room.status !== 'drawing') return;
    if (!room.participants.includes(player.id) || room.submissions[player.id]) return;
    if (typeof image !== 'string' || image.length > 4_000_000) return;

    room.submissions[player.id] = {
      playerId: player.id,
      username: player.username,
      word: room.currentWord,
      image,
    };
    broadcast(room);
    checkRoundComplete(room);
  });

  socket.on('nextRound', () => {
    const { session, room } = sessionRoom(socket);
    if (!room || session.role !== 'host' || room.status !== 'gallery') return;
    if (room.currentRound >= room.totalRounds) {
      startVoting(room);
    } else {
      room.currentRound += 1;
      beginRound(room);
    }
  });

  socket.on('castVote', ({ stars } = {}) => {
    const { room, player } = sessionRoom(socket);
    if (!room || !player || room.status !== 'voting' || room.vote.advancing) return;
    const value = Math.round(Number(stars));
    if (!(value >= 1 && value <= 5)) return;
    const drawing = room.vote.queue[room.vote.index];
    if (drawing.playerId === player.id || room.vote.votes[player.id]) return;
    room.vote.votes[player.id] = value;
    io.to(room.id).emit('voteProgress', {
      index: room.vote.index,
      votedCount: Object.keys(room.vote.votes).length,
      eligibleCount: eligibleVoters(room).length,
    });
    checkVoteComplete(room);
  });

  socket.on('skipVote', () => {
    const { session, room } = sessionRoom(socket);
    if (!room || session.role !== 'host' || room.status !== 'voting') return;
    advanceVote(room);
  });

  socket.on('playAgain', () => {
    const { session, room } = sessionRoom(socket);
    if (!room || session.role !== 'host') return;
    clearTimers(room);
    room.words = shuffle(room.baseWords);
    room.totalRounds = Math.max(1, Math.min(room.requestedRounds, room.words.length, 10));
    room.currentRound = 1;
    room.history = [];
    room.drawings = [];
    room.submissions = {};
    room.vote = null;
    room.voteTotals = {};
    room.results = null;
    room.status = 'lobby';
    room.players = room.players.filter((player) => player.connected);
    io.to(room.id).emit('gameReset');
    broadcast(room);
  });

  socket.on('disconnect', () => {
    const session = sessions.get(socket.id);
    sessions.delete(socket.id);
    if (!session) return;
    const room = rooms[session.roomId];
    if (!room) return;
    touch(room);

    if (session.role === 'host') {
      if (room.hostSocket === socket.id) room.hostSocket = null;
      return;
    }

    const player = playerById(room, session.playerId);
    if (!player || player.socketId !== socket.id) return;
    player.connected = false;
    player.socketId = null;

    if (room.status === 'lobby') {
      player.dropTimer = setTimeout(() => {
        if (player.connected) return;
        room.players = room.players.filter((p) => p.id !== player.id);
        broadcast(room);
      }, LOBBY_GRACE_MS);
    }

    broadcast(room);
    checkRoundComplete(room);
    if (room.status === 'voting') {
      room.vote.votes && checkVoteComplete(room);
    }
    console.log(`${player.username} disconnected from ${room.id}`);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const room of Object.values(rooms)) {
    const alive = room.hostSocket || connectedPlayers(room).length > 0;
    if (!alive && now - room.lastSeen > 30 * 60 * 1000) {
      clearTimers(room);
      delete rooms[room.id];
      console.log(`Room ${room.id} removed (idle)`);
    }
  }
}, 60 * 1000).unref();

app.get('/health', (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Gartic Phone server listening on port ${PORT}`);
});
