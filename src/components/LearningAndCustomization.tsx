import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Check,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import type {
  AchievementState,
  BoardStyle,
  ButtonStyle,
  LanguageCode,
  MatchSummary,
  PublicProfile,
  SavedWordItem,
  ThemeId,
  UserPreferences,
  WordEntry,
} from '../shared/types.ts';
import { LANGUAGE_LIST, searchDictionary } from '../shared/wordEngine.ts';
import { ACHIEVEMENTS, xpForLevel } from '../lib/achievements.ts';
import { AVATAR_OPTIONS, THEMES } from '../lib/themes.ts';
import { Avatar, getButtonRadiusClass } from './ui/Primitives.tsx';

export function DictionaryView({
  defaultLang,
  savedWords,
  customDefs,
  isAdmin,
  buttonStyle,
  onSaveWord,
  onRemoveSaved,
  onToggleMastered,
  onAddCustomWord,
}: {
  defaultLang: LanguageCode;
  savedWords: SavedWordItem[];
  customDefs: Record<string, Partial<WordEntry>>;
  isAdmin: boolean;
  buttonStyle: ButtonStyle;
  onSaveWord: (entry: WordEntry) => void;
  onRemoveSaved: (id: string) => void;
  onToggleMastered: (id: string) => void;
  onAddCustomWord: (entry: { word: string; language: LanguageCode; definition: string; partOfSpeech: string; example: string }) => void;
}) {
  const [tab, setTab] = useState<'lookup' | 'collection' | 'review' | 'admin'>('lookup');
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);
  const [query, setQuery] = useState('');
  const [reviewIdx, setReviewIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [newWord, setNewWord] = useState('');
  const [newDef, setNewDef] = useState('');
  const [newPos, setNewPos] = useState('noun');
  const [newEx, setNewEx] = useState('');

  const btnRadius = getButtonRadiusClass(buttonStyle);
  const langMeta = LANGUAGE_LIST.find((l) => l.code === language) || LANGUAGE_LIST[0];

  const results = useMemo(() => {
    const langCustom: Record<string, Partial<WordEntry>> = {};
    for (const [k, v] of Object.entries(customDefs)) {
      if (v.language === language) langCustom[k] = v;
    }
    return searchDictionary(query, language, langCustom, 36);
  }, [query, language, customDefs]);

  const currentCard = savedWords[reviewIdx % Math.max(1, savedWords.length)];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Dictionary & Vocabulary</h2>
          <p className="text-sm ws-muted">
            {langMeta.name} ({langMeta.coverage === 'verified' ? 'Core verified' : 'Curated starter'}) · {langMeta.wordCount} words
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'lookup' as const, label: 'Dictionary' },
            { id: 'collection' as const, label: `Saved (${savedWords.length})` },
            { id: 'review' as const, label: 'Review' },
            ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin' }] : []),
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'ws-accent-bg' : 'ws-surface ws-muted hover:text-[var(--ws-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'lookup' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="h-11 px-3 rounded-xl ws-surface border text-sm"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>{l.name} — {l.nativeName}</option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 ws-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                dir={langMeta.dir}
                placeholder={`Search ${langMeta.name} dictionary`}
                className="w-full h-11 pl-10 pr-4 rounded-xl ws-surface border text-sm focus:border-[var(--ws-accent)] focus:outline-none"
              />
            </div>
          </div>

          <p className="text-xs ws-muted">{langMeta.coverageNote} · {langMeta.licenseNote}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {results.map((entry) => {
              const saved = savedWords.some((s) => s.word === entry.word && s.language === entry.language);
              return (
                <div key={`${entry.language}-${entry.word}`} className="ws-surface border rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-lg" dir={langMeta.dir}>{entry.word}</div>
                      <div className="text-xs ws-muted">
                        {entry.partOfSpeech}
                        {entry.pronunciation ? ` · ${entry.pronunciation}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={saved}
                      onClick={() => onSaveWord(entry)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                        saved ? 'ws-surface-2 ws-accent-text' : 'ws-surface-2 border hover:border-[var(--ws-accent)]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed">{entry.definition}</p>
                  {entry.example && <p className="text-xs ws-muted italic">“{entry.example}”</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'collection' && (
        <div className="space-y-3">
          {savedWords.length === 0 ? (
            <div className="ws-surface border rounded-2xl p-8 text-center space-y-2">
              <BookOpen className="w-8 h-8 mx-auto ws-muted" />
              <p className="text-sm ws-muted">Save words during matches or from the dictionary to build your personal collection.</p>
            </div>
          ) : (
            savedWords.map((item) => (
              <div key={item.id} className="ws-surface border rounded-2xl p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-lg">{item.word}</span>
                    <span className="text-xs ws-muted">{item.language.toUpperCase()} · {item.partOfSpeech}</span>
                  </div>
                  <p className="text-sm">{item.definition}</p>
                  {item.example && <p className="text-xs ws-muted italic">“{item.example}”</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleMastered(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      item.mastered ? 'ws-accent-bg' : 'ws-surface-2 border ws-muted'
                    }`}
                  >
                    {item.mastered ? 'Mastered' : 'Mark Mastered'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(item.id)}
                    aria-label="Remove word"
                    className="w-8 h-8 rounded-lg ws-surface-2 border flex items-center justify-center ws-muted hover:text-[var(--ws-danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'review' && (
        <div className="max-w-lg mx-auto">
          {!currentCard ? (
            <div className="ws-surface border rounded-2xl p-8 text-center ws-muted text-sm">
              Save at least one word to practice flashcards in Review Mode.
            </div>
          ) : (
            <div className="ws-surface border rounded-3xl p-8 text-center space-y-6">
              <div className="text-xs ws-muted font-mono-num">
                Card {(reviewIdx % savedWords.length) + 1} / {savedWords.length} · {currentCard.language.toUpperCase()}
              </div>
              <div className="text-4xl font-display font-bold">{currentCard.word}</div>
              {flipped ? (
                <div className="space-y-2 text-sm">
                  <p>{currentCard.definition}</p>
                  {currentCard.example && <p className="ws-muted italic">“{currentCard.example}”</p>}
                </div>
              ) : (
                <p className="text-sm ws-muted">Tap reveal to check your recall.</p>
              )}
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className={`px-5 h-10 ${btnRadius} ws-surface-2 border text-sm font-medium cursor-pointer`}
                >
                  {flipped ? 'Hide Definition' : 'Reveal Definition'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setReviewIdx((i) => i + 1);
                  }}
                  className={`px-5 h-10 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}
                >
                  Next Card
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'admin' && isAdmin && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newWord.trim() || !newDef.trim()) return;
            onAddCustomWord({
              word: newWord.trim(),
              language,
              definition: newDef.trim(),
              partOfSpeech: newPos.trim(),
              example: newEx.trim(),
            });
            setNewWord('');
            setNewDef('');
            setNewEx('');
          }}
          className="ws-surface border rounded-2xl p-6 max-w-xl space-y-4"
        >
          <h3 className="text-base font-display font-semibold">Add Approved Vocabulary Entry</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="h-10 px-3 rounded-lg ws-surface-2 border"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Word"
              className="h-10 px-3 rounded-lg ws-surface-2 border"
            />
          </div>
          <input
            type="text"
            required
            value={newDef}
            onChange={(e) => setNewDef(e.target.value)}
            placeholder="Definition"
            className="w-full h-10 px-3 rounded-lg ws-surface-2 border text-sm"
          />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <input
              type="text"
              value={newPos}
              onChange={(e) => setNewPos(e.target.value)}
              placeholder="Part of speech"
              className="h-10 px-3 rounded-lg ws-surface-2 border"
            />
            <input
              type="text"
              value={newEx}
              onChange={(e) => setNewEx(e.target.value)}
              placeholder="Example sentence"
              className="h-10 px-3 rounded-lg ws-surface-2 border"
            />
          </div>
          <button type="submit" className={`px-5 h-10 ${btnRadius} ws-accent-bg text-sm font-semibold flex items-center gap-2 cursor-pointer`}>
            <Plus className="w-4 h-4" /> Approve Word
          </button>
        </form>
      )}
    </div>
  );
}

export function AchievementsView({
  profile,
  states,
}: {
  profile: PublicProfile;
  states: AchievementState[];
}) {
  const curLevelXp = xpForLevel(profile.level);
  const nextLevelXp = xpForLevel(profile.level + 1);
  const pct = Math.min(100, Math.round(((profile.xp - curLevelXp) / Math.max(1, nextLevelXp - curLevelXp)) * 100));
  const unlockedCount = states.filter((s) => s.unlocked).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="ws-surface border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Achievements & Progression</h2>
          <p className="text-sm ws-muted font-mono-num">
            Level {profile.level} · {profile.xp} XP · {unlockedCount}/{ACHIEVEMENTS.length} unlocked
          </p>
        </div>
        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex justify-between text-xs ws-muted font-mono-num">
            <span>Lv {profile.level}</span>
            <span>{pct}%</span>
            <span>Lv {profile.level + 1}</span>
          </div>
          <div className="h-2.5 rounded-full ws-surface-2 overflow-hidden">
            <div className="h-full ws-accent-bg transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENTS.map((def) => {
          const st = states.find((s) => s.achievementId === def.id);
          const progress = st?.progress || 0;
          const unlocked = Boolean(st?.unlocked);
          const ratio = Math.min(100, Math.round((progress / def.target) * 100));
          return (
            <div
              key={def.id}
              className={`ws-surface border rounded-2xl p-5 space-y-3 ${unlocked ? 'border-[var(--ws-accent)]' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-semibold text-base">{def.title}</div>
                  <div className="text-xs ws-muted mt-0.5">{def.description}</div>
                </div>
                <Award className={`w-5 h-5 shrink-0 ${unlocked ? 'ws-accent-text' : 'ws-muted opacity-50'}`} />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono-num ws-muted">
                  <span>{progress}/{def.target}</span>
                  <span>+{def.xpReward} XP</span>
                </div>
                <div className="h-1.5 rounded-full ws-surface-2 overflow-hidden">
                  <div className="h-full ws-accent-bg" style={{ width: `${ratio}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ThemesView({
  activeTheme,
  prefs,
  avatarId,
  onApplyTheme,
  onUpdatePrefs,
  onChangeAvatar,
}: {
  activeTheme: ThemeId;
  prefs: UserPreferences;
  avatarId: string;
  onApplyTheme: (id: ThemeId) => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onChangeAvatar: (id: string) => void;
}) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Themes & Customization</h2>
          <p className="text-sm ws-muted">All 10 themes preserve high-contrast legibility on mobile and desktop.</p>
        </div>
        <button
          type="button"
          onClick={() => onApplyTheme('classic-neon')}
          className="px-4 h-10 rounded-xl ws-surface border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Restore Default
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {THEMES.map((t) => {
          const selected = t.id === activeTheme;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onApplyTheme(t.id)}
              className={`rounded-2xl border p-4 text-left space-y-3 transition-transform hover:-translate-y-0.5 cursor-pointer ${
                selected ? 'border-[var(--ws-accent)]' : 'border-[var(--ws-border-subtle)]'
              }`}
              style={{ backgroundColor: t.vars.surface, color: t.vars.text }}
            >
              {t.isRainbow && <div className="h-1.5 rounded-full ws-rainbow-bar" />}
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold text-sm">{t.name}</span>
                {selected && <Check className="w-4 h-4" style={{ color: t.vars.accentBright }} />}
              </div>
              <p className="text-xs" style={{ color: t.vars.muted }}>{t.description}</p>
              <div className="flex items-center gap-2 pt-1">
                <span className="w-6 h-6 rounded-md border border-white/10" style={{ backgroundColor: t.vars.bg }} />
                <span className="w-6 h-6 rounded-md" style={{ backgroundColor: t.vars.accent }} />
                <span className="w-6 h-6 rounded-md" style={{ backgroundColor: t.vars.accentBright }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Avatars & Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ws-surface border rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-display font-semibold">Player Avatar</h3>
          <div className="flex flex-wrap gap-3">
            {AVATAR_OPTIONS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => onChangeAvatar(av.id)}
                className={`p-1 rounded-full border-2 cursor-pointer ${
                  avatarId === av.id ? 'border-[var(--ws-accent)]' : 'border-transparent'
                }`}
                title={av.label}
              >
                <Avatar avatarId={av.id} name={av.label} size={48} />
              </button>
            ))}
          </div>
        </div>

        <div className="ws-surface border rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-display font-semibold">Board & Button Style</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="ws-muted text-xs">Button style</span>
              <div className="flex gap-1.5">
                {(['rounded', 'sharp', 'outline'] as ButtonStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdatePrefs({ buttonStyle: st })}
                    className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                      prefs.buttonStyle === st ? 'ws-accent-bg' : 'ws-surface-2'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="ws-muted text-xs">Word board style</span>
              <div className="flex gap-1.5">
                {(['tiles', 'classic', 'minimal'] as BoardStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdatePrefs({ boardStyle: st })}
                    className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                      prefs.boardStyle === st ? 'ws-accent-bg' : 'ws-surface-2'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSettingsView({
  mode,
  profile,
  prefs,
  matches,
  isSignedIn,
  userEmail,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onUpdatePrefs,
  onDeleteAccount,
}: {
  mode: 'profile' | 'settings' | 'help';
  profile: PublicProfile;
  prefs: UserPreferences;
  matches: MatchSummary[];
  isSignedIn: boolean;
  userEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (patch: Partial<PublicProfile>) => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onDeleteAccount: () => void;
}) {
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [countryDraft, setCountryDraft] = useState(profile.country);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (mode === 'help') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Help & Game Rules</h2>
          <p className="text-sm ws-muted">Everything you need to master WORD SWITCH.</p>
        </div>
        <div className="ws-surface border rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
          <h3 className="font-display font-semibold text-base">Core Transformation Rules</h3>
          <p className="ws-muted">Change exactly one letter of the current word to form a new, valid word of the same length. No word may be used twice in the same match. Example: FOOD → GOOD → GOAD → LOAD → LEAD.</p>
          <h3 className="font-display font-semibold text-base pt-2">Stuck-Player Challenge (I’M STUCK)</h3>
          <p className="ws-muted">When you cannot find a valid unused word, select I’M STUCK. Your opponent must prove a valid one-letter switch before the challenge timer expires. If they succeed, you lose. If they cannot, the match ends in a draw.</p>
          <h3 className="font-display font-semibold text-base pt-2">Accounts & Offline Play</h3>
          <p className="ws-muted">Offline two-player mode and practice mode run directly on your device without requiring an internet connection. Sign in with Google to link your guest progress, sync leaderboards, save vocabulary, and join tournaments across devices.</p>
        </div>
      </div>
    );
  }

  if (mode === 'settings') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Settings & Privacy</h2>
          <p className="text-sm ws-muted">Interface language, audio, motion, notifications, and account controls.</p>
        </div>

        <div className="ws-surface border rounded-2xl p-6 space-y-5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="ws-muted text-xs">Interface language</span>
              <select
                value={prefs.uiLanguage}
                onChange={(e) => onUpdatePrefs({ uiLanguage: e.target.value as LanguageCode })}
                className="w-full h-10 px-3 rounded-lg ws-surface-2 border"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>{l.name} — {l.nativeName}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="ws-muted text-xs">Default game dictionary</span>
              <select
                value={prefs.gameLanguage}
                onChange={(e) => onUpdatePrefs({ gameLanguage: e.target.value as LanguageCode })}
                className="w-full h-10 px-3 rounded-lg ws-surface-2 border"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>{l.name} ({l.wordCount})</option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--ws-border-subtle)]">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Sound effects</span>
              <input
                type="checkbox"
                checked={prefs.soundEnabled}
                onChange={(e) => onUpdatePrefs({ soundEnabled: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span className="ws-muted text-xs">Sound volume ({Math.round(prefs.soundVolume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={prefs.soundVolume}
                onChange={(e) => onUpdatePrefs({ soundVolume: Number(e.target.value) })}
                className="w-40 accent-[var(--ws-accent)]"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Game animations</span>
              <input
                type="checkbox"
                checked={prefs.animationsEnabled}
                onChange={(e) => onUpdatePrefs({ animationsEnabled: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Reduced motion</span>
              <input
                type="checkbox"
                checked={prefs.reducedMotion}
                onChange={(e) => onUpdatePrefs({ reducedMotion: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Notifications</span>
              <input
                type="checkbox"
                checked={prefs.notificationsEnabled}
                onChange={(e) => onUpdatePrefs({ notificationsEnabled: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
          </div>

          <div className="space-y-3 pt-4 border-t border-[var(--ws-border-subtle)]">
            <div className="flex items-center gap-2 text-xs ws-muted">
              <Shield className="w-4 h-4 ws-accent-text" />
              <span>Privacy Controls</span>
            </div>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Show country on public profile</span>
              <input
                type="checkbox"
                checked={profile.showCountry}
                onChange={(e) => onUpdateProfile({ showCountry: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span>Appear on public leaderboards</span>
              <input
                type="checkbox"
                checked={profile.showStats}
                onChange={(e) => onUpdateProfile({ showStats: e.target.checked })}
                className="accent-[var(--ws-accent)] w-4 h-4"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[var(--ws-border-subtle)] flex flex-wrap items-center justify-between gap-3">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 h-10 rounded-xl ws-surface-2 border text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 h-10 rounded-xl ws-accent-bg text-xs font-semibold cursor-pointer"
              >
                Sign in with Google & Link Guest Progress
              </button>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 h-10 rounded-xl ws-surface-2 border text-xs text-[var(--ws-danger)] cursor-pointer"
              >
                Delete Account Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    onDeleteAccount();
                  }}
                  className="px-3 h-9 rounded-lg bg-[var(--ws-danger)] text-black text-xs font-semibold cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 h-9 rounded-lg ws-surface-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Profile View
  const totalGames = profile.wins + profile.losses + profile.draws;
  const winRate = totalGames > 0 ? Math.round((profile.wins / totalGames) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="ws-surface border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar avatarId={profile.avatarId} name={profile.username} size={64} />
          <div>
            <h2 className="text-xl font-display font-bold">{profile.username}</h2>
            <p className="text-xs ws-muted font-mono-num">
              Rating {profile.rating} · Level {profile.level} · {isSignedIn ? userEmail : 'Guest account'}
            </p>
          </div>
        </div>
        {!isSignedIn && (
          <button type="button" onClick={onSignIn} className="ws-accent-bg px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer">
            Link Account with Google
          </button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Games Played', value: totalGames },
          { label: 'Win Rate', value: `${winRate}%` },
          { label: 'Current Streak', value: profile.currentStreak },
          { label: 'Valid Words', value: profile.totalWords },
        ].map((stat) => (
          <div key={stat.label} className="ws-surface border rounded-2xl p-4">
            <div className="text-xs ws-muted">{stat.label}</div>
            <div className="text-2xl font-mono-num font-bold mt-1">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Edit Profile */}
      <div className="ws-surface border rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-display font-semibold">Edit Public Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <input
            type="text"
            value={nameDraft}
            maxLength={24}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Username"
            className="h-10 px-3 rounded-lg ws-surface-2 border"
          />
          <input
            type="text"
            value={countryDraft}
            maxLength={60}
            onChange={(e) => setCountryDraft(e.target.value)}
            placeholder="Country (optional)"
            className="h-10 px-3 rounded-lg ws-surface-2 border"
          />
        </div>
        <button
          type="button"
          onClick={() => onUpdateProfile({ username: nameDraft.trim() || profile.username, country: countryDraft.trim() })}
          className="px-5 h-10 rounded-xl ws-accent-bg text-xs font-semibold cursor-pointer"
        >
          Save Profile
        </button>
      </div>

      {/* Match History */}
      <div className="ws-surface border rounded-2xl p-6 space-y-3">
        <h3 className="text-sm font-display font-semibold">Recent Match History ({matches.length})</h3>
        {matches.length === 0 ? (
          <p className="text-sm ws-muted">Completed matches will appear here automatically.</p>
        ) : (
          <div className="divide-y divide-[var(--ws-border-subtle)]">
            {matches.slice(0, 15).map((m) => (
              <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold capitalize">{m.result}</span>
                  <span className="ws-muted"> vs {m.opponentName} · {m.mode} · {m.startingWord}</span>
                </div>
                <span className="font-mono-num text-xs ws-muted">
                  {m.wordCount} moves {m.ratingDelta !== 0 ? `· ${m.ratingDelta > 0 ? '+' : ''}${m.ratingDelta}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
