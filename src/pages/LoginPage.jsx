import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Lock, Shield, UserPlus } from 'lucide-react';
import { useVault } from '../context/VaultContext';
import { firebaseConfigError, isFirebaseConfigured } from '../firebase';
import Modal from '../components/ui/Modal';

export default function LoginPage({ initialMode = 'login' }) {
  const { login, register, sendPasswordReset } = useVault();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const res = await register(fullName, email, password);
      setSubmitting(false);
      if (res.ok) {
        navigate('/', { replace: true });
      } else {
        setError(res.error);
      }
      return;
    }

    setSubmitting(true);
    const res = await login(email, password, rememberMe);
    setSubmitting(false);
    if (res.ok) {
      navigate('/', { replace: true });
    } else {
      setError(res.error);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setResetStatus('');
    const res = await sendPasswordReset(resetEmail);
    if (res.ok) {
      setResetStatus('Password reset email sent. Please check your inbox.');
    } else {
      setResetStatus(res.error);
    }
  };

  return (
    <div
      className="flex min-h-dvh items-center justify-center px-4 py-10"
      style={{ backgroundColor: 'var(--mv-bg)' }}
    >
      <div
        className="grid w-full max-w-4xl overflow-hidden rounded-3xl border shadow-xl lg:grid-cols-2"
        style={{
          backgroundColor: 'var(--mv-surface)',
          borderColor: 'var(--mv-border)',
        }}
      >
        {/* Left Branding Panel — Clean Centered Logo */}
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-[#16834A] to-[#145C35] p-10 text-center text-white">
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/15 shadow-lg ring-1 ring-white/25 backdrop-blur-xs">
            <Shield className="h-12 w-12 text-white" strokeWidth={1.8} />
          </div>
          <h1 className="font-display mt-6 text-4xl font-extrabold tracking-tight">ROYS</h1>
          <span className="mt-2 inline-flex items-center rounded-full bg-white/15 px-4 py-1 text-xs font-semibold tracking-widest uppercase ring-1 ring-white/20">
            MyVault
          </span>
        </div>

        {/* Right Sign-in / Register Form */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          {!isFirebaseConfigured && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{firebaseConfigError}</span>
            </div>
          )}

          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">
              {mode === 'login' ? 'Sign in to ROYS' : 'Create your MyVault account'}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
              {mode === 'login'
                ? 'Access your personal MyVault workspace'
                : 'Register with your email and password'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="mb-1.5 block text-sm font-medium">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="mv-input"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium">
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mv-input"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="text-sm font-medium">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetStatus('');
                      setForgotOpen(true);
                    }}
                    className="text-xs font-semibold text-[#16834A] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  enterKeyHint={mode === 'login' ? 'done' : 'next'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mv-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-3 flex items-center opacity-60 hover:opacity-100"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-confirm-password" className="mb-1.5 block text-sm font-medium">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mv-input"
                />
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#16834A]"
                  />
                  <span>Remember me</span>
                </label>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16834A] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35] disabled:opacity-60"
            >
              {mode === 'login' ? (
                <>
                  <Lock className="h-4 w-4" />
                  {submitting ? 'Signing In...' : 'Sign In'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Creating Account...' : 'Create Account'}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            {mode === 'login' ? (
              <>
                New to ROYS · MyVault?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#16834A] hover:underline"
                >
                  Create account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#16834A] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="We will send a password reset link to your email"
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePasswordReset} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="mb-1.5 block text-sm font-medium">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="you@example.com"
              className="mv-input"
              autoFocus
            />
          </div>

          {resetStatus && (
            <p className="rounded-xl bg-[#E7F5E9] px-3 py-2 text-xs font-medium text-[#145C35]">
              {resetStatus}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Close
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145C35]"
            >
              Send Reset Email
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
