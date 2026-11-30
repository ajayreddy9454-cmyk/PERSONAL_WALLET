import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import Modal from './Modal';

export default function PasswordPromptModal({
  open,
  onClose,
  mode = 'unlock', // 'unlock' | 'change'
  recordTitle,
  onUnlock, // async (password) => void
  onChangePassword, // async (currentPassword, newPassword) => void
}) {
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const resetAndClose = () => {
    setPassword('');
    setNewPassword('');
    setError('');
    setShowPwd(false);
    setSubmitting(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'unlock') {
        await onUnlock?.(password);
        resetAndClose();
      } else if (mode === 'change') {
        if (!newPassword.trim() || newPassword.trim().length < 4) {
          setError('New protection password must be at least 4 characters.');
          setSubmitting(false);
          return;
        }
        await onChangePassword?.(password, newPassword.trim());
        resetAndClose();
      }
    } catch (err) {
      setError(err?.message || 'Incorrect protection password.');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={mode === 'unlock' ? 'Unlock Protected Record' : 'Change Protection Password'}
      subtitle={recordTitle}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--mv-primary-light)',
            borderColor: 'var(--mv-border)',
            color: 'var(--mv-text)',
          }}
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16834A]" />
          <span>
            End-to-end client encryption: Your record is encrypted with AES-GCM using a key derived
            from your password (PBKDF2). Passwords are never stored in Firestore.
          </span>
        </div>

        <div>
          <label htmlFor="prot-current-pwd" className="mb-1.5 block text-sm font-medium">
            {mode === 'unlock' ? 'Protection Password' : 'Current Password'}
          </label>
          <div className="relative">
            <input
              id="prot-current-pwd"
              type={showPwd ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter protection password"
              className="mv-input pr-10"
              autoFocus
              required
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-2.5 flex items-center text-gray-500 hover:text-gray-700"
            >
              {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mode === 'change' && (
          <div>
            <label htmlFor="prot-new-pwd" className="mb-1.5 block text-sm font-medium">
              New Protection Password
            </label>
            <input
              id="prot-new-pwd"
              type={showPwd ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 4 characters"
              className="mv-input"
              required
              minLength={4}
            />
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={resetAndClose}
            disabled={submitting}
            className="rounded-xl border px-4 py-2 text-sm font-medium transition hover:opacity-85"
            style={{
              borderColor: 'var(--mv-border)',
              backgroundColor: 'var(--mv-surface-alt)',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#145C35] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? 'Verifying...'
              : mode === 'unlock'
                ? 'Unlock Record'
                : 'Update Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
