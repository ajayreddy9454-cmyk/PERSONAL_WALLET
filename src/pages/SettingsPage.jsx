import { useState } from 'react';
import {
  Bell,
  CloudUpload,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';

export default function SettingsPage() {
  const {
    vault,
    theme,
    setTheme,
    updateProfile,
    updateNotifications,
    localSnapshot,
    importLocalDataToCloud,
    requestConfirm,
    logout,
  } = useVault();

  const [displayName, setDisplayName] = useState(vault.user.displayName);

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    updateProfile({ displayName: displayName.trim() });
  };

  const themeOptions = [
    { id: 'system', label: 'System Default', icon: Monitor },
    { id: 'light', label: 'Light Mode', icon: Sun },
    { id: 'dark', label: 'Dark Mode', icon: Moon },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
          Manage your ROYS · MyVault profile, theme, notifications, and cloud account.
        </p>
      </div>

      {/* Profile Section */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
      >
        <div className="mb-4 flex items-center gap-2.5">
          <User className="h-5 w-5 text-[#16834A]" />
          <h2 className="text-base font-bold">Profile Information</h2>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#16834A] text-lg font-extrabold text-white">
              {vault.user.avatarInitials}
            </div>
            <div>
              <div className="text-sm font-bold">{vault.user.displayName}</div>
              <div className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                {vault.user.email} · {vault.user.role}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="mb-1 block text-xs font-semibold">
                Display Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mv-input"
              />
            </div>
            <div>
              <label htmlFor="set-email" className="mb-1 block text-xs font-semibold">
                Email Address (Firebase Auth)
              </label>
              <input
                id="set-email"
                type="email"
                disabled
                value={vault.user.email}
                className="mv-input opacity-70"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145C35]"
            >
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Theme Preferences */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
      >
        <div className="mb-4 flex items-center gap-2.5">
          <Sun className="h-5 w-5 text-[#16834A]" />
          <h2 className="text-base font-bold">Theme Preferences</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold transition ${
                  active ? 'border-[#16834A] bg-[#16834A] text-white' : 'hover:border-[#16834A]'
                }`}
                style={
                  active
                    ? undefined
                    : { borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notification Preferences */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
      >
        <div className="mb-4 flex items-center gap-2.5">
          <Bell className="h-5 w-5 text-[#16834A]" />
          <h2 className="text-base font-bold">Notification Preferences</h2>
        </div>

        <div className="space-y-3">
          {[
            {
              key: 'activityAlerts',
              label: 'Activity & Save Confirmations',
              desc: 'Show toast confirmations when records are saved or updated in Firestore.',
            },
            {
              key: 'securityReminders',
              label: 'Protected Record Reminders',
              desc: 'Remind to re-lock encrypted records after viewing.',
            },
            {
              key: 'weeklyDigest',
              label: 'Weekly Vault Summary',
              desc: 'Opt-in preference saved in your user profile.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-3.5"
              style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
            >
              <div>
                <div className="text-sm font-semibold">{item.label}</div>
                <div className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                  {item.desc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(vault.notifications[item.key])}
                onChange={(e) => updateNotifications({ [item.key]: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Opt-in Local Data Migration (Only shown if local data exists) */}
      {localSnapshot && (
        <section
          className="rounded-2xl border p-6 shadow-xs"
          style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
        >
          <div className="mb-2 flex items-center gap-2.5">
            <CloudUpload className="h-5 w-5 text-[#16834A]" />
            <h2 className="text-base font-bold">Local Browser Data Detected</h2>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--mv-text-muted)' }}>
            Found {localSnapshot.totalCount} saved records in this browser's local storage. Your
            local data has not been deleted or automatically uploaded. You can optionally import it
            into your Firebase account below.
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Import Local Data to Cloud?',
                  message: `This will copy ${localSnapshot.totalCount} local records into your Firebase Firestore account.`,
                  confirmLabel: 'Import to Cloud',
                  tone: 'warning',
                  onConfirm: importLocalDataToCloud,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145C35]"
            >
              <CloudUpload className="h-4 w-4" />
              Import Local Records to Cloud
            </button>
          </div>
        </section>
      )}

      {/* Account & Security */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
      >
        <div className="mb-3 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#16834A]" />
          <h2 className="text-base font-bold">Cloud Security & Account</h2>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--mv-text-muted)' }}>
          Connected to Firebase project <code>myvault-70fab</code>. Your data is isolated by your
          unique Authentication UID, and protected records are encrypted client-side with AES-GCM.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </section>
    </div>
  );
}
