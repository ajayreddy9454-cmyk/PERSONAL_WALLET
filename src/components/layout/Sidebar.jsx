import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PhoneCall,
  BookUser,
  StickyNote,
  Images,
  ShieldLock,
  Star,
  Settings,
  LogOut,
  Shield,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useVault } from '../../context/VaultContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/emergency-contacts', label: 'Emergency Contacts', icon: PhoneCall },
  { to: '/contacts', label: 'Contact Book', icon: BookUser },
  { to: '/notes', label: 'Personal Notes', icon: StickyNote },
  { to: '/media', label: 'Photos & Videos', icon: Images },
  { to: '/protected', label: 'Protected Records', icon: ShieldLock },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { logout, stats } = useVault();

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div
        className="flex h-16 items-center justify-between border-b px-4"
        style={{ borderColor: 'var(--mv-border)' }}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16834A] text-white shadow-sm">
            <Shield className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-display truncate text-base font-extrabold tracking-tight text-[#16834A]">
                ROYS <span className="font-semibold text-current opacity-80">· MyVault</span>
              </div>
              <div className="truncate text-[11px]" style={{ color: 'var(--mv-text-muted)' }}>
                Digital Info Wallet
              </div>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 transition hover:bg-black/5 lg:inline-flex dark:hover:bg-white/10"
            style={{ color: 'var(--mv-text-muted)' }}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badge =
            item.to === '/protected' && stats.protectedCount > 0 ? stats.protectedCount : null;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={isMobile ? onCloseMobile : undefined}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#16834A] text-white shadow-sm'
                    : 'hover:bg-[#E7F5E9] hover:text-[#145C35] dark:hover:bg-[#1B2E22] dark:hover:text-emerald-300'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {badge !== null && (
                    <span className="rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-semibold dark:bg-white/15">
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t p-3" style={{ borderColor: 'var(--mv-border)' }}>
        <button
          type="button"
          onClick={logout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r transition-all duration-200 md:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
        style={{
          backgroundColor: 'var(--mv-surface)',
          borderColor: 'var(--mv-border)',
        }}
      >
        <div className="sticky top-0 h-dvh">{navContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            className="relative z-50 w-72 max-w-[85vw] border-r shadow-2xl"
            style={{
              backgroundColor: 'var(--mv-surface)',
              borderColor: 'var(--mv-border)',
            }}
          >
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
