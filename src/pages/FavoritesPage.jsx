import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookUser, Images, PhoneCall, Star, StickyNote, Users } from 'lucide-react';
import { useVault } from '../context/VaultContext';
import EmptyState from '../components/ui/EmptyState';

export default function FavoritesPage() {
  const {
    vault,
    updateEmergencyContact,
    updateContact,
    updateContactGroup,
    updateNote,
    updateMediaItem,
  } = useVault();

  const [filter, setFilter] = useState('All');

  const favorites = useMemo(() => {
    const list = [];

    vault.emergencyContacts
      .filter((x) => x.isFavorite)
      .forEach((x) =>
        list.push({
          id: x.id,
          type: 'Contacts',
          title: x.name,
          subtitle: `${x.folder || 'Family'} · ${x.relationship || x.phone}`,
          route: '/emergency-contacts',
          icon: PhoneCall,
          unfavorite: () => updateEmergencyContact(x.id, { isFavorite: false }),
        })
      );

    vault.contactGroups
      .filter((x) => x.isFavorite)
      .forEach((x) =>
        list.push({
          id: x.id,
          type: 'Contact Groups',
          title: x.name,
          subtitle: x.description || 'Contact group',
          route: `/contacts?group=${x.id}`,
          icon: Users,
          unfavorite: () => updateContactGroup(x.id, { isFavorite: false }),
        })
      );

    vault.contacts
      .filter((x) => x.isFavorite)
      .forEach((x) =>
        list.push({
          id: x.id,
          type: 'Contacts',
          title: x.name,
          subtitle: x.isProtected ? 'Protected Contact' : x.phone,
          route: `/contacts?group=${x.groupId}`,
          icon: BookUser,
          unfavorite: () => updateContact(x.id, { isFavorite: false }),
        })
      );

    vault.notes
      .filter((x) => x.isFavorite)
      .forEach((x) =>
        list.push({
          id: x.id,
          type: 'Personal Notes',
          title: x.title,
          subtitle: x.category,
          route: '/notes',
          icon: StickyNote,
          unfavorite: () => updateNote(x.id, { isFavorite: false }),
        })
      );

    vault.mediaItems
      .filter((x) => x.isFavorite)
      .forEach((x) =>
        list.push({
          id: x.id,
          type: 'Photos & Videos',
          title: x.title,
          subtitle: x.mediaType === 'video' ? 'Video' : 'Photo',
          route: '/media',
          icon: Images,
          unfavorite: () => updateMediaItem(x.id, { isFavorite: false }),
        })
      );

    return list;
  }, [
    vault,
    updateEmergencyContact,
    updateContactGroup,
    updateContact,
    updateNote,
    updateMediaItem,
  ]);

  const filterTypes = [
    'All',
    'Contacts',
    'Contact Groups',
    'Contact Book',
    'Personal Notes',
    'Photos & Videos',
  ];
  const visible = filter === 'All' ? favorites : favorites.filter((f) => f.type === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Favorites</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
          Quick access to all starred contacts, groups, notes, and photos/videos.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filterTypes.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === t ? 'bg-[#16834A] text-white' : 'border hover:border-[#16834A]'
            }`}
            style={
              filter === t
                ? undefined
                : { borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }
            }
          >
            {t}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No favorite records yet"
          description="Click the star icon on any contact, contact group, note, or photo/video to pin it here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.type}_${item.id}`}
                className="flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-xs transition hover:border-[#16834A]/60"
                style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
              >
                <Link to={item.route} className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--mv-primary-light)',
                      color: 'var(--mv-primary)',
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[#16834A]">{item.type}</span>
                    <h2 className="truncate text-sm font-bold">{item.title}</h2>
                    <p className="truncate text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      {item.subtitle}
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={item.unfavorite}
                  aria-label="Remove from favorites"
                  className="rounded-lg p-1.5 hover:bg-black/5"
                >
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
