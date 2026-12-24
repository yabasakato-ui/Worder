import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DailyEntry,
  FriendRequestRecord,
  LanguageCode,
  MatchSummary,
  NotificationRecord,
  PublicProfile,
  SavedWordItem,
  ThemeId,
  TournamentRecord,
  UserPreferences,
} from '../shared/types.ts';

const app = initializeApp(firebaseConfig);
export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : '';
  if (code) {
    console.warn('Firebase Auth error:', code, msg);
  }
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return 'Enable the Google sign-in provider in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by Chrome. Please allow popups for this site and try again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google sign-in. Please check your connection.';
  }
  if (code === 'auth/internal-error' || msg.includes('missing initial state')) {
    return 'Browser blocked sign-in state inside an iframe. Try opening the app in a full Chrome tab.';
  }
  return `Google sign-in failed${code ? ` (${code})` : ''}. Check Authentication settings in Firebase Console.`;
}

export const ADMIN_EMAIL = 'projectict81@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn(
        `Firestore database "${firebaseConfig.projectId}" is offline or not yet created. Local & WebSocket multiplayer remain available.`
      );
      return false;
    }
    // Permission denied on non-existent test doc still proves live connection
    return true;
  }
}

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function makeSafeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export async function signInWithGooglePopup(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await fbSignOut(auth);
}

export async function ensureUserDocuments(
  user: User,
  defaults: { profile: PublicProfile; prefs: UserPreferences }
): Promise<{ profile: PublicProfile; prefs: UserPreferences }> {
  const uid = user.uid;
  const pubRef = doc(db, 'publicProfiles', uid);
  const privRef = doc(db, 'users', uid);

  let profile = { ...defaults.profile, uid };
  let prefs = { ...defaults.prefs };

  try {
    const pubSnap = await getDoc(pubRef);
    if (pubSnap.exists()) {
      profile = { ...profile, ...(pubSnap.data() as PublicProfile), uid };
    } else {
      const safeName = (defaults.profile.username || user.displayName || 'Player').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Player';
      const payload = {
        uid,
        username: safeName.length >= 2 ? safeName : 'Player',
        avatarId: defaults.profile.avatarId || 'emerald-fox',
        country: (defaults.profile.country || '').slice(0, 60),
        preferredLanguage: defaults.profile.preferredLanguage || 'en',
        themeId: defaults.profile.themeId || 'classic-neon',
        rating: 1200,
        wins: 0,
        losses: 0,
        draws: 0,
        totalWords: 0,
        currentStreak: 0,
        highestStreak: 0,
        favoriteMode: 'practice',
        xp: Math.min(1000000, Math.max(0, defaults.profile.xp || 0)),
        level: Math.min(500, Math.max(1, defaults.profile.level || 1)),
        showCountry: true,
        showStats: true,
        updatedAt: serverTimestamp(),
      };
      await setDoc(pubRef, payload);
      profile = { ...profile, ...payload };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `publicProfiles/${uid}`);
  }

  try {
    const privSnap = await getDoc(privRef);
    if (privSnap.exists()) {
      prefs = { ...prefs, ...(privSnap.data() as Partial<UserPreferences>) };
    } else {
      await setDoc(privRef, {
        uid,
        email: (user.email || '').slice(0, 160),
        uiLanguage: prefs.uiLanguage,
        gameLanguage: prefs.gameLanguage,
        soundEnabled: prefs.soundEnabled,
        soundVolume: prefs.soundVolume,
        animationsEnabled: prefs.animationsEnabled,
        reducedMotion: prefs.reducedMotion,
        notificationsEnabled: prefs.notificationsEnabled,
        buttonStyle: prefs.buttonStyle,
        boardStyle: prefs.boardStyle,
        blockedIds: prefs.blockedIds.slice(0, 100),
        friendIds: prefs.friendIds.slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  return { profile, prefs };
}

export async function updatePublicProfileRemote(uid: string, patch: Partial<PublicProfile>): Promise<void> {
  const path = `publicProfiles/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.username !== undefined) clean.username = patch.username.trim().slice(0, 24);
    if (patch.avatarId !== undefined) clean.avatarId = patch.avatarId.slice(0, 40);
    if (patch.country !== undefined) clean.country = patch.country.slice(0, 60);
    if (patch.preferredLanguage !== undefined) clean.preferredLanguage = patch.preferredLanguage;
    if (patch.themeId !== undefined) clean.themeId = patch.themeId;
    if (patch.rating !== undefined) clean.rating = Math.max(100, Math.min(4000, Math.round(patch.rating)));
    if (patch.wins !== undefined) clean.wins = Math.max(0, Math.round(patch.wins));
    if (patch.losses !== undefined) clean.losses = Math.max(0, Math.round(patch.losses));
    if (patch.draws !== undefined) clean.draws = Math.max(0, Math.round(patch.draws));
    if (patch.totalWords !== undefined) clean.totalWords = Math.max(0, Math.round(patch.totalWords));
    if (patch.currentStreak !== undefined) clean.currentStreak = Math.max(0, Math.round(patch.currentStreak));
    if (patch.highestStreak !== undefined) clean.highestStreak = Math.max(0, Math.round(patch.highestStreak));
    if (patch.favoriteMode !== undefined) clean.favoriteMode = patch.favoriteMode.slice(0, 32);
    if (patch.xp !== undefined) clean.xp = Math.max(0, Math.round(patch.xp));
    if (patch.level !== undefined) clean.level = Math.max(1, Math.min(500, Math.round(patch.level)));
    if (patch.showCountry !== undefined) clean.showCountry = patch.showCountry;
    if (patch.showStats !== undefined) clean.showStats = patch.showStats;
    await updateDoc(doc(db, 'publicProfiles', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserPrefsRemote(uid: string, patch: Partial<UserPreferences>): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.uiLanguage !== undefined) clean.uiLanguage = patch.uiLanguage;
    if (patch.gameLanguage !== undefined) clean.gameLanguage = patch.gameLanguage;
    if (patch.soundEnabled !== undefined) clean.soundEnabled = patch.soundEnabled;
    if (patch.soundVolume !== undefined) clean.soundVolume = Math.max(0, Math.min(1, patch.soundVolume));
    if (patch.animationsEnabled !== undefined) clean.animationsEnabled = patch.animationsEnabled;
    if (patch.reducedMotion !== undefined) clean.reducedMotion = patch.reducedMotion;
    if (patch.notificationsEnabled !== undefined) clean.notificationsEnabled = patch.notificationsEnabled;
    if (patch.buttonStyle !== undefined) clean.buttonStyle = patch.buttonStyle;
    if (patch.boardStyle !== undefined) clean.boardStyle = patch.boardStyle;
    if (patch.blockedIds !== undefined) clean.blockedIds = patch.blockedIds.slice(0, 100);
    if (patch.friendIds !== undefined) clean.friendIds = patch.friendIds.slice(0, 100);
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveMatchRemote(uid: string, match: MatchSummary): Promise<void> {
  const id = makeSafeDocId(match.id);
  const path = `users/${uid}/matches/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'matches', id), {
      uid,
      mode: match.mode,
      language: match.language,
      startingWord: match.startingWord.slice(0, 20),
      opponentName: match.opponentName.slice(0, 40),
      result: match.result,
      endReason: match.endReason.slice(0, 80),
      wordCount: Math.max(0, Math.min(500, match.wordCount)),
      ratingDelta: Math.max(-100, Math.min(100, match.ratingDelta)),
      words: match.words.slice(0, 200).map((w) => w.slice(0, 24)),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function loadMatchesRemote(uid: string): Promise<MatchSummary[]> {
  const path = `users/${uid}/matches`;
  try {
    const q = query(collection(db, 'users', uid, 'matches'), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        mode: data.mode,
        language: data.language,
        startingWord: data.startingWord,
        opponentName: data.opponentName,
        result: data.result,
        endReason: data.endReason,
        wordCount: data.wordCount,
        ratingDelta: data.ratingDelta,
        words: Array.isArray(data.words) ? data.words : [],
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveVocabWordRemote(uid: string, item: SavedWordItem): Promise<void> {
  const id = makeSafeDocId(`${item.language}_${item.word}`);
  const path = `users/${uid}/vocabulary/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'vocabulary', id), {
      uid,
      word: item.word.slice(0, 24),
      language: item.language,
      definition: item.definition.slice(0, 320),
      partOfSpeech: item.partOfSpeech.slice(0, 40),
      pronunciation: item.pronunciation.slice(0, 80),
      example: item.example.slice(0, 260),
      mastered: item.mastered,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteVocabWordRemote(uid: string, id: string): Promise<void> {
  const safeId = makeSafeDocId(id);
  const path = `users/${uid}/vocabulary/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vocabulary', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadLeaderboardRemote(): Promise<PublicProfile[]> {
  const path = 'publicProfiles';
  try {
    const q = query(collection(db, path), where('showStats', '==', true), orderBy('rating', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicProfile);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      console.warn('Firestore publicProfiles read blocked. Publish firestore.rules in Firebase Console for word-switch-4us.');
      return [];
    }
    // Fallback without orderBy if composite index isn't built yet
    try {
      const q2 = query(collection(db, path), where('showStats', '==', true), limit(50));
      const snap2 = await getDocs(q2);
      return snap2.docs.map((d) => d.data() as PublicProfile).sort((a, b) => (b.rating || 1200) - (a.rating || 1200));
    } catch (innerErr) {
      const innerMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
      const innerCode = (innerErr as { code?: string })?.code || '';
      if (innerCode === 'permission-denied' || innerMsg.includes('Missing or insufficient permissions')) {
        console.warn('Firestore publicProfiles read blocked. Publish firestore.rules in Firebase Console for word-switch-4us.');
        return [];
      }
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function saveDailyEntryRemote(uid: string, entry: DailyEntry): Promise<void> {
  const safeDate = makeSafeDocId(entry.dateKey);
  const userPath = `users/${uid}/dailyEntries/${safeDate}`;
  const lbId = makeSafeDocId(`${entry.dateKey}_${uid}`);
  const lbPath = `dailyLeaderboard/${lbId}`;

  try {
    const ref = doc(db, 'users', uid, 'dailyEntries', safeDate);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const prev = snap.data().score || 0;
      if (entry.score >= prev) {
        await updateDoc(ref, {
          chainLength: entry.chainLength,
          score: entry.score,
          completed: entry.completed,
        });
      }
    } else {
      await setDoc(ref, {
        uid,
        username: entry.username.slice(0, 24),
        dateKey: entry.dateKey,
        startWord: entry.startWord.slice(0, 16),
        chainLength: entry.chainLength,
        score: entry.score,
        completed: entry.completed,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  if (entry.completed) {
    try {
      const lbRef = doc(db, 'dailyLeaderboard', lbId);
      const lbSnap = await getDoc(lbRef);
      if (lbSnap.exists()) {
        const prev = lbSnap.data().score || 0;
        if (entry.score >= prev) {
          await updateDoc(lbRef, {
            chainLength: entry.chainLength,
            score: entry.score,
            completed: true,
          });
        }
      } else {
        await setDoc(lbRef, {
          uid,
          username: entry.username.slice(0, 24),
          dateKey: entry.dateKey,
          startWord: entry.startWord.slice(0, 16),
          chainLength: entry.chainLength,
          score: entry.score,
          completed: true,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, lbPath);
    }
  }
}

export async function loadDailyLeaderboardRemote(dateKey: string): Promise<DailyEntry[]> {
  const path = 'dailyLeaderboard';
  try {
    const q = query(collection(db, path), where('completed', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: data.uid,
          username: data.username,
          dateKey: data.dateKey,
          startWord: data.startWord,
          chainLength: data.chainLength,
          score: data.score,
          completed: Boolean(data.completed),
          createdAt: data.createdAt?.toMillis?.() || Date.now(),
        };
      })
      .filter((e) => e.dateKey === dateKey)
      .sort((a, b) => b.score - a.score);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      console.warn('Firestore dailyLeaderboard read blocked. Publish firestore.rules in Firebase Console for word-switch-4us.');
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadTournamentsRemote(): Promise<TournamentRecord[]> {
  const path = 'tournaments';
  try {
    const q = query(collection(db, path), where('isPrivate', '==', false), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TournamentRecord, 'id'>) }));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      console.warn('Firestore tournaments read blocked. Publish firestore.rules in Firebase Console for word-switch-4us.');
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createTournamentRemote(
  uid: string,
  profile: PublicProfile,
  data: {
    name: string;
    description: string;
    format: 'knockout' | 'round_robin' | 'group_knockout';
    language: LanguageCode;
    maxParticipants: number;
    isPrivate: boolean;
    startDate: string;
    endDate: string;
  }
): Promise<TournamentRecord> {
  const id = makeSafeDocId(`trn_${Date.now()}_${uid.slice(0, 6)}`);
  const path = `tournaments/${id}`;
  try {
    await setDoc(doc(db, 'tournaments', id), {
      name: data.name.slice(0, 64),
      description: data.description.slice(0, 280),
      format: data.format,
      language: data.language,
      maxParticipants: Math.max(2, Math.min(64, data.maxParticipants)),
      participantCount: 1,
      status: 'open',
      isPrivate: data.isPrivate,
      creatorId: uid,
      creatorName: profile.username.slice(0, 24),
      startDate: data.startDate.slice(0, 32),
      endDate: data.endDate.slice(0, 32),
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'tournaments', id, 'participants', uid), {
      uid,
      username: profile.username.slice(0, 24),
      rating: profile.rating,
      wins: 0,
      points: 0,
      joinedAt: serverTimestamp(),
    });
    return {
      id,
      ...data,
      participantCount: 1,
      status: 'open',
      creatorId: uid,
      creatorName: profile.username,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function joinTournamentRemote(tournamentId: string, uid: string, profile: PublicProfile): Promise<void> {
  const safeId = makeSafeDocId(tournamentId);
  const pRef = doc(db, 'tournaments', safeId, 'participants', uid);
  const path = `tournaments/${safeId}/participants/${uid}`;
  try {
    const existing = await getDoc(pRef);
    if (existing.exists()) return;
    await setDoc(pRef, {
      uid,
      username: profile.username.slice(0, 24),
      rating: profile.rating,
      wins: 0,
      points: 0,
      joinedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'tournaments', safeId), {
      participantCount: increment(1),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadFriendRequestsRemote(uid: string): Promise<FriendRequestRecord[]> {
  const path = 'friendRequests';
  try {
    const qIn = query(collection(db, path), where('toUid', '==', uid), limit(30));
    const qOut = query(collection(db, path), where('fromUid', '==', uid), limit(30));
    const [inSnap, outSnap] = await Promise.all([getDocs(qIn), getDocs(qOut)]);
    const map = new Map<string, FriendRequestRecord>();
    for (const d of [...inSnap.docs, ...outSnap.docs]) {
      const data = d.data();
      map.set(d.id, {
        id: d.id,
        fromUid: data.fromUid,
        toUid: data.toUid,
        fromUsername: data.fromUsername,
        toUsername: data.toUsername,
        status: data.status,
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
      });
    }
    return Array.from(map.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function sendFriendRequestRemote(from: PublicProfile, to: PublicProfile): Promise<void> {
  const id = makeSafeDocId(`fr_${from.uid.slice(0, 10)}_${to.uid.slice(0, 10)}`);
  const path = `friendRequests/${id}`;
  try {
    await setDoc(doc(db, 'friendRequests', id), {
      fromUid: from.uid,
      toUid: to.uid,
      fromUsername: from.username.slice(0, 24),
      toUsername: to.username.slice(0, 24),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function respondFriendRequestRemote(requestId: string, status: 'accepted' | 'rejected'): Promise<void> {
  const safeId = makeSafeDocId(requestId);
  const path = `friendRequests/${safeId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitReportRemote(
  uid: string,
  targetName: string,
  reason: 'inappropriate_name' | 'harassment' | 'cheating' | 'spam' | 'other',
  details: string
): Promise<void> {
  const id = makeSafeDocId(`rep_${Date.now()}_${uid.slice(0, 6)}`);
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterId: uid,
      targetName: targetName.slice(0, 40),
      reason,
      details: details.slice(0, 500),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addNotificationRemote(uid: string, notif: Omit<NotificationRecord, 'id' | 'createdAt'>): Promise<void> {
  const id = makeSafeDocId(`n_${Date.now()}_${Math.floor(Math.random() * 999)}`);
  const path = `users/${uid}/notifications/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notifications', id), {
      uid,
      type: notif.type,
      title: notif.title.slice(0, 80),
      body: notif.body.slice(0, 240),
      read: notif.read,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAccountRemote(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'publicProfiles', uid));
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}

export type { ThemeId };
