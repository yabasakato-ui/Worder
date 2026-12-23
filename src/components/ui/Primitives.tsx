import React, { useState } from 'react';
import { getAvatarOption } from '../../lib/themes.ts';
import type { BoardStyle, ButtonStyle } from '../../shared/types.ts';
import { toGraphemes } from '../../shared/wordEngine.ts';
import { AlertTriangle, X } from 'lucide-react';

export function Avatar({
  avatarId,
  name,
  size = 40,
  className = '',
}: {
  avatarId: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const opt = getAvatarOption(avatarId);
  const initials = (opt.initials || name.slice(0, 2) || 'WS').toUpperCase();

  return (
    <div
      style={{ width: size, height: size, backgroundColor: opt.bg || 'var(--ws-surface-2)', color: opt.text || 'var(--ws-accent-bright)' }}
      className={`rounded-full overflow-hidden shrink-0 border ws-accent-border flex items-center justify-center font-display font-bold select-none ${className}`}
    >
      {opt.image && !imgFailed ? (
        <img
          src={opt.image}
          alt={`${name} avatar`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}>{initials}</span>
      )}
    </div>
  );
}

export function WordTiles({
  word,
  highlightIndex = -1,
  size = 'lg',
  boardStyle = 'tiles',
  dir = 'ltr',
}: {
  word: string;
  highlightIndex?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  boardStyle?: BoardStyle;
  dir?: 'ltr' | 'rtl';
}) {
  const letters = toGraphemes(word);
  const count = letters.length;
  const dims =
    size === 'xl'
      ? count >= 7
        ? 'w-10 h-12 sm:w-14 sm:h-16 text-xl sm:text-3xl'
        : count === 6
          ? 'w-11 h-13 sm:w-16 sm:h-18 text-2xl sm:text-4xl'
          : count === 5
            ? 'w-12 h-14 sm:w-18 sm:h-20 text-2xl sm:text-4xl'
            : 'w-14 h-16 sm:w-20 sm:h-24 text-3xl sm:text-5xl'
      : size === 'lg'
        ? count >= 7
          ? 'w-9 h-11 sm:w-12 sm:h-14 text-lg sm:text-2xl'
          : count >= 6
            ? 'w-10 h-12 sm:w-13 sm:h-15 text-xl sm:text-3xl'
            : 'w-12 h-14 sm:w-16 sm:h-18 text-2xl sm:text-4xl'
        : size === 'md'
          ? count >= 7
            ? 'w-7 h-8 sm:w-8 sm:h-9 text-sm sm:text-base'
            : 'w-9 h-10 text-lg'
          : 'w-7 h-8 text-sm';

  const gapClass = count >= 7 ? 'gap-1.5 sm:gap-2' : 'gap-2 sm:gap-2.5';

  return (
    <div className={`flex items-center justify-center ${gapClass} flex-nowrap`} dir={dir}>
      {letters.map((ch, idx) => {
        const isChanged = idx === highlightIndex;
        const baseStyle =
          boardStyle === 'minimal'
            ? isChanged
              ? 'ws-tile-changed rounded-md'
              : 'border-b-2 ws-accent-border text-[var(--ws-text)] bg-transparent'
            : boardStyle === 'classic'
              ? isChanged
                ? 'ws-tile-changed rounded-sm'
                : 'ws-surface border text-[var(--ws-text)] rounded-sm'
              : isChanged
                ? 'ws-tile-changed rounded-xl'
                : 'ws-tile-active rounded-xl';

        return (
          <div
            key={`${word}-${idx}`}
            className={`${dims} ${baseStyle} ws-anim-tile flex items-center justify-center font-display font-bold select-none transition-transform duration-150`}
          >
            {ch}
          </div>
        );
      })}
    </div>
  );
}

export function getButtonRadiusClass(style: ButtonStyle): string {
  if (style === 'sharp') return 'rounded-none';
  if (style === 'outline') return 'rounded-lg';
  return 'rounded-xl';
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="ws-surface border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 ws-anim-fade">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border-subtle)]">
          <h3 className="text-lg font-display font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center ws-muted hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-2)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen ws-canvas flex items-center justify-center p-6">
          <div className="ws-surface border rounded-2xl max-w-md w-full p-6 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 mx-auto text-[var(--ws-danger)]" />
            <h2 className="text-xl font-display font-semibold">Something went wrong</h2>
            <p className="text-sm ws-muted break-words">{this.state.message.slice(0, 220)}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ws-accent-bg px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ToastItem({
  message,
  tone,
  onDismiss,
}: {
  message: string;
  tone: 'info' | 'success' | 'error';
  onDismiss: () => void;
}) {
  const borderColor =
    tone === 'success'
      ? 'border-[var(--ws-accent)]'
      : tone === 'error'
        ? 'border-[var(--ws-danger)]'
        : 'border-[var(--ws-border-subtle)]';

  return (
    <div
      className={`ws-surface border ${borderColor} rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3 ws-anim-fade max-w-sm w-full`}
      role="status"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ws-muted hover:text-[var(--ws-text)] cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
