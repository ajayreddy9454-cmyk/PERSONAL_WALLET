import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookUser, Images, Lock, PhoneCall, Search, StickyNote, Users } from 'lucide-react';
import Modal from '../ui/Modal';
import { useVault } from '../../context/VaultContext';

export default function GlobalSearchModal() {
  const { vault, globalSearchOpen, setGlobalSearchOpen } = useVault();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches = [];

    vault.emergencyContacts.forEach((c) => {
      if (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.relationship.toLowerCase().includes(q)
      ) {
        matches.push({
          id: c.id,
          title: c.name,
          subtitle: `${c.relationship} · ${c.phone}`,
          category: 'Emergency Contacts',
          route: '/emergency-contacts',
          isProtected: c.isProtected,
          icon: PhoneCall,
        });
      }
    });

    vault.contactGroups.forEach((g) => {
      if (g.name.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)) {
        matches.push({
          id: g.id,
          title: g.name,
          subtitle: g.description || 'Contact group',
          category: 'Contact Groups',
          route: `/contacts?group=${g.id}`,
          isProtected: g.isProtected,
          icon: Users,
        });
      }
    });

    vault.contacts.forEach((c) => {
      if (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.notes && c.notes.toLowerCase().includes(q))
      ) {
        matches.push({
          id: c.id,
          title: c.name,
          subtitle: c.isProtected ? 'Protected Contact' : c.phone,
          category: 'Contact Book',
          route: `/contacts?group=${c.groupId}`,
          isProtected: c.isProtected,
          icon: BookUser,
        });
      }
    });

    vault.notes.forEach((n) => {
      if (
        n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        (!n.isProtected && n.content.toLowerCase().includes(q))
      ) {
        matches.push({
          id: n.id,
          title: n.title,
          subtitle: `${n.category} · ${n.isProtected ? 'Protected Note' : n.description || 'Note'}`,
          category: 'Personal Notes',
          route: '/notes',
          isProtected: n.isProtected,
          icon: StickyNote,
        });
      }
    });

    vault.mediaItems.forEach((m) => {
      if (
        m.title.toLowerCase().includes(q) ||
        (m.notes && m.notes.toLowerCase().includes(q))
      ) {
        matches.push({
          id: m.id,
          title: m.title,
          subtitle: `${m.mediaType === 'video' ? 'Video' : 'Photo'}${m.sizeLabel ? ` · ${m.sizeLabel}` : ''}`,
          category: 'Photos & Videos',
          route: '/media',
          isProtected: m.isProtected,
          icon: Images,
        });
      }
    });

    return matches.slice(0, 20);
  }, [query, vault]);

  const handleSelect = (item) => {
    setGlobalSearchOpen(false);
    setQuery('');
    navigate(item.route);
  };

  return (
    <Modal
      open={globalSearchOpen}
      onClose={() => setGlobalSearchOpen(false)}
      title="Search MyVault"
      subtitle="Find contacts, phone numbers, groups, notes, and photos/videos"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--mv-text-muted)' }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a name, phone number, group, or keyword..."
            className="mv-input pl-10"
            autoFocus
          />
        </div>

        {!query.trim() ? (
          <p className="py-6 text-center text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Start typing to search across all saved records in ROYS · MyVault.
          </p>
        ) : results.length === 0 ? (
          <p className="py-6 text-center text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            No matching records found for "{query}".
          </p>
        ) : (
          <ul className="divide-y rounded-xl border" style={{ borderColor: 'var(--mv-border)' }}>
            {results.map((item) => {
              const Icon = item.icon;
              return (
                <li key={`${item.category}_${item.id}`}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#E7F5E9]/60 dark:hover:bg-[#1B2E22]"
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
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">{item.title}</span>
                        {item.isProtected && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                      </div>
                      <p className="truncate text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                        {item.subtitle}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--mv-surface-alt)',
                        color: 'var(--mv-primary)',
                      }}
                    >
                      {item.category}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
