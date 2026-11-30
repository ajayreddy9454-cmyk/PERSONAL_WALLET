import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookUser,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderPlus,
  Layers,
  Lock,
  Phone,
  Plus,
  Search,
  Star,
  Table2,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import PasswordPromptModal from '../components/ui/PasswordPromptModal';
import { parseBulkContactsText, validatePhone } from '../utils/bulkParser';
import { downloadCsvFile, exportContactsToCsv, parseContactsCsv } from '../utils/csv';

const SAMPLE_NOTEPAD = `Father, 9876543210
Mother, 9876543211
Brother, 9876543212
Uncle, 9876543213
Friend, 9876543214`;

export default function ContactBookPage() {
  const {
    vault,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    addContact,
    addBulkContacts,
    updateContact,
    addContactGroup,
    updateContactGroup,
    deleteRecord,
    requestConfirm,
    addToast,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeGroupId, setActiveGroupId] = useState('all');
  const [search, setSearch] = useState('');

  // Single Contact Modal
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactForm, setContactForm] = useState({
    name: '',
    phone: '',
    email: '',
    groupId: 'grp_personal',
    notes: '',
    isFavorite: false,
    isProtected: false,
    protectionPassword: '',
  });

  // Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    color: '#16834A',
    isFavorite: false,
    isProtected: false,
    protectionPassword: '',
  });

  // Bulk Add Modal (Notepad + Structured Table)
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkTab, setBulkTab] = useState('notepad'); // 'notepad' | 'table'
  const [bulkTargetGroupId, setBulkTargetGroupId] = useState('grp_personal');
  const [notepadText, setNotepadText] = useState('');
  const [parsedPreview, setParsedPreview] = useState([]);
  const [tableRows, setTableRows] = useState([
    { id: 1, name: '', phone: '', email: '', notes: '' },
    { id: 2, name: '', phone: '', email: '', notes: '' },
    { id: 3, name: '', phone: '', email: '', notes: '' },
  ]);

  // CSV Import Modal
  const csvInputRef = useRef(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvGroupId, setCsvGroupId] = useState('grp_personal');

  // Password Prompt
  const [unlockTarget, setUnlockTarget] = useState(null);

  useEffect(() => {
    const grp = searchParams.get('group');
    const action = searchParams.get('action');
    if (grp) {
      setActiveGroupId(grp);
    }
    if (action === 'bulk') {
      setBulkTab('notepad');
      setBulkModalOpen(true);
      setSearchParams({}, { replace: true });
    } else if (action === 'new-group') {
      setEditingGroupId(null);
      setGroupForm({
        name: '',
        description: '',
        color: '#16834A',
        isFavorite: false,
        isProtected: false,
        protectionPassword: '',
      });
      setGroupModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const groupMap = useMemo(
    () => new Map(vault.contactGroups.map((g) => [g.id, g])),
    [vault.contactGroups]
  );

  const activeGroup = activeGroupId === 'all' ? null : groupMap.get(activeGroupId);
  const isGroupLocked = activeGroup?.isProtected && !unlockedIds.has(activeGroup.id);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vault.contacts.filter((c) => {
      if (activeGroupId !== 'all' && c.groupId !== activeGroupId) return false;
      const grp = groupMap.get(c.groupId);
      if (activeGroupId === 'all' && grp?.isProtected && !unlockedIds.has(grp.id)) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q))
      );
    });
  }, [vault.contacts, activeGroupId, search, groupMap, unlockedIds]);

  // Bulk Notepad handlers
  const handleParseNotepad = () => {
    const parsed = parseBulkContactsText(notepadText);
    setParsedPreview(parsed);
  };

  const updatePreviewRow = (rowId, field, value) => {
    setParsedPreview((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        const next = { ...row, [field]: value };
        const phoneCheck = validatePhone(next.phone);
        const hasName = next.name.trim().length > 0;
        next.isValid = hasName && phoneCheck.valid;
        next.error = !hasName ? 'Missing contact name' : phoneCheck.valid ? '' : phoneCheck.reason;
        return next;
      })
    );
  };

  const removePreviewRow = (rowId) => {
    setParsedPreview((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const handleSaveParsedBulk = () => {
    const validEntries = parsedPreview.filter((r) => r.isValid);
    if (validEntries.length === 0) {
      addToast('No valid contacts to save. Fix highlighted rows first.', 'error');
      return;
    }
    addBulkContacts(validEntries, bulkTargetGroupId);
    setNotepadText('');
    setParsedPreview([]);
    setBulkModalOpen(false);
  };

  // Structured Table Bulk handlers
  const addStructuredRow = () => {
    setTableRows((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), name: '', phone: '', email: '', notes: '' },
    ]);
  };

  const updateStructuredRow = (id, field, value) => {
    setTableRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleSaveStructuredTable = () => {
    const nonEmpty = tableRows.filter((r) => r.name.trim() || r.phone.trim());
    const valid = nonEmpty.filter((r) => r.name.trim() && validatePhone(r.phone).valid);
    if (valid.length === 0) {
      addToast('Enter at least one row with a valid name and 7–15 digit phone.', 'error');
      return;
    }
    addBulkContacts(valid, bulkTargetGroupId);
    setTableRows([
      { id: 1, name: '', phone: '', email: '', notes: '' },
      { id: 2, name: '', phone: '', email: '', notes: '' },
      { id: 3, name: '', phone: '', email: '', notes: '' },
    ]);
    setBulkModalOpen(false);
  };

  // CSV Import / Export
  const handleExportCsv = () => {
    const toExport =
      activeGroupId === 'all'
        ? vault.contacts
        : vault.contacts.filter((c) => c.groupId === activeGroupId);
    if (toExport.length === 0) {
      addToast('No contacts in this view to export.', 'error');
      return;
    }
    const csv = exportContactsToCsv(toExport, vault.contactGroups);
    const groupSlug = activeGroup ? activeGroup.name.toLowerCase().replace(/\s+/g, '-') : 'all';
    downloadCsvFile(csv, `roys-myvault-contacts-${groupSlug}.csv`);
    addToast(`Exported ${toExport.length} contacts to CSV.`);
  };

  const handleCsvFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseContactsCsv(String(reader.result || ''));
      setCsvPreview(parsed);
      setCsvModalOpen(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmCsvImport = () => {
    const valid = csvPreview.filter((r) => r.isValid);
    if (valid.length === 0) {
      addToast('No valid rows found in CSV.', 'error');
      return;
    }
    const mapped = valid.map((row) => {
      const matchedGroup = vault.contactGroups.find(
        (g) => g.name.toLowerCase() === (row.groupName || '').toLowerCase()
      );
      return {
        ...row,
        groupId: matchedGroup ? matchedGroup.id : csvGroupId,
      };
    });
    addBulkContacts(mapped, csvGroupId);
    setCsvPreview([]);
    setCsvModalOpen(false);
  };

  // Single Contact CRUD
  const openNewContact = () => {
    setEditingContactId(null);
    setContactForm({
      name: '',
      phone: '',
      email: '',
      groupId: activeGroupId !== 'all' ? activeGroupId : vault.contactGroups[0]?.id || 'grp_personal',
      notes: '',
      isFavorite: false,
      isProtected: false,
      protectionPassword: '',
    });
    setContactModalOpen(true);
  };

  const openEditContact = (c) => {
    const payload = unlockedPayloads[c.id] || {};
    setEditingContactId(c.id);
    setContactForm({
      name: c.name,
      phone: payload.phone ?? c.phone,
      email: payload.email ?? (c.email || ''),
      groupId: c.groupId,
      notes: payload.notes ?? (c.notes || ''),
      isFavorite: c.isFavorite,
      isProtected: c.isProtected,
      protectionPassword: '',
    });
    setContactModalOpen(true);
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !validatePhone(contactForm.phone).valid) {
      addToast('Please enter a valid name and 7–15 digit phone number.', 'error');
      return;
    }
    if (editingContactId) {
      await updateContact(editingContactId, contactForm);
    } else {
      await addContact(contactForm);
    }
    setContactModalOpen(false);
  };

  // Group CRUD
  const openEditGroup = (g) => {
    const payload = unlockedPayloads[g.id] || {};
    setEditingGroupId(g.id);
    setGroupForm({
      name: g.name,
      description: payload.description ?? (g.description || ''),
      color: g.color || '#16834A',
      isFavorite: g.isFavorite,
      isProtected: g.isProtected,
      protectionPassword: '',
    });
    setGroupModalOpen(true);
  };

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) return;
    if (editingGroupId) {
      await updateContactGroup(editingGroupId, groupForm);
    } else {
      const created = await addContactGroup(groupForm);
      if (created) setActiveGroupId(created.id);
    }
    setGroupModalOpen(false);
  };

  const validPreviewCount = parsedPreview.filter((r) => r.isValid).length;
  const invalidPreviewCount = parsedPreview.length - validPreviewCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Contact Book</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Store 15, 40, 100+ contacts effortlessly with Bulk Notepad, structured tables, groups, and CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBulkTab('notepad');
              setBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
          >
            <Layers className="h-4 w-4" />
            Bulk Add Contacts
          </button>

          <button
            type="button"
            onClick={openNewContact}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition hover:border-[#16834A]"
            style={{
              borderColor: 'var(--mv-border)',
              backgroundColor: 'var(--mv-surface)',
            }}
          >
            <Plus className="h-4 w-4 text-[#16834A]" />
            Quick Add
          </button>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition hover:border-[#16834A]"
            style={{
              borderColor: 'var(--mv-border)',
              backgroundColor: 'var(--mv-surface)',
            }}
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition hover:border-[#16834A]"
            style={{
              borderColor: 'var(--mv-border)',
              backgroundColor: 'var(--mv-surface)',
            }}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Main Split: Groups Sidebar + Contacts List */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Groups Panel */}
        <aside
          className="h-fit rounded-2xl border p-4 shadow-xs"
          style={{
            backgroundColor: 'var(--mv-surface)',
            borderColor: 'var(--mv-border)',
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide uppercase" style={{ color: 'var(--mv-text-muted)' }}>
              Contact Groups
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingGroupId(null);
                setGroupForm({
                  name: '',
                  description: '',
                  color: '#16834A',
                  isFavorite: false,
                  isProtected: false,
                  protectionPassword: '',
                });
                setGroupModalOpen(true);
              }}
              title="Create new group"
              className="rounded-lg p-1 text-[#16834A] hover:bg-[#E7F5E9] dark:hover:bg-[#1B2E22]"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
          </div>

          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => setActiveGroupId('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                  activeGroupId === 'all'
                    ? 'bg-[#16834A] text-white'
                    : 'hover:bg-[#E7F5E9]/70 dark:hover:bg-[#1B2E22]'
                }`}
              >
                <span>All Contacts</span>
                <span className="text-xs opacity-80">{vault.contacts.length}</span>
              </button>
            </li>
            {vault.contactGroups.map((g) => {
              const count = vault.contacts.filter((c) => c.groupId === g.id).length;
              const active = activeGroupId === g.id;
              return (
                <li key={g.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveGroupId(g.id)}
                    className={`flex flex-1 items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                      active
                        ? 'bg-[#16834A] text-white'
                        : 'hover:bg-[#E7F5E9]/70 dark:hover:bg-[#1B2E22]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: active ? '#fff' : g.color }}
                      />
                      <span className="truncate">{g.name}</span>
                      {g.isProtected && <Lock className="h-3 w-3 shrink-0 opacity-80" />}
                      {g.isFavorite && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
                    </span>
                    <span className="ml-2 text-xs opacity-80">{count}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditGroup(g)}
                    aria-label={`Edit ${g.name}`}
                    className="rounded-lg p-1.5 opacity-0 transition group-hover:opacity-100 hover:bg-black/5"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Contacts Area */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--mv-text-muted)' }}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts by name, phone, or notes..."
                className="mv-input pl-10"
              />
            </div>

            {activeGroup && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateContactGroup(activeGroup.id, { isFavorite: !activeGroup.isFavorite })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      activeGroup.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                    }`}
                  />
                  Favorite Group
                </button>
                <button
                  type="button"
                  onClick={() =>
                    requestConfirm({
                      title: 'Delete Group?',
                      message: `Group "${activeGroup.name}" will be permanently removed.`,
                      confirmLabel: 'Delete',
                      onConfirm: () => {
                        deleteRecord('group', activeGroup.id);
                        setActiveGroupId('all');
                      },
                    })
                  }
                  className="rounded-xl border p-2 text-red-600 hover:bg-red-500/10"
                  style={{ borderColor: 'var(--mv-border)' }}
                  title="Delete group"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {isGroupLocked ? (
            <div
              className="rounded-2xl border p-10 text-center"
              style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
            >
              <Lock className="mx-auto h-8 w-8 text-amber-600" />
              <h3 className="mt-3 text-base font-bold">{activeGroup.name} is Protected</h3>
              <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
                Enter the group protection password to view its contacts.
              </p>
              <button
                type="button"
                onClick={() =>
                  setUnlockTarget({
                    type: 'group',
                    item: activeGroup,
                    title: `Group: ${activeGroup.name}`,
                  })
                }
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
              >
                <Unlock className="h-4 w-4" />
                Unlock Group
              </button>
            </div>
          ) : filteredContacts.length === 0 ? (
            <EmptyState
              icon={BookUser}
              title="No contacts in this view"
              description="Use Bulk Add Contacts to paste dozens of contacts at once, or add a single contact."
              actionLabel="Bulk Add Contacts"
              onAction={() => {
                setBulkTab('notepad');
                setBulkModalOpen(true);
              }}
            />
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
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Group</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
                  {filteredContacts.map((rawC) => {
                    const grp = groupMap.get(rawC.groupId);
                    const locked = rawC.isProtected && !unlockedIds.has(rawC.id);
                    const c = !locked && unlockedPayloads[rawC.id]
                      ? { ...rawC, ...unlockedPayloads[rawC.id] }
                      : rawC;
                    return (
                      <tr key={c.id} className="transition hover:bg-[#E7F5E9]/35 dark:hover:bg-[#1B2E22]/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-semibold">
                            <span>{c.name}</span>
                            {c.isProtected && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                          </div>
                          {!locked && c.email && (
                            <div className="text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                              {c.email}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {locked ? (
                            <button
                              type="button"
                              onClick={() =>
                                setUnlockTarget({
                                  type: 'contact',
                                  item: c,
                                  title: c.name,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300"
                            >
                              <Unlock className="h-3 w-3" /> Unlock
                            </button>
                          ) : (
                            <a
                              href={`tel:${c.phone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1.5 font-medium text-[#16834A] hover:underline"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {c.phone}
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                            style={{ backgroundColor: 'var(--mv-surface-alt)' }}
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: grp?.color || '#16834A' }}
                            />
                            {grp?.name || 'Personal'}
                          </span>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                          {locked ? 'Protected' : c.notes || '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateContact(c.id, { isFavorite: !c.isFavorite })}
                              aria-label="Toggle favorite"
                              className="rounded-lg p-1.5 hover:bg-black/5"
                            >
                              <Star
                                className={`h-4 w-4 ${
                                  c.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                                }`}
                              />
                            </button>
                            {c.isProtected && !locked && (
                              <button
                                type="button"
                                onClick={() => lockRecord(c.id)}
                                title="Lock contact"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-500/10"
                              >
                                <Lock className="h-4 w-4" />
                              </button>
                            )}
                            {!locked && (
                              <button
                                type="button"
                                onClick={() => openEditContact(c)}
                                aria-label={`Edit ${c.name}`}
                                className="rounded-lg p-1.5 hover:bg-black/5"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                requestConfirm({
                                  title: 'Delete Contact?',
                                  message: `"${c.name}" will be permanently removed.`,
                                  confirmLabel: 'Delete',
                                  onConfirm: () => deleteRecord('contact', c.id),
                                })
                              }
                              aria-label={`Delete ${c.name}`}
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
        </section>
      </div>

      {/* BULK ADD CONTACTS MODAL */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Add Contacts"
        subtitle="Paste dozens of contacts like a notepad or fill out the multi-row table"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex rounded-xl border p-1"
              style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
            >
              <button
                type="button"
                onClick={() => setBulkTab('notepad')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  bulkTab === 'notepad' ? 'bg-[#16834A] text-white' : ''
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Bulk Contact Notepad
              </button>
              <button
                type="button"
                onClick={() => setBulkTab('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  bulkTab === 'table' ? 'bg-[#16834A] text-white' : ''
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Structured Table
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="bulk-group" className="text-xs font-semibold">
                Save to Group:
              </label>
              <select
                id="bulk-group"
                value={bulkTargetGroupId}
                onChange={(e) => setBulkTargetGroupId(e.target.value)}
                className="mv-input py-1.5 text-xs"
              >
                {vault.contactGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {bulkTab === 'notepad' ? (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="bulk-notepad" className="text-xs font-semibold">
                    Paste or type one contact per line (Name, Phone, optional Email, Notes)
                  </label>
                  <button
                    type="button"
                    onClick={() => setNotepadText(SAMPLE_NOTEPAD)}
                    className="text-xs font-semibold text-[#16834A] hover:underline"
                  >
                    Insert sample 5 contacts
                  </button>
                </div>
                <textarea
                  id="bulk-notepad"
                  rows={7}
                  value={notepadText}
                  onChange={(e) => setNotepadText(e.target.value)}
                  placeholder={`Father, 9876543210\nMother, 9876543211\nBrother - 9876543212\nUncle 9876543213`}
                  className="mv-input font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleParseNotepad}
                  disabled={!notepadText.trim()}
                  className="rounded-xl bg-[#16834A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#145C35] disabled:opacity-50"
                >
                  Parse & Preview Contacts
                </button>
                {parsedPreview.length > 0 && (
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 text-[#16834A]">
                      <CheckCircle2 className="h-4 w-4" />
                      {validPreviewCount} Valid
                    </span>
                    {invalidPreviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-red-600">
                        <AlertCircle className="h-4 w-4" />
                        {invalidPreviewCount} Invalid
                      </span>
                    )}
                  </div>
                )}
              </div>

              {parsedPreview.length > 0 && (
                <div className="space-y-3">
                  <div
                    className="max-h-64 overflow-auto rounded-xl border"
                    style={{ borderColor: 'var(--mv-border)' }}
                  >
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr
                          className="border-b uppercase"
                          style={{
                            borderColor: 'var(--mv-border)',
                            backgroundColor: 'var(--mv-surface-alt)',
                          }}
                        >
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">Phone</th>
                          <th className="px-3 py-2">Notes</th>
                          <th className="px-3 py-2"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
                        {parsedPreview.map((row) => (
                          <tr
                            key={row.rowId}
                            className={row.isValid ? '' : 'bg-red-500/10'}
                          >
                            <td className="px-3 py-2">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#16834A]">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                                  <AlertCircle className="h-3.5 w-3.5" /> {row.error}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-1.5">
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) => updatePreviewRow(row.rowId, 'name', e.target.value)}
                                className="mv-input py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-1.5">
                              <input
                                type="text"
                                value={row.phone}
                                onChange={(e) => updatePreviewRow(row.rowId, 'phone', e.target.value)}
                                className="mv-input py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-1.5">
                              <input
                                type="text"
                                value={row.notes}
                                onChange={(e) => updatePreviewRow(row.rowId, 'notes', e.target.value)}
                                className="mv-input py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => removePreviewRow(row.rowId)}
                                className="rounded p-1 text-red-600 hover:bg-red-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkModalOpen(false)}
                      className="rounded-xl border px-4 py-2 text-xs font-medium"
                      style={{ borderColor: 'var(--mv-border)' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveParsedBulk}
                      disabled={validPreviewCount === 0}
                      className="rounded-xl bg-[#16834A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#145C35] disabled:opacity-50"
                    >
                      Save {validPreviewCount} Valid Contact{validPreviewCount === 1 ? '' : 's'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Structured Bulk-Entry Table */
            <div className="space-y-3">
              <div
                className="max-h-72 overflow-auto rounded-xl border"
                style={{ borderColor: 'var(--mv-border)' }}
              >
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr
                      className="border-b uppercase"
                      style={{
                        borderColor: 'var(--mv-border)',
                        backgroundColor: 'var(--mv-surface-alt)',
                      }}
                    >
                      <th className="px-3 py-2">Name *</th>
                      <th className="px-3 py-2">Phone *</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
                    {tableRows.map((row) => (
                      <tr key={row.id}>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateStructuredRow(row.id, 'name', e.target.value)}
                            placeholder="Full name"
                            className="mv-input py-1.5 text-xs"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="tel"
                            value={row.phone}
                            onChange={(e) => updateStructuredRow(row.id, 'phone', e.target.value)}
                            placeholder="9876543210"
                            className="mv-input py-1.5 text-xs"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="email"
                            value={row.email}
                            onChange={(e) => updateStructuredRow(row.id, 'email', e.target.value)}
                            placeholder="email@example.com"
                            className="mv-input py-1.5 text-xs"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={(e) => updateStructuredRow(row.id, 'notes', e.target.value)}
                            placeholder="Optional note"
                            className="mv-input py-1.5 text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={addStructuredRow}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--mv-border)' }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Row
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkModalOpen(false)}
                    className="rounded-xl border px-4 py-2 text-xs font-medium"
                    style={{ borderColor: 'var(--mv-border)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveStructuredTable}
                    className="rounded-xl bg-[#16834A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#145C35]"
                  >
                    Save All Valid Rows
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Single Contact Modal */}
      <Modal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title={editingContactId ? 'Edit Contact' : 'Quick Add Contact'}
      >
        <form onSubmit={handleSaveContact} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cnt-name" className="mb-1 block text-xs font-semibold">
                Name *
              </label>
              <input
                id="cnt-name"
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                className="mv-input"
              />
            </div>
            <div>
              <label htmlFor="cnt-phone" className="mb-1 block text-xs font-semibold">
                Phone *
              </label>
              <input
                id="cnt-phone"
                type="tel"
                required
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                className="mv-input"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cnt-email" className="mb-1 block text-xs font-semibold">
                Email
              </label>
              <input
                id="cnt-email"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className="mv-input"
              />
            </div>
            <div>
              <label htmlFor="cnt-group" className="mb-1 block text-xs font-semibold">
                Group
              </label>
              <select
                id="cnt-group"
                value={contactForm.groupId}
                onChange={(e) => setContactForm({ ...contactForm, groupId: e.target.value })}
                className="mv-input"
              >
                {vault.contactGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cnt-notes" className="mb-1 block text-xs font-semibold">
              Notes
            </label>
            <textarea
              id="cnt-notes"
              rows={2}
              value={contactForm.notes}
              onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })}
              className="mv-input"
            />
          </div>
          <div
            className="flex items-center justify-between rounded-xl border p-3"
            style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={contactForm.isFavorite}
                onChange={(e) => setContactForm({ ...contactForm, isFavorite: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Favorite
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={contactForm.isProtected}
                onChange={(e) => setContactForm({ ...contactForm, isProtected: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Password protect
            </label>
          </div>
          {contactForm.isProtected && (
            <input
              type="password"
              value={contactForm.protectionPassword}
              onChange={(e) =>
                setContactForm({ ...contactForm, protectionPassword: e.target.value })
              }
              placeholder="Protection password (default: vault)"
              className="mv-input"
            />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setContactModalOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>

      {/* Group Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroupId ? 'Edit Contact Group' : 'Create Contact Group'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveGroup} className="space-y-3.5">
          <div>
            <label htmlFor="grp-name" className="mb-1 block text-xs font-semibold">
              Group Name *
            </label>
            <input
              id="grp-name"
              type="text"
              required
              value={groupForm.name}
              onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
              className="mv-input"
              placeholder="e.g. Travel Buddies"
            />
          </div>
          <div>
            <label htmlFor="grp-desc" className="mb-1 block text-xs font-semibold">
              Description
            </label>
            <input
              id="grp-desc"
              type="text"
              value={groupForm.description}
              onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
              className="mv-input"
            />
          </div>
          <div className="flex items-center justify-between">
            <label htmlFor="grp-color" className="text-xs font-semibold">
              Badge Color
            </label>
            <input
              id="grp-color"
              type="color"
              value={groupForm.color}
              onChange={(e) => setGroupForm({ ...groupForm, color: e.target.value })}
              className="h-8 w-14 cursor-pointer rounded border-0"
            />
          </div>
          <div
            className="flex items-center justify-between rounded-xl border p-3"
            style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={groupForm.isFavorite}
                onChange={(e) => setGroupForm({ ...groupForm, isFavorite: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Favorite
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={groupForm.isProtected}
                onChange={(e) => setGroupForm({ ...groupForm, isProtected: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Protect Group
            </label>
          </div>
          {groupForm.isProtected && (
            <input
              type="password"
              value={groupForm.protectionPassword}
              onChange={(e) => setGroupForm({ ...groupForm, protectionPassword: e.target.value })}
              placeholder="Group password (default: vault)"
              className="mv-input"
            />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Save Group
            </button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Preview Modal */}
      <Modal
        open={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        title="Import Contacts from CSV"
        subtitle={`Found ${csvPreview.length} rows (${csvPreview.filter((r) => r.isValid).length} valid)`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#16834A]" />
            <label htmlFor="csv-grp" className="text-xs font-semibold">
              Default Group (when CSV group column is empty):
            </label>
            <select
              id="csv-grp"
              value={csvGroupId}
              onChange={(e) => setCsvGroupId(e.target.value)}
              className="mv-input max-w-xs py-1.5 text-xs"
            >
              {vault.contactGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-60 overflow-auto rounded-xl border" style={{ borderColor: 'var(--mv-border)' }}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--mv-border)' }}>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Phone</th>
                  <th className="px-3 py-2">Group</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--mv-border)' }}>
                {csvPreview.map((r) => (
                  <tr key={r.rowId} className={r.isValid ? '' : 'bg-red-500/10'}>
                    <td className="px-3 py-2">
                      {r.isValid ? 'Valid' : r.error}
                    </td>
                    <td className="px-3 py-2">{r.name}</td>
                    <td className="px-3 py-2">{r.phone}</td>
                    <td className="px-3 py-2">{r.groupName || 'Default'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCsvModalOpen(false)}
              className="rounded-xl border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmCsvImport}
              className="rounded-xl bg-[#16834A] px-4 py-2 text-xs font-semibold text-white"
            >
              Import {csvPreview.filter((r) => r.isValid).length} Valid Contacts
            </button>
          </div>
        </div>
      </Modal>

      {/* Password Unlock Prompt */}
      <PasswordPromptModal
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        recordTitle={unlockTarget?.title}
        onUnlock={(pwd) => unlockRecordWithPassword(unlockTarget.item, pwd)}
      />
    </div>
  );
}
