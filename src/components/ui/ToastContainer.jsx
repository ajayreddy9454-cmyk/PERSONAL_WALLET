import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { useVault } from '../../context/VaultContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useVault();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-2 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all"
            style={{
              backgroundColor: 'var(--mv-surface)',
              borderColor: isError
                ? 'var(--mv-danger)'
                : isInfo
                  ? 'var(--mv-border)'
                  : 'var(--mv-primary)',
              color: 'var(--mv-text)',
            }}
          >
            {isError ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
            ) : isInfo ? (
              <Info className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16834A]" />
            )}
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 opacity-60 transition hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
