import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Loader2,
  Play,
  Share2,
  Shuffle,
  Swords,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  BotDifficulty,
  ButtonStyle,
  LanguageCode,
  RoomState,
} from '../shared/types.ts';
import { LANGUAGE_LIST, pickStartingWord, WORD_LENGTH_TIERS } from '../shared/wordEngine.ts';
import { Avatar, getButtonRadiusClass } from './ui/Primitives.tsx';

function formatLengthLabel(len: number): string {
  const tier = WORD_LENGTH_TIERS.find((t) => t.length === len);
  return tier ? `${len} letters — ${tier.difficulty}` : `${len} letters`;
}

function defaultLengthForLang(lang: LanguageCode, preferred: number): number {
  const lengths = LANGUAGE_LIST.find((l) => l.code === lang)?.sampleLengths || [4];
  if (lengths.includes(preferred)) return preferred;
  return lengths.includes(4) ? 4 : lengths[0];
}

export function OfflineSetupView({
  defaultLang,
  buttonStyle,
  onStart,
}: {
  defaultLang: LanguageCode;
  buttonStyle: ButtonStyle;
  onStart: (cfg: { p1: string; p2: string; language: LanguageCode; wordLength: number; startingWord: string; timerSeconds: number | null }) => void;
}) {
  const [p1, setP1] = useState('Player 1');
  const [p2, setP2] = useState('Player 2');
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);
  const [wordLength, setWordLength] = useState(4);
  const [startingWord, setStartingWord] = useState(() => pickStartingWord(defaultLang, 4));
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const btnRadius = getButtonRadiusClass(buttonStyle);

  const handleLangChange = (next: LanguageCode) => {
    setLanguage(next);
    const len = defaultLengthForLang(next, wordLength);
    setWordLength(len);
    setStartingWord(pickStartingWord(next, len));
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold">Offline Two-Player Mode</h2>
        <p className="text-sm ws-muted">Play side-by-side on one device with no internet connection required.</p>
      </div>

      <div className="ws-surface border rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Player 1 name</span>
            <input
              type="text"
              value={p1}
              maxLength={24}
              onChange={(e) => setP1(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)] focus:border-[var(--ws-accent)] focus:outline-none"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Player 2 name</span>
            <input
              type="text"
              value={p2}
              maxLength={24}
              onChange={(e) => setP2(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)] focus:border-[var(--ws-accent)] focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Game language</span>
            <select
              value={language}
              onChange={(e) => handleLangChange(e.target.value as LanguageCode)}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.wordCount})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Word length</span>
            <select
              value={wordLength}
              onChange={(e) => {
                const len = Number(e.target.value);
                setWordLength(len);
                setStartingWord(pickStartingWord(language, len));
              }}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              {(LANGUAGE_LIST.find((l) => l.code === language)?.sampleLengths || [4]).map((len) => (
                <option key={len} value={len}>
                  {formatLengthLabel(len)}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Challenge timer</span>
            <select
              value={timerSeconds ?? 'off'}
              onChange={(e) => setTimerSeconds(e.target.value === 'off' ? null : Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              <option value="off">Untimed</option>
              <option value="30">30 seconds</option>
              <option value="45">45 seconds</option>
              <option value="60">60 seconds</option>
              <option value="90">90 seconds</option>
            </select>
          </label>
        </div>

        <label className="space-y-1.5 text-sm block">
          <span className="ws-muted text-xs">Starting word</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={startingWord}
              maxLength={10}
              onChange={(e) => setStartingWord(e.target.value.toUpperCase())}
              className="flex-1 h-11 px-3.5 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)] font-mono-num uppercase tracking-widest"
            />
            <button
              type="button"
              onClick={() => setStartingWord(pickStartingWord(language, wordLength))}
              className={`px-4 h-11 ${btnRadius} ws-surface-2 border flex items-center gap-1.5 text-xs font-medium cursor-pointer`}
            >
              <Shuffle className="w-4 h-4" />
              <span>Random</span>
            </button>
          </div>
        </label>

        <button
          type="button"
          onClick={() =>
            onStart({
              p1: p1.trim() || 'Player 1',
              p2: p2.trim() || 'Player 2',
              language,
              wordLength,
              startingWord: startingWord.trim() || pickStartingWord(language, wordLength),
              timerSeconds,
            })
          }
          className={`w-full h-12 ${btnRadius} ws-accent-bg font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer`}
        >
          <Play className="w-4 h-4" />
          <span>Start Local Match</span>
        </button>
      </div>
    </div>
  );
}

export function PracticeSetupView({
  defaultLang,
  buttonStyle,
  onStart,
}: {
  defaultLang: LanguageCode;
  buttonStyle: ButtonStyle;
  onStart: (cfg: { language: LanguageCode; wordLength: number; difficulty: BotDifficulty; timerSeconds: number | null }) => void;
}) {
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);
  const [wordLength, setWordLength] = useState(4);
  const [difficulty, setDifficulty] = useState<BotDifficulty>('intermediate');
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const btnRadius = getButtonRadiusClass(buttonStyle);

  const levels: { id: BotDifficulty; label: string; desc: string }[] = [
    { id: 'beginner', label: 'Beginner', desc: 'Friendly word choices and gentle pace.' },
    { id: 'easy', label: 'Easy', desc: 'Valid random moves from the active word list.' },
    { id: 'intermediate', label: 'Intermediate', desc: 'Balanced branching strategy.' },
    { id: 'advanced', label: 'Advanced', desc: 'Targets narrower word families.' },
    { id: 'expert', label: 'Expert', desc: 'Calculated traps that test deep vocabulary.' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold">Practice vs Computer</h2>
        <p className="text-sm ws-muted">Sharpen vocabulary, inspect definitions, use hints, and practice stuck challenges.</p>
      </div>

      <div className="ws-surface border rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Language</span>
            <select
              value={language}
              onChange={(e) => {
                const next = e.target.value as LanguageCode;
                setLanguage(next);
                setWordLength((prev) => defaultLengthForLang(next, prev));
              }}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Word length</span>
            <select
              value={wordLength}
              onChange={(e) => setWordLength(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              {(LANGUAGE_LIST.find((l) => l.code === language)?.sampleLengths || [4]).map((len) => (
                <option key={len} value={len}>{formatLengthLabel(len)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="ws-muted text-xs">Timer</span>
            <select
              value={timerSeconds ?? 'off'}
              onChange={(e) => setTimerSeconds(e.target.value === 'off' ? null : Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              <option value="off">Untimed</option>
              <option value="30">30 seconds</option>
              <option value="60">60 seconds</option>
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <div className="text-xs ws-muted">Difficulty level</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {levels.map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => setDifficulty(lv.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  difficulty === lv.id ? 'ws-surface-2 border-[var(--ws-accent)]' : 'ws-surface hover:bg-[var(--ws-surface-2)]'
                }`}
              >
                <div className="text-sm font-semibold">{lv.label}</div>
                <div className="text-xs ws-muted mt-0.5">{lv.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onStart({ language, wordLength, difficulty, timerSeconds })}
          className={`w-full h-12 ${btnRadius} ws-accent-bg font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer`}
        >
          <Swords className="w-4 h-4" />
          <span>Start Practice Match</span>
        </button>
      </div>
    </div>
  );
}

export function OnlineLobbyView({
  defaultLang,
  buttonStyle,
  connectionStatus,
  statusLabel,
  isSignedIn,
  onSignInPrompt,
  activeRoom,
  localPlayerId,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onLeaveRoom,
  onOpenMatchmaking,
  onNotify,
}: {
  defaultLang: LanguageCode;
  buttonStyle: ButtonStyle;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  statusLabel?: string;
  isSignedIn: boolean;
  onSignInPrompt: () => void;
  activeRoom: RoomState | null;
  localPlayerId: string;
  onCreateRoom: (opts: { customCode?: string; language: LanguageCode; wordLength: number; timerSeconds: number | null; isPrivate: boolean }) => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: (ready: boolean) => void;
  onLeaveRoom: () => void;
  onOpenMatchmaking: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [joinCode, setJoinCode] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);
  const [wordLength, setWordLength] = useState(defaultLang === 'ar' ? 3 : 4);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(45);
  const [isPrivate, setIsPrivate] = useState(true);
  const [copied, setCopied] = useState(false);
  const btnRadius = getButtonRadiusClass(buttonStyle);

  const shareBase = `${window.location.origin}${window.location.pathname}`;
  const shareUrl = activeRoom ? `${shareBase}?room=${activeRoom.code}` : '';
  const shareMessage = activeRoom
    ? `Join my WORD SWITCH match! Room code: ${activeRoom.code} — ${shareUrl}`
    : '';

  const copyInvite = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Copy unavailable on this browser.', 'error');
    }
  };

  if (activeRoom && activeRoom.status === 'waiting') {
    const me = activeRoom.players.find((p) => p.id === localPlayerId);
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="ws-surface border rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ws-border-subtle)] pb-4">
            <div>
              <div className="text-xs ws-muted">
                Room Code · {activeRoom.isPrivate ? 'Private' : 'Public'} · {LANGUAGE_LIST.find((l) => l.code === activeRoom.language)?.name || activeRoom.language} · {activeRoom.wordLength} letters · {activeRoom.timerSeconds ? `${activeRoom.timerSeconds}s timer` : 'Untimed'}
              </div>
              <div className="text-3xl font-mono-num font-bold tracking-widest ws-accent-text">{activeRoom.code}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyInvite(activeRoom.code)}
                className={`px-3.5 h-10 ${btnRadius} ws-surface-2 border text-xs font-medium flex items-center gap-1.5 cursor-pointer`}
              >
                {copied ? <Check className="w-3.5 h-3.5 ws-accent-text" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Code</span>
              </button>
              <button
                type="button"
                onClick={() => copyInvite(shareUrl)}
                className={`px-3.5 h-10 ${btnRadius} ws-surface-2 border text-xs font-medium flex items-center gap-1.5 cursor-pointer`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs ws-muted">Connected players ({activeRoom.players.length}/2)</div>
            {activeRoom.players.map((p) => (
              <div key={p.id} className="ws-surface-2 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar avatarId={p.avatarId} name={p.name} size={38} />
                  <div>
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-xs ws-muted font-mono-num">Rating {p.rating}</div>
                  </div>
                </div>
                <span className={`text-xs font-semibold ${p.ready ? 'ws-accent-text' : 'ws-muted'}`}>
                  {p.ready ? 'Ready' : 'Not ready'}
                </span>
              </div>
            ))}
            {activeRoom.players.length < 2 && (
              <div className="ws-surface-2 rounded-xl p-4 text-sm ws-muted flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 animate-spin ws-accent-text" />
                <span>Waiting for an opponent to join with code {activeRoom.code}...</span>
              </div>
            )}
          </div>

          {/* Invite Friends Channels */}
          <div className="space-y-2 pt-2 border-t border-[var(--ws-border-subtle)]">
            <div className="text-xs ws-muted">Invite friends directly</div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3.5 py-2 ${btnRadius} ws-surface-2 border text-xs font-medium hover:border-[var(--ws-accent)]`}
              >
                WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3.5 py-2 ${btnRadius} ws-surface-2 border text-xs font-medium hover:border-[var(--ws-accent)]`}
              >
                Telegram
              </a>
              <a
                href={`sms:?body=${encodeURIComponent(shareMessage)}`}
                className={`px-3.5 py-2 ${btnRadius} ws-surface-2 border text-xs font-medium hover:border-[var(--ws-accent)]`}
              >
                SMS
              </a>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleReady(!me?.ready)}
              className={`flex-1 h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}
            >
              {me?.ready ? 'Cancel Ready' : 'I am Ready'}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className={`px-5 h-11 ${btnRadius} ws-surface-2 border text-sm font-medium ws-muted hover:text-[var(--ws-text)] cursor-pointer`}
            >
              Leave
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Online Multiplayer</h2>
          <p className="text-sm ws-muted">Real-time synced matches across phones, GitHub Pages, and desktop with custom or random room codes.</p>
        </div>
        <div className="flex items-center gap-2 text-xs ws-muted">
          {connectionStatus === 'connected' ? (
            <>
              <Wifi className="w-4 h-4 ws-accent-text" />
              <span>{statusLabel || 'Online · Real-time ready'}</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-[var(--ws-warning)]" />
              <span>{statusLabel || (connectionStatus === 'connecting' ? 'Connecting...' : 'Offline')}</span>
            </>
          )}
        </div>
      </div>

      {!isSignedIn && (
        <div className="ws-surface border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm ws-muted">Sign in with Google to create or join live online rooms with friends.</p>
          <button
            type="button"
            onClick={onSignInPrompt}
            className={`px-4 h-9 ${btnRadius} ws-accent-bg text-xs font-semibold cursor-pointer whitespace-nowrap`}
          >
            Sign in with Google
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Match */}
        <div className="ws-surface border rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <Globe className="w-6 h-6 ws-accent-text" />
            <h3 className="text-lg font-display font-semibold">Quick Match</h3>
            <p className="text-sm ws-muted">Pair automatically with an available player of similar rating.</p>
          </div>
          <button
            type="button"
            onClick={onOpenMatchmaking}
            className={`w-full h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}
          >
            Find Opponent
          </button>
        </div>

        {/* Create Room */}
        <div className="ws-surface border rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <Users className="w-6 h-6 ws-accent-text" />
            <h3 className="text-lg font-display font-semibold">Create Room</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-sm">
            <select
              value={language}
              onChange={(e) => {
                const next = e.target.value as LanguageCode;
                setLanguage(next);
                setWordLength((prev) => defaultLengthForLang(next, prev));
              }}
              className="h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <select
              value={timerSeconds ?? 'off'}
              onChange={(e) => setTimerSeconds(e.target.value === 'off' ? null : Number(e.target.value))}
              className="h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              <option value="30">30s timer</option>
              <option value="45">45s timer</option>
              <option value="60">60s timer</option>
              <option value="off">Untimed</option>
            </select>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="ws-muted">Word length</span>
            <select
              value={wordLength}
              onChange={(e) => setWordLength(Number(e.target.value))}
              className="w-full h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)] text-sm"
            >
              {(LANGUAGE_LIST.find((l) => l.code === language)?.sampleLengths || [4]).map((len) => (
                <option key={len} value={len}>{formatLengthLabel(len)}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs">
            <span className="ws-muted">Room code for your friend (optional)</span>
            <input
              type="text"
              value={customCode}
              maxLength={8}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="E.g. FOOD (blank = random)"
              className="w-full h-10 px-3 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)] text-sm font-mono-num uppercase tracking-widest focus:border-[var(--ws-accent)] focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2 text-xs ws-muted cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="accent-[var(--ws-accent)]"
            />
            <span>Private room (invite link or code only)</span>
          </label>
          <button
            type="button"
            disabled={customCode.length > 0 && customCode.length < 4}
            onClick={() =>
              onCreateRoom({
                customCode: customCode.trim() || undefined,
                language,
                wordLength,
                timerSeconds,
                isPrivate,
              })
            }
            className={`w-full h-11 ${btnRadius} ws-surface-2 border border-[var(--ws-accent)] text-sm font-semibold ws-accent-text hover:opacity-90 cursor-pointer disabled:opacity-40`}
          >
            Create Room
          </button>
        </div>

        {/* Join Room */}
        <div className="ws-surface border rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-lg font-display font-semibold">Join With Code</h3>
            <p className="text-xs ws-muted">Enter the room code shared by your friend (4–8 characters).</p>
            <input
              type="text"
              value={joinCode}
              maxLength={8}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="E.g. FOOD"
              className="w-full h-11 px-3.5 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)] font-mono-num text-center text-lg tracking-widest uppercase focus:border-[var(--ws-accent)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={joinCode.length < 4}
            onClick={() => onJoinRoom(joinCode)}
            className={`w-full h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer disabled:opacity-40`}
          >
            Join Match
          </button>
        </div>
      </div>
    </div>
  );
}

export function MatchmakingView({
  defaultLang,
  buttonStyle,
  searching,
  queueSize,
  onStartSearch,
  onCancel,
}: {
  defaultLang: LanguageCode;
  buttonStyle: ButtonStyle;
  searching: boolean;
  queueSize: number;
  onStartSearch: (language: LanguageCode, wordLength: number) => void;
  onCancel: () => void;
}) {
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);
  const [wordLength, setWordLength] = useState(defaultLang === 'ar' ? 3 : 4);
  const btnRadius = getButtonRadiusClass(buttonStyle);

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="ws-surface border rounded-3xl p-8 text-center space-y-6">
        {searching ? (
          <>
            <Loader2 className="w-12 h-12 mx-auto ws-accent-text animate-spin" />
            <div className="space-y-1">
              <h2 className="text-xl font-display font-bold">Searching for opponent</h2>
              <p className="text-sm ws-muted">
                Matching by skill in {LANGUAGE_LIST.find((l) => l.code === language)?.name} · {wordLength} letters
              </p>
              <p className="text-xs ws-muted font-mono-num">{queueSize} in queue</p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className={`px-6 h-11 ${btnRadius} ws-surface-2 border text-sm font-medium cursor-pointer`}
            >
              Cancel Search
            </button>
          </>
        ) : (
          <>
            <Swords className="w-10 h-10 mx-auto ws-accent-text" />
            <div className="space-y-1">
              <h2 className="text-2xl font-display font-bold">Quick Match</h2>
              <p className="text-sm ws-muted">Automatic skill-based pairing. Blocked players are never matched together.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-left text-sm">
              <select
                value={language}
                onChange={(e) => {
                  const next = e.target.value as LanguageCode;
                  setLanguage(next);
                  setWordLength((prev) => defaultLengthForLang(next, prev));
                }}
                className="h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
              <select
                value={wordLength}
                onChange={(e) => setWordLength(Number(e.target.value))}
                className="h-11 px-3 rounded-xl ws-surface-2 border border-[var(--ws-border-subtle)]"
              >
                {(LANGUAGE_LIST.find((l) => l.code === language)?.sampleLengths || [4]).map((len) => (
                  <option key={len} value={len}>{formatLengthLabel(len)}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onStartSearch(language, wordLength)}
              className={`w-full h-12 ${btnRadius} ws-accent-bg font-semibold text-sm cursor-pointer`}
            >
              Search for Opponent
            </button>
          </>
        )}
      </div>
    </div>
  );
}
