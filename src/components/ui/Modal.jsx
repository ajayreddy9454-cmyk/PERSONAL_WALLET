import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible native <dialog> modal wrapper.
 * Uses showModal() for focus containment, top-layer rendering, and Esc dismissal.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  lightDismiss = true,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={lightDismiss ? 'any' : 'closerequest'}
      onPointerDown={(e) => {
        if (!lightDismiss || !dialogRef.current) return;
        pressedOutsideRef.current = isOutside(e, dialogRef.current);
      }}
      onPointerUp={(e) => {
        if (!lightDismiss || !dialogRef.current) return;
        if (pressedOutsideRef.current && isOutside(e, dialogRef.current)) {
          onClose?.();
        }
        pressedOutsideRef.current = false;
      }}
      className={`w-full ${maxWidth} rounded-2xl shadow-2xl`}
    >
      {open && (
        <div
          className="flex max-h-[88dvh] flex-col overflow-hidden rounded-2xl border"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
            color: 'var(--mv-text)',
          }}
        >
          <div
            className="flex items-start justify-between gap-4 border-b px-6 py-4"
            style={{ borderColor: 'var(--mv-border)' }}
          >
            <div>
              <h1 id={titleId} className="text-lg font-bold tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="rounded-lg p-1.5 transition hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: 'var(--mv-text-muted)' }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
