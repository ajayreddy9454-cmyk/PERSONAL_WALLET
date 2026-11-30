import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookUser,
  Database,
  Images,
  Layers,
  Lock,
  PhoneCall,
  Plus,
  Search,
  ShieldLock,
  StickyNote,
  Users,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import { formatDateTime } from '../utils/formatters';

export default function DashboardPage() {
  const { vault, stats, openQuickAdd, setGlobalSearchOpen } = useVault();

  const summaryCards = [
    {
      label: 'Total Saved Records',
      value: stats.totalSaved,
      icon: Database,
      to: '/contacts',
      accent: 'bg-[#16834A] text-white',
    },
    {
      label: 'Emergency Contacts',
      value: stats.emergencyCount,
      icon: PhoneCall,
      to: '/emergency-contacts',
      accent: 'bg-emerald-600/15 text-[#16834A]',
    },
    {
      label: 'Contact Groups',
      value: stats.groupsCount,
      icon: Users,
      to: '/contacts',
      accent: 'bg-teal-600/15 text-teal-700 dark:text-teal-300',
    },
    {
      label: 'Photos & Videos',
      value: stats.mediaCount,
      icon: Images,
      to: '/media',
      accent: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    },
    {
      label: 'Personal Notes',
      value: stats.notesCount,
      icon: StickyNote,
      to: '/notes',
      accent: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    {
      label: 'Protected Records',
      value: stats.protectedCount,
      icon: ShieldLock,
      to: '/protected',
      accent: 'bg-slate-700/15 text-slate-700 dark:text-slate-300',
    },
  ];

  const recentlyAdded = [
    ...vault.emergencyContacts.map((x) => ({
      id: x.id,
      title: x.name,
      category: 'Emergency Contact',
      date: x.createdAt,
      route: '/emergency-contacts',
      isProtected: x.isProtected,
      icon: PhoneCall,
    })),
    ...vault.contacts.map((x) => ({
      id: x.id,
      title: x.name,
      category: 'Contact Book',
      date: x.createdAt,
      route: `/contacts?group=${x.groupId}`,
      isProtected: x.isProtected,
      icon: BookUser,
    })),
    ...vault.mediaItems.map((x) => ({
      id: x.id,
      title: x.title,
      category: x.mediaType === 'video' ? 'Video' : 'Photo',
      date: x.createdAt,
      route: '/media',
      isProtected: x.isProtected,
      icon: Images,
    })),
    ...vault.notes.map((x) => ({
      id: x.id,
      title: x.title,
      category: 'Personal Note',
      date: x.createdAt,
      route: '/notes',
      isProtected: x.isProtected,
      icon: StickyNote,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section
        className="flex flex-col justify-between gap-4 rounded-3xl border p-6 shadow-xs sm:flex-row sm:items-center"
        style={{
          backgroundColor: 'var(--mv-surface)',
          borderColor: 'var(--mv-border)',
        }}
      >
        <div>
          <p className="text-xs font-bold tracking-wider text-[#16834A] uppercase">
            ROYS · MyVault Workspace
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Welcome back, {vault.user.displayName}
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Everything important in your personal digital wallet is organized and ready.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition hover:border-[#16834A]"
            style={{
              borderColor: 'var(--mv-border)',
              backgroundColor: 'var(--mv-bg)',
            }}
          >
            <Search className="h-4 w-4 text-[#16834A]" />
            Search Vault
          </button>
          <Link
            to="/contacts?action=bulk"
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-[#16834A] transition hover:bg-[#E7F5E9] dark:hover:bg-[#1B2E22]"
            style={{ borderColor: '#16834A' }}
          >
            <Layers className="h-4 w-4" />
            Bulk Add Contacts
          </Link>
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
          >
            <Plus className="h-4 w-4" />
            Quick Add
          </button>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-2xl border p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#16834A] hover:shadow-md"
              style={{
                backgroundColor: 'var(--mv-surface)',
                borderColor: 'var(--mv-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowRight
                  className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                  style={{ color: 'var(--mv-primary)' }}
                />
              </div>
              <div className="mt-4 text-2xl font-extrabold tracking-tight">{card.value}</div>
              <div className="mt-0.5 text-xs font-medium" style={{ color: 'var(--mv-text-muted)' }}>
                {card.label}
              </div>
            </Link>
          );
        })}
      </section>

      {/* Recently Added & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          className="rounded-2xl border p-5 shadow-xs"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold">Recently Added Information</h2>
            <Link to="/contacts" className="text-xs font-semibold text-[#16834A] hover:underline">
              View all
            </Link>
          </div>
          <ul className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
            {recentlyAdded.map((item) => {
              const Icon = item.icon;
              return (
                <li key={`${item.category}_${item.id}`}>
                  <Link
                    to={item.route}
                    className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-[#E7F5E9]/50 dark:hover:bg-[#1B2E22]"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'var(--mv-primary-light)',
                        color: 'var(--mv-primary)',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold">{item.title}</span>
                        {item.isProtected && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                      </div>
                      <p className="truncate text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                        {item.category}
                      </p>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      {formatDateTime(item.date)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="rounded-2xl border p-5 shadow-xs"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
          }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#16834A]" />
              <h2 className="text-base font-bold">Recent Activity</h2>
            </div>
          </div>
          {vault.activityLog.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: 'var(--mv-text-muted)' }}>
              No recent activity yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {vault.activityLog.slice(0, 6).map((act) => (
                <li
                  key={act.id}
                  className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                  style={{
                    borderColor: 'var(--mv-border)',
                    backgroundColor: 'var(--mv-surface-alt)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {act.action}: <span className="font-semibold">{act.target}</span>
                    </p>
                    <p className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      {act.category}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px]" style={{ color: 'var(--mv-text-muted)' }}>
                    {formatDateTime(act.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
