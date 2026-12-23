import React, { useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  Flag,
  Plus,
  Share2,
  Trophy,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ButtonStyle,
  DailyChallengeState,
  DailyEntry,
  FriendRequestRecord,
  LanguageCode,
  PublicProfile,
  TournamentRecord,
} from '../shared/types.ts';
import { LANGUAGE_LIST, WORD_LENGTH_TIERS } from '../shared/wordEngine.ts';
import { GENERATED_ASSETS } from '../lib/themes.ts';
import { Avatar, getButtonRadiusClass, Modal, WordTiles } from './ui/Primitives.tsx';

export function DailyChallengeView({
  daily,
  selectedLength,
  onChangeLength,
  streak,
  bestScore,
  completedToday,
  leaderboard,
  buttonStyle,
  onStartDaily,
  onShareResult,
}: {
  daily: DailyChallengeState;
  selectedLength: number;
  onChangeLength: (len: number) => void;
  streak: number;
  bestScore: number;
  completedToday: boolean;
  leaderboard: DailyEntry[];
  buttonStyle: ButtonStyle;
  onStartDaily: () => void;
  onShareResult: () => void;
}) {
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const btnRadius = getButtonRadiusClass(buttonStyle);
  const isQuizRight = quizAnswer === daily.wordOfTheDay.word;
  const availableLengths = LANGUAGE_LIST.find((l) => l.code === daily.language)?.sampleLengths || [4];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold">Daily Challenge</h2>
          <p className="text-sm ws-muted">
            {daily.dateKey} · {daily.resetUtcLabel}
          </p>
        </div>
        <div className="flex items-center gap-6 text-sm font-mono-num">
          <div>
            <span className="ws-muted text-xs block">Daily streak</span>
            <span className="font-bold ws-accent-text">{streak} days</span>
          </div>
          <div>
            <span className="ws-muted text-xs block">Personal best</span>
            <span className="font-bold">{bestScore} pts</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Word Chain */}
        <div className="lg:col-span-7 ws-surface border rounded-3xl p-6 sm:p-8 space-y-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {availableLengths.map((len) => {
              const tier = WORD_LENGTH_TIERS.find((t) => t.length === len);
              const active = selectedLength === len || (!availableLengths.includes(selectedLength) && len === daily.startWord.length);
              return (
                <button
                  key={len}
                  type="button"
                  onClick={() => onChangeLength(len)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                    active ? 'ws-accent-bg border-[var(--ws-accent)]' : 'ws-surface-2 ws-muted hover:text-[var(--ws-text)]'
                  }`}
                >
                  {len}L{tier ? ` · ${tier.difficulty}` : ''}
                </button>
              );
            })}
          </div>
          <div className="text-xs ws-muted">
            {completedToday ? 'Completed today · Play again to beat your score' : `Build a valid chain of ${daily.targetChain} switches`}
          </div>
          <WordTiles word={daily.startWord} size="lg" />
          <p className="text-sm ws-muted max-w-md mx-auto">
            Every player receives the exact same starting word on {daily.dateKey}. No duplicate words allowed.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onStartDaily}
              className={`px-6 h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}
            >
              {completedToday ? 'Play Again' : 'Start Daily Challenge'}
            </button>
            <button
              type="button"
              onClick={onShareResult}
              className={`px-5 h-11 ${btnRadius} ws-surface-2 border text-sm font-medium flex items-center gap-2 cursor-pointer`}
            >
              <Share2 className="w-4 h-4" />
              <span>Share Result</span>
            </button>
          </div>
        </div>

        {/* Word of the Day Quiz */}
        <div className="lg:col-span-5 ws-surface border rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs ws-muted">
            <Calendar className="w-4 h-4 ws-accent-text" />
            <span>Word of the Day Quiz</span>
          </div>
          <p className="text-sm leading-relaxed">
            “{daily.wordOfTheDay.definition}”
          </p>
          <div className="grid grid-cols-2 gap-2">
            {daily.quizOptions.map((opt) => {
              const selected = quizAnswer === opt;
              const style = !quizAnswer
                ? 'ws-surface-2 hover:border-[var(--ws-accent)]'
                : opt === daily.wordOfTheDay.word
                  ? 'ws-surface-2 border-[var(--ws-accent)] ws-accent-text'
                  : selected
                    ? 'ws-surface-2 border-[var(--ws-danger)] text-[var(--ws-danger)]'
                    : 'ws-surface-2 opacity-60';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setQuizAnswer(opt)}
                  className={`h-11 ${btnRadius} border text-sm font-mono-num font-semibold cursor-pointer ${style}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {quizAnswer && (
            <div className={`text-xs ${isQuizRight ? 'ws-accent-text' : 'text-[var(--ws-danger)]'}`}>
              {isQuizRight
                ? `Correct! ${daily.wordOfTheDay.word} (${daily.wordOfTheDay.partOfSpeech}) — ${daily.wordOfTheDay.example}`
                : `Not quite. The word is ${daily.wordOfTheDay.word}.`}
            </div>
          )}
        </div>
      </div>

      {/* Daily Leaderboard */}
      <div className="ws-surface border rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-display font-semibold">Global Daily Standings</h3>
        {leaderboard.length === 0 ? (
          <p className="text-sm ws-muted">No completed daily entries recorded yet for {daily.dateKey}. Complete the challenge to take #1.</p>
        ) : (
          <div className="divide-y divide-[var(--ws-border-subtle)]">
            {leaderboard.slice(0, 15).map((row, idx) => (
              <div key={`${row.uid}-${idx}`} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-num ws-muted w-6">{idx + 1}</span>
                  <span className="font-medium truncate">{row.username}</span>
                </div>
                <div className="flex items-center gap-4 font-mono-num text-xs">
                  <span className="ws-muted">{row.chainLength} words</span>
                  <span className="font-semibold ws-accent-text">{row.score} pts</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LeaderboardsView({
  profiles,
  currentProfile,
  friendIds,
  dailyEntries,
  tournaments,
  onSendFriendRequest,
  onOpenReport,
}: {
  profiles: PublicProfile[];
  currentProfile: PublicProfile;
  friendIds: string[];
  dailyEntries: DailyEntry[];
  tournaments: TournamentRecord[];
  onSendFriendRequest: (target: PublicProfile) => void;
  onOpenReport: (targetName: string) => void;
}) {
  const [tab, setTab] = useState<'global' | 'friends' | 'country' | 'weekly' | 'monthly' | 'daily' | 'tournament'>('global');

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'global', label: 'Global' },
    { id: 'friends', label: 'Friends' },
    { id: 'country', label: 'Country' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'daily', label: 'Daily' },
    { id: 'tournament', label: 'Tournaments' },
  ];

  const rows = (() => {
    const merged = profiles.some((p) => p.uid === currentProfile.uid) ? profiles : [currentProfile, ...profiles];
    if (tab === 'friends') return merged.filter((p) => p.uid === currentProfile.uid || friendIds.includes(p.uid));
    if (tab === 'country' && currentProfile.country) {
      return merged.filter((p) => (p.country || '').toLowerCase() === currentProfile.country.toLowerCase());
    }
    return merged;
  })().sort((a, b) => (b.rating || 1200) - (a.rating || 1200));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold">Leaderboards</h2>
        <p className="text-sm ws-muted">Skill ratings update only from verified completed matches.</p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === t.id ? 'ws-accent-bg' : 'ws-surface ws-muted hover:text-[var(--ws-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'daily' ? (
        <div className="ws-surface border rounded-2xl p-6 space-y-3">
          {dailyEntries.length === 0 ? (
            <p className="text-sm ws-muted">No daily challenge scores submitted yet today.</p>
          ) : (
            dailyEntries.map((entry, idx) => (
              <div key={`${entry.uid}-${idx}`} className="py-2.5 border-b border-[var(--ws-border-subtle)] last:border-0 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono-num ws-muted w-6">{idx + 1}</span>
                  <span className="font-medium">{entry.username}</span>
                </div>
                <span className="font-mono-num ws-accent-text">{entry.score} pts</span>
              </div>
            ))
          )}
        </div>
      ) : tab === 'tournament' ? (
        <div className="ws-surface border rounded-2xl p-6 space-y-3">
          {tournaments.length === 0 ? (
            <p className="text-sm ws-muted">No active tournaments yet. Create one from the Tournaments screen.</p>
          ) : (
            tournaments.map((tr) => (
              <div key={tr.id} className="py-3 border-b border-[var(--ws-border-subtle)] last:border-0 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold">{tr.name}</div>
                  <div className="text-xs ws-muted">{tr.format.replace('_', ' ')} · {tr.status}</div>
                </div>
                <span className="font-mono-num text-xs ws-muted">
                  {tr.participantCount}/{tr.maxParticipants} players
                </span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="ws-surface border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs ws-muted border-b border-[var(--ws-border-subtle)]">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">W / L / D</th>
                  <th className="py-3 px-4">Win Rate</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ws-border-subtle)]">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center ws-muted">
                      No ranked profiles found for this filter yet.
                    </td>
                  </tr>
                ) : (
                  rows.map((p, idx) => {
                    const total = p.wins + p.losses + p.draws;
                    const rate = total > 0 ? Math.round((p.wins / total) * 100) : 0;
                    const isSelf = p.uid === currentProfile.uid;
                    const isFriend = friendIds.includes(p.uid);
                    return (
                      <tr key={p.uid} className={isSelf ? 'ws-surface-2' : ''}>
                        <td className="py-3 px-4 font-mono-num ws-muted">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar avatarId={p.avatarId} name={p.username} size={32} />
                            <div>
                              <div className="font-semibold">
                                {p.username} {isSelf && <span className="text-xs ws-accent-text">(You)</span>}
                              </div>
                              <div className="text-xs ws-muted">
                                Level {p.level}{p.showCountry && p.country ? ` · ${p.country}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-num font-semibold ws-accent-text">{p.rating}</td>
                        <td className="py-3 px-4 font-mono-num text-xs ws-muted">{p.wins} / {p.losses} / {p.draws}</td>
                        <td className="py-3 px-4 font-mono-num text-xs">{rate}%</td>
                        <td className="py-3 px-4 text-right">
                          {!isSelf && (
                            <div className="inline-flex items-center gap-1.5">
                              {!isFriend && (
                                <button
                                  type="button"
                                  onClick={() => onSendFriendRequest(p)}
                                  title="Add friend"
                                  className="w-8 h-8 rounded-lg ws-surface-2 border flex items-center justify-center hover:border-[var(--ws-accent)] cursor-pointer"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenReport(p.username)}
                                title="Report player"
                                className="w-8 h-8 rounded-lg ws-surface-2 border flex items-center justify-center ws-muted hover:text-[var(--ws-danger)] cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function FriendsView({
  currentProfile,
  allProfiles,
  friendIds,
  blockedIds,
  requests,
  isSignedIn,
  onSignInPrompt,
  onSendRequest,
  onRespondRequest,
  onRemoveFriend,
  onToggleBlock,
  onOpenReport,
}: {
  currentProfile: PublicProfile;
  allProfiles: PublicProfile[];
  friendIds: string[];
  blockedIds: string[];
  requests: FriendRequestRecord[];
  isSignedIn: boolean;
  onSignInPrompt: () => void;
  onSendRequest: (target: PublicProfile) => void;
  onRespondRequest: (id: string, status: 'accepted' | 'rejected') => void;
  onRemoveFriend: (uid: string) => void;
  onToggleBlock: (uid: string) => void;
  onOpenReport: (name: string) => void;
}) {
  const [search, setSearch] = useState('');
  const incoming = requests.filter((r) => r.toUid === currentProfile.uid && r.status === 'pending');
  const friends = allProfiles.filter((p) => friendIds.includes(p.uid));
  const discover = allProfiles.filter(
    (p) =>
      p.uid !== currentProfile.uid &&
      !friendIds.includes(p.uid) &&
      (!search.trim() || p.username.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold">Friends & Safety</h2>
        <p className="text-sm ws-muted">Manage friend requests, compare ratings, block users, or report misconduct.</p>
      </div>

      {!isSignedIn && (
        <div className="ws-surface border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm ws-muted">Sign in with Google to sync friend requests and challenge players across devices.</p>
          <button type="button" onClick={onSignInPrompt} className="ws-accent-bg px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer">
            Sign in with Google
          </button>
        </div>
      )}

      {incoming.length > 0 && (
        <div className="ws-surface border rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-display font-semibold">Incoming Requests ({incoming.length})</h3>
          {incoming.map((r) => (
            <div key={r.id} className="ws-surface-2 rounded-xl p-3 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{r.fromUsername}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRespondRequest(r.id, 'accepted')}
                  className="px-3 py-1.5 rounded-lg ws-accent-bg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Accept
                </button>
                <button
                  type="button"
                  onClick={() => onRespondRequest(r.id, 'rejected')}
                  className="px-3 py-1.5 rounded-lg ws-surface border text-xs ws-muted flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="ws-surface border rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-display font-semibold">Your Friends ({friends.length})</h3>
        {friends.length === 0 ? (
          <p className="text-sm ws-muted">No friends added yet. Search below or send requests from the leaderboard.</p>
        ) : (
          <div className="space-y-2">
            {friends.map((f) => (
              <div key={f.uid} className="ws-surface-2 rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar avatarId={f.avatarId} name={f.username} size={36} />
                  <div>
                    <div className="text-sm font-semibold">{f.username}</div>
                    <div className="text-xs ws-muted font-mono-num">Rating {f.rating} · {f.wins} wins</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onRemoveFriend(f.uid)} className="w-8 h-8 rounded-lg ws-surface border flex items-center justify-center ws-muted hover:text-[var(--ws-danger)] cursor-pointer" title="Remove friend">
                    <UserMinus className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => onOpenReport(f.username)} className="w-8 h-8 rounded-lg ws-surface border flex items-center justify-center ws-muted hover:text-[var(--ws-danger)] cursor-pointer" title="Report">
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ws-surface border rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-display font-semibold">Find Players</h3>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username"
            className="h-9 px-3 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)] text-sm"
          />
        </div>
        {discover.length === 0 ? (
          <p className="text-sm ws-muted">No matching public players found yet.</p>
        ) : (
          <div className="space-y-2">
            {discover.slice(0, 12).map((p) => {
              const blocked = blockedIds.includes(p.uid);
              return (
                <div key={p.uid} className="ws-surface-2 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar avatarId={p.avatarId} name={p.username} size={36} />
                    <div>
                      <div className="text-sm font-semibold">{p.username}</div>
                      <div className="text-xs ws-muted font-mono-num">Rating {p.rating} · Level {p.level}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!blocked && (
                      <button
                        type="button"
                        onClick={() => onSendRequest(p)}
                        className="px-3 py-1.5 rounded-lg ws-accent-bg text-xs font-semibold cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleBlock(p.uid)}
                      className={`px-3 py-1.5 rounded-lg ws-surface border text-xs flex items-center gap-1 cursor-pointer ${
                        blocked ? 'text-[var(--ws-danger)]' : 'ws-muted'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{blocked ? 'Unblock' : 'Block'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function TournamentsView({
  tournaments,
  buttonStyle,
  isSignedIn,
  onSignInPrompt,
  onCreate,
  onJoin,
}: {
  tournaments: TournamentRecord[];
  buttonStyle: ButtonStyle;
  isSignedIn: boolean;
  onSignInPrompt: () => void;
  onCreate: (data: {
    name: string;
    description: string;
    format: 'knockout' | 'round_robin' | 'group_knockout';
    language: LanguageCode;
    maxParticipants: number;
    isPrivate: boolean;
    startDate: string;
    endDate: string;
  }) => void;
  onJoin: (tournamentId: string) => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<'knockout' | 'round_robin' | 'group_knockout'>('knockout');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [maxParticipants, setMaxParticipants] = useState(8);
  const [isPrivate, setIsPrivate] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const btnRadius = getButtonRadiusClass(buttonStyle);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    onCreate({
      name: name.trim(),
      description: description.trim() || 'Community WORD SWITCH competition.',
      format,
      language,
      maxParticipants,
      isPrivate,
      startDate: today,
      endDate: nextWeek,
    });
    setName('');
    setDescription('');
    setShowCreate(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Banner */}
      <div className="relative rounded-3xl overflow-hidden ws-surface border min-h-[200px] flex items-end">
        {!imgErr && (
          <img
            src={GENERATED_ASSETS.tournamentBanner}
            alt="Championship trophy"
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
        <div className="relative p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 w-full">
          <div className="space-y-1 text-white">
            <h2 className="text-2xl sm:text-3xl font-display font-bold">Tournaments</h2>
            <p className="text-sm text-white/80">Knockout, Round Robin, and Group Stage brackets with verified standings.</p>
          </div>
          <button
            type="button"
            onClick={() => (isSignedIn ? setShowCreate(true) : onSignInPrompt())}
            className={`px-5 h-11 ${btnRadius} ws-accent-bg text-sm font-semibold flex items-center gap-2 cursor-pointer`}
          >
            <Plus className="w-4 h-4" />
            <span>Create Tournament</span>
          </button>
        </div>
      </div>

      {tournaments.length === 0 ? (
        <div className="ws-surface border rounded-2xl p-8 text-center space-y-3">
          <Trophy className="w-8 h-8 mx-auto ws-muted" />
          <p className="text-sm ws-muted">No open tournaments yet. Host the first bracket and invite players.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournaments.map((t) => (
            <div key={t.id} className="ws-surface border rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-display font-semibold truncate">{t.name}</h3>
                  <span className="text-xs ws-accent-text capitalize shrink-0">{t.status}</span>
                </div>
                <p className="text-sm ws-muted line-clamp-2">{t.description}</p>
                <div className="text-xs ws-muted font-mono-num pt-1">
                  {t.format.replace('_', ' ')} · {LANGUAGE_LIST.find((l) => l.code === t.language)?.name} · {t.participantCount}/{t.maxParticipants}
                </div>
              </div>
              <button
                type="button"
                disabled={t.status !== 'open' || t.participantCount >= t.maxParticipants}
                onClick={() => (isSignedIn ? onJoin(t.id) : onSignInPrompt())}
                className={`w-full h-10 ${btnRadius} ws-surface-2 border border-[var(--ws-accent)] text-sm font-semibold ws-accent-text cursor-pointer disabled:opacity-40`}
              >
                {t.status === 'open' ? 'Join Bracket' : 'In Progress'}
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Tournament">
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="ws-muted text-xs">Tournament name</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={64}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="ws-muted text-xs">Description</span>
            <textarea
              rows={2}
              maxLength={280}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="space-y-1">
              <span className="ws-muted text-xs">Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
              >
                <option value="knockout">Knockout</option>
                <option value="round_robin">Round Robin</option>
                <option value="group_knockout">Group + Knockout</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="ws-muted text-xs">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="ws-muted text-xs">Max participants</span>
            <select
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="w-full h-10 px-2.5 rounded-lg ws-surface-2 border border-[var(--ws-border-subtle)]"
            >
              <option value={4}>4 players</option>
              <option value={8}>8 players</option>
              <option value={16}>16 players</option>
              <option value={32}>32 players</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs ws-muted cursor-pointer">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="accent-[var(--ws-accent)]" />
            <span>Private tournament</span>
          </label>
          <button type="submit" className={`w-full h-11 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}>
            Publish Tournament
          </button>
        </form>
      </Modal>
    </div>
  );
}
