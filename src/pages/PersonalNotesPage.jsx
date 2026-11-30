import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Lock,
  Pin,
  Plus,
  Search,
  Star,
  StickyNote,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import { DEFAULT_NOTE_CATEGORIES } from '../data/demoData';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import PasswordPromptModal from '../components/ui/PasswordPromptModal';
import { formatDate } from '../utils/formatters';

const EMPTY_NOTE = {
  title: '',
  category: 'General',
  description: '',
  content: '',
  isFavorite: false,
  isPinned: false,
  isProtected: false,
  protectionPassword: '',
};

export default function PersonalNotesPage() {
  const {
    vault,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    addNote,
    updateNote,
    deleteRecord,
    requestConfirm,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_NOTE);
  const [unlockTarget, setUnlockTarget] = useState(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditingId(null);
      setForm(EMPTY_NOTE);
      setEditorOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const categories = useMemo(() => {
    const set = new Set(DEFAULT_NOTE_CATEGORIES);
    vault.notes.forEach((n) => n.category && set.add(n.category));
    return ['All', ...Array.from(set)];
  }, [vault.notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...vault.notes]
      .filter((n) => {
        if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q) ||
          n.description.toLowerCase().includes(q) ||
          (!n.isProtected && n.content.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }, [vault.notes, categoryFilter, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_NOTE);
    setEditorOpen(true);
  };

  const openEdit = (note) => {
    const payload = unlockedPayloads[note.id] || {};
    setEditingId(note.id);
    setForm({
      title: note.title,
      category: note.category || 'General',
      description: payload.description ?? (note.description || ''),
      content: payload.content ?? (note.content || ''),
      isFavorite: note.isFavorite,
      isPinned: note.isPinned,
      isProtected: note.isProtected,
      protectionPassword: '',
    });
    setEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      await updateNote(editingId, form);
    } else {
      await addNote(form);
    }
    setEditorOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Personal Notes</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Clean notepad-style space for checklists, ideas, travel plans, and private notes.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
        >
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--mv-text-muted)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by title or content..."
            className="mv-input pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-[#16834A] text-white'
                  : 'border hover:border-[#16834A]'
              }`}
              style={
                categoryFilter === cat
                  ? undefined
                  : { borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="No notes found"
          description="Create a personal note to capture checklists, plans, or reminders."
          actionLabel="Create Note"
          onAction={openNew}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((rawNote) => {
            const unlocked = !rawNote.isProtected || unlockedIds.has(rawNote.id);
            const note = unlocked && unlockedPayloads[rawNote.id]
              ? { ...rawNote, ...unlockedPayloads[rawNote.id] }
              : rawNote;
            return (
              <article
                key={note.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition hover:border-[#16834A]/60 hover:shadow-md ${
                  note.isPinned ? 'ring-1 ring-[#16834A]/35' : ''
                }`}
                style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: 'var(--mv-primary-light)',
                          color: 'var(--mv-primary)',
                        }}
                      >
                        {note.category}
                      </span>
                      {note.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-[#16834A]">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                      {note.isProtected && <Lock className="h-3.5 w-3.5 text-amber-600" />}
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => updateNote(note.id, { isPinned: !note.isPinned })}
                        aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                        className="rounded-lg p-1.5 hover:bg-black/5"
                      >
                        <Pin
                          className={`h-4 w-4 ${
                            note.isPinned ? 'text-[#16834A]' : 'text-gray-400'
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNote(note.id, { isFavorite: !note.isFavorite })}
                        aria-label="Toggle favorite"
                        className="rounded-lg p-1.5 hover:bg-black/5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            note.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-2.5 text-base font-bold">{note.title}</h2>
                  {note.description && (
                    <p className="mt-1 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                      {note.description}
                    </p>
                  )}

                  {!unlocked ? (
                    <div
                      className="mt-4 rounded-xl border p-4 text-center"
                      style={{
                        borderColor: 'var(--mv-border)',
                        backgroundColor: 'var(--mv-surface-alt)',
                      }}
                    >
                      <Lock className="mx-auto h-5 w-5 text-amber-600" />
                      <p className="mt-1.5 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                        Protected note content hidden.
                      </p>
                      <button
                        type="button"
                        onClick={() => setUnlockTarget(note)}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#16834A] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Unlock Note
                      </button>
                    </div>
                  ) : (
                    <pre
                      className="mt-3 max-h-40 overflow-hidden whitespace-pre-wrap rounded-xl p-3 font-sans text-xs leading-relaxed"
                      style={{
                        backgroundColor: 'var(--mv-surface-alt)',
                        color: 'var(--mv-text)',
                      }}
                    >
                      {note.content}
                    </pre>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
                  style={{ borderColor: 'var(--mv-border)', color: 'var(--mv-text-muted)' }}
                >
                  <span>Edited {formatDate(note.updatedAt)}</span>
                  <div className="flex items-center gap-1">
                    {note.isProtected && unlocked && (
                      <button
                        type="button"
                        onClick={() => lockRecord(note.id)}
                        title="Lock note"
                        className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-500/10"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                    )}
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => openEdit(note)}
                        aria-label={`Edit ${note.title}`}
                        className="rounded-lg p-1.5 hover:bg-black/5"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        requestConfirm({
                          title: 'Delete Note?',
                          message: `"${note.title}" will be permanently removed.`,
                          confirmLabel: 'Delete',
                          onConfirm: () => deleteRecord('note', note.id),
                        })
                      }
                      aria-label={`Delete ${note.title}`}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Notepad Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Personal Note' : 'Create Personal Note'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="note-title" className="mb-1 block text-xs font-semibold">
                Note Title *
              </label>
              <input
                id="note-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mv-input"
                placeholder="e.g. Annual Home Maintenance Checklist"
              />
            </div>
            <div>
              <label htmlFor="note-cat" className="mb-1 block text-xs font-semibold">
                Category
              </label>
              <input
                id="note-cat"
                type="text"
                list="note-cat-list"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mv-input"
              />
              <datalist id="note-cat-list">
                {DEFAULT_NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="note-desc" className="mb-1 block text-xs font-semibold">
              Short Description
            </label>
            <input
              id="note-desc"
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mv-input"
              placeholder="Optional summary"
            />
          </div>

          <div>
            <label htmlFor="note-content" className="mb-1 block text-xs font-semibold">
              Note Content
            </label>
            <textarea
              id="note-content"
              rows={10}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="mv-input leading-relaxed"
              placeholder="Write your note here... Long text, checklists, and ideas are supported."
            />
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
            style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface-alt)' }}
          >
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Pin to top
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isFavorite}
                onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Favorite
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isProtected}
                onChange={(e) => setForm({ ...form, isProtected: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Password protect
            </label>
          </div>

          {form.isProtected && (
            <input
              type="password"
              value={form.protectionPassword}
              onChange={(e) => setForm({ ...form, protectionPassword: e.target.value })}
              placeholder="Protection password (default: vault)"
              className="mv-input"
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>

      <PasswordPromptModal
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        recordTitle={unlockTarget?.title}
        onUnlock={(pwd) => unlockRecordWithPassword(unlockTarget, pwd)}
      />
    </div>
  );
}
