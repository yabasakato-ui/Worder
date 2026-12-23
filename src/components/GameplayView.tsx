import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Flag,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  ActiveGameSession,
  BoardStyle,
  ButtonStyle,
  WordEntry,
} from '../shared/types.ts';
import { findValidNeighbors, getLanguageMeta, getWordEntry, toGraphemes } from '../shared/wordEngine.ts';
import { getUiStrings } from '../lib/i18n.ts';
import { Avatar, getButtonRadiusClass, Modal, WordTiles } from './ui/Primitives.tsx';

interface GameplayViewProps {
  session: ActiveGameSession;
  uiLanguage: ActiveGameSession['language'];
  localPlayerId: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  buttonStyle: ButtonStyle;
  boardStyle: BoardStyle;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  feedback: { tone: 'success' | 'error' | 'info'; message: string } | null;
  onSubmitWord: (word: string) => void;
  onDeclareStuck: () => void;
  onSubmitProof: (word: string) => void;
  onGiveUpChallenge: () => void;
  onResign: () => void;
  onUseHint: (hintWord: string) => void;
  onSaveWord: (entry: WordEntry) => void;
  onExit: () => void;
  onRematch: () => void;
  customDefs?: Record<string, Partial<WordEntry>>;
}

export function GameplayView({
  session,
  uiLanguage,
  localPlayerId,
  soundEnabled,
  onToggleSound,
  buttonStyle,
  boardStyle,
  connectionStatus,
  feedback,
  onSubmitWord,
  onDeclareStuck,
  onSubmitProof,
  onGiveUpChallenge,
  onResign,
  onUseHint,
  onSaveWord,
  onExit,
  onRematch,
  customDefs = {},
}: GameplayViewProps) {
  const strings = getUiStrings(uiLanguage);
  const langMeta = getLanguageMeta(session.language);
  const [input, setInput] = useState('');
  const [hintText, setHintText] = useState<string | null>(null);
  const [inspectedWord, setInspectedWord] = useState<WordEntry | null>(null);
  const [remainingSec, setRemainingSec] = useState<number | null>(session.timerSeconds);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const btnRadius = getButtonRadiusClass(buttonStyle);
  const isOnline = session.mode === 'online' || session.mode === 'quick';
  const currentPlayer = session.players[session.currentPlayerIndex];
  const isLocalTurn = !isOnline || currentPlayer.id === localPlayerId;
  const lastMove = session.moves[session.moves.length - 1];
  const isChallengeActive = session.status === 'challenge' && session.challenge?.active;
  const isChallengeResponder =
    isChallengeActive && (!isOnline || session.challenge?.responderId === localPlayerId);

  useEffect(() => {
    if (feedback?.tone === 'error') {
      setShake(true);
      const t = window.setTimeout(() => setShake(false), 260);
      return () => window.clearTimeout(t);
    }
    if (feedback?.tone === 'success') {
      setInput('');
      setHintText(null);
    }
  }, [feedback]);

  useEffect(() => {
    if (!session.timerSeconds) {
      setRemainingSec(null);
      return;
    }
    setRemainingSec(session.timerSeconds);
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev === null || prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.currentWord, session.status, session.timerSeconds]);

  useEffect(() => {
    if (session.status !== 'finished') {
      inputRef.current?.focus();
    }
  }, [session.currentWord, session.status]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;
    if (isChallengeActive) {
      onSubmitProof(cleaned);
    } else {
      onSubmitWord(cleaned);
    }
  };

  const handleHint = () => {
    const options = findValidNeighbors(session.currentWord, session.usedWords, session.language, Object.keys(customDefs));
    if (options.length === 0) {
      setHintText('No valid unused word remains in this dictionary. Try declaring I’M STUCK!');
      return;
    }
    const choice = options[0];
    const currentChars = toGraphemes(session.currentWord);
    const nextChars = toGraphemes(choice);
    let idx = 0;
    for (let i = 0; i < currentChars.length; i++) {
      if (currentChars[i] !== nextChars[i]) {
        idx = i;
        break;
      }
    }
    setHintText(`Try changing letter #${idx + 1} (${currentChars[idx]} -> ${nextChars[idx]}). Example: ${choice}`);
    onUseHint(choice);
  };

  const expectedLen = toGraphemes(session.currentWord).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Compact Game Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border-subtle)]">
        <div className="flex items-center gap-3 text-sm ws-muted">
          <span className="font-semibold text-[var(--ws-text)] capitalize">{session.mode} Match</span>
          <span aria-hidden="true">·</span>
          <span>{langMeta.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{expectedLen} letters</span>
          {session.mode === 'daily' && session.targetChain && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Chain {session.moves.length}/{session.targetChain}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isOnline && (
            <span className="inline-flex items-center gap-1.5 text-xs ws-muted px-2">
              {connectionStatus === 'connected' ? (
                <>
                  <Wifi className="w-3.5 h-3.5 ws-accent-text" />
                  <span>Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[var(--ws-warning)]" />
                  <span>{connectionStatus === 'connecting' ? 'Reconnecting' : 'Offline'}</span>
                </>
              )}
            </span>
          )}
          {remainingSec !== null && session.status !== 'finished' && (
            <span
              className={`font-mono-num text-sm font-semibold px-3 py-1.5 rounded-lg ws-surface-2 ${
                remainingSec <= 10 ? 'text-[var(--ws-danger)]' : 'text-[var(--ws-text)]'
              }`}
            >
              {remainingSec}s
            </span>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className={`w-10 h-10 ${btnRadius} ws-surface border flex items-center justify-center ws-muted hover:text-[var(--ws-text)] cursor-pointer`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onResign}
            className={`px-3.5 h-10 ${btnRadius} ws-surface border text-xs font-medium ws-muted hover:text-[var(--ws-danger)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{session.status === 'finished' ? 'Exit' : strings.resign}</span>
          </button>
        </div>
      </div>

      {/* Reconnection Banner */}
      {isOnline && connectionStatus !== 'connected' && (
        <div className="ws-surface border border-[var(--ws-warning)] rounded-xl p-3 text-sm flex items-center gap-2.5 text-[var(--ws-warning)]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Connection interrupted. Your match state is preserved and we are attempting to reconnect automatically.</span>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Arena */}
        <div className="lg:col-span-8 space-y-6">
          {/* Player Turn Bar */}
          <div className="grid grid-cols-2 gap-3">
            {session.players.map((p, idx) => {
              const active = session.status === 'playing' && session.currentPlayerIndex === idx;
              const isChallengeTarget = isChallengeActive && session.challenge?.responderId === p.id;
              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-colors ${
                    active || isChallengeTarget ? 'ws-surface-2 border-[var(--ws-accent)]' : 'ws-surface opacity-75'
                  }`}
                >
                  <Avatar avatarId={p.avatarId} name={p.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{p.name}</div>
                    <div className="text-xs ws-muted font-mono-num">
                      {isChallengeTarget
                        ? 'Must prove word'
                        : active
                          ? isOnline && p.id === localPlayerId
                            ? strings.yourTurn
                            : 'Active turn'
                          : p.rating
                            ? `Rating ${p.rating}`
                            : 'Waiting'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Word Board */}
          <div className={`ws-surface border rounded-3xl p-6 sm:p-10 text-center space-y-6 ${shake ? 'ws-anim-shake' : ''}`}>
            <div className="space-y-1">
              <div className="text-xs ws-muted">
                {isChallengeActive ? strings.stuckChallengeTitle : strings.currentWord}
                {' · '}
                {session.usedWords.length} {session.usedWords.length === 1 ? 'word' : 'words'} used
              </div>
              {lastMove && (
                <div className="text-xs ws-accent-text font-mono-num">
                  {lastMove.playerName}: {lastMove.previousWord} → {lastMove.word} ({lastMove.fromChar}→{lastMove.toChar})
                </div>
              )}
            </div>

            <WordTiles
              word={isChallengeActive ? session.challenge!.targetWord : session.currentWord}
              highlightIndex={lastMove?.word === session.currentWord ? lastMove.changedIndex : -1}
              size="xl"
              boardStyle={boardStyle}
              dir={langMeta.dir}
            />

            {/* Challenge Banner */}
            {isChallengeActive && session.challenge && (
              <div className="ws-surface-2 border border-[var(--ws-warning)] rounded-2xl p-4 space-y-2 text-sm">
                <div className="flex items-center justify-center gap-2 font-semibold text-[var(--ws-warning)]">
                  <ShieldAlert className="w-4 h-4" />
                  <span>{session.challenge.declaredByName} declared: I’M STUCK</span>
                </div>
                <p className="ws-muted text-xs max-w-md mx-auto">
                  {isChallengeResponder
                    ? strings.stuckChallengeDesc
                    : `Waiting for ${session.challenge.responderName} to prove a valid unused word.`}
                </p>
              </div>
            )}

            {/* Word Input Form */}
            {session.status !== 'finished' && (
              <form onSubmit={handleFormSubmit} className="max-w-md mx-auto space-y-3">
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    dir={langMeta.dir}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={
                      (isOnline && !isLocalTurn && !isChallengeActive) ||
                      (isChallengeActive && !isChallengeResponder)
                    }
                    placeholder={
                      isChallengeActive
                        ? `Prove a ${expectedLen}-letter word`
                        : `${strings.enterWordPlaceholder} (${expectedLen} letters)`
                    }
                    maxLength={expectedLen + 2}
                    autoComplete="off"
                    spellCheck={false}
                    className={`flex-1 h-12 px-4 ${btnRadius} ws-surface-2 border border-[var(--ws-border-subtle)] text-center font-display text-lg font-semibold tracking-wider placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[var(--ws-muted)] focus:border-[var(--ws-accent)] focus:outline-none disabled:opacity-50`}
                  />
                  <button
                    type="submit"
                    disabled={
                      !input.trim() ||
                      (isOnline && !isLocalTurn && !isChallengeActive) ||
                      (isChallengeActive && !isChallengeResponder)
                    }
                    className={`h-12 px-6 ${btnRadius} ws-accent-bg font-semibold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0`}
                  >
                    <Send className="w-4 h-4" />
                    <span>{isChallengeActive ? strings.proveWord : strings.submitWord}</span>
                  </button>
                </div>

                {/* Live Feedback */}
                {feedback && (
                  <div
                    role="status"
                    className={`text-sm flex items-center justify-center gap-2 ${
                      feedback.tone === 'success'
                        ? 'ws-accent-text'
                        : feedback.tone === 'error'
                          ? 'text-[var(--ws-danger)]'
                          : 'ws-muted'
                    }`}
                  >
                    {feedback.tone === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : feedback.tone === 'error' ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <HelpCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                {hintText && (
                  <div className="text-xs ws-surface-2 border rounded-xl p-3 text-left flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 ws-accent-text shrink-0 mt-0.5" />
                    <span>{hintText}</span>
                  </div>
                )}

                {/* Action Strip */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {!isChallengeActive ? (
                    <>
                      <button
                        type="button"
                        onClick={onDeclareStuck}
                        disabled={isOnline && !isLocalTurn}
                        className={`px-4 h-10 ${btnRadius} ws-surface-2 border border-[var(--ws-warning)]/40 text-xs font-semibold text-[var(--ws-warning)] hover:border-[var(--ws-warning)] flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>{strings.imStuck}</span>
                      </button>
                      {(session.mode === 'practice' || session.mode === 'daily') && (
                        <button
                          type="button"
                          onClick={handleHint}
                          className={`px-4 h-10 ${btnRadius} ws-surface-2 border text-xs font-medium ws-muted hover:text-[var(--ws-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>{strings.hint}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInspectedWord(getWordEntry(session.currentWord, session.language, customDefs))}
                        className={`px-4 h-10 ${btnRadius} ws-surface-2 border text-xs font-medium ws-muted hover:text-[var(--ws-text)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Define</span>
                      </button>
                    </>
                  ) : (
                    isChallengeResponder && (
                      <button
                        type="button"
                        onClick={onGiveUpChallenge}
                        className={`px-4 h-10 ${btnRadius} ws-surface-2 border text-xs font-semibold ws-muted hover:text-[var(--ws-text)] cursor-pointer whitespace-nowrap`}
                      >
                        {strings.giveUpDraw}
                      </button>
                    )
                  )}
                </div>
              </form>
            )}

            {session.status === 'finished' && (
              <div className="ws-surface-2 border rounded-2xl p-6 space-y-4">
                <div className="text-2xl font-display font-bold">
                  {session.resultType === 'draw'
                    ? 'Match Draw'
                    : session.winnerName
                      ? `${session.winnerName} Wins`
                      : 'Match Ended'}
                </div>
                <p className="text-sm ws-muted max-w-md mx-auto">{session.endReason}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={onRematch}
                    className={`px-5 py-2.5 ${btnRadius} ws-accent-bg text-sm font-semibold flex items-center gap-2 cursor-pointer`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{strings.playAgain}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className={`px-5 py-2.5 ${btnRadius} ws-surface border text-sm font-medium cursor-pointer`}
                  >
                    Back to Hub
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Word History & Quick Defs */}
        <aside className="lg:col-span-4 ws-surface border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-display font-semibold">{strings.wordHistory}</h3>
            <span className="text-xs ws-muted font-mono-num">{session.usedWords.length} total</span>
          </div>

          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setInspectedWord(getWordEntry(session.startingWord, session.language, customDefs))}
              className="w-full text-left px-3 py-2 rounded-lg ws-surface-2 flex items-center justify-between text-sm hover:opacity-90 cursor-pointer"
            >
              <span className="font-mono-num font-semibold">{session.startingWord}</span>
              <span className="text-xs ws-muted">Start</span>
            </button>

            {session.moves.map((m, i) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setInspectedWord(getWordEntry(m.word, session.language, customDefs))}
                className="w-full text-left px-3 py-2 rounded-lg ws-surface-2 flex items-center justify-between text-sm hover:opacity-90 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs ws-muted font-mono-num">{i + 1}.</span>
                  <span className="font-mono-num font-semibold">{m.word}</span>
                  {m.isProof && <span className="text-xs ws-accent-text">Proof</span>}
                </div>
                <span className="text-xs ws-muted truncate max-w-[110px]">{m.playerName}</span>
              </button>
            ))}
          </div>

          {session.mistakes && session.mistakes.length > 0 && (
            <div className="pt-3 border-t border-[var(--ws-border-subtle)] space-y-2">
              <div className="text-xs font-semibold ws-muted">Review Mistakes ({session.mistakes.length})</div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {session.mistakes.map((mk, idx) => (
                  <div key={idx} className="text-xs ws-muted">
                    <span className="text-[var(--ws-danger)] font-mono-num">{mk.attempted}</span> · {mk.reason}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Word Definition Modal */}
      <Modal
        open={Boolean(inspectedWord)}
        onClose={() => setInspectedWord(null)}
        title={inspectedWord ? `${inspectedWord.word} · ${getLanguageMeta(inspectedWord.language).name}` : 'Definition'}
      >
        {inspectedWord && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs ws-muted">
              <span>{inspectedWord.partOfSpeech}</span>
              {inspectedWord.pronunciation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{inspectedWord.pronunciation}</span>
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed">{inspectedWord.definition}</p>
            {inspectedWord.example && (
              <p className="text-sm ws-muted italic">“{inspectedWord.example}”</p>
            )}
            {inspectedWord.related.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs ws-muted">One-letter switches</div>
                <div className="flex flex-wrap gap-2">
                  {inspectedWord.related.map((rw) => (
                    <span key={rw} className="font-mono-num text-xs px-2.5 py-1 rounded-md ws-surface-2">
                      {rw}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                onSaveWord(inspectedWord);
                setInspectedWord(null);
              }}
              className={`w-full py-2.5 ${btnRadius} ws-accent-bg text-sm font-semibold cursor-pointer`}
            >
              Save to Vocabulary Collection
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
