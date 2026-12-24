import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Flame,
  HelpCircle,
  Home,
  Palette,
  Play,
  Settings,
  Swords,
  Trophy,
  User as UserIcon,
  Users,
  Wifi,
} from 'lucide-react';
import type {
  AchievementState,
  ActiveGameSession,
  BotDifficulty,
  DailyEntry,
  FriendRequestRecord,
  LanguageCode,
  MatchSummary,
  NotificationRecord,
  PublicProfile,
  RoomState,
  SavedWordItem,
  ScreenId,
  ThemeId,
  TournamentRecord,
  UserPreferences,
  WordEntry,
} from './shared/types.ts';
import {
  getDailyChallenge,
  getLanguageMeta,
  getWordEntry,
  LANGUAGE_LIST,
  normalizeWord,
  pickBotMove,
  pickStartingWord,
  validateMove,
} from './shared/wordEngine.ts';
import { applyThemeToDom, GENERATED_ASSETS, getTheme } from './lib/themes.ts';
import { getUiStrings } from './lib/i18n.ts';
import { soundFx } from './lib/sound.ts';
import { ACHIEVEMENTS, evaluateAchievements, levelFromXp } from './lib/achievements.ts';
import { gameSocket } from './lib/wsClient.ts';
import {
  cancelFirestoreMatchmaking,
  createFirestoreRoom,
  declareFirestoreStuck,
  giveUpFirestoreChallenge,
  joinFirestoreMatchmaking,
  joinFirestoreRoom,
  leaveFirestoreRoom,
  rematchFirestoreRoom,
  resignFirestoreRoom,
  submitFirestoreMove,
  submitFirestoreProof,
  subscribeFirestoreRoom,
  toggleFirestoreReady,
  type FirestoreRoomDoc,
} from './lib/onlineRooms.ts';
import {
  ADMIN_EMAIL,
  auth,
  createTournamentRemote,
  deleteAccountRemote,
  deleteVocabWordRemote,
  ensureUserDocuments,
  formatAuthError,
  joinTournamentRemote,
  loadDailyLeaderboardRemote,
  loadFriendRequestsRemote,
  loadLeaderboardRemote,
  loadMatchesRemote,
  loadTournamentsRemote,
  respondFriendRequestRemote,
  saveDailyEntryRemote,
  saveMatchRemote,
  saveVocabWordRemote,
  sendFriendRequestRemote,
  signInWithGooglePopup,
  signOutAccount,
  submitReportRemote,
  testConnection,
  updatePublicProfileRemote,
  updateUserPrefsRemote,
} from './lib/firebase.ts';
import { Avatar, ErrorBoundary, getButtonRadiusClass, Modal, ToastItem, WordTiles } from './components/ui/Primitives.tsx';
import { GameplayView } from './components/GameplayView.tsx';
import { MatchmakingView, OfflineSetupView, OnlineLobbyView, PracticeSetupView } from './components/OnlineViews.tsx';
import { DailyChallengeView, FriendsView, LeaderboardsView, TournamentsView } from './components/CommunityViews.tsx';
import { AchievementsView, DictionaryView, ProfileSettingsView, ThemesView } from './components/LearningAndCustomization.tsx';

const STORAGE_KEY = 'word_switch_local_state_v1';

const DEFAULT_PREFS: UserPreferences = {
  uiLanguage: 'en',
  gameLanguage: 'en',
  soundEnabled: true,
  soundVolume: 0.6,
  animationsEnabled: true,
  reducedMotion: false,
  notificationsEnabled: true,
  buttonStyle: 'rounded',
  boardStyle: 'tiles',
  blockedIds: [],
  friendIds: [],
};

function makeGuestId(): string {
  const existing = localStorage.getItem('word_switch_guest_id');
  if (existing) return existing;
  const created = `guest_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem('word_switch_guest_id', created);
  return created;
}

function makeDefaultProfile(uid: string): PublicProfile {
  return {
    uid,
    username: 'Word Player',
    avatarId: 'emerald-fox',
    country: '',
    preferredLanguage: 'en',
    themeId: 'classic-neon',
    rating: 1200,
    wins: 0,
    losses: 0,
    draws: 0,
    totalWords: 0,
    currentStreak: 0,
    highestStreak: 0,
    favoriteMode: 'practice',
    xp: 0,
    level: 1,
    showCountry: true,
    showStats: true,
  };
}

interface LocalPersist {
  profile: PublicProfile;
  prefs: UserPreferences;
  savedWords: SavedWordItem[];
  matches: MatchSummary[];
  achievements: AchievementState[];
  dailyStreak: number;
  dailyBest: number;
  lastDailyDate: string;
  languagesPlayed: LanguageCode[];
  tournamentsJoined: number;
  notifications: NotificationRecord[];
}

function loadLocal(): LocalPersist | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalPersist;
  } catch {
    return null;
  }
}

function AppContent() {
  const savedLocal = useMemo(() => loadLocal(), []);
  const guestId = useMemo(() => makeGuestId(), []);

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [profile, setProfile] = useState<PublicProfile>(savedLocal?.profile || makeDefaultProfile(guestId));
  const [prefs, setPrefs] = useState<UserPreferences>(savedLocal?.prefs || DEFAULT_PREFS);
  const [savedWords, setSavedWords] = useState<SavedWordItem[]>(savedLocal?.savedWords || []);
  const [matches, setMatches] = useState<MatchSummary[]>(savedLocal?.matches || []);
  const [achievementStates, setAchievementStates] = useState<AchievementState[]>(savedLocal?.achievements || []);
  const [dailyStreak, setDailyStreak] = useState<number>(savedLocal?.dailyStreak || 0);
  const [dailyBest, setDailyBest] = useState<number>(savedLocal?.dailyBest || 0);
  const [lastDailyDate, setLastDailyDate] = useState<string>(savedLocal?.lastDailyDate || '');
  const [languagesPlayed, setLanguagesPlayed] = useState<LanguageCode[]>(savedLocal?.languagesPlayed || []);
  const [tournamentsJoined, setTournamentsJoined] = useState<number>(savedLocal?.tournamentsJoined || 0);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(savedLocal?.notifications || []);

  const [leaderboard, setLeaderboard] = useState<PublicProfile[]>([]);
  const [dailyLeaderboard, setDailyLeaderboard] = useState<DailyEntry[]>([]);
  const [tournaments, setTournaments] = useState<TournamentRecord[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestRecord[]>([]);
  const [customDefs, setCustomDefs] = useState<Record<string, Partial<WordEntry>>>({});

  const [session, setSession] = useState<ActiveGameSession | null>(null);
  const [activeRoom, setActiveRoom] = useState<RoomState | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [searchingMatch, setSearchingMatch] = useState(false);
  const [queueSize, setQueueSize] = useState(0);
  const [gameFeedback, setGameFeedback] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [toasts, setToasts] = useState<{ id: number; message: string; tone: 'info' | 'success' | 'error' }[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<'inappropriate_name' | 'harassment' | 'cheating' | 'spam' | 'other'>('cheating');
  const [reportDetails, setReportDetails] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const botTimerRef = useRef<number | null>(null);
  const roomUnsubRef = useRef<(() => void) | null>(null);
  const matchmakingUnsubRef = useRef<(() => void) | null>(null);
  const recordedMatchIdRef = useRef<string | null>(null);
  const prevRoomRef = useRef<FirestoreRoomDoc | null>(null);
  const pendingInviteCodeRef = useRef<string | null>(null);
  const activePlayerId = fbUser?.uid || profile.uid;
  const onlineConnStatus: 'connecting' | 'connected' | 'disconnected' = isOnline
    ? 'connected'
    : 'disconnected';
  const onlineStatusLabel = !isOnline
    ? 'Offline · Check your Wi-Fi'
    : wsStatus === 'connected'
      ? 'Online · Real-time ready'
      : 'Online · Real-time ready';
  const isAdmin = Boolean(fbUser?.emailVerified && fbUser?.email === ADMIN_EMAIL);
  const strings = getUiStrings(prefs.uiLanguage);
  const uiMeta = getLanguageMeta(prefs.uiLanguage);
  const btnRadius = getButtonRadiusClass(prefs.buttonStyle);
  const [dailyLength, setDailyLength] = useState<number>(4);
  const daily = useMemo(
    () => getDailyChallenge(new Date(), prefs.gameLanguage, dailyLength),
    [prefs.gameLanguage, dailyLength]
  );
  const completedDailyToday = lastDailyDate === daily.dateKey;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    const duration = tone === 'error' ? 9000 : 3600;
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const pushNotification = useCallback(
    (type: NotificationRecord['type'], title: string, body: string) => {
      if (!prefs.notificationsEnabled) return;
      const item: NotificationRecord = {
        id: `n_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        type,
        title,
        body,
        read: false,
        createdAt: Date.now(),
      };
      setNotifications((prev) => [item, ...prev].slice(0, 30));
    },
    [prefs.notificationsEnabled]
  );

  // Sync theme, sound, direction, reduced-motion
  useEffect(() => {
    applyThemeToDom(profile.themeId);
    const theme = getTheme(profile.themeId);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.vars.bg);
  }, [profile.themeId]);

  useEffect(() => {
    soundFx.enabled = prefs.soundEnabled;
    soundFx.volume = prefs.soundVolume;
    document.documentElement.dir = uiMeta.dir;
    document.documentElement.lang = prefs.uiLanguage;
    if (prefs.reducedMotion || !prefs.animationsEnabled) {
      document.documentElement.classList.add('reduced-motion');
    } else {
      document.documentElement.classList.remove('reduced-motion');
    }
  }, [prefs.soundEnabled, prefs.soundVolume, prefs.reducedMotion, prefs.animationsEnabled, uiMeta.dir, prefs.uiLanguage]);

  // Persist local state for offline-first continuity
  useEffect(() => {
    try {
      const payload: LocalPersist = {
        profile,
        prefs,
        savedWords,
        matches,
        achievements: achievementStates,
        dailyStreak,
        dailyBest,
        lastDailyDate,
        languagesPlayed,
        tournamentsJoined,
        notifications,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [profile, prefs, savedWords, matches, achievementStates, dailyStreak, dailyBest, lastDailyDate, languagesPlayed, tournamentsJoined, notifications]);

  // Firebase boot & auth observer
  useEffect(() => {
    testConnection().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const synced = await ensureUserDocuments(user, { profile, prefs });
          setProfile(synced.profile);
          setPrefs(synced.prefs);
          const [remoteMatches, remoteReqs] = await Promise.all([
            loadMatchesRemote(user.uid).catch(() => []),
            loadFriendRequestsRemote(user.uid).catch(() => []),
          ]);
          if (remoteMatches.length > 0) setMatches(remoteMatches);
          setFriendRequests(remoteReqs);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load public collections & custom words
  useEffect(() => {
    if (!authReady) return;
    loadLeaderboardRemote().then(setLeaderboard).catch(() => {});
    loadDailyLeaderboardRemote(daily.dateKey).then(setDailyLeaderboard).catch(() => {});
    loadTournamentsRemote().then(setTournaments).catch(() => {});
    fetch('/api/custom-words')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.words && Array.isArray(d.words)) {
          const map: Record<string, Partial<WordEntry>> = {};
          for (const w of d.words as WordEntry[]) {
            map[w.word] = w;
          }
          setCustomDefs(map);
        }
      })
      .catch(() => {});
  }, [authReady, daily.dateKey]);

  // Evaluate achievements when stats change
  useEffect(() => {
    const evaluated = evaluateAchievements({
      totalMatches: matches.length,
      wins: profile.wins,
      totalWords: profile.totalWords,
      highestStreak: profile.highestStreak,
      dailyCompleted: completedDailyToday ? 1 : lastDailyDate ? 1 : 0,
      languagesPlayed,
      socialMatches: matches.filter((m) => m.mode === 'offline' || m.mode === 'online' || m.mode === 'quick').length,
      tournamentsJoined,
      savedWordsCount: savedWords.length,
      level: profile.level,
    });

    setAchievementStates((prev) => {
      let changed = false;
      const next: AchievementState[] = evaluated.map((item) => {
        const old = prev.find((p) => p.achievementId === item.id);
        if (!old || old.progress !== item.progress || old.unlocked !== item.unlocked) {
          changed = true;
          if (item.unlocked && !old?.unlocked && prev.length > 0) {
            const def = ACHIEVEMENTS.find((a) => a.id === item.id);
            if (def) {
              soundFx.play('achievement');
              notify(`Achievement unlocked: ${def.title}`, 'success');
              pushNotification('achievement', 'Achievement Unlocked', `${def.title} (+${def.xpReward} XP)`);
            }
          }
          return { achievementId: item.id, progress: item.progress, unlocked: item.unlocked, updatedAt: Date.now() };
        }
        return old;
      });
      return changed ? next : prev;
    });
  }, [matches, profile.wins, profile.totalWords, profile.highestStreak, profile.level, completedDailyToday, lastDailyDate, languagesPlayed, tournamentsJoined, savedWords.length, notify, pushNotification]);

  // Room state -> ActiveGameSession bridge
  const roomToSession = useCallback((room: RoomState): ActiveGameSession => {
    const p0 = room.players[0] || { id: 'p0', name: 'Player 1', avatarId: 'emerald-fox', rating: 1200 };
    const p1 = room.players[1] || { id: 'p1', name: 'Player 2', avatarId: 'owl-scholar', rating: 1200 };
    const currentIdx: 0 | 1 = room.currentTurnPlayerId === p1.id ? 1 : 0;
    return {
      mode: room.mode,
      language: room.language,
      wordLength: room.wordLength,
      startingWord: room.startingWord,
      currentWord: room.currentWord,
      usedWords: room.usedWords,
      moves: room.moves,
      players: [p0, p1],
      currentPlayerIndex: currentIdx,
      timerSeconds: room.timerSeconds,
      challenge: room.challenge,
      status: room.status === 'waiting' ? 'playing' : room.status,
      winnerId: room.winnerId,
      winnerName: room.winnerName,
      resultType: room.resultType,
      endReason: room.endReason,
      roomCode: room.code,
    };
  }, []);

  const recordCompletedMatch = useCallback(
    async (opts: {
      mode: ActiveGameSession['mode'];
      language: LanguageCode;
      startingWord: string;
      opponentName: string;
      result: 'win' | 'loss' | 'draw';
      endReason: string;
      words: string[];
      ratingDelta?: number;
      myWordCount?: number;
    }) => {
      const delta = opts.ratingDelta ?? (opts.mode === 'practice' && opts.result === 'win' ? 12 : 0);
      const summary: MatchSummary = {
        id: `m_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        mode: opts.mode,
        language: opts.language,
        startingWord: opts.startingWord,
        opponentName: opts.opponentName,
        result: opts.result,
        endReason: opts.endReason,
        wordCount: opts.words.length,
        ratingDelta: delta,
        words: opts.words,
        createdAt: Date.now(),
      };
      setMatches((prev) => [summary, ...prev].slice(0, 50));
      setLanguagesPlayed((prev) => (prev.includes(opts.language) ? prev : [...prev, opts.language]));

      const xpGain = opts.result === 'win' ? 60 : opts.result === 'draw' ? 35 : 20;
      const nextWins = profile.wins + (opts.result === 'win' ? 1 : 0);
      const nextLosses = profile.losses + (opts.result === 'loss' ? 1 : 0);
      const nextDraws = profile.draws + (opts.result === 'draw' ? 1 : 0);
      const nextStreak = opts.result === 'win' ? profile.currentStreak + 1 : 0;
      const nextHighest = Math.max(profile.highestStreak, nextStreak);
      const nextXp = profile.xp + xpGain;
      const nextLevel = levelFromXp(nextXp);
      const nextRating = Math.max(100, Math.min(4000, profile.rating + delta));
      const nextTotalWords = profile.totalWords + (opts.myWordCount ?? Math.max(0, opts.words.length - 1));

      const patch: Partial<PublicProfile> = {
        wins: nextWins,
        losses: nextLosses,
        draws: nextDraws,
        currentStreak: nextStreak,
        highestStreak: nextHighest,
        xp: nextXp,
        level: nextLevel,
        rating: nextRating,
        totalWords: nextTotalWords,
        favoriteMode: opts.mode,
      };
      setProfile((prev) => ({ ...prev, ...patch }));

      if (fbUser) {
        saveMatchRemote(fbUser.uid, summary).catch(() => {});
        updatePublicProfileRemote(fbUser.uid, patch).catch(() => {});
      }
    },
    [profile, fbUser]
  );

  // Track real browser connectivity (Wi-Fi / cellular)
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Keep latest callbacks available for Firestore onSnapshot without re-subscribing
  const recordCompletedMatchRef = useRef(recordCompletedMatch);
  recordCompletedMatchRef.current = recordCompletedMatch;
  const activePlayerIdRef = useRef(activePlayerId);
  activePlayerIdRef.current = activePlayerId;
  const notifyRef = useRef(notify);
  notifyRef.current = notify;

  const detachFirestoreRoom = useCallback(() => {
    if (roomUnsubRef.current) {
      roomUnsubRef.current();
      roomUnsubRef.current = null;
    }
    prevRoomRef.current = null;
  }, []);

  const attachFirestoreRoom = useCallback(
    (code: string) => {
      detachFirestoreRoom();
      roomUnsubRef.current = subscribeFirestoreRoom(
        code,
        (room) => {
          if (!room) {
            setActiveRoom(null);
            prevRoomRef.current = null;
            return;
          }
          const prev = prevRoomRef.current;
          prevRoomRef.current = room;
          setActiveRoom(room);

          if (!prev) {
            if (room.status === 'playing' || room.status === 'challenge') {
              setSession(roomToSession(room));
              setGameFeedback({ tone: 'info', message: `Match started with word ${room.startingWord}.` });
              setScreen('play');
            } else if (room.status === 'finished') {
              setSession(roomToSession(room));
            }
            return;
          }

          if (room.players.length > prev.players.length) {
            soundFx.play('join');
            notifyRef.current('Opponent joined the room.', 'success');
          }

          if (prev.status === 'waiting' && room.status === 'playing') {
            setSession(roomToSession(room));
            setGameFeedback({ tone: 'info', message: `Match started with word ${room.startingWord}.` });
            setScreen('play');
            soundFx.play('match');
            return;
          }

          if (prev.status === 'finished' && room.status === 'playing') {
            recordedMatchIdRef.current = null;
            setSession(roomToSession(room));
            setGameFeedback({ tone: 'info', message: `Rematch started with word ${room.startingWord}.` });
            setScreen('play');
            soundFx.play('match');
            return;
          }

          if (room.status === 'playing') {
            setSession(roomToSession(room));
            if (room.moves.length > prev.moves.length) {
              const lastMove = room.moves[room.moves.length - 1];
              if (lastMove.playerId === activePlayerIdRef.current) {
                soundFx.play('valid');
                setGameFeedback({ tone: 'success', message: `Valid word accepted: ${lastMove.word}.` });
              } else {
                soundFx.play('turn');
                setGameFeedback({ tone: 'info', message: `${lastMove.playerName} played ${lastMove.word}.` });
              }
            }
          } else if (room.status === 'challenge') {
            setSession(roomToSession(room));
            if (prev.status !== 'challenge') {
              soundFx.play('challenge');
              setGameFeedback({
                tone: 'info',
                message: `${room.challenge?.declaredByName || 'Opponent'} declared I'M STUCK!`,
              });
            }
          } else if (room.status === 'finished') {
            setSession(roomToSession(room));
            if (recordedMatchIdRef.current !== room.matchId && room.resultType !== 'cancelled') {
              recordedMatchIdRef.current = room.matchId;
              if (room.resultType === 'draw') soundFx.play('draw');
              else soundFx.play('victory');

              const meId = activePlayerIdRef.current;
              const opp = room.players.find((p) => p.id !== meId);
              const result: 'win' | 'loss' | 'draw' =
                room.resultType === 'draw' ? 'draw' : room.winnerId === meId ? 'win' : 'loss';
              recordCompletedMatchRef.current({
                mode: room.mode,
                language: room.language,
                startingWord: room.startingWord,
                opponentName: opp?.name || 'Opponent',
                result,
                endReason: room.endReason || 'Match complete.',
                words: room.usedWords,
                ratingDelta: room.ratingDeltas?.[meId] || 0,
                myWordCount: room.moves.filter((m) => m.playerId === meId).length,
              });
            }
          }
        },
        (err) => {
          console.warn('Firestore room subscription error:', err);
          const msg = err instanceof Error ? err.message : 'Lost connection to room.';
          notifyRef.current(msg, 'error');
        }
      );
    },
    [detachFirestoreRoom, roomToSession]
  );

  // Clean up real-time listeners on unmount
  useEffect(() => {
    return () => {
      detachFirestoreRoom();
      if (matchmakingUnsubRef.current) {
        matchmakingUnsubRef.current();
        matchmakingUnsubRef.current = null;
      }
    };
  }, [detachFirestoreRoom]);

  // Passive WebSocket status listener (skipped automatically on static hosts like GitHub Pages)
  useEffect(() => {
    gameSocket.connect();
    const unsubStatus = gameSocket.subscribeStatus(setWsStatus);
    return () => {
      unsubStatus();
    };
  }, []);

  // Helper to join a Firestore room by code
  const joinOnlineRoomByCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;
      if (!fbUser) {
        pendingInviteCodeRef.current = code;
        notify(`Sign in with Google to join room ${code}.`, 'info');
        return;
      }
      try {
        const room = await joinFirestoreRoom({
          roomCode: code,
          player: {
            id: fbUser.uid,
            name: profile.username,
            avatarId: profile.avatarId,
            rating: profile.rating,
          },
        });
        setActiveRoom(room);
        attachFirestoreRoom(room.code);
        if (room.status === 'playing' || room.status === 'challenge') {
          setSession(roomToSession(room));
          setScreen('play');
        } else {
          notify(`Joined room ${room.code}!`, 'success');
        }
        soundFx.play('join');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not join room.', 'error');
        soundFx.play('invalid');
      }
    },
    [fbUser, profile.username, profile.avatarId, profile.rating, notify, attachFirestoreRoom, roomToSession]
  );

  // Check invite link ?room=CODE (and auto-join once signed in)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      pendingInviteCodeRef.current = code.toUpperCase();
      setScreen('online-lobby');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !pendingInviteCodeRef.current) return;
    if (!fbUser) return;
    const code = pendingInviteCodeRef.current;
    pendingInviteCodeRef.current = null;
    joinOnlineRoomByCode(code);
  }, [authReady, fbUser, joinOnlineRoomByCode]);

  // Practice Bot automatic turn
  useEffect(() => {
    if (!session || session.mode !== 'practice' || session.status !== 'playing') return;
    if (session.currentPlayerIndex !== 1) return;

    if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
    botTimerRef.current = window.setTimeout(() => {
      const customList = Object.keys(customDefs);
      const choice = pickBotMove(
        session.currentWord,
        session.usedWords,
        session.language,
        session.difficulty || 'intermediate',
        customList
      );
      if (!choice) {
        // Bot declares I'M STUCK
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: 'challenge',
                challenge: {
                  active: true,
                  declaredById: prev.players[1].id,
                  declaredByName: prev.players[1].name,
                  responderId: prev.players[0].id,
                  responderName: prev.players[0].name,
                  targetWord: prev.currentWord,
                  expiresAt: prev.timerSeconds ? Date.now() + prev.timerSeconds * 1000 : null,
                  timerSeconds: prev.timerSeconds,
                  result: 'pending',
                  proofWord: null,
                },
              }
            : null
        );
        soundFx.play('challenge');
        setGameFeedback({ tone: 'info', message: `${session.players[1].name} declared I'M STUCK! Prove a word to win.` });
        return;
      }

      const v = validateMove({
        currentWord: session.currentWord,
        candidate: choice,
        usedWords: session.usedWords,
        language: session.language,
        customWords: customList,
      });
      if (!v.ok) return;

      const move = {
        id: `bot_${Date.now()}`,
        word: v.normalizedWord,
        previousWord: session.currentWord,
        changedIndex: v.changedIndex,
        fromChar: v.fromChar,
        toChar: v.toChar,
        playerId: session.players[1].id,
        playerName: session.players[1].name,
        timestamp: Date.now(),
      };
      setSession((prev) =>
        prev
          ? {
              ...prev,
              currentWord: v.normalizedWord,
              usedWords: [...prev.usedWords, v.normalizedWord],
              moves: [...prev.moves, move],
              currentPlayerIndex: 0,
            }
          : null
      );
      soundFx.play('turn');
      setGameFeedback({ tone: 'info', message: `${session.players[1].name} played ${v.normalizedWord}.` });
    }, 750);

    return () => {
      if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
    };
  }, [session, customDefs]);

  // Game Launchers
  const startOfflineMatch = (cfg: {
    p1: string;
    p2: string;
    language: LanguageCode;
    wordLength: number;
    startingWord: string;
    timerSeconds: number | null;
  }) => {
    const start = normalizeWord(cfg.startingWord, cfg.language) || pickStartingWord(cfg.language, cfg.wordLength);
    setSession({
      mode: 'offline',
      language: cfg.language,
      wordLength: Array.from(start).length,
      startingWord: start,
      currentWord: start,
      usedWords: [start],
      moves: [],
      players: [
        { id: 'local_p1', name: cfg.p1, avatarId: profile.avatarId },
        { id: 'local_p2', name: cfg.p2, avatarId: 'owl-scholar' },
      ],
      currentPlayerIndex: 0,
      timerSeconds: cfg.timerSeconds,
      challenge: null,
      status: 'playing',
      winnerId: null,
      winnerName: null,
      resultType: null,
      endReason: null,
    });
    setGameFeedback({ tone: 'info', message: `Starting word: ${start}. Change exactly one letter!` });
    setScreen('play');
    soundFx.play('match');
  };

  const startPracticeMatch = (cfg: {
    language: LanguageCode;
    wordLength: number;
    difficulty: BotDifficulty;
    timerSeconds: number | null;
  }) => {
    const start = pickStartingWord(cfg.language, cfg.wordLength);
    const botLabel = `Bot (${cfg.difficulty.charAt(0).toUpperCase() + cfg.difficulty.slice(1)})`;
    setSession({
      mode: 'practice',
      language: cfg.language,
      wordLength: Array.from(start).length,
      startingWord: start,
      currentWord: start,
      usedWords: [start],
      moves: [],
      players: [
        { id: activePlayerId, name: profile.username, avatarId: profile.avatarId, rating: profile.rating },
        { id: 'ws_bot', name: botLabel, avatarId: 'falcon-ace' },
      ],
      currentPlayerIndex: 0,
      timerSeconds: cfg.timerSeconds,
      difficulty: cfg.difficulty,
      challenge: null,
      status: 'playing',
      winnerId: null,
      winnerName: null,
      resultType: null,
      endReason: null,
      mistakes: [],
      hintsUsed: 0,
    });
    setGameFeedback({ tone: 'info', message: `Practice started with ${start}.` });
    setScreen('play');
    soundFx.play('match');
  };

  const startDailyChallenge = () => {
    setSession({
      mode: 'daily',
      language: daily.language,
      wordLength: Array.from(daily.startWord).length,
      startingWord: daily.startWord,
      currentWord: daily.startWord,
      usedWords: [daily.startWord],
      moves: [],
      players: [
        { id: activePlayerId, name: profile.username, avatarId: profile.avatarId, rating: profile.rating },
        { id: 'daily_goal', name: `Target: ${daily.targetChain} switches`, avatarId: 'owl-scholar' },
      ],
      currentPlayerIndex: 0,
      timerSeconds: null,
      challenge: null,
      status: 'playing',
      winnerId: null,
      winnerName: null,
      resultType: null,
      endReason: null,
      targetChain: daily.targetChain,
      hintsUsed: 0,
    });
    setGameFeedback({ tone: 'info', message: `Daily word: ${daily.startWord}. Build ${daily.targetChain} valid switches!` });
    setScreen('play');
    soundFx.play('match');
  };

  // Core Gameplay Actions
  const handleSubmitWord = (candidate: string) => {
    if (!session || session.status !== 'playing') return;

    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      submitFirestoreMove({
        roomCode: session.roomCode,
        player: { id: activePlayerId, name: profile.username },
        candidate,
        customWords: Object.keys(customDefs),
      })
        .then((res) => {
          if (!res.ok) {
            soundFx.play('invalid');
            setGameFeedback({ tone: 'error', message: res.message });
          }
        })
        .catch((err) => {
          soundFx.play('invalid');
          setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Move failed.' });
        });
      return;
    }

    const res = validateMove({
      currentWord: session.currentWord,
      candidate,
      usedWords: session.usedWords,
      language: session.language,
      customWords: Object.keys(customDefs),
    });

    if (!res.ok) {
      soundFx.play('invalid');
      setGameFeedback({ tone: 'error', message: res.message });
      if (session.mode === 'practice') {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                mistakes: [...(prev.mistakes || []), { attempted: candidate.toUpperCase(), reason: res.message, afterWord: prev.currentWord }],
              }
            : null
        );
      }
      return;
    }

    soundFx.play('valid');
    const actor = session.players[session.currentPlayerIndex];
    const move = {
      id: `mv_${Date.now()}`,
      word: res.normalizedWord,
      previousWord: session.currentWord,
      changedIndex: res.changedIndex,
      fromChar: res.fromChar,
      toChar: res.toChar,
      playerId: actor.id,
      playerName: actor.name,
      timestamp: Date.now(),
    };

    const nextMoves = [...session.moves, move];
    const nextUsed = [...session.usedWords, res.normalizedWord];

    // Check Daily Challenge completion
    if (session.mode === 'daily' && session.targetChain && nextMoves.length >= session.targetChain) {
      const score = Math.max(100, nextMoves.length * 100 - (session.hintsUsed || 0) * 20);
      const isNewDay = lastDailyDate !== daily.dateKey;
      const nextStreak = isNewDay ? dailyStreak + 1 : dailyStreak;
      setDailyStreak(nextStreak);
      setDailyBest((prev) => Math.max(prev, score));
      setLastDailyDate(daily.dateKey);
      const entry: DailyEntry = {
        uid: activePlayerId,
        username: profile.username,
        dateKey: daily.dateKey,
        startWord: session.startingWord,
        chainLength: nextMoves.length,
        score,
        completed: true,
        createdAt: Date.now(),
      };
      setDailyLeaderboard((prev) => [entry, ...prev.filter((e) => e.uid !== entry.uid)].sort((a, b) => b.score - a.score));
      if (fbUser) saveDailyEntryRemote(fbUser.uid, entry).catch(() => {});

      setSession({
        ...session,
        currentWord: res.normalizedWord,
        usedWords: nextUsed,
        moves: nextMoves,
        status: 'finished',
        winnerId: activePlayerId,
        winnerName: profile.username,
        resultType: 'win',
        endReason: `Daily challenge completed with ${nextMoves.length} switches (${score} pts)!`,
        dailyCompleted: true,
      });
      soundFx.play('victory');
      recordCompletedMatch({
        mode: 'daily',
        language: session.language,
        startingWord: session.startingWord,
        opponentName: 'Daily Challenge',
        result: 'win',
        endReason: `Scored ${score} pts`,
        words: nextUsed,
        myWordCount: nextMoves.length,
      });
      return;
    }

    const nextPlayerIdx: 0 | 1 = session.mode === 'daily' ? 0 : session.currentPlayerIndex === 0 ? 1 : 0;
    setSession({
      ...session,
      currentWord: res.normalizedWord,
      usedWords: nextUsed,
      moves: nextMoves,
      currentPlayerIndex: nextPlayerIdx,
    });
    setGameFeedback({ tone: 'success', message: `${actor.name}: ${res.normalizedWord} accepted.` });
  };

  const handleDeclareStuck = () => {
    if (!session || session.status !== 'playing') return;
    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      declareFirestoreStuck(session.roomCode, activePlayerId, profile.username).catch((err) => {
        setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Action failed.' });
      });
      return;
    }
    const decl = session.players[session.currentPlayerIndex];
    const resp = session.players[session.currentPlayerIndex === 0 ? 1 : 0];
    soundFx.play('challenge');

    // In practice mode, if human declares stuck, bot immediately attempts proof
    if (session.mode === 'practice' && session.currentPlayerIndex === 0) {
      const botProof = pickBotMove(session.currentWord, session.usedWords, session.language, session.difficulty || 'intermediate', Object.keys(customDefs));
      if (botProof) {
        setSession({
          ...session,
          status: 'finished',
          winnerId: resp.id,
          winnerName: resp.name,
          resultType: 'win',
          endReason: `${resp.name} proved ${botProof} is a valid unused word after your stuck declaration.`,
        });
        recordCompletedMatch({
          mode: 'practice',
          language: session.language,
          startingWord: session.startingWord,
          opponentName: resp.name,
          result: 'loss',
          endReason: `Bot proved ${botProof}`,
          words: [...session.usedWords, botProof],
        });
      } else {
        setSession({
          ...session,
          status: 'finished',
          winnerId: null,
          winnerName: null,
          resultType: 'draw',
          endReason: 'Neither player could find another valid word. Match ended in a draw.',
        });
        soundFx.play('draw');
        recordCompletedMatch({
          mode: 'practice',
          language: session.language,
          startingWord: session.startingWord,
          opponentName: resp.name,
          result: 'draw',
          endReason: 'No valid word remained',
          words: session.usedWords,
        });
      }
      return;
    }

    setSession({
      ...session,
      status: 'challenge',
      challenge: {
        active: true,
        declaredById: decl.id,
        declaredByName: decl.name,
        responderId: resp.id,
        responderName: resp.name,
        targetWord: session.currentWord,
        expiresAt: session.timerSeconds ? Date.now() + session.timerSeconds * 1000 : null,
        timerSeconds: session.timerSeconds,
        result: 'pending',
        proofWord: null,
      },
    });
    setGameFeedback({ tone: 'info', message: `${decl.name} declared I'M STUCK. ${resp.name} must prove a valid word.` });
  };

  const handleSubmitProof = (candidate: string) => {
    if (!session || session.status !== 'challenge' || !session.challenge) return;
    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      submitFirestoreProof({
        roomCode: session.roomCode,
        player: { id: activePlayerId, name: profile.username },
        candidate,
        customWords: Object.keys(customDefs),
      })
        .then((res) => {
          if (!res.ok) {
            soundFx.play('invalid');
            setGameFeedback({ tone: 'error', message: res.message });
          }
        })
        .catch((err) => {
          soundFx.play('invalid');
          setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Proof failed.' });
        });
      return;
    }
    const res = validateMove({
      currentWord: session.challenge.targetWord,
      candidate,
      usedWords: session.usedWords,
      language: session.language,
      customWords: Object.keys(customDefs),
    });
    if (!res.ok) {
      soundFx.play('invalid');
      setGameFeedback({ tone: 'error', message: res.message });
      return;
    }
    const winnerId = session.challenge.responderId;
    const winnerName = session.challenge.responderName;
    const nextUsed = [...session.usedWords, res.normalizedWord];
    setSession({
      ...session,
      currentWord: res.normalizedWord,
      usedWords: nextUsed,
      status: 'finished',
      winnerId,
      winnerName,
      resultType: 'win',
      endReason: `${winnerName} proved a valid word (${res.normalizedWord}).`,
      challenge: { ...session.challenge, active: false, result: 'proven', proofWord: res.normalizedWord },
    });
    soundFx.play('victory');
    recordCompletedMatch({
      mode: session.mode,
      language: session.language,
      startingWord: session.startingWord,
      opponentName: session.challenge.declaredByName,
      result: winnerId === activePlayerId ? 'win' : 'loss',
      endReason: `Proved ${res.normalizedWord}`,
      words: nextUsed,
    });
  };

  const handleGiveUpChallenge = () => {
    if (!session || session.status !== 'challenge') return;
    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      giveUpFirestoreChallenge(session.roomCode, profile.username).catch((err) => {
        setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Action failed.' });
      });
      return;
    }
    soundFx.play('draw');
    setSession({
      ...session,
      status: 'finished',
      winnerId: null,
      winnerName: null,
      resultType: 'draw',
      endReason: 'Neither player demonstrated a valid word. Match ended in a draw.',
    });
    recordCompletedMatch({
      mode: session.mode,
      language: session.language,
      startingWord: session.startingWord,
      opponentName: session.players[1].name,
      result: 'draw',
      endReason: 'Stuck challenge draw',
      words: session.usedWords,
    });
  };

  const handleResign = () => {
    if (!session) return;
    if (session.status === 'finished') {
      detachFirestoreRoom();
      setSession(null);
      setActiveRoom(null);
      gameSocket.setActiveRoom(null);
      setScreen('dashboard');
      return;
    }
    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      resignFirestoreRoom(session.roomCode, activePlayerId, profile.username).catch((err) => {
        setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Could not resign.' });
      });
      return;
    }
    const other = session.players[session.currentPlayerIndex === 0 ? 1 : 0];
    setSession({
      ...session,
      status: 'finished',
      winnerId: other.id,
      winnerName: other.name,
      resultType: 'win',
      endReason: 'Match ended by resignation.',
    });
    recordCompletedMatch({
      mode: session.mode,
      language: session.language,
      startingWord: session.startingWord,
      opponentName: session.players[1].name,
      result: 'loss',
      endReason: 'Resigned',
      words: session.usedWords,
    });
  };

  const handleRematch = () => {
    if (!session) return;
    if (session.mode === 'online' || session.mode === 'quick') {
      if (!session.roomCode) return;
      recordedMatchIdRef.current = null;
      rematchFirestoreRoom(session.roomCode).catch((err) => {
        setGameFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Rematch failed.' });
      });
      return;
    }
    if (session.mode === 'offline') {
      startOfflineMatch({
        p1: session.players[0].name,
        p2: session.players[1].name,
        language: session.language,
        wordLength: session.wordLength,
        startingWord: pickStartingWord(session.language, session.wordLength),
        timerSeconds: session.timerSeconds,
      });
    } else if (session.mode === 'daily') {
      startDailyChallenge();
    } else {
      startPracticeMatch({
        language: session.language,
        wordLength: session.wordLength,
        difficulty: session.difficulty || 'intermediate',
        timerSeconds: session.timerSeconds,
      });
    }
  };

  // Profile / Account Handlers
  const handleUpdateProfile = (patch: Partial<PublicProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (fbUser) updatePublicProfileRemote(fbUser.uid, patch).catch(() => {});
    notify('Profile updated.', 'success');
  };

  const handleUpdatePrefs = (patch: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    if (fbUser) updateUserPrefsRemote(fbUser.uid, patch).catch(() => {});
  };

  const handleSaveWord = (entry: WordEntry) => {
    if (savedWords.some((s) => s.word === entry.word && s.language === entry.language)) {
      notify(`${entry.word} is already in your collection.`, 'info');
      return;
    }
    const item: SavedWordItem = {
      id: `${entry.language}_${entry.word}`,
      word: entry.word,
      language: entry.language,
      definition: entry.definition,
      partOfSpeech: entry.partOfSpeech,
      pronunciation: entry.pronunciation,
      example: entry.example,
      mastered: false,
      createdAt: Date.now(),
    };
    setSavedWords((prev) => [item, ...prev]);
    if (fbUser) saveVocabWordRemote(fbUser.uid, item).catch(() => {});
    notify(`Saved "${entry.word}" to your vocabulary.`, 'success');
  };

  const handleSignInGoogle = async () => {
    try {
      const user = await signInWithGooglePopup();
      const synced = await ensureUserDocuments(user, { profile, prefs });
      setProfile(synced.profile);
      setPrefs(synced.prefs);
      notify(`Signed in as ${synced.profile.username}.`, 'success');
    } catch (err) {
      notify(formatAuthError(err), 'error');
    }
  };

  const handleSignOut = async () => {
    detachFirestoreRoom();
    if (matchmakingUnsubRef.current) {
      matchmakingUnsubRef.current();
      matchmakingUnsubRef.current = null;
    }
    setSearchingMatch(false);
    setActiveRoom(null);
    await signOutAccount();
    setFbUser(null);
    notify('Signed out. Offline and guest play remain available.', 'info');
  };

  const handleDeleteAccount = async () => {
    if (fbUser) {
      await deleteAccountRemote(fbUser.uid).catch(() => {});
      await signOutAccount().catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    setProfile(makeDefaultProfile(guestId));
    setPrefs(DEFAULT_PREFS);
    setSavedWords([]);
    setMatches([]);
    setAchievementStates([]);
    setNotifications([]);
    notify('Account data cleared.', 'info');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || reportDetails.trim().length < 4) return;
    try {
      if (fbUser) {
        await submitReportRemote(fbUser.uid, reportTarget, reportReason, reportDetails.trim());
      } else {
        await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetName: reportTarget, reason: reportReason, details: reportDetails.trim() }),
        });
      }
      notify('Report submitted for moderation review.', 'success');
      setReportTarget(null);
      setReportDetails('');
    } catch {
      notify('Could not submit report right now.', 'error');
    }
  };

  const navClick = (target: ScreenId) => {
    soundFx.play('click');
    setScreen(target);
  };

  // Top bar items strictly adhere to 3-zone contract
  const topNavItems: { id: ScreenId; label: string }[] = [
    { id: 'modes', label: strings.navPlay },
    { id: 'daily', label: strings.navDaily },
    { id: 'leaderboards', label: strings.navRank },
    { id: 'dictionary', label: strings.navDict },
    { id: 'themes', label: strings.themes },
  ];

  return (
    <div className="min-h-screen ws-canvas flex flex-col pb-16 md:pb-0">
      {/* Rainbow accent bar for Cyber Rainbow theme */}
      {profile.themeId === 'cyber-rainbow' && <div className="h-1 ws-rainbow-bar w-full" />}

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--ws-border-subtle)] bg-[var(--ws-bg)]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navClick('dashboard')}
            className="text-lg font-display font-extrabold tracking-tight ws-accent-text whitespace-nowrap shrink-0 cursor-pointer"
          >
            WORD SWITCH
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium ws-muted">
            {topNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navClick(item.id)}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  screen === item.id ? 'text-[var(--ws-text)] underline underline-offset-8 decoration-[var(--ws-accent)]' : 'hover:text-[var(--ws-text)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navClick(fbUser ? 'profile' : 'modes')}
              className={`px-4 h-9 ${btnRadius} ws-accent-bg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
            >
              {fbUser ? profile.username.split(' ')[0] : 'Play Now'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'dashboard' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
            {/* Hero Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <div className="space-y-3">
                  <p className="text-xs ws-accent-text font-medium tracking-wide">
                    {strings.slogan}
                  </p>
                  <h1 className="text-4xl sm:text-5xl font-display font-extrabold leading-[1.08] tracking-tight" style={{ textWrap: 'balance' }}>
                    One letter separates every word.
                  </h1>
                  <p className="text-base ws-muted max-w-lg leading-relaxed">
                    Challenge friends online in real time, pass and play offline, master 10 languages, and prove your vocabulary when opponents get stuck.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navClick('online-lobby')}
                    className={`px-6 h-12 ${btnRadius} ws-accent-bg font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap`}
                  >
                    <Wifi className="w-4 h-4" />
                    <span>Play Online</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navClick('offline-setup')}
                    className={`px-5 h-12 ${btnRadius} ws-surface border font-semibold text-sm flex items-center gap-2 cursor-pointer hover:border-[var(--ws-accent)] whitespace-nowrap`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Offline 2-Player</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navClick('practice-setup')}
                    className={`px-5 h-12 ${btnRadius} ws-surface border font-medium text-sm ws-muted hover:text-[var(--ws-text)] cursor-pointer whitespace-nowrap`}
                  >
                    Practice Bot
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs ws-muted font-mono-num pt-1">
                  <span>Rating {profile.rating}</span>
                  <span aria-hidden="true">·</span>
                  <span>Level {profile.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{LANGUAGE_LIST.length} languages</span>
                  <span aria-hidden="true">·</span>
                  <span>{dailyStreak}d daily streak</span>
                </div>
              </div>

              <div className="lg:col-span-6 relative rounded-3xl overflow-hidden ws-surface border min-h-[260px] flex items-end">
                {!heroImgFailed && (
                  <img
                    src={GENERATED_ASSETS.heroBanner}
                    alt="Minimalist obsidian and emerald WORD SWITCH letter tiles"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="relative p-6 w-full space-y-2 text-white">
                  <div className="text-xs text-white/75 font-mono-num">
                    3–7 letters · Classic &amp; extended chains
                  </div>
                  <div className="font-mono-num text-sm sm:text-base font-semibold tracking-wider">
                    FOOD → GOOD → GOAD · SPADE → SPARE → SHADE
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Mode Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: 'daily' as ScreenId, title: 'Daily Challenge', sub: `${daily.startWord} · ${daily.resetUtcLabel}`, icon: Calendar },
                { id: 'matchmaking' as ScreenId, title: 'Quick Match', sub: 'Skill-based online pairing', icon: Swords },
                { id: 'tournaments' as ScreenId, title: 'Tournaments', sub: 'Knockout & round robin', icon: Trophy },
                { id: 'achievements' as ScreenId, title: 'Achievements', sub: `${achievementStates.filter((a) => a.unlocked).length}/${ACHIEVEMENTS.length} unlocked`, icon: Award },
              ].map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => navClick(card.id)}
                  className="ws-surface border rounded-2xl p-5 text-left space-y-2.5 hover:border-[var(--ws-accent)] transition-colors cursor-pointer"
                >
                  <card.icon className="w-5 h-5 ws-accent-text" />
                  <div className="font-display font-semibold text-base">{card.title}</div>
                  <div className="text-xs ws-muted">{card.sub}</div>
                </button>
              ))}
            </section>

            {/* Secondary Hub Access + Word of the Day */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 ws-surface border rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-display font-semibold">Word of the Day</h2>
                  <button type="button" onClick={() => navClick('dictionary')} className="text-xs ws-accent-text cursor-pointer">
                    Open Dictionary
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-6">
                  <WordTiles word={daily.wordOfTheDay.word} size="md" boardStyle={prefs.boardStyle} />
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <div className="text-xs ws-muted">
                      {daily.wordOfTheDay.partOfSpeech}
                      {daily.wordOfTheDay.pronunciation ? ` · ${daily.wordOfTheDay.pronunciation}` : ''}
                    </div>
                    <p className="text-sm">{daily.wordOfTheDay.definition}</p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 ws-surface border rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar avatarId={profile.avatarId} name={profile.username} size={42} />
                    <div>
                      <div className="text-sm font-semibold">{profile.username}</div>
                      <div className="text-xs ws-muted">{fbUser ? 'Cloud synced' : 'Guest mode'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifs(true)}
                    className="w-9 h-9 rounded-lg ws-surface-2 border flex items-center justify-center relative cursor-pointer"
                    aria-label="Open notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotifs > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full ws-accent-bg text-[10px] font-bold flex items-center justify-center">
                        {unreadNotifs}
                      </span>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button type="button" onClick={() => navClick('friends')} className="p-2.5 rounded-xl ws-surface-2 border flex flex-col items-center gap-1 cursor-pointer">
                    <Users className="w-4 h-4 ws-accent-text" /> <span>Friends</span>
                  </button>
                  <button type="button" onClick={() => navClick('settings')} className="p-2.5 rounded-xl ws-surface-2 border flex flex-col items-center gap-1 cursor-pointer">
                    <Settings className="w-4 h-4 ws-accent-text" /> <span>Settings</span>
                  </button>
                  <button type="button" onClick={() => navClick('help')} className="p-2.5 rounded-xl ws-surface-2 border flex flex-col items-center gap-1 cursor-pointer">
                    <HelpCircle className="w-4 h-4 ws-accent-text" /> <span>Help</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {screen === 'modes' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-display font-bold">Choose Game Mode</h2>
              <p className="text-sm ws-muted">Play offline on one device, compete online, train against AI, or enter tournaments.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { id: 'online-lobby' as ScreenId, title: 'Online Multiplayer', desc: 'Create or join rooms with shareable codes and real-time turns.', icon: Wifi },
                { id: 'matchmaking' as ScreenId, title: 'Quick Match', desc: 'Automatic skill-based opponent pairing with live queue.', icon: Swords },
                { id: 'offline-setup' as ScreenId, title: 'Offline 2-Player', desc: 'Pass-and-play on the same device without internet.', icon: Users },
                { id: 'practice-setup' as ScreenId, title: 'Practice vs Bot', desc: 'Five difficulty levels, hints, definitions, and mistake review.', icon: Play },
                { id: 'daily' as ScreenId, title: 'Daily Challenge', desc: 'New shared word every UTC day with streak tracking.', icon: Flame },
                { id: 'tournaments' as ScreenId, title: 'Tournaments', desc: 'Host or join knockout and round-robin competitions.', icon: Trophy },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navClick(m.id)}
                  className="ws-surface border rounded-2xl p-6 text-left space-y-3 hover:border-[var(--ws-accent)] transition-colors cursor-pointer"
                >
                  <m.icon className="w-6 h-6 ws-accent-text" />
                  <div className="font-display font-semibold text-lg">{m.title}</div>
                  <p className="text-sm ws-muted">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === 'offline-setup' && (
          <OfflineSetupView defaultLang={prefs.gameLanguage} buttonStyle={prefs.buttonStyle} onStart={startOfflineMatch} />
        )}

        {screen === 'practice-setup' && (
          <PracticeSetupView defaultLang={prefs.gameLanguage} buttonStyle={prefs.buttonStyle} onStart={startPracticeMatch} />
        )}

        {screen === 'online-lobby' && (
          <OnlineLobbyView
            defaultLang={prefs.gameLanguage}
            buttonStyle={prefs.buttonStyle}
            connectionStatus={onlineConnStatus}
            statusLabel={onlineStatusLabel}
            isSignedIn={Boolean(fbUser)}
            onSignInPrompt={handleSignInGoogle}
            activeRoom={activeRoom}
            localPlayerId={activePlayerId}
            onCreateRoom={async (opts) => {
              if (!fbUser) {
                notify('Sign in with Google to create a live room.', 'info');
                return;
              }
              try {
                const room = await createFirestoreRoom({
                  customCode: opts.customCode,
                  language: opts.language,
                  wordLength: opts.wordLength,
                  timerSeconds: opts.timerSeconds,
                  isPrivate: opts.isPrivate,
                  host: {
                    id: fbUser.uid,
                    name: profile.username,
                    avatarId: profile.avatarId,
                    rating: profile.rating,
                  },
                });
                recordedMatchIdRef.current = null;
                setActiveRoom(room);
                attachFirestoreRoom(room.code);
                notify(`Room ${room.code} created! Share the code with your friend.`, 'success');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Could not create room.', 'error');
                soundFx.play('invalid');
              }
            }}
            onJoinRoom={(code) => {
              joinOnlineRoomByCode(code);
            }}
            onToggleReady={(ready) => {
              if (!activeRoom || !fbUser) return;
              toggleFirestoreReady(activeRoom.code, fbUser.uid, ready).catch((err) => {
                notify(err instanceof Error ? err.message : 'Could not update ready state.', 'error');
              });
            }}
            onLeaveRoom={() => {
              const code = activeRoom?.code;
              detachFirestoreRoom();
              setActiveRoom(null);
              gameSocket.setActiveRoom(null);
              if (code && fbUser) {
                leaveFirestoreRoom(code, fbUser.uid).catch(() => {});
              }
            }}
            onOpenMatchmaking={() => navClick('matchmaking')}
            onNotify={notify}
          />
        )}

        {screen === 'matchmaking' && (
          <MatchmakingView
            defaultLang={prefs.gameLanguage}
            buttonStyle={prefs.buttonStyle}
            searching={searchingMatch}
            queueSize={queueSize}
            onStartSearch={async (language, wordLength) => {
              if (!fbUser) {
                notify('Sign in with Google to play Quick Match.', 'info');
                return;
              }
              if (matchmakingUnsubRef.current) {
                matchmakingUnsubRef.current();
                matchmakingUnsubRef.current = null;
              }
              setSearchingMatch(true);
              setQueueSize(1);
              try {
                const unsub = await joinFirestoreMatchmaking({
                  player: {
                    id: fbUser.uid,
                    name: profile.username,
                    avatarId: profile.avatarId,
                    rating: profile.rating,
                  },
                  language,
                  wordLength,
                  blockedIds: prefs.blockedIds,
                  onQueueCount: setQueueSize,
                  onMatched: (room) => {
                    matchmakingUnsubRef.current = null;
                    setSearchingMatch(false);
                    recordedMatchIdRef.current = null;
                    setActiveRoom(room);
                    attachFirestoreRoom(room.code);
                    setSession(roomToSession(room));
                    setScreen('play');
                    soundFx.play('match');
                    notify('Match found! Starting now.', 'success');
                  },
                  onError: (msg) => {
                    setSearchingMatch(false);
                    notify(msg, 'error');
                  },
                });
                matchmakingUnsubRef.current = unsub;
              } catch (err) {
                setSearchingMatch(false);
                notify(err instanceof Error ? err.message : 'Matchmaking failed.', 'error');
              }
            }}
            onCancel={() => {
              if (matchmakingUnsubRef.current) {
                matchmakingUnsubRef.current();
                matchmakingUnsubRef.current = null;
              }
              setSearchingMatch(false);
              if (fbUser) cancelFirestoreMatchmaking(fbUser.uid).catch(() => {});
            }}
          />
        )}

        {screen === 'play' && session && (
          <GameplayView
            session={session}
            uiLanguage={prefs.uiLanguage}
            localPlayerId={activePlayerId}
            soundEnabled={prefs.soundEnabled}
            onToggleSound={() => handleUpdatePrefs({ soundEnabled: !prefs.soundEnabled })}
            buttonStyle={prefs.buttonStyle}
            boardStyle={prefs.boardStyle}
            connectionStatus={onlineConnStatus}
            feedback={gameFeedback}
            onSubmitWord={handleSubmitWord}
            onDeclareStuck={handleDeclareStuck}
            onSubmitProof={handleSubmitProof}
            onGiveUpChallenge={handleGiveUpChallenge}
            onResign={handleResign}
            onUseHint={() => {
              setSession((prev) => (prev ? { ...prev, hintsUsed: (prev.hintsUsed || 0) + 1 } : null));
            }}
            onSaveWord={handleSaveWord}
            onExit={() => {
              detachFirestoreRoom();
              setSession(null);
              setActiveRoom(null);
              gameSocket.setActiveRoom(null);
              setScreen('dashboard');
            }}
            onRematch={handleRematch}
            customDefs={customDefs}
          />
        )}

        {screen === 'daily' && (
          <DailyChallengeView
            daily={daily}
            selectedLength={dailyLength}
            onChangeLength={setDailyLength}
            streak={dailyStreak}
            bestScore={dailyBest}
            completedToday={completedDailyToday}
            leaderboard={dailyLeaderboard}
            buttonStyle={prefs.buttonStyle}
            onStartDaily={startDailyChallenge}
            onShareResult={async () => {
              const text = `WORD SWITCH Daily (${daily.dateKey}) — Start: ${daily.startWord} (${daily.startWord.length}L) · Best: ${dailyBest} pts · Streak: ${dailyStreak} days`;
              try {
                await navigator.clipboard.writeText(text);
                notify('Daily summary copied to clipboard.', 'success');
              } catch {
                notify(text, 'info');
              }
            }}
          />
        )}

        {screen === 'leaderboards' && (
          <LeaderboardsView
            profiles={leaderboard}
            currentProfile={profile}
            friendIds={prefs.friendIds}
            dailyEntries={dailyLeaderboard}
            tournaments={tournaments}
            onSendFriendRequest={async (target) => {
              if (!fbUser) {
                notify('Sign in with Google to send friend requests.', 'info');
                return;
              }
              await sendFriendRequestRemote(profile, target);
              notify(`Friend request sent to ${target.username}.`, 'success');
            }}
            onOpenReport={(name) => setReportTarget(name)}
          />
        )}

        {screen === 'friends' && (
          <FriendsView
            currentProfile={profile}
            allProfiles={leaderboard}
            friendIds={prefs.friendIds}
            blockedIds={prefs.blockedIds}
            requests={friendRequests}
            isSignedIn={Boolean(fbUser)}
            onSignInPrompt={handleSignInGoogle}
            onSendRequest={async (target) => {
              if (!fbUser) return;
              await sendFriendRequestRemote(profile, target);
              notify(`Request sent to ${target.username}.`, 'success');
            }}
            onRespondRequest={async (id, status) => {
              await respondFriendRequestRemote(id, status);
              const req = friendRequests.find((r) => r.id === id);
              setFriendRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
              if (status === 'accepted' && req) {
                handleUpdatePrefs({ friendIds: Array.from(new Set([...prefs.friendIds, req.fromUid])) });
              }
              notify(status === 'accepted' ? 'Friend added!' : 'Request declined.', 'info');
            }}
            onRemoveFriend={(uid) => handleUpdatePrefs({ friendIds: prefs.friendIds.filter((id) => id !== uid) })}
            onToggleBlock={(uid) => {
              const exists = prefs.blockedIds.includes(uid);
              handleUpdatePrefs({
                blockedIds: exists ? prefs.blockedIds.filter((id) => id !== uid) : [...prefs.blockedIds, uid],
              });
              notify(exists ? 'User unblocked.' : 'User blocked from matchmaking.', 'info');
            }}
            onOpenReport={(name) => setReportTarget(name)}
          />
        )}

        {screen === 'tournaments' && (
          <TournamentsView
            tournaments={tournaments}
            buttonStyle={prefs.buttonStyle}
            isSignedIn={Boolean(fbUser)}
            onSignInPrompt={handleSignInGoogle}
            onCreate={async (data) => {
              if (!fbUser) return;
              const created = await createTournamentRemote(fbUser.uid, profile, data);
              setTournaments((prev) => [created, ...prev]);
              setTournamentsJoined((c) => c + 1);
              notify(`Tournament "${created.name}" created.`, 'success');
            }}
            onJoin={async (tournamentId) => {
              if (!fbUser) return;
              await joinTournamentRemote(tournamentId, fbUser.uid, profile);
              setTournaments((prev) =>
                prev.map((t) => (t.id === tournamentId ? { ...t, participantCount: t.participantCount + 1 } : t))
              );
              setTournamentsJoined((c) => c + 1);
              notify('Joined tournament bracket.', 'success');
            }}
          />
        )}

        {screen === 'dictionary' && (
          <DictionaryView
            defaultLang={prefs.gameLanguage}
            savedWords={savedWords}
            customDefs={customDefs}
            isAdmin={isAdmin}
            buttonStyle={prefs.buttonStyle}
            onSaveWord={handleSaveWord}
            onRemoveSaved={(id) => {
              setSavedWords((prev) => prev.filter((s) => s.id !== id));
              if (fbUser) deleteVocabWordRemote(fbUser.uid, id).catch(() => {});
            }}
            onToggleMastered={(id) => {
              setSavedWords((prev) => prev.map((s) => (s.id === id ? { ...s, mastered: !s.mastered } : s)));
            }}
            onAddCustomWord={async (entry) => {
              if (!fbUser) {
                notify('Admin sign-in required.', 'error');
                return;
              }
              const token = await fbUser.getIdToken();
              const res = await fetch('/api/custom-words', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(entry),
              });
              if (res.ok) {
                const json = await res.json();
                setCustomDefs((prev) => ({ ...prev, [json.entry.word]: json.entry }));
                notify(`Added ${json.entry.word} to ${entry.language.toUpperCase()} dictionary.`, 'success');
              } else {
                const err = await res.json().catch(() => ({ error: 'Request rejected.' }));
                notify(err.error || 'Could not add word.', 'error');
              }
            }}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsView profile={profile} states={achievementStates} />
        )}

        {screen === 'themes' && (
          <ThemesView
            activeTheme={profile.themeId}
            prefs={prefs}
            avatarId={profile.avatarId}
            onApplyTheme={(id: ThemeId) => handleUpdateProfile({ themeId: id })}
            onUpdatePrefs={handleUpdatePrefs}
            onChangeAvatar={(id) => handleUpdateProfile({ avatarId: id })}
          />
        )}

        {(screen === 'profile' || screen === 'settings' || screen === 'help') && (
          <ProfileSettingsView
            mode={screen}
            profile={profile}
            prefs={prefs}
            matches={matches}
            isSignedIn={Boolean(fbUser)}
            userEmail={fbUser?.email || null}
            onSignIn={handleSignInGoogle}
            onSignOut={handleSignOut}
            onUpdateProfile={handleUpdateProfile}
            onUpdatePrefs={handleUpdatePrefs}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="hidden md:block border-t border-[var(--ws-border-subtle)] py-6 mt-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs ws-muted">
          <span>WORD SWITCH · Change a letter. Create a word. Challenge your friends.</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => navClick('themes')} className="hover:text-[var(--ws-text)] cursor-pointer flex items-center gap-1">
              <Palette className="w-3.5 h-3.5" /> Themes
            </button>
            <button type="button" onClick={() => navClick('settings')} className="hover:text-[var(--ws-text)] cursor-pointer">
              Settings
            </button>
            <button type="button" onClick={() => navClick('help')} className="hover:text-[var(--ws-text)] cursor-pointer">
              Rules & Help
            </button>
          </div>
        </div>
      </footer>

      {/* Compact Mobile Bottom Nav (< 10% viewport height) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 ws-surface border-t grid grid-cols-5">
        {[
          { id: 'dashboard' as ScreenId, label: 'Home', icon: Home },
          { id: 'modes' as ScreenId, label: 'Play', icon: Play },
          { id: 'daily' as ScreenId, label: 'Daily', icon: Calendar },
          { id: 'dictionary' as ScreenId, label: 'Words', icon: BookOpen },
          { id: 'profile' as ScreenId, label: 'Profile', icon: UserIcon },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => navClick(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
              screen === item.id ? 'ws-accent-text' : 'ws-muted'
            }`}
          >
            <item.icon className="w-4 h-4" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Notifications Modal */}
      <Modal open={showNotifs} onClose={() => setShowNotifs(false)} title="Notifications">
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm ws-muted">You are all caught up.</p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
                className="text-xs ws-accent-text cursor-pointer"
              >
                Mark all as read
              </button>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id} className="ws-surface-2 rounded-xl p-3 text-sm space-y-0.5">
                    <div className="font-semibold text-xs">{n.title}</div>
                    <div className="text-xs ws-muted">{n.body}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Report Modal */}
      <Modal open={Boolean(reportTarget)} onClose={() => setReportTarget(null)} title={`Report ${reportTarget || ''}`}>
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="ws-muted text-xs">Reason</span>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
              className="w-full h-10 px-3 rounded-lg ws-surface-2 border"
            >
              <option value="cheating">Suspicious / cheating activity</option>
              <option value="inappropriate_name">Inappropriate username</option>
              <option value="harassment">Abusive behaviour</option>
              <option value="spam">Spam</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="ws-muted text-xs">Details</span>
            <textarea
              required
              minLength={4}
              maxLength={500}
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className="w-full p-3 rounded-lg ws-surface-2 border"
              placeholder="Describe what happened..."
            />
          </label>
          <button type="submit" className={`w-full h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}>
            Submit Report
          </button>
        </form>
      </Modal>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-16 md:bottom-5 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <ToastItem
              key={t.id}
              message={t.message}
              tone={t.tone}
              onDismiss={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
