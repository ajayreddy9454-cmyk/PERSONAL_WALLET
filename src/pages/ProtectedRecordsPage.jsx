import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookUser,
  Images,
  KeyRound,
  Lock,
  PhoneCall,
  Plus,
  ShieldAlert,
  ShieldLock,
  StickyNote,
  Unlock,
  Users,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import EmptyState from '../components/ui/EmptyState';
import PasswordPromptModal from '../components/ui/PasswordPromptModal';
import Modal from '../components/ui/Modal';

export default function ProtectedRecordsPage() {
  const {
    vault,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    lockAll,
    changeRecordPassword,
    addNote,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const [promptState, setPromptState] = useState({ open: false, mode: 'unlock', record: null });
  const [newProtectedOpen, setNewProtectedOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    content: '',
    password: '',
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setNewProtectedOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const protectedItems = useMemo(() => {
    const items = [];

    vault.emergencyContacts
      .filter((x) => x.isProtected)
      .forEach((x) => {
        const p = unlockedPayloads[x.id] || {};
        items.push({
          id: x.id,
          entityType: 'emergency',
          rawRecord: x,
          title: x.name,
          category: 'Emergency Contacts',
          icon: PhoneCall,
          details: [
            { label: 'Phone', value: p.phone || '' },
            ...(p.email ? [{ label: 'Email', value: p.email }] : []),
            ...(p.address ? [{ label: 'Address', value: p.address }] : []),
            ...(p.notes ? [{ label: 'Notes', value: p.notes }] : []),
          ],
        });
      });

    vault.contactGroups
      .filter((x) => x.isProtected)
      .forEach((x) => {
        const p = unlockedPayloads[x.id] || {};
        items.push({
          id: x.id,
          entityType: 'group',
          rawRecord: x,
          title: x.name,
          category: 'Contact Groups',
          icon: Users,
          details: [
            ...(p.description ? [{ label: 'Description', value: p.description }] : []),
            {
              label: 'Contacts in Group',
              value: `${vault.contacts.filter((c) => c.groupId === x.id).length} contacts`,
            },
          ],
        });
      });

    vault.contacts
      .filter((x) => x.isProtected)
      .forEach((x) => {
        const p = unlockedPayloads[x.id] || {};
        items.push({
          id: x.id,
          entityType: 'contact',
          rawRecord: x,
          title: x.name,
          category: 'Contact Book',
          icon: BookUser,
          details: [
            { label: 'Phone', value: p.phone || '' },
            ...(p.email ? [{ label: 'Email', value: p.email }] : []),
            ...(p.notes ? [{ label: 'Notes', value: p.notes }] : []),
          ],
        });
      });

    vault.notes
      .filter((x) => x.isProtected)
      .forEach((x) => {
        const p = unlockedPayloads[x.id] || {};
        items.push({
          id: x.id,
          entityType: 'note',
          rawRecord: x,
          title: x.title,
          category: `Personal Notes · ${x.category}`,
          icon: StickyNote,
          details: [
            ...(p.description ? [{ label: 'Description', value: p.description }] : []),
            { label: 'Content', value: p.content || '' },
          ],
        });
      });

    vault.mediaItems
      .filter((x) => x.isProtected)
      .forEach((x) => {
        const p = unlockedPayloads[x.id] || {};
        items.push({
          id: x.id,
          entityType: 'media',
          rawRecord: x,
          title: x.title,
          category: `Photos & Videos · ${x.mediaType === 'video' ? 'Video' : 'Photo'}`,
          icon: Images,
          details: [
            { label: 'Type', value: x.mediaType },
            ...(x.sizeLabel ? [{ label: 'Size', value: x.sizeLabel }] : []),
            ...(p.notes ? [{ label: 'Notes', value: p.notes }] : []),
          ],
        });
      });

    return items;
  }, [vault, unlockedPayloads]);

  const handleCreateProtectedNote = async (e) => {
    e.preventDefault();
    if (!newForm.title.trim() || newForm.password.trim().length < 4) return;
    await addNote({
      title: newForm.title,
      category: 'General',
      description: 'Protected personal note',
      content: newForm.content,
      isProtected: true,
      protectionPassword: newForm.password.trim(),
    });
    setNewForm({ title: '', content: '', password: '' });
    setNewProtectedOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Protected Records</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Manage encrypted, password-locked contacts, notes, and photos/videos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {unlockedIds.size > 0 && (
            <button
              type="button"
              onClick={lockAll}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold text-amber-600 transition hover:bg-amber-500/10"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              <Lock className="h-4 w-4" />
              Lock All ({unlockedIds.size})
            </button>
          )}
          <button
            type="button"
            onClick={() => setNewProtectedOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#145C35]"
          >
            <Plus className="h-4 w-4" />
            New Protected Record
          </button>
        </div>
      </div>

      <div
        className="flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--mv-primary-light)',
          borderColor: 'var(--mv-border)',
        }}
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#16834A]" />
        <div>
          <strong className="text-sm">Zero-Plaintext Encryption:</strong> Protected records are
          encrypted client-side using AES-GCM (256-bit) with keys derived via PBKDF2 (SHA-256).
          Record passwords are never stored in Firestore.
        </div>
      </div>

      {protectedItems.length === 0 ? (
        <EmptyState
          icon={ShieldLock}
          title="No protected records"
          description="Mark any contact, group, note, or photo/video as password-protected to encrypt and manage it here."
          actionLabel="Create Protected Record"
          onAction={() => setNewProtectedOpen(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {protectedItems.map((item) => {
            const Icon = item.icon;
            const unlocked = unlockedIds.has(item.id);
            return (
              <article
                key={`${item.entityType}_${item.id}`}
                className="flex flex-col justify-between rounded-2xl border p-5 shadow-xs"
                style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: unlocked
                            ? 'var(--mv-primary-light)'
                            : 'var(--mv-warning-bg)',
                          color: unlocked ? 'var(--mv-primary)' : 'var(--mv-warning)',
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold">{item.title}</h2>
                        <p className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                          {item.category}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        unlocked
                          ? 'bg-emerald-500/15 text-[#16834A]'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {unlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  {unlocked ? (
                    <div
                      className="mt-4 space-y-2 rounded-xl border p-3.5 text-xs"
                      style={{
                        borderColor: 'var(--mv-border)',
                        backgroundColor: 'var(--mv-surface-alt)',
                      }}
                    >
                      {item.details.map((d, idx) => (
                        <div key={idx}>
                          <span className="font-semibold" style={{ color: 'var(--mv-text-muted)' }}>
                            {d.label}:{' '}
                          </span>
                          <span className="whitespace-pre-wrap">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      Content is encrypted. Enter the protection password to decrypt and view.
                    </p>
                  )}
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--mv-border)' }}
                >
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => lockRecord(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-500/10"
                      style={{ borderColor: 'var(--mv-border)' }}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Lock Again
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPromptState({ open: true, mode: 'unlock', record: item })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16834A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#145C35]"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Unlock
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPromptState({ open: true, mode: 'change', record: item })}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium hover:border-[#16834A]"
                    style={{ borderColor: 'var(--mv-border)' }}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Change Password
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PasswordPromptModal
        open={promptState.open}
        onClose={() => setPromptState({ open: false, mode: 'unlock', record: null })}
        mode={promptState.mode}
        recordTitle={promptState.record?.title}
        onUnlock={(pwd) => unlockRecordWithPassword(promptState.record.rawRecord, pwd)}
        onChangePassword={(curPwd, newPwd) =>
          changeRecordPassword(
            promptState.record.entityType,
            promptState.record.rawRecord,
            curPwd,
            newPwd
          )
        }
      />

      <Modal
        open={newProtectedOpen}
        onClose={() => setNewProtectedOpen(false)}
        title="Create Protected Record"
        subtitle="Creates an AES-GCM encrypted personal note"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateProtectedNote} className="space-y-3.5">
          <div>
            <label htmlFor="np-title" className="mb-1 block text-xs font-semibold">
              Record Title *
            </label>
            <input
              id="np-title"
              type="text"
              required
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
              className="mv-input"
              placeholder="e.g. Safe Locker Reference"
            />
          </div>
          <div>
            <label htmlFor="np-content" className="mb-1 block text-xs font-semibold">
              Protected Content *
            </label>
            <textarea
              id="np-content"
              rows={4}
              required
              value={newForm.content}
              onChange={(e) => setNewForm({ ...newForm, content: e.target.value })}
              className="mv-input"
              placeholder="Enter sensitive content to encrypt..."
            />
          </div>
          <div>
            <label htmlFor="np-pwd" className="mb-1 block text-xs font-semibold">
              Protection Password * (min 4 characters)
            </label>
            <input
              id="np-pwd"
              type="password"
              required
              minLength={4}
              value={newForm.password}
              onChange={(e) => setNewForm({ ...newForm, password: e.target.value })}
              className="mv-input"
              placeholder="Choose a strong protection password"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewProtectedOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Encrypt & Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
