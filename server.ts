import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import {
  calculateEloDelta,
  getDailyChallenge,
  getLanguageMeta,
  getWordEntry,
  isValidWord,
  LANGUAGE_LIST,
  normalizeWord,
  pickStartingWord,
  searchDictionary,
  validateMove,
} from './src/shared/wordEngine.ts';
import type { LanguageCode, MoveRecord, RoomPlayer, RoomState, WordEntry } from './src/shared/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
const DISCONNECT_GRACE_MS = 45_000;
const MIN_MOVE_INTERVAL_MS = 450;

const LANG_ENUM = z.enum(['en', 'lg', 'sw', 'fr', 'es', 'de', 'pt', 'ar', 'it', 'nl']);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Basic security headers (no X-Frame-Options so iframe preview works cleanly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

function getClientIp(req: express.Request): string {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length > 0) {
    return xf.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

// In-memory custom approved words cache (synced with dictionary checks)
const customWordStore = new Map<string, WordEntry>();

function getCustomWordsForLang(lang: LanguageCode): { list: string[]; defs: Record<string, Partial<WordEntry>> } {
  const list: string[] = [];
  const defs: Record<string, Partial<WordEntry>> = {};
  for (const entry of customWordStore.values()) {
    if (entry.language === lang) {
      list.push(entry.word);
      defs[entry.word] = entry;
    }
  }
  return { list, defs };
}

// Room registry & real-time WebSocket tracking
const rooms = new Map<string, RoomState>();
const roomSockets = new Map<string, Map<string, WebSocket>>(); // code -> playerId -> ws
const processedMoveIds = new Map<string, Set<string>>(); // code -> set of moveIds
const challengeTimers = new Map<string, NodeJS.Timeout>();
const disconnectTimers = new Map<string, NodeJS.Timeout>(); // `${code}:${playerId}` -> timer
const lastMoveTimestamps = new Map<string, number>(); // `${code}:${playerId}` -> ms
const socketMeta = new WeakMap<
  WebSocket,
  { playerId: string; name: string; avatarId: string; rating: number; blockedIds: string[]; roomCode: string | null }
>();

interface QueueEntry {
  playerId: string;
  name: string;
  avatarId: string;
  rating: number;
  language: LanguageCode;
  wordLength: number;
  blockedIds: string[];
  ws: WebSocket;
  joinedAt: number;
}
let matchmakingQueue: QueueEntry[] = [];

// Audit log for abuse/reports (bounded in-memory ring)
const auditReports: Array<{ id: string; targetName: string; reason: string; details: string; createdAt: number }> = [];

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket | undefined, payload: Record<string, unknown>) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore closed socket race
  }
}

function broadcastRoom(code: string, payload: Record<string, unknown>) {
  const sockets = roomSockets.get(code);
  if (!sockets) return;
  for (const ws of sockets.values()) {
    sendJson(ws, payload);
  }
}

function clearChallengeTimer(code: string) {
  const t = challengeTimers.get(code);
  if (t) {
    clearTimeout(t);
    challengeTimers.delete(code);
  }
}

function clearDisconnectTimer(code: string, playerId: string) {
  const key = `${code}:${playerId}`;
  const t = disconnectTimers.get(key);
  if (t) {
    clearTimeout(t);
    disconnectTimers.delete(key);
  }
}

function createRoomInstance(opts: {
  customCode?: string;
  language: LanguageCode;
  wordLength: number;
  timerSeconds: number | null;
  isPrivate: boolean;
  mode: 'online' | 'quick';
  startingWord?: string;
}): RoomState {
  const cleanedCustom = opts.customCode ? opts.customCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) : '';
  const code = cleanedCustom.length >= 4 && !rooms.has(cleanedCustom) ? cleanedCustom : generateRoomCode();
  const custom = getCustomWordsForLang(opts.language);
  let start = opts.startingWord ? normalizeWord(opts.startingWord, opts.language) : '';
  if (!start || start.length < 2 || start.length > 10) {
    start = pickStartingWord(opts.language, opts.wordLength);
  }
  // Ensure starting word exists in dictionary
  if (!isValidWord(start, opts.language, custom.list)) {
    start = pickStartingWord(opts.language, opts.wordLength);
  }
  const now = Date.now();
  const room: RoomState = {
    code,
    mode: opts.mode,
    status: 'waiting',
    language: opts.language,
    wordLength: Array.from(start).length,
    timerSeconds: opts.timerSeconds,
    isPrivate: opts.isPrivate,
    startingWord: start,
    currentWord: start,
    usedWords: [start],
    moves: [],
    players: [],
    currentTurnPlayerId: null,
    challenge: null,
    winnerId: null,
    winnerName: null,
    resultType: null,
    endReason: null,
    turnDeadline: null,
    createdAt: now,
    updatedAt: now,
  };
  rooms.set(code, room);
  roomSockets.set(code, new Map());
  processedMoveIds.set(code, new Set());
  return room;
}

function scheduleRoomCleanup() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const idleAge = now - room.updatedAt;
    const noConnections = (roomSockets.get(code)?.size || 0) === 0;
    if (idleAge > ROOM_TTL_MS || (room.status === 'finished' && noConnections && idleAge > 10 * 60 * 1000)) {
      clearChallengeTimer(code);
      rooms.delete(code);
      roomSockets.delete(code);
      processedMoveIds.delete(code);
    }
  }
}
setInterval(scheduleRoomCleanup, 60_000).unref();

function finishRoom(
  room: RoomState,
  opts: { winnerId: string | null; winnerName: string | null; resultType: 'win' | 'draw' | 'cancelled'; endReason: string }
) {
  clearChallengeTimer(room.code);
  room.status = 'finished';
  room.winnerId = opts.winnerId;
  room.winnerName = opts.winnerName;
  room.resultType = opts.resultType;
  room.endReason = opts.endReason;
  room.turnDeadline = null;
  room.updatedAt = Date.now();

  let ratingDeltas: Record<string, number> = {};
  if (room.players.length === 2 && opts.resultType !== 'cancelled') {
    const [p1, p2] = room.players;
    const s1 = opts.resultType === 'draw' ? 0.5 : opts.winnerId === p1.id ? 1 : 0;
    const s2 = opts.resultType === 'draw' ? 0.5 : opts.winnerId === p2.id ? 1 : 0;
    ratingDeltas = {
      [p1.id]: calculateEloDelta(p1.rating, p2.rating, s1),
      [p2.id]: calculateEloDelta(p2.rating, p1.rating, s2),
    };
  }

  broadcastRoom(room.code, {
    type: 'room:finished',
    room,
    ratingDeltas,
  });
}

function tryStartRoom(room: RoomState) {
  if (room.status !== 'waiting') return;
  if (room.players.length === 2 && room.players.every((p) => p.ready && p.connected)) {
    room.status = 'playing';
    room.currentTurnPlayerId = room.players[0].id;
    room.turnDeadline = room.timerSeconds ? Date.now() + room.timerSeconds * 1000 : null;
    room.updatedAt = Date.now();
    broadcastRoom(room.code, {
      type: 'room:started',
      room,
    });
  }
}

function tryPairMatchmaking() {
  // Remove disconnected sockets
  matchmakingQueue = matchmakingQueue.filter((e) => e.ws.readyState === WebSocket.OPEN);

  for (let i = 0; i < matchmakingQueue.length; i++) {
    const a = matchmakingQueue[i];
    let bestIdx = -1;
    let bestDiff = Infinity;

    for (let j = i + 1; j < matchmakingQueue.length; j++) {
      const b = matchmakingQueue[j];
      if (a.playerId === b.playerId) continue;
      if (a.language !== b.language || a.wordLength !== b.wordLength) continue;
      // Never match blocked players
      if (a.blockedIds.includes(b.playerId) || b.blockedIds.includes(a.playerId)) continue;
      const diff = Math.abs(a.rating - b.rating);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = j;
      }
    }

    if (bestIdx !== -1) {
      const b = matchmakingQueue[bestIdx];
      matchmakingQueue = matchmakingQueue.filter((entry) => entry !== a && entry !== b);

      const room = createRoomInstance({
        language: a.language,
        wordLength: a.wordLength,
        timerSeconds: 45,
        isPrivate: false,
        mode: 'quick',
      });

      const pA: RoomPlayer = {
        id: a.playerId,
        name: a.name,
        avatarId: a.avatarId,
        rating: a.rating,
        ready: true,
        connected: true,
        lastSeen: Date.now(),
      };
      const pB: RoomPlayer = {
        id: b.playerId,
        name: b.name,
        avatarId: b.avatarId,
        rating: b.rating,
        ready: true,
        connected: true,
        lastSeen: Date.now(),
      };
      room.players = [pA, pB];
      room.status = 'playing';
      room.currentTurnPlayerId = pA.id;
      room.turnDeadline = room.timerSeconds ? Date.now() + room.timerSeconds * 1000 : null;
      room.updatedAt = Date.now();
      const map = roomSockets.get(room.code)!;
      map.set(a.playerId, a.ws);
      map.set(b.playerId, b.ws);

      const metaA = socketMeta.get(a.ws);
      const metaB = socketMeta.get(b.ws);
      if (metaA) metaA.roomCode = room.code;
      if (metaB) metaB.roomCode = room.code;

      sendJson(a.ws, { type: 'matchmaking:found', roomCode: room.code, opponent: pB, room });
      sendJson(b.ws, { type: 'matchmaking:found', roomCode: room.code, opponent: pA, room });
      return;
    }
  }
}

// ---------- REST API Routes ----------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    activeRooms: rooms.size,
    queueSize: matchmakingQueue.length,
    serverTime: Date.now(),
  });
});

app.get('/api/languages', (_req, res) => {
  const enriched = LANGUAGE_LIST.map((meta) => {
    const custom = getCustomWordsForLang(meta.code);
    return {
      ...meta,
      wordCount: meta.wordCount + custom.list.length,
    };
  });
  res.json({ languages: enriched });
});

app.get('/api/dictionary/:lang', (req, res) => {
  const parsedLang = LANG_ENUM.safeParse(req.params.lang);
  if (!parsedLang.success) {
    res.status(400).json({ error: 'Unsupported language code.' });
    return;
  }
  const lang = parsedLang.data;
  const query = typeof req.query.q === 'string' ? req.query.q.slice(0, 40) : '';
  const custom = getCustomWordsForLang(lang);
  const results = searchDictionary(query, lang, custom.defs, 50);
  const meta = getLanguageMeta(lang);
  res.json({
    language: lang,
    meta,
    count: results.length,
    words: results,
  });
});

app.post('/api/validate-word', (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`val:${ip}`, 90, 60_000)) {
    res.status(429).json({
      ok: false,
      reasonCode: 'RATE_LIMITED',
      message: 'Too many validation requests. Please slow down slightly.',
    });
    return;
  }

  const schema = z.object({
    currentWord: z.string().min(1).max(24),
    candidate: z.string().min(0).max(24),
    usedWords: z.array(z.string().max(24)).max(250).default([]),
    language: LANG_ENUM.default('en'),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, reasonCode: 'INVALID_WORD', message: 'Invalid request payload.' });
    return;
  }

  const custom = getCustomWordsForLang(parsed.data.language);
  const result = validateMove({
    ...parsed.data,
    customWords: custom.list,
  });
  const definition = result.ok ? getWordEntry(result.normalizedWord, parsed.data.language, custom.defs) : null;
  res.json({ ...result, definition });
});

app.get('/api/daily-challenge', (req, res) => {
  const parsedLang = LANG_ENUM.safeParse(typeof req.query.lang === 'string' ? req.query.lang : 'en');
  const lang = parsedLang.success ? parsedLang.data : 'en';
  const rawLen = typeof req.query.length === 'string' ? Number(req.query.length) : undefined;
  const wordLength = rawLen && rawLen >= 3 && rawLen <= 7 ? rawLen : undefined;
  const daily = getDailyChallenge(new Date(), lang, wordLength);
  res.json(daily);
});

app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Room not found or expired.' });
    return;
  }
  res.json({
    code: room.code,
    status: room.status,
    language: room.language,
    wordLength: room.wordLength,
    playerCount: room.players.length,
    isPrivate: room.isPrivate,
  });
});

app.post('/api/report', (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`rep:${ip}`, 10, 60_000)) {
    res.status(429).json({ error: 'Please wait before submitting another report.' });
    return;
  }
  const schema = z.object({
    targetName: z.string().min(1).max(40),
    reason: z.enum(['inappropriate_name', 'harassment', 'cheating', 'spam', 'other']),
    details: z.string().min(4).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide complete report details.' });
    return;
  }
  const entry = {
    id: crypto.randomUUID(),
    targetName: parsed.data.targetName,
    reason: parsed.data.reason,
    details: parsed.data.details,
    createdAt: Date.now(),
  };
  auditReports.push(entry);
  if (auditReports.length > 200) auditReports.shift();
  res.status(201).json({ ok: true, id: entry.id });
});

app.get('/api/custom-words', (_req, res) => {
  res.json({ words: Array.from(customWordStore.values()) });
});

const ADMIN_EMAIL = 'projectict81@gmail.com';
let cachedFirebaseApiKey = '';
try {
  const cfgRaw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
  const parsedCfg = JSON.parse(cfgRaw) as { apiKey?: string };
  cachedFirebaseApiKey = parsedCfg.apiKey || '';
} catch {
  cachedFirebaseApiKey = '';
}

async function verifyAdminBearer(req: express.Request): Promise<{ ok: boolean; email?: string }> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ') || !cachedFirebaseApiKey) return { ok: false };
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return { ok: false };
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cachedFirebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { ok: false };
    const data = (await resp.json()) as { users?: Array<{ email?: string; emailVerified?: boolean }> };
    const user = data.users?.[0];
    if (user?.email === ADMIN_EMAIL && user?.emailVerified === true) {
      return { ok: true, email: user.email };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

app.post('/api/custom-words', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`cw:${ip}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
    return;
  }
  const authCheck = await verifyAdminBearer(req);
  if (!authCheck.ok) {
    res.status(403).json({ error: 'Verified admin authentication required to approve vocabulary words.' });
    return;
  }
  const schema = z.object({
    word: z.string().min(2).max(24),
    language: LANG_ENUM,
    definition: z.string().min(2).max(320),
    partOfSpeech: z.string().max(40).optional(),
    example: z.string().max(240).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid vocabulary entry.' });
    return;
  }
  const norm = normalizeWord(parsed.data.word, parsed.data.language);
  if (!norm) {
    res.status(400).json({ error: 'Word contains no valid letters for the selected language.' });
    return;
  }
  const entry: WordEntry = {
    word: norm,
    language: parsed.data.language,
    definition: parsed.data.definition.trim(),
    partOfSpeech: parsed.data.partOfSpeech?.trim() || 'word',
    pronunciation: '',
    example: parsed.data.example?.trim() || '',
    related: [],
    isCustom: true,
  };
  customWordStore.set(`${parsed.data.language}:${norm}`, entry);
  res.status(201).json({ ok: true, entry });
});

// ---------- WebSocket Server ----------

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

wss.on('connection', (ws) => {
  const defaultMeta = {
    playerId: `guest_${crypto.randomBytes(6).toString('hex')}`,
    name: 'Player',
    avatarId: 'emerald-fox',
    rating: 1200,
    blockedIds: [] as string[],
    roomCode: null as string | null,
  };
  socketMeta.set(ws, defaultMeta);

  sendJson(ws, { type: 'ws:connected', playerId: defaultMeta.playerId, serverTime: Date.now() });

  ws.on('message', (raw) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      sendJson(ws, { type: 'error', message: 'Malformed message.' });
      return;
    }

    const meta = socketMeta.get(ws);
    if (!meta) return;
    const type = String(msg.type || '');

    if (type === 'room:heartbeat') {
      sendJson(ws, { type: 'room:pong', serverTime: Date.now() });
      if (meta.roomCode) {
        const room = rooms.get(meta.roomCode);
        const p = room?.players.find((pl) => pl.id === meta.playerId);
        if (p) {
          p.lastSeen = Date.now();
          p.connected = true;
        }
      }
      return;
    }

    if (type === 'auth:identify') {
      const schema = z.object({
        playerId: z.string().min(2).max(128).regex(/^[a-zA-Z0-9_-]+$/),
        name: z.string().min(1).max(24),
        avatarId: z.string().min(1).max(40).default('emerald-fox'),
        rating: z.number().min(100).max(4000).default(1200),
        blockedIds: z.array(z.string().max(128)).max(100).default([]),
      });
      const parsed = schema.safeParse(msg);
      if (!parsed.success) return;
      const prevPlayerId = meta.playerId;
      meta.playerId = parsed.data.playerId;
      meta.name = parsed.data.name.trim();
      meta.avatarId = parsed.data.avatarId;
      meta.rating = Math.round(parsed.data.rating);
      meta.blockedIds = parsed.data.blockedIds;
      // Keep waiting-room membership synced if auth upgrades guest -> signed-in UID
      if (meta.roomCode && prevPlayerId !== meta.playerId) {
        const room = rooms.get(meta.roomCode);
        if (room && room.status === 'waiting') {
          const p = room.players.find((pl) => pl.id === prevPlayerId);
          if (p && !room.players.some((pl) => pl.id === meta.playerId)) {
            p.id = meta.playerId;
            p.name = meta.name;
            p.avatarId = meta.avatarId;
            p.rating = meta.rating;
            const sockets = roomSockets.get(meta.roomCode);
            if (sockets) {
              sockets.delete(prevPlayerId);
              sockets.set(meta.playerId, ws);
            }
            broadcastRoom(meta.roomCode, { type: 'room:state', room });
          }
        }
      }
      sendJson(ws, { type: 'auth:identified', playerId: meta.playerId });
      return;
    }

    if (type === 'room:create') {
      const schema = z.object({
        customCode: z.string().min(4).max(8).regex(/^[A-Za-z0-9]+$/).optional(),
        language: LANG_ENUM.default('en'),
        wordLength: z.number().int().min(3).max(7).default(4),
        timerSeconds: z.number().int().min(15).max(180).nullable().default(45),
        isPrivate: z.boolean().default(true),
        startingWord: z.string().max(12).optional(),
      });
      const parsed = schema.safeParse(msg);
      if (!parsed.success) {
        sendJson(ws, { type: 'error', message: 'Invalid room options.' });
        return;
      }

      if (parsed.data.customCode) {
        const wanted = parsed.data.customCode.toUpperCase();
        if (rooms.has(wanted) && rooms.get(wanted)?.status !== 'finished') {
          sendJson(ws, { type: 'error', message: `Room code "${wanted}" is already in use. Choose another code.` });
          return;
        }
      }

      const room = createRoomInstance({
        customCode: parsed.data.customCode,
        language: parsed.data.language,
        wordLength: parsed.data.wordLength,
        timerSeconds: parsed.data.timerSeconds,
        isPrivate: parsed.data.isPrivate,
        mode: 'online',
        startingWord: parsed.data.startingWord,
      });

      const host: RoomPlayer = {
        id: meta.playerId,
        name: meta.name,
        avatarId: meta.avatarId,
        rating: meta.rating,
        ready: true,
        connected: true,
        lastSeen: Date.now(),
      };
      room.players.push(host);
      roomSockets.get(room.code)!.set(meta.playerId, ws);
      meta.roomCode = room.code;

      sendJson(ws, { type: 'room:state', room });
      return;
    }

    if (type === 'room:join') {
      const code = String(msg.roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'error', message: 'Room not found or has expired.' });
        return;
      }

      const existingPlayer = room.players.find((p) => p.id === meta.playerId);
      if (existingPlayer) {
        // Reconnect into active match
        clearDisconnectTimer(code, meta.playerId);
        existingPlayer.connected = true;
        existingPlayer.lastSeen = Date.now();
        existingPlayer.name = meta.name;
        roomSockets.get(code)?.set(meta.playerId, ws);
        meta.roomCode = code;
        broadcastRoom(code, { type: 'room:player_reconnected', playerId: meta.playerId, name: meta.name, room });
        return;
      }

      if (room.players.length >= 2) {
        sendJson(ws, { type: 'error', message: 'This room is already full.' });
        return;
      }
      if (room.status !== 'waiting') {
        sendJson(ws, { type: 'error', message: 'This match has already started.' });
        return;
      }

      const guest: RoomPlayer = {
        id: meta.playerId,
        name: meta.name,
        avatarId: meta.avatarId,
        rating: meta.rating,
        ready: false,
        connected: true,
        lastSeen: Date.now(),
      };
      room.players.push(guest);
      room.updatedAt = Date.now();
      roomSockets.get(code)?.set(meta.playerId, ws);
      meta.roomCode = code;

      broadcastRoom(code, { type: 'room:player_joined', player: guest, room });
      return;
    }

    if (type === 'room:reconnect') {
      const code = String(msg.roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'room:reconnect_failed', message: 'Match session expired.' });
        return;
      }
      const p = room.players.find((pl) => pl.id === meta.playerId);
      if (!p) {
        sendJson(ws, { type: 'room:reconnect_failed', message: 'You are not a participant in this room.' });
        return;
      }
      clearDisconnectTimer(code, meta.playerId);
      p.connected = true;
      p.lastSeen = Date.now();
      roomSockets.get(code)?.set(meta.playerId, ws);
      meta.roomCode = code;
      broadcastRoom(code, { type: 'room:player_reconnected', playerId: meta.playerId, name: p.name, room });
      return;
    }

    if (type === 'room:ready') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room) return;
      const p = room.players.find((pl) => pl.id === meta.playerId);
      if (!p) return;
      p.ready = Boolean(msg.ready);
      room.updatedAt = Date.now();
      broadcastRoom(code, { type: 'room:state', room });
      tryStartRoom(room);
      return;
    }

    if (type === 'matchmaking:join') {
      const schema = z.object({
        language: LANG_ENUM.default('en'),
        wordLength: z.number().int().min(3).max(7).default(4),
      });
      const parsed = schema.safeParse(msg);
      if (!parsed.success) return;
      matchmakingQueue = matchmakingQueue.filter((e) => e.playerId !== meta.playerId);
      matchmakingQueue.push({
        playerId: meta.playerId,
        name: meta.name,
        avatarId: meta.avatarId,
        rating: meta.rating,
        language: parsed.data.language,
        wordLength: parsed.data.wordLength,
        blockedIds: meta.blockedIds,
        ws,
        joinedAt: Date.now(),
      });
      sendJson(ws, { type: 'matchmaking:searching', queueSize: matchmakingQueue.length });
      tryPairMatchmaking();
      return;
    }

    if (type === 'matchmaking:cancel') {
      matchmakingQueue = matchmakingQueue.filter((e) => e.playerId !== meta.playerId);
      sendJson(ws, { type: 'matchmaking:cancelled' });
      return;
    }

    if (type === 'game:submit_word') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status !== 'playing') {
        sendJson(ws, { type: 'game:move_rejected', message: 'Match is not accepting moves.' });
        return;
      }
      if (room.currentTurnPlayerId !== meta.playerId) {
        sendJson(ws, { type: 'game:move_rejected', reasonCode: 'NOT_YOUR_TURN', message: 'It is not your turn.' });
        return;
      }

      const moveId = String(msg.moveId || '');
      const seenMoves = processedMoveIds.get(code);
      if (moveId && seenMoves?.has(moveId)) {
        // Idempotent duplicate guard
        return;
      }

      const rateKey = `${code}:${meta.playerId}`;
      const lastTs = lastMoveTimestamps.get(rateKey) || 0;
      if (Date.now() - lastTs < MIN_MOVE_INTERVAL_MS) {
        sendJson(ws, { type: 'game:move_rejected', reasonCode: 'RATE_LIMITED', message: 'Please pause briefly between submissions.' });
        return;
      }
      lastMoveTimestamps.set(rateKey, Date.now());

      const candidate = String(msg.word || '').slice(0, 24);
      const custom = getCustomWordsForLang(room.language);
      const result = validateMove({
        currentWord: room.currentWord,
        candidate,
        usedWords: room.usedWords,
        language: room.language,
        customWords: custom.list,
      });

      if (!result.ok) {
        sendJson(ws, { type: 'game:move_rejected', reasonCode: result.reasonCode, message: result.message });
        return;
      }

      if (moveId && seenMoves) seenMoves.add(moveId);

      const move: MoveRecord = {
        id: moveId || crypto.randomUUID(),
        word: result.normalizedWord,
        previousWord: room.currentWord,
        changedIndex: result.changedIndex,
        fromChar: result.fromChar,
        toChar: result.toChar,
        playerId: meta.playerId,
        playerName: meta.name,
        timestamp: Date.now(),
      };
      room.moves.push(move);
      room.usedWords.push(result.normalizedWord);
      room.currentWord = result.normalizedWord;
      const nextPlayer = room.players.find((p) => p.id !== meta.playerId) || room.players[0];
      room.currentTurnPlayerId = nextPlayer.id;
      room.turnDeadline = room.timerSeconds ? Date.now() + room.timerSeconds * 1000 : null;
      room.updatedAt = Date.now();

      broadcastRoom(code, {
        type: 'game:move_accepted',
        move,
        room,
      });
      return;
    }

    if (type === 'game:declare_stuck') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status !== 'playing') return;
      if (room.currentTurnPlayerId !== meta.playerId) {
        sendJson(ws, { type: 'game:move_rejected', message: 'You can only declare stuck on your turn.' });
        return;
      }

      const responder = room.players.find((p) => p.id !== meta.playerId);
      if (!responder) return;

      const timerSec = room.timerSeconds || 45;
      const expiresAt = Date.now() + timerSec * 1000;
      room.status = 'challenge';
      room.challenge = {
        active: true,
        declaredById: meta.playerId,
        declaredByName: meta.name,
        responderId: responder.id,
        responderName: responder.name,
        targetWord: room.currentWord,
        expiresAt,
        timerSeconds: timerSec,
        result: 'pending',
        proofWord: null,
      };
      room.updatedAt = Date.now();

      clearChallengeTimer(code);
      const timer = setTimeout(() => {
        const liveRoom = rooms.get(code);
        if (liveRoom && liveRoom.status === 'challenge' && liveRoom.challenge?.result === 'pending') {
          liveRoom.challenge.result = 'draw';
          liveRoom.challenge.active = false;
          finishRoom(liveRoom, {
            winnerId: null,
            winnerName: null,
            resultType: 'draw',
            endReason: `${responder.name} could not prove a valid word in time. Match ended in a draw.`,
          });
        }
      }, timerSec * 1000);
      challengeTimers.set(code, timer);

      broadcastRoom(code, { type: 'game:challenge_started', challenge: room.challenge, room });
      return;
    }

    if (type === 'game:submit_proof') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status !== 'challenge' || !room.challenge) return;
      if (room.challenge.responderId !== meta.playerId) {
        sendJson(ws, { type: 'game:move_rejected', message: 'Only the opposing player may respond to this challenge.' });
        return;
      }

      const candidate = String(msg.word || '').slice(0, 24);
      const custom = getCustomWordsForLang(room.language);
      const result = validateMove({
        currentWord: room.challenge.targetWord,
        candidate,
        usedWords: room.usedWords,
        language: room.language,
        customWords: custom.list,
      });

      if (!result.ok) {
        sendJson(ws, { type: 'game:move_rejected', reasonCode: result.reasonCode, message: result.message });
        return;
      }

      clearChallengeTimer(code);
      const proofMove: MoveRecord = {
        id: crypto.randomUUID(),
        word: result.normalizedWord,
        previousWord: room.challenge.targetWord,
        changedIndex: result.changedIndex,
        fromChar: result.fromChar,
        toChar: result.toChar,
        playerId: meta.playerId,
        playerName: meta.name,
        timestamp: Date.now(),
        isProof: true,
      };
      room.moves.push(proofMove);
      room.usedWords.push(result.normalizedWord);
      room.currentWord = result.normalizedWord;
      room.challenge.proofWord = result.normalizedWord;
      room.challenge.result = 'proven';
      room.challenge.active = false;

      finishRoom(room, {
        winnerId: meta.playerId,
        winnerName: meta.name,
        resultType: 'win',
        endReason: `${meta.name} proved a valid word (${result.normalizedWord}) after the stuck challenge.`,
      });
      return;
    }

    if (type === 'game:challenge_give_up') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status !== 'challenge' || !room.challenge) return;
      if (room.challenge.responderId !== meta.playerId) return;

      clearChallengeTimer(code);
      room.challenge.result = 'draw';
      room.challenge.active = false;
      finishRoom(room, {
        winnerId: null,
        winnerName: null,
        resultType: 'draw',
        endReason: `${meta.name} could not find a valid word. Match ended in a draw.`,
      });
      return;
    }

    if (type === 'room:resign') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status === 'finished') return;
      const other = room.players.find((p) => p.id !== meta.playerId);
      if (other) {
        finishRoom(room, {
          winnerId: other.id,
          winnerName: other.name,
          resultType: 'win',
          endReason: `${meta.name} resigned from the match.`,
        });
      } else {
        finishRoom(room, {
          winnerId: null,
          winnerName: null,
          resultType: 'cancelled',
          endReason: 'Room closed before match started.',
        });
      }
      return;
    }

    if (type === 'room:rematch') {
      const code = String(msg.roomCode || meta.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room || room.status !== 'finished') return;
      const newWord = pickStartingWord(room.language, room.wordLength);
      room.status = 'playing';
      room.startingWord = newWord;
      room.currentWord = newWord;
      room.usedWords = [newWord];
      room.moves = [];
      room.challenge = null;
      room.winnerId = null;
      room.winnerName = null;
      room.resultType = null;
      room.endReason = null;
      // Rotate starter
      room.players.reverse();
      room.currentTurnPlayerId = room.players[0]?.id || null;
      room.turnDeadline = room.timerSeconds ? Date.now() + room.timerSeconds * 1000 : null;
      room.updatedAt = Date.now();
      broadcastRoom(code, { type: 'room:started', room });
      return;
    }

    if (type === 'room:leave') {
      const code = meta.roomCode;
      if (!code) return;
      roomSockets.get(code)?.delete(meta.playerId);
      meta.roomCode = null;
      const room = rooms.get(code);
      if (room && room.status === 'waiting') {
        room.players = room.players.filter((p) => p.id !== meta.playerId);
        broadcastRoom(code, { type: 'room:state', room });
      }
      return;
    }
  });

  ws.on('close', () => {
    const meta = socketMeta.get(ws);
    if (!meta) return;
    matchmakingQueue = matchmakingQueue.filter((e) => e.ws !== ws);

    const code = meta.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    const sockets = roomSockets.get(code);
    if (sockets?.get(meta.playerId) === ws) {
      sockets.delete(meta.playerId);
    }
    if (!room) return;
    const player = room.players.find((p) => p.id === meta.playerId);
    if (!player) return;

    player.connected = false;
    player.lastSeen = Date.now();

    if (room.status === 'playing' || room.status === 'challenge') {
      broadcastRoom(code, {
        type: 'room:player_disconnected',
        playerId: meta.playerId,
        name: player.name,
        graceSeconds: Math.round(DISCONNECT_GRACE_MS / 1000),
        room,
      });

      clearDisconnectTimer(code, meta.playerId);
      const t = setTimeout(() => {
        const liveRoom = rooms.get(code);
        const livePlayer = liveRoom?.players.find((pl) => pl.id === meta.playerId);
        if (liveRoom && livePlayer && !livePlayer.connected && (liveRoom.status === 'playing' || liveRoom.status === 'challenge')) {
          const opponent = liveRoom.players.find((pl) => pl.id !== meta.playerId);
          finishRoom(liveRoom, {
            winnerId: opponent?.id || null,
            winnerName: opponent?.name || null,
            resultType: opponent ? 'win' : 'cancelled',
            endReason: `${player.name} disconnected and did not reconnect within ${Math.round(DISCONNECT_GRACE_MS / 1000)} seconds.`,
          });
        }
      }, DISCONNECT_GRACE_MS);
      disconnectTimers.set(`${code}:${meta.playerId}`, t);
    } else if (room.status === 'waiting') {
      broadcastRoom(code, { type: 'room:state', room });
    }
  });
});

// ---------- Frontend Middleware / Static Serving ----------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const fallbackDist = path.resolve(__dirname);
    const staticDir = fs.existsSync(path.join(distDir, 'index.html')) ? distDir : fallbackDist;
    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`WORD SWITCH server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
