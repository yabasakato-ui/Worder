export type LanguageCode = 'en' | 'lg' | 'sw' | 'fr' | 'es' | 'de' | 'pt' | 'ar' | 'it' | 'nl';

export type ThemeId =
  | 'classic-neon'
  | 'cyber-purple'
  | 'ocean-blue'
  | 'sunset-orange'
  | 'rose-pink'
  | 'arctic-white'
  | 'midnight-black'
  | 'emerald-forest'
  | 'golden-royal'
  | 'cyber-rainbow';

export type GameMode = 'offline' | 'online' | 'quick' | 'practice' | 'daily' | 'tournament';
export type BotDifficulty = 'beginner' | 'easy' | 'intermediate' | 'advanced' | 'expert';
export type ButtonStyle = 'sharp' | 'rounded' | 'outline';
export type BoardStyle = 'classic' | 'minimal' | 'tiles';

export type ScreenId =
  | 'welcome'
  | 'dashboard'
  | 'modes'
  | 'offline-setup'
  | 'online-lobby'
  | 'matchmaking'
  | 'practice-setup'
  | 'play'
  | 'results'
  | 'daily'
  | 'tournaments'
  | 'leaderboards'
  | 'friends'
  | 'dictionary'
  | 'achievements'
  | 'themes'
  | 'profile'
  | 'settings'
  | 'help';

export interface LanguageMeta {
  code: LanguageCode;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  coverage: 'verified' | 'curated';
  coverageNote: string;
  licenseNote: string;
  wordCount: number;
  sampleLengths: number[];
}

export interface WordEntry {
  word: string;
  language: LanguageCode;
  definition: string;
  partOfSpeech: string;
  pronunciation: string;
  example: string;
  related: string[];
  isCustom?: boolean;
}

export interface ValidationResult {
  ok: boolean;
  reasonCode:
    | 'OK'
    | 'EMPTY'
    | 'WRONG_LENGTH'
    | 'NO_CHANGE'
    | 'MULTI_CHANGE'
    | 'ALREADY_USED'
    | 'INVALID_WORD'
    | 'NOT_YOUR_TURN'
    | 'RATE_LIMITED';
  message: string;
  normalizedWord: string;
  displayWord: string;
  changedIndex: number;
  fromChar: string;
  toChar: string;
}

export interface MoveRecord {
  id: string;
  word: string;
  previousWord: string;
  changedIndex: number;
  fromChar: string;
  toChar: string;
  playerId: string;
  playerName: string;
  timestamp: number;
  isProof?: boolean;
}

export interface ChallengeState {
  active: boolean;
  declaredById: string;
  declaredByName: string;
  responderId: string;
  responderName: string;
  targetWord: string;
  expiresAt: number | null;
  timerSeconds: number | null;
  result: 'pending' | 'proven' | 'draw' | null;
  proofWord: string | null;
}

export interface RoomPlayer {
  id: string;
  name: string;
  avatarId: string;
  rating: number;
  ready: boolean;
  connected: boolean;
  lastSeen: number;
}

export interface RoomState {
  code: string;
  mode: 'online' | 'quick';
  status: 'waiting' | 'playing' | 'challenge' | 'finished';
  language: LanguageCode;
  wordLength: number;
  timerSeconds: number | null;
  isPrivate: boolean;
  startingWord: string;
  currentWord: string;
  usedWords: string[];
  moves: MoveRecord[];
  players: RoomPlayer[];
  currentTurnPlayerId: string | null;
  challenge: ChallengeState | null;
  winnerId: string | null;
  winnerName: string | null;
  resultType: 'win' | 'draw' | 'cancelled' | null;
  endReason: string | null;
  turnDeadline: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface PublicProfile {
  uid: string;
  username: string;
  avatarId: string;
  country: string;
  preferredLanguage: LanguageCode;
  themeId: ThemeId;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  totalWords: number;
  currentStreak: number;
  highestStreak: number;
  favoriteMode: string;
  xp: number;
  level: number;
  showCountry: boolean;
  showStats: boolean;
  updatedAt?: unknown;
}

export interface UserPreferences {
  uiLanguage: LanguageCode;
  gameLanguage: LanguageCode;
  soundEnabled: boolean;
  soundVolume: number;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  notificationsEnabled: boolean;
  buttonStyle: ButtonStyle;
  boardStyle: BoardStyle;
  blockedIds: string[];
  friendIds: string[];
}

export interface SavedWordItem {
  id: string;
  word: string;
  language: LanguageCode;
  definition: string;
  partOfSpeech: string;
  pronunciation: string;
  example: string;
  mastered: boolean;
  createdAt: number;
}

export interface MatchSummary {
  id: string;
  mode: GameMode;
  language: LanguageCode;
  startingWord: string;
  opponentName: string;
  result: 'win' | 'loss' | 'draw';
  endReason: string;
  wordCount: number;
  ratingDelta: number;
  words: string[];
  createdAt: number;
}

export interface DailyChallengeState {
  dateKey: string;
  resetUtcLabel: string;
  language: LanguageCode;
  startWord: string;
  targetChain: number;
  maxAttempts: number;
  wordOfTheDay: WordEntry;
  quizOptions: string[];
}

export interface DailyEntry {
  uid: string;
  username: string;
  dateKey: string;
  startWord: string;
  chainLength: number;
  score: number;
  completed: boolean;
  createdAt: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  xpReward: number;
  category: 'play' | 'win' | 'vocab' | 'social' | 'daily' | 'language';
}

export interface AchievementState {
  achievementId: string;
  progress: number;
  unlocked: boolean;
  updatedAt: number;
}

export interface NotificationRecord {
  id: string;
  type: 'friend' | 'invite' | 'match' | 'tournament' | 'daily' | 'achievement' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
}

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  toUid: string;
  fromUsername: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: number;
}

export interface TournamentRecord {
  id: string;
  name: string;
  description: string;
  format: 'knockout' | 'round_robin' | 'group_knockout';
  language: LanguageCode;
  maxParticipants: number;
  participantCount: number;
  status: 'open' | 'active' | 'completed';
  isPrivate: boolean;
  creatorId: string;
  creatorName: string;
  startDate: string;
  endDate: string;
  winnerName?: string;
}

export interface ActiveGameSession {
  mode: GameMode;
  language: LanguageCode;
  wordLength: number;
  startingWord: string;
  currentWord: string;
  usedWords: string[];
  moves: MoveRecord[];
  players: [
    { id: string; name: string; avatarId: string; rating?: number },
    { id: string; name: string; avatarId: string; rating?: number }
  ];
  currentPlayerIndex: 0 | 1;
  timerSeconds: number | null;
  difficulty?: BotDifficulty;
  challenge: ChallengeState | null;
  status: 'playing' | 'challenge' | 'finished';
  winnerId: string | null;
  winnerName: string | null;
  resultType: 'win' | 'draw' | 'cancelled' | null;
  endReason: string | null;
  roomCode?: string;
  targetChain?: number;
  mistakes?: { attempted: string; reason: string; afterWord: string }[];
  hintsUsed?: number;
  dailyCompleted?: boolean;
  ratingDelta?: number;
}
