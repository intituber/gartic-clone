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
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const ROUND_DURATION = Number(process.env.ROUND_DURATION || 20);

// Vocabulary pool used by the game.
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

/** @type {Record<string, any>} */
const rooms = {};

function publicRoom(room) {
  return {
    id: room.id,
    unitKey: room.unitKey,
    unitName: room.unit.name,
    words: room.unit.words,
    players: room.players.map(({ id, username }) => ({ id, username })),
    status: room.status, // lobby | drawing | gallery
    currentRound: room.currentRound,
    duration: ROUND_DURATION,
    currentWord: room.status === 'drawing' ? room.currentWord : null,
    submittedCount: Object.keys(room.submissions).length,
  };
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function assignWords(room) {
  const word = room.unit.words[(room.currentRound - 1) % room.unit.words.length];
  room.currentWord = word;
  room.playerWords = {};
  room.players.forEach((player) => {
    room.playerWords[player.id] = word;
  });
}

function clearRoundTimer(room) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
}

function endRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.status !== 'drawing') return;

  clearRoundTimer(room);
  room.status = 'gallery';

  room.drawings = Object.values(room.submissions).map((submission) => ({
    playerId: submission.playerId,
    username: submission.username,
    word: submission.word,
    image: submission.image,
  }));

  io.to(roomId).emit('roundEnded', {
    round: room.currentRound,
    drawings: room.drawings,
  });
  io.to(roomId).emit('roomUpdate', publicRoom(room));
}

function beginRound(room) {
  clearRoundTimer(room);
  room.submissions = {};
  room.drawings = [];
  room.status = 'drawing';
  assignWords(room);

  io.to(room.id).emit('roomUpdate', publicRoom(room));

  room.players.forEach((player) => {
    io.to(player.id).emit('roundStarted', {
      round: room.currentRound,
      word: room.playerWords[player.id],
      duration: ROUND_DURATION,
    });
  });

  room.timer = setTimeout(() => {
    io.to(room.id).emit('timeUp');
    room.timer = setTimeout(() => endRound(room.id), 4000);
  }, ROUND_DURATION * 1000);
}

function findPlayerRoom(socketId) {
  return Object.values(rooms).find((room) =>
    room.players.some((player) => player.id === socketId)
  );
}

io.on('connection', (socket) => {
  console.log('Connected:', socket.id);

  socket.on('createRoom', ({ unitKey } = {}) => {
    const unit = vocabularyUnits[unitKey];
    if (!unit) {
      socket.emit('error', 'Invalid vocabulary unit');
      return;
    }

    const roomId = uuidv4().slice(0, 8).toUpperCase();
    rooms[roomId] = {
      id: roomId,
      hostId: socket.id,
      unitKey,
      unit,
      players: [],
      status: 'lobby',
      currentRound: 1,
      playerWords: {},
      submissions: {},
      drawings: [],
      timer: null,
    };

    socket.join(roomId);
    socket.emit('roomCreated', publicRoom(rooms[roomId]));
    console.log(`Room ${roomId} created (${unitKey})`);
  });

  socket.on('joinRoom', ({ roomId, username } = {}) => {
    const room = rooms[String(roomId || '').toUpperCase()];
    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }
    if (room.status === 'drawing') {
      socket.emit('error', 'This round is already in progress. Please wait for the next one.');
      return;
    }

    const name = String(username || '').trim().slice(0, 24) || `Player ${room.players.length + 1}`;
    socket.join(room.id);
    room.players.push({ id: socket.id, username: name });

    socket.emit('roomJoined', { ...publicRoom(room), playerId: socket.id });
    if (room.status === 'gallery') {
      socket.emit('roundEnded', { round: room.currentRound, drawings: room.drawings });
    }
    io.to(room.id).emit('roomUpdate', publicRoom(room));
    console.log(`${name} joined ${room.id}`);
  });

  socket.on('startGame', ({ roomId } = {}) => {
    const room = rooms[roomId];
    if (!room || room.hostId !== socket.id) return;
    if (room.players.length === 0) {
      socket.emit('error', 'Wait for at least one player to join');
      return;
    }
    room.currentRound = 1;
    beginRound(room);
  });

  socket.on('submitDrawing', ({ roomId, image } = {}) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'drawing') return;
    if (!room.playerWords[socket.id] || room.submissions[socket.id]) return;
    if (typeof image !== 'string' || image.length > 8_000_000) return;

    const player = room.players.find((p) => p.id === socket.id);
    room.submissions[socket.id] = {
      playerId: socket.id,
      username: player ? player.username : 'Player',
      word: room.playerWords[socket.id],
      image,
    };

    io.to(room.id).emit('submissionUpdate', {
      submitted: Object.keys(room.submissions).length,
      total: room.players.length,
    });
    io.to(room.id).emit('roomUpdate', publicRoom(room));

    if (Object.keys(room.submissions).length >= room.players.length) {
      endRound(room.id);
    }
  });

  socket.on('nextRound', ({ roomId } = {}) => {
    const room = rooms[roomId];
    if (!room || room.hostId !== socket.id || room.status !== 'gallery') return;
    room.currentRound += 1;
    beginRound(room);
  });

  socket.on('disconnect', () => {
    const room = findPlayerRoom(socket.id);
    if (!room) return;

    room.players = room.players.filter((player) => player.id !== socket.id);
    delete room.playerWords[socket.id];
    delete room.submissions[socket.id];

    if (room.status === 'drawing' && room.players.length > 0 &&
        Object.keys(room.submissions).length >= room.players.length) {
      io.to(room.id).emit('submissionUpdate', {
        submitted: Object.keys(room.submissions).length,
        total: room.players.length,
      });
      endRound(room.id);
    }

    if (room.players.length === 0) {
      clearRoundTimer(room);
      delete rooms[room.id];
      console.log(`Room ${room.id} removed (empty)`);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.players[0].id;
    }

    io.to(room.id).emit('roomUpdate', publicRoom(room));
    console.log(`${socket.id} left ${room.id}`);
  });
});

app.get('/health', (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Gartic Phone server listening on port ${PORT}`);
});
