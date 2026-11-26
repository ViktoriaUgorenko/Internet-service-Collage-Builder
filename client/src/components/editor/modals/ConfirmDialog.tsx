import { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, busy = false, onConfirm, onCancel }: ConfirmDialogProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [busy, onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'rgba(15,13,11,0.42)', backdropFilter: 'blur(3px)' }}
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-sm rounded-2xl p-5 shadow-2xl"
        style={{ background: 'var(--white)', border: '1px solid var(--border-light)' }}
      >
        <div className="mb-4 flex items-start gap-3">
          <div
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full"
            style={{ color: 'var(--danger)', background: 'var(--danger-bg)' }}
            aria-hidden="true"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v3m0 4h.01M10.3 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.7 3.86a2 2 0 00-3.4 0z"/>
            </svg>
          </div>
          <div className="pt-0.5">
            <h2 id="confirm-dialog-title" className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
              {title}
            </h2>
            <p id="confirm-dialog-message" className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-3)' }}>
              {message}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50"
            style={{ color: 'var(--text-2)', background: 'var(--bg-2)' }}
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60"
            style={{ background: 'var(--danger)' }}
          >
            {busy ? 'Удаление...' : confirmLabel}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
