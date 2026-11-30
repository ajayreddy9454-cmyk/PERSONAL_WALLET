import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Menu, Plus, Search, Shield } from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import Sidebar from './Sidebar';
import GlobalSearchModal from './GlobalSearchModal';
import QuickAddModal from './QuickAddModal';
import ConfirmDialog from '../ui/ConfirmDialog';
import ToastContainer from '../ui/ToastContainer';

export default function AppLayout() {
  const { vault, firebaseUser, resendVerification, dataLoading, setGlobalSearchOpen, openQuickAdd } = useVault();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);

  // Keyboard shortcut Ctrl+K / Cmd+K for Global Search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setGlobalSearchOpen]);

  return (
    <div className="flex min-h-dvh w-full" style={{ backgroundColor: 'var(--mv-bg)' }}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 hover:bg-black/5 md:hidden dark:hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2 md:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16834A] text-white">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-display text-sm font-extrabold text-[#16834A]">ROYS</span>
            </Link>

            {/* Search Bar Trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm transition hover:border-[#16834A] sm:flex sm:w-72 lg:w-96"
              style={{
                borderColor: 'var(--mv-border)',
                backgroundColor: 'var(--mv-bg)',
                color: 'var(--mv-text-muted)',
              }}
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate text-left">
                Search contacts, groups, notes, info...
              </span>
              <kbd
                className="hidden rounded-md border px-1.5 py-0.5 text-[11px] font-medium lg:inline-block"
                style={{ borderColor: 'var(--mv-border)' }}
              >
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Search vault"
              className="rounded-xl border p-2 sm:hidden"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => openQuickAdd()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16834A] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>

            <Link
              to="/settings"
              title="Profile & Settings"
              className="flex items-center gap-2.5 rounded-xl border py-1 pr-3 pl-1.5 transition hover:border-[#16834A]"
              style={{
                borderColor: 'var(--mv-border)',
                backgroundColor: 'var(--mv-surface-alt)',
              }}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16834A] text-xs font-bold text-white">
                {vault.user.avatarInitials}
              </div>
              <span className="hidden text-sm font-medium md:inline">{vault.user.displayName}</span>
            </Link>
          </div>
        </header>

        {/* Email Verification Banner */}
        {firebaseUser && !firebaseUser.emailVerified && !verifyBannerDismissed && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            <span>
              Please verify your email address (<strong>{firebaseUser.email}</strong>) to secure
              your account.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  await firebaseUser.reload();
                  if (firebaseUser.emailVerified) {
                    window.location.reload();
                  }
                }}
                className="font-semibold text-[#16834A] underline"
              >
                I&apos;ve verified — Refresh
              </button>
              <button
                type="button"
                onClick={resendVerification}
                className="font-semibold text-[#16834A] underline"
              >
                Resend verification email
              </button>
              <button
                type="button"
                onClick={() => setVerifyBannerDismissed(true)}
                className="opacity-70 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {dataLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#16834A] border-t-transparent" />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <GlobalSearchModal />
      <QuickAddModal />
      <ConfirmDialog />
      <ToastContainer />
    </div>
  );
}
