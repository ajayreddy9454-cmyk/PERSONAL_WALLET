import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useVault } from '../../context/VaultContext';

export default function ConfirmDialog() {
  const { confirmState, closeConfirm } = useVault();
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmState.open && !dialog.open) {
      dialog.showModal();
    } else if (!confirmState.open && dialog.open) {
      dialog.close();
    }
  }, [confirmState.open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      dialog.returnValue = '';
      closeConfirm();
    };
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [closeConfirm]);

  const handleConfirm = () => {
    confirmState.onConfirm?.();
    closeConfirm();
  };

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} className="w-full max-w-md rounded-2xl shadow-2xl">
      {confirmState.open && (
        <div
          className="rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
            color: 'var(--mv-text)',
          }}
        >
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor:
                  confirmState.tone === 'danger' ? 'var(--mv-danger-bg)' : 'var(--mv-warning-bg)',
                color: confirmState.tone === 'danger' ? 'var(--mv-danger)' : 'var(--mv-warning)',
              }}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h1 id={titleId} className="text-base font-bold">
                {confirmState.title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--mv-text-muted)' }}>
                {confirmState.message}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={closeConfirm}
              className="rounded-xl border px-4 py-2 text-sm font-medium transition hover:opacity-85"
              style={{
                borderColor: 'var(--mv-border)',
                backgroundColor: 'var(--mv-surface-alt)',
                color: 'var(--mv-text)',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              style={{
                backgroundColor:
                  confirmState.tone === 'danger' ? '#DC2626' : 'var(--mv-primary)',
              }}
            >
              {confirmState.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
