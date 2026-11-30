import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Folder,
  FolderPlus,
  LayoutGrid,
  List,
  Lock,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import PasswordPromptModal from '../components/ui/PasswordPromptModal';

const DEFAULT_FOLDERS = ['Family', 'Friends', 'Professional'];

const EMPTY_FORM = {
  name: '',
  relationship: '',
  folder: 'Family',
  phone: '',
  altPhone: '',
  email: '',
  address: '',
  notes: '',
  isFavorite: false,
  isProtected: false,
  protectionPassword: '',
};

export default function EmergencyContactsPage() {
  const {
    vault,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    addEmergencyContact,
    updateEmergencyContact,
    deleteRecord,
    requestConfirm,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeFolder, setActiveFolder] = useState('All');
  const [customFolders, setCustomFolders] = useState([]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [unlockTarget, setUnlockTarget] = useState(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditingId(null);
      setForm({
        ...EMPTY_FORM,
        folder: activeFolder !== 'All' ? activeFolder : 'Family',
      });
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, activeFolder]);

  const folders = useMemo(() => {
    const set = new Set([...DEFAULT_FOLDERS, ...customFolders]);
    vault.emergencyContacts.forEach((c) => {
      if (c.folder && c.folder.trim()) set.add(c.folder.trim());
    });
    return Array.from(set);
  }, [vault.emergencyContacts, customFolders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vault.emergencyContacts.filter((c) => {
      const folder = c.folder || 'Family';
      if (activeFolder !== 'All' && folder !== activeFolder) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.relationship && c.relationship.toLowerCase().includes(q)) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        folder.toLowerCase().includes(q)
      );
    });
  }, [vault.emergencyContacts, activeFolder, search]);

  const openNew = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      folder: activeFolder !== 'All' ? activeFolder : 'Family',
    });
    setModalOpen(true);
  };

  const openEdit = (contact) => {
    const payload = unlockedPayloads[contact.id] || {};
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      relationship: contact.relationship || '',
      folder: contact.folder || 'Family',
      phone: payload.phone ?? contact.phone,
      altPhone: payload.altPhone ?? (contact.altPhone || ''),
      email: payload.email ?? (contact.email || ''),
      address: payload.address ?? (contact.address || ''),
      notes: payload.notes ?? (contact.notes || ''),
      isFavorite: contact.isFavorite,
      isProtected: contact.isProtected,
      protectionPassword: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    if (editingId) {
      await updateEmergencyContact(editingId, form);
    } else {
      await addEmergencyContact(form);
    }
    setModalOpen(false);
  };

  const handleCreateFolder = (e) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    if (!folders.includes(clean)) {
      setCustomFolders((prev) => [...prev, clean]);
    }
    setActiveFolder(clean);
    setNewFolderName('');
    setNewFolderOpen(false);
  };

  const handleDelete = (contact) => {
    requestConfirm({
      title: 'Delete Contact?',
      message: `"${contact.name}" will be permanently removed.`,
      confirmLabel: 'Delete',
      onConfirm: () => deleteRecord('emergency', contact.id),
    });
  };

  const isUnlocked = (c) => !c.isProtected || unlockedIds.has(c.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Contacts</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Organize contacts into Family, Friends, Professional, or custom folders with one-tap calling.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNewFolderOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition hover:border-[#16834A]"
            style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }}
          >
            <FolderPlus className="h-4 w-4 text-[#16834A]" />
            New Folder
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
          >
            <Plus className="h-4 w-4" />
            Add Contact
          </button>
        </div>
      </div>

      {/* Folder / File Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveFolder('All')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            activeFolder === 'All'
              ? 'bg-[#16834A] text-white shadow-xs'
              : 'border hover:border-[#16834A]'
          }`}
          style={
            activeFolder === 'All'
              ? undefined
              : { borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }
          }
        >
          <span>All</span>
          <span className="opacity-75">({vault.emergencyContacts.length})</span>
        </button>

        {folders.map((folder) => {
          const count = vault.emergencyContacts.filter(
            (c) => (c.folder || 'Family') === folder
          ).length;
          const active = activeFolder === folder;
          return (
            <button
              key={folder}
              type="button"
              onClick={() => setActiveFolder(folder)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#16834A] text-white shadow-xs'
                  : 'border hover:border-[#16834A]'
              }`}
              style={
                active
                  ? undefined
                  : { borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }
              }
            >
              <Folder className="h-3.5 w-3.5" />
              <span>{folder}</span>
              <span className="opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--mv-text-muted)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, relationship, phone..."
            className="mv-input pl-10"
          />
        </div>

        <div
          className="inline-flex self-start rounded-xl border p-1"
          style={{
            borderColor: 'var(--mv-border)',
            backgroundColor: 'var(--mv-surface)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'cards' ? 'bg-[#16834A] text-white' : ''
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'table' ? 'bg-[#16834A] text-white' : ''
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title={activeFolder === 'All' ? 'No contacts found' : `No contacts in ${activeFolder}`}
          description={
            search
              ? 'Try adjusting your search filter.'
              : `Add contacts to your ${activeFolder === 'All' ? '' : `${activeFolder} `}folder.`
          }
          actionLabel={!search ? 'Add Contact' : undefined}
          onAction={!search ? openNew : undefined}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((rawContact) => {
            const unlocked = isUnlocked(rawContact);
            const contact =
              unlocked && unlockedPayloads[rawContact.id]
                ? { ...rawContact, ...unlockedPayloads[rawContact.id] }
                : rawContact;
            const folderLabel = contact.folder || 'Family';

            return (
              <article
                key={contact.id}
                className="flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition hover:border-[#16834A]/60 hover:shadow-md"
                style={{
                  backgroundColor: 'var(--mv-surface)',
                  borderColor: 'var(--mv-border)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold">{contact.name}</h2>
                        {contact.isProtected && (
                          <Lock className="h-3.5 w-3.5 text-amber-600" title="Password Protected" />
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--mv-primary-light)',
                            color: 'var(--mv-primary)',
                          }}
                        >
                          <Folder className="h-3 w-3" />
                          {folderLabel}
                        </span>
                        {contact.relationship && (
                          <span
                            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
                            style={{
                              backgroundColor: 'var(--mv-surface-alt)',
                              color: 'var(--mv-text-muted)',
                            }}
                          >
                            {contact.relationship}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateEmergencyContact(contact.id, { isFavorite: !contact.isFavorite })
                      }
                      aria-label={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                      className="rounded-lg p-1.5 transition hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          contact.isFavorite
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-400'
                        }`}
                      />
                    </button>
                  </div>

                  {!unlocked ? (
                    <div
                      className="mt-4 rounded-xl border p-4 text-center"
                      style={{
                        borderColor: 'var(--mv-border)',
                        backgroundColor: 'var(--mv-surface-alt)',
                      }}
                    >
                      <Lock className="mx-auto h-5 w-5 text-amber-600" />
                      <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--mv-text-muted)' }}>
                        This contact is password protected.
                      </p>
                      <button
                        type="button"
                        onClick={() => setUnlockTarget(contact)}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#16834A] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Unlock to View
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 shrink-0 text-[#16834A]" />
                        <span className="font-semibold">{contact.phone}</span>
                        {contact.altPhone && (
                          <span className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                            / {contact.altPhone}
                          </span>
                        )}
                      </div>
                      {contact.email && (
                        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{contact.email}</span>
                        </div>
                      )}
                      {contact.address && (
                        <div className="flex items-start gap-2 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{contact.address}</span>
                        </div>
                      )}
                      {contact.notes && (
                        <p
                          className="mt-2 rounded-xl p-2.5 text-xs leading-relaxed"
                          style={{
                            backgroundColor: 'var(--mv-surface-alt)',
                            color: 'var(--mv-text-muted)',
                          }}
                        >
                          {contact.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center justify-between gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--mv-border)' }}
                >
                  {unlocked ? (
                    <a
                      href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16834A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#145C35]"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Call Now
                    </a>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      Locked
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    {contact.isProtected && unlocked && (
                      <button
                        type="button"
                        onClick={() => lockRecord(contact.id)}
                        title="Lock contact"
                        className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-500/10"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                    )}
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => openEdit(contact)}
                        aria-label={`Edit ${contact.name}`}
                        className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(contact)}
                      aria-label={`Delete ${contact.name}`}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div
          className="overflow-x-auto rounded-2xl border shadow-xs"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
          }}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs uppercase"
                style={{
                  borderColor: 'var(--mv-border)',
                  backgroundColor: 'var(--mv-surface-alt)',
                  color: 'var(--mv-text-muted)',
                }}
              >
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Folder</th>
                <th className="px-4 py-3">Relationship</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
              {filtered.map((rawContact) => {
                const unlocked = isUnlocked(rawContact);
                const contact =
                  unlocked && unlockedPayloads[rawContact.id]
                    ? { ...rawContact, ...unlockedPayloads[rawContact.id] }
                    : rawContact;
                return (
                  <tr key={contact.id}>
                    <td className="px-4 py-3 font-semibold">{contact.name}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#16834A]">
                      {contact.folder || 'Family'}
                    </td>
                    <td className="px-4 py-3">{contact.relationship || '—'}</td>
                    <td className="px-4 py-3">
                      {unlocked ? (
                        <a
                          href={`tel:${contact.phone}`}
                          className="font-medium text-[#16834A] hover:underline"
                        >
                          {contact.phone}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setUnlockTarget(contact)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600"
                        >
                          <Lock className="h-3.5 w-3.5" /> Unlock
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateEmergencyContact(contact.id, { isFavorite: !contact.isFavorite })
                          }
                          className="rounded-lg p-1.5"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              contact.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                            }`}
                          />
                        </button>
                        {unlocked && (
                          <button
                            type="button"
                            onClick={() => openEdit(contact)}
                            className="rounded-lg p-1.5 hover:bg-black/5"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(contact)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Contact' : 'Add Contact'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="em-name" className="mb-1 block text-xs font-semibold">
                Contact Name *
              </label>
              <input
                id="em-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mv-input"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label htmlFor="em-folder" className="mb-1 block text-xs font-semibold">
                Folder / Category
              </label>
              <select
                id="em-folder"
                value={form.folder}
                onChange={(e) => setForm({ ...form, folder: e.target.value })}
                className="mv-input"
              >
                {folders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="em-rel" className="mb-1 block text-xs font-semibold">
                Relationship / Role
              </label>
              <input
                id="em-rel"
                type="text"
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                className="mv-input"
                placeholder="Brother / Colleague / Friend"
              />
            </div>
            <div>
              <label htmlFor="em-phone" className="mb-1 block text-xs font-semibold">
                Phone Number *
              </label>
              <input
                id="em-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mv-input"
                placeholder="9876543210"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="em-alt" className="mb-1 block text-xs font-semibold">
                Alternative Phone
              </label>
              <input
                id="em-alt"
                type="tel"
                value={form.altPhone}
                onChange={(e) => setForm({ ...form, altPhone: e.target.value })}
                className="mv-input"
                placeholder="Optional"
              />
            </div>
            <div>
              <label htmlFor="em-email" className="mb-1 block text-xs font-semibold">
                Email
              </label>
              <input
                id="em-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mv-input"
                placeholder="contact@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="em-addr" className="mb-1 block text-xs font-semibold">
              Address
            </label>
            <input
              id="em-addr"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mv-input"
              placeholder="Street, City, State"
            />
          </div>

          <div>
            <label htmlFor="em-notes" className="mb-1 block text-xs font-semibold">
              Additional Notes
            </label>
            <textarea
              id="em-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mv-input"
              placeholder="Optional notes..."
            />
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
            style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
          >
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isFavorite}
                onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              <span>Mark as favorite</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isProtected}
                onChange={(e) => setForm({ ...form, isProtected: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              <span>Password protect</span>
            </label>
          </div>

          {form.isProtected && (
            <div>
              <label htmlFor="em-pwd" className="mb-1 block text-xs font-semibold">
                Protection Password * (min 4 characters)
              </label>
              <input
                id="em-pwd"
                type="password"
                required
                minLength={4}
                value={form.protectionPassword}
                onChange={(e) => setForm({ ...form, protectionPassword: e.target.value })}
                className="mv-input"
                placeholder="Enter a protection password"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145C35]"
            >
              {editingId ? 'Save Changes' : 'Add Contact'}
            </button>
          </div>
        </form>
      </Modal>

      {/* New Folder Modal */}
      <Modal
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        title="Create Contact Folder"
        subtitle="Add a custom folder like College, Office, Relatives, or Services"
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleCreateFolder} className="space-y-4">
          <div>
            <label htmlFor="new-folder-name" className="mb-1 block text-xs font-semibold">
              Folder Name *
            </label>
            <input
              id="new-folder-name"
              type="text"
              required
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g. Relatives or Office"
              className="mv-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewFolderOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Create Folder
            </button>
          </div>
        </form>
      </Modal>

      {/* Unlock Prompt */}
      <PasswordPromptModal
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        recordTitle={unlockTarget?.name}
        onUnlock={(pwd) => unlockRecordWithPassword(unlockTarget, pwd)}
      />
    </div>
  );
}
