import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase.ts';
import type { LanguageCode, MoveRecord, RoomPlayer, RoomState } from '../shared/types.ts';
import { calculateEloDelta, pickStartingWord, validateMove } from '../shared/wordEngine.ts';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_STALE_MS = 2 * 60 * 60 * 1000;

export function sanitizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export interface FirestoreRoomDoc extends RoomState {
  hostId: string;
  playerIds: string[];
  matchId: string;
  ratingDeltas?: Record<string, number>;
}

function computeDeltas(room: RoomState): Record<string, number> {
  if (room.players.length !== 2 || room.resultType === 'cancelled') return {};
  const [p1, p2] = room.players;
  const s1 = room.resultType === 'draw' ? 0.5 : room.winnerId === p1.id ? 1 : 0;
  const s2 = room.resultType === 'draw' ? 0.5 : room.winnerId === p2.id ? 1 : 0;
  return {
    [p1.id]: calculateEloDelta(p1.rating, p2.rating, s1),
    [p2.id]: calculateEloDelta(p2.rating, p1.rating, s2),
  };
}

function makeRoomPayload(opts: {
  code: string;
  host: { id: string; name: string; avatarId: string; rating: number };
  language: LanguageCode;
  wordLength: number;
  timerSeconds: number | null;
  isPrivate: boolean;
  mode: 'online' | 'quick';
  opponent?: { id: string; name: string; avatarId: string; rating: number };
}): FirestoreRoomDoc {
  const start = pickStartingWord(opts.language, opts.wordLength);
  const now = Date.now();
  const hostPlayer: RoomPlayer = {
    id: opts.host.id,
    name: opts.host.name.trim().slice(0, 24) || 'Player 1',
    avatarId: opts.host.avatarId,
    rating: Math.round(opts.host.rating),
    ready: true,
    connected: true,
    lastSeen: now,
  };
  const players: RoomPlayer[] = [hostPlayer];
  const playerIds = [hostPlayer.id];
  if (opts.opponent) {
    const oppPlayer: RoomPlayer = {
      id: opts.opponent.id,
      name: opts.opponent.name.trim().slice(0, 24) || 'Player 2',
      avatarId: opts.opponent.avatarId,
      rating: Math.round(opts.opponent.rating),
      ready: true,
      connected: true,
      lastSeen: now,
    };
    players.push(oppPlayer);
    playerIds.push(oppPlayer.id);
  }
  const autoStart = players.length === 2;
  return {
    code: opts.code,
    mode: opts.mode,
    status: autoStart ? 'playing' : 'waiting',
    language: opts.language,
    wordLength: Array.from(start).length,
    timerSeconds: opts.timerSeconds,
    isPrivate: opts.isPrivate,
    startingWord: start,
    currentWord: start,
    usedWords: [start],
    moves: [],
    players,
    playerIds,
    hostId: hostPlayer.id,
    matchId: `m_${now}_${Math.random().toString(36).slice(2, 7)}`,
    currentTurnPlayerId: autoStart ? hostPlayer.id : null,
    challenge: null,
    winnerId: null,
    winnerName: null,
    resultType: null,
    endReason: null,
    ratingDeltas: {},
    turnDeadline: autoStart && opts.timerSeconds ? now + opts.timerSeconds * 1000 : null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function createFirestoreRoom(opts: {
  customCode?: string;
  language: LanguageCode;
  wordLength: number;
  timerSeconds: number | null;
  isPrivate: boolean;
  host: { id: string; name: string; avatarId: string; rating: number };
}): Promise<FirestoreRoomDoc> {
  const cleaned = opts.customCode ? sanitizeRoomCode(opts.customCode) : '';
  if (opts.customCode && cleaned.length < 4) {
    throw new Error('Custom room code must be 4 to 8 letters or numbers.');
  }

  let code = cleaned || generateRoomCode();
  const maxAttempts = cleaned ? 1 : 5;

  for (let i = 0; i < maxAttempts; i++) {
    const ref = doc(db, 'rooms', code);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as FirestoreRoomDoc;
      const isStale =
        existing.status === 'finished' || Date.now() - (existing.updatedAt || 0) > ROOM_STALE_MS;
      if (!isStale) {
        if (cleaned) {
          throw new Error(`Room code "${code}" is already in use. Choose another code.`);
        }
        code = generateRoomCode();
        continue;
      }
      // Allow reusing a finished/stale room code only if we are the host
      if (existing.hostId !== opts.host.id && cleaned) {
        throw new Error(`Room code "${code}" is already taken. Try a different code.`);
      }
    }

    const payload = makeRoomPayload({
      code,
      host: opts.host,
      language: opts.language,
      wordLength: opts.wordLength,
      timerSeconds: opts.timerSeconds,
      isPrivate: opts.isPrivate,
      mode: 'online',
    });
    await setDoc(ref, payload);
    return payload;
  }

  throw new Error('Could not generate a unique room code. Please try again.');
}

export async function joinFirestoreRoom(opts: {
  roomCode: string;
  player: { id: string; name: string; avatarId: string; rating: number };
}): Promise<FirestoreRoomDoc> {
  const code = sanitizeRoomCode(opts.roomCode);
  if (code.length < 4) {
    throw new Error('Enter a valid room code (4 to 8 characters).');
  }
  const ref = doc(db, 'rooms', code);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error(`Room "${code}" was not found. Ask your friend to create it first.`);
    }
    const room = snap.data() as FirestoreRoomDoc;
    const now = Date.now();

    const existing = room.players.find((p) => p.id === opts.player.id);
    if (existing) {
      const updatedPlayers = room.players.map((p) =>
        p.id === opts.player.id
          ? { ...p, name: opts.player.name.slice(0, 24), connected: true, lastSeen: now }
          : p
      );
      const next: Partial<FirestoreRoomDoc> = { players: updatedPlayers, updatedAt: now };
      tx.update(ref, next);
      return { ...room, ...next };
    }

    if (room.players.length >= 2) {
      throw new Error(`Room "${code}" is already full.`);
    }
    if (room.status !== 'waiting') {
      throw new Error(`Match in room "${code}" has already started.`);
    }

    const guest: RoomPlayer = {
      id: opts.player.id,
      name: opts.player.name.trim().slice(0, 24) || 'Player 2',
      avatarId: opts.player.avatarId,
      rating: Math.round(opts.player.rating),
      ready: false,
      connected: true,
      lastSeen: now,
    };
    const nextPlayers = [...room.players, guest];
    const nextPlayerIds = Array.from(new Set([...(room.playerIds || []), guest.id]));
    tx.update(ref, {
      players: nextPlayers,
      playerIds: nextPlayerIds,
      updatedAt: now,
    });
    return { ...room, players: nextPlayers, playerIds: nextPlayerIds, updatedAt: now };
  });
}

export function subscribeFirestoreRoom(
  roomCode: string,
  onRoom: (room: FirestoreRoomDoc | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const code = sanitizeRoomCode(roomCode);
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom(snap.data() as FirestoreRoomDoc);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function toggleFirestoreReady(
  roomCode: string,
  playerId: string,
  ready: boolean
): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'waiting') return;
    const now = Date.now();
    const players = room.players.map((p) => (p.id === playerId ? { ...p, ready, lastSeen: now } : p));
    const shouldStart = players.length === 2 && players.every((p) => p.ready);
    tx.update(ref, {
      players,
      status: shouldStart ? 'playing' : 'waiting',
      currentTurnPlayerId: shouldStart ? players[0].id : null,
      turnDeadline: shouldStart && room.timerSeconds ? now + room.timerSeconds * 1000 : null,
      updatedAt: now,
    });
  });
}

export async function submitFirestoreMove(opts: {
  roomCode: string;
  player: { id: string; name: string };
  candidate: string;
  customWords: string[];
}): Promise<{ ok: boolean; message: string }> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(opts.roomCode));
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { ok: false, message: 'Room no longer exists.' };
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'playing') return { ok: false, message: 'Match is not accepting moves.' };
    if (room.currentTurnPlayerId !== opts.player.id) return { ok: false, message: 'It is not your turn.' };

    const res = validateMove({
      currentWord: room.currentWord,
      candidate: opts.candidate,
      usedWords: room.usedWords,
      language: room.language,
      customWords: opts.customWords,
    });
    if (!res.ok) return { ok: false, message: res.message };

    const now = Date.now();
    const move: MoveRecord = {
      id: `mv_${now}_${Math.random().toString(36).slice(2, 6)}`,
      word: res.normalizedWord,
      previousWord: room.currentWord,
      changedIndex: res.changedIndex,
      fromChar: res.fromChar,
      toChar: res.toChar,
      playerId: opts.player.id,
      playerName: opts.player.name,
      timestamp: now,
    };
    const nextPlayer = room.players.find((p) => p.id !== opts.player.id) || room.players[0];
    tx.update(ref, {
      moves: [...room.moves, move],
      usedWords: [...room.usedWords, res.normalizedWord],
      currentWord: res.normalizedWord,
      currentTurnPlayerId: nextPlayer.id,
      turnDeadline: room.timerSeconds ? now + room.timerSeconds * 1000 : null,
      updatedAt: now,
    });
    return { ok: true, message: 'Valid word accepted.' };
  });
}

export async function declareFirestoreStuck(
  roomCode: string,
  playerId: string,
  playerName: string
): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'playing' || room.currentTurnPlayerId !== playerId) return;
    const responder = room.players.find((p) => p.id !== playerId);
    if (!responder) return;
    const now = Date.now();
    const timerSec = room.timerSeconds || 45;
    tx.update(ref, {
      status: 'challenge',
      challenge: {
        active: true,
        declaredById: playerId,
        declaredByName: playerName,
        responderId: responder.id,
        responderName: responder.name,
        targetWord: room.currentWord,
        expiresAt: now + timerSec * 1000,
        timerSeconds: timerSec,
        result: 'pending',
        proofWord: null,
      },
      updatedAt: now,
    });
  });
}

export async function submitFirestoreProof(opts: {
  roomCode: string;
  player: { id: string; name: string };
  candidate: string;
  customWords: string[];
}): Promise<{ ok: boolean; message: string }> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(opts.roomCode));
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { ok: false, message: 'Room not found.' };
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'challenge' || !room.challenge) {
      return { ok: false, message: 'No active challenge.' };
    }
    if (room.challenge.responderId !== opts.player.id) {
      return { ok: false, message: 'Only the opposing player may respond.' };
    }
    const res = validateMove({
      currentWord: room.challenge.targetWord,
      candidate: opts.candidate,
      usedWords: room.usedWords,
      language: room.language,
      customWords: opts.customWords,
    });
    if (!res.ok) return { ok: false, message: res.message };

    const now = Date.now();
    const proofMove: MoveRecord = {
      id: `pf_${now}_${Math.random().toString(36).slice(2, 6)}`,
      word: res.normalizedWord,
      previousWord: room.challenge.targetWord,
      changedIndex: res.changedIndex,
      fromChar: res.fromChar,
      toChar: res.toChar,
      playerId: opts.player.id,
      playerName: opts.player.name,
      timestamp: now,
      isProof: true,
    };
    const finished: RoomState = {
      ...room,
      status: 'finished',
      winnerId: opts.player.id,
      winnerName: opts.player.name,
      resultType: 'win',
    };
    tx.update(ref, {
      moves: [...room.moves, proofMove],
      usedWords: [...room.usedWords, res.normalizedWord],
      currentWord: res.normalizedWord,
      challenge: { ...room.challenge, active: false, result: 'proven', proofWord: res.normalizedWord },
      status: 'finished',
      winnerId: opts.player.id,
      winnerName: opts.player.name,
      resultType: 'win',
      endReason: `${opts.player.name} proved a valid word (${res.normalizedWord}) after the stuck challenge.`,
      ratingDeltas: computeDeltas(finished),
      turnDeadline: null,
      updatedAt: now,
    });
    return { ok: true, message: `Proof accepted: ${res.normalizedWord}!` };
  });
}

export async function giveUpFirestoreChallenge(roomCode: string, playerName: string): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'challenge' || !room.challenge) return;
    const finished: RoomState = {
      ...room,
      status: 'finished',
      winnerId: null,
      winnerName: null,
      resultType: 'draw',
    };
    tx.update(ref, {
      status: 'finished',
      challenge: { ...room.challenge, active: false, result: 'draw' },
      winnerId: null,
      winnerName: null,
      resultType: 'draw',
      endReason: `${playerName} could not find a valid word. Match ended in a draw.`,
      ratingDeltas: computeDeltas(finished),
      turnDeadline: null,
      updatedAt: Date.now(),
    });
  });
}

export async function resignFirestoreRoom(
  roomCode: string,
  playerId: string,
  playerName: string
): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status === 'finished') return;
    const other = room.players.find((p) => p.id !== playerId);
    const finished: RoomState = {
      ...room,
      status: 'finished',
      winnerId: other?.id || null,
      winnerName: other?.name || null,
      resultType: other ? 'win' : 'cancelled',
    };
    tx.update(ref, {
      status: 'finished',
      winnerId: other?.id || null,
      winnerName: other?.name || null,
      resultType: other ? 'win' : 'cancelled',
      endReason: other ? `${playerName} resigned from the match.` : 'Room closed before match started.',
      ratingDeltas: computeDeltas(finished),
      turnDeadline: null,
      updatedAt: Date.now(),
    });
  });
}

export async function rematchFirestoreRoom(roomCode: string): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data() as FirestoreRoomDoc;
    if (room.status !== 'finished') return;
    const now = Date.now();
    const newWord = pickStartingWord(room.language, room.wordLength);
    const reversed = [...room.players].reverse();
    tx.update(ref, {
      status: 'playing',
      startingWord: newWord,
      currentWord: newWord,
      usedWords: [newWord],
      moves: [],
      challenge: null,
      winnerId: null,
      winnerName: null,
      resultType: null,
      endReason: null,
      ratingDeltas: {},
      matchId: `m_${now}_${Math.random().toString(36).slice(2, 7)}`,
      players: reversed,
      currentTurnPlayerId: reversed[0]?.id || null,
      turnDeadline: room.timerSeconds ? now + room.timerSeconds * 1000 : null,
      updatedAt: now,
    });
  });
}

export async function leaveFirestoreRoom(roomCode: string, playerId: string): Promise<void> {
  const ref = doc(db, 'rooms', sanitizeRoomCode(roomCode));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const room = snap.data() as FirestoreRoomDoc;
  if (room.status !== 'waiting') return;
  const remaining = room.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) {
    await deleteDoc(ref).catch(() => {});
  } else {
    await updateDoc(ref, {
      players: remaining,
      playerIds: remaining.map((p) => p.id),
      updatedAt: Date.now(),
    }).catch(() => {});
  }
}

export async function joinFirestoreMatchmaking(opts: {
  player: { id: string; name: string; avatarId: string; rating: number };
  language: LanguageCode;
  wordLength: number;
  blockedIds: string[];
  onQueueCount: (n: number) => void;
  onMatched: (room: FirestoreRoomDoc) => void;
  onError: (msg: string) => void;
}): Promise<() => void> {
  const myRef = doc(db, 'matchmakingQueue', opts.player.id);
  const now = Date.now();
  let matched = false;

  await setDoc(myRef, {
    uid: opts.player.id,
    name: opts.player.name.slice(0, 24),
    avatarId: opts.player.avatarId,
    rating: Math.round(opts.player.rating),
    language: opts.language,
    wordLength: opts.wordLength,
    blockedIds: opts.blockedIds.slice(0, 50),
    status: 'searching',
    matchedRoomCode: '',
    updatedAt: now,
  });

  // Listen for someone else pairing with us
  const unsub = onSnapshot(
    myRef,
    async (snap) => {
      if (matched || !snap.exists()) return;
      const data = snap.data();
      if (data.status === 'matched' && typeof data.matchedRoomCode === 'string' && data.matchedRoomCode) {
        matched = true;
        const roomSnap = await getDoc(doc(db, 'rooms', data.matchedRoomCode));
        await deleteDoc(myRef).catch(() => {});
        if (roomSnap.exists()) {
          opts.onMatched(roomSnap.data() as FirestoreRoomDoc);
        }
      }
    },
    (err) => {
      opts.onError(err instanceof Error ? err.message : 'Matchmaking failed.');
    }
  );

  // Actively look for a waiting opponent
  try {
    const q = query(
      collection(db, 'matchmakingQueue'),
      where('status', '==', 'searching'),
      limit(20)
    );
    const snap = await getDocs(q);
    opts.onQueueCount(snap.size);

    const candidate = snap.docs
      .map((d) => d.data())
      .find(
        (entry) =>
          entry.uid !== opts.player.id &&
          entry.language === opts.language &&
          entry.wordLength === opts.wordLength &&
          !opts.blockedIds.includes(entry.uid) &&
          !(Array.isArray(entry.blockedIds) && entry.blockedIds.includes(opts.player.id)) &&
          Date.now() - (entry.updatedAt || 0) < 5 * 60 * 1000
      );

    if (candidate && !matched) {
      matched = true;
      const code = generateRoomCode();
      const room = makeRoomPayload({
        code,
        host: opts.player,
        opponent: {
          id: candidate.uid,
          name: candidate.name,
          avatarId: candidate.avatarId,
          rating: candidate.rating || 1200,
        },
        language: opts.language,
        wordLength: opts.wordLength,
        timerSeconds: 45,
        isPrivate: false,
        mode: 'quick',
      });
      await setDoc(doc(db, 'rooms', code), room);
      await updateDoc(doc(db, 'matchmakingQueue', candidate.uid), {
        status: 'matched',
        matchedRoomCode: code,
        updatedAt: Date.now(),
      });
      await deleteDoc(myRef).catch(() => {});
      opts.onMatched(room);
    }
  } catch (err) {
    opts.onError(err instanceof Error ? err.message : 'Matchmaking unavailable.');
  }

  return () => {
    unsub();
    deleteDoc(myRef).catch(() => {});
  };
}

export async function cancelFirestoreMatchmaking(playerId: string): Promise<void> {
  await deleteDoc(doc(db, 'matchmakingQueue', playerId)).catch(() => {});
}
