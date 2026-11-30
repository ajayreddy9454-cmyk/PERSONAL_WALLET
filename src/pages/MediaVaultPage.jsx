import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Film,
  Image as ImageIcon,
  Images,
  Lock,
  Play,
  Search,
  Star,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import PasswordPromptModal from '../components/ui/PasswordPromptModal';
import { formatDate } from '../utils/formatters';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaVaultPage() {
  const {
    vault,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    addMediaItems,
    updateMediaItem,
    deleteRecord,
    requestConfirm,
    addToast,
  } = useVault();

  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'photo' | 'video'
  const [search, setSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [previewItem, setPreviewItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    notes: '',
    isFavorite: false,
    isProtected: false,
    protectionPassword: '',
  });
  const [unlockTarget, setUnlockTarget] = useState(null);

  useEffect(() => {
    if (searchParams.get('action') === 'upload') {
      setSearchParams({}, { replace: true });
      fileInputRef.current?.click();
    }
  }, [searchParams, setSearchParams]);

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );
    if (files.length === 0) {
      addToast('Please select valid image or video files.', 'error');
      return;
    }

    const prepared = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const isVideo = file.type.startsWith('video/');
            const base = {
              title: file.name.replace(/\.[^/.]+$/, ''),
              mediaType: isVideo ? 'video' : 'photo',
              mimeType: file.type,
              sizeLabel: formatBytes(file.size),
              notes: '',
            };
            // Persist small images (< 500KB) as Data URLs safely under Firestore's 1 MiB doc limit;
            // larger files/videos use session Object URLs until Firebase Storage is configured.
            if (!isVideo && file.size < 500 * 1024) {
              const reader = new FileReader();
              reader.onload = () => resolve({ ...base, url: String(reader.result), isSessionOnly: false });
              reader.onerror = () => resolve({ ...base, url: URL.createObjectURL(file), isSessionOnly: true });
              reader.readAsDataURL(file);
            } else {
              resolve({ ...base, url: URL.createObjectURL(file), isSessionOnly: true });
            }
          })
      )
    );

    addMediaItems(prepared);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vault.mediaItems.filter((item) => {
      if (filter !== 'all' && item.mediaType !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q))
      );
    });
  }, [vault.mediaItems, filter, search]);

  const openEdit = (item) => {
    const payload = unlockedPayloads[item.id] || {};
    setEditingItem(item);
    setEditForm({
      title: item.title,
      notes: payload.notes ?? (item.notes || ''),
      isFavorite: item.isFavorite,
      isProtected: item.isProtected,
      protectionPassword: '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem || !editForm.title.trim()) return;
    await updateMediaItem(editingItem.id, editForm);
    setEditingItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Photos & Videos</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--mv-text-muted)' }}>
            Upload, organize, favorite, and password-protect personal photos and videos.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16834A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
        >
          <Upload className="h-4 w-4" />
          Upload Photos / Videos
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition ${
          isDragging ? 'border-[#16834A] bg-[#E7F5E9]/70 dark:bg-[#1B2E22]' : 'hover:border-[#16834A]'
        }`}
        style={{
          borderColor: isDragging ? '#16834A' : 'var(--mv-border)',
          backgroundColor: isDragging ? undefined : 'var(--mv-surface)',
        }}
      >
        <div
          className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ backgroundColor: 'var(--mv-primary-light)', color: 'var(--mv-primary)' }}
        >
          <Upload className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold">
          Click to browse or drag & drop photos and videos here
        </p>
        <p className="mt-1 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
          Images under 500 KB save directly to Firestore. Larger images &amp; videos preview in-session only (Firebase Storage is not configured on Spark).
        </p>
      </div>

      {/* Filters */}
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
            placeholder="Search photos & videos..."
            className="mv-input pl-10"
          />
        </div>

        <div
          className="inline-flex self-start rounded-xl border p-1"
          style={{ borderColor: 'var(--mv-border)', backgroundColor: 'var(--mv-surface)' }}
        >
          {[
            { id: 'all', label: 'All', icon: Images },
            { id: 'photo', label: 'Photos', icon: ImageIcon },
            { id: 'video', label: 'Videos', icon: Film },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id ? 'bg-[#16834A] text-white' : ''
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No photos or videos found"
          description="Upload personal photos or videos to store and preview them in your vault."
          actionLabel="Upload Media"
          onAction={() => fileInputRef.current?.click()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rawItem) => {
            const unlocked = !rawItem.isProtected || unlockedIds.has(rawItem.id);
            const item = unlocked && unlockedPayloads[rawItem.id]
              ? { ...rawItem, ...unlockedPayloads[rawItem.id] }
              : rawItem;
            const brokenSessionBlob = item.isSessionOnly && item.url?.startsWith('blob:');

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border shadow-xs transition hover:border-[#16834A]/60 hover:shadow-md"
                style={{ backgroundColor: 'var(--mv-surface)', borderColor: 'var(--mv-border)' }}
              >
                {/* Thumbnail */}
                <div
                  className="relative aspect-video w-full overflow-hidden"
                  style={{ backgroundColor: 'var(--mv-surface-alt)' }}
                >
                  {!unlocked ? (
                    <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                      <Lock className="h-6 w-6 text-amber-600" />
                      <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--mv-text-muted)' }}>
                        Protected {item.mediaType}
                      </p>
                      <button
                        type="button"
                        onClick={() => setUnlockTarget(item)}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#16834A] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Unlock
                      </button>
                    </div>
                  ) : item.mediaType === 'video' ? (
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="group relative flex h-full w-full items-center justify-center bg-black/80 text-white"
                    >
                      <video
                        src={item.url}
                        className="h-full w-full object-cover opacity-80"
                        muted
                      />
                      <div className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-[#16834A] text-white shadow-lg transition group-hover:scale-110">
                        <Play className="h-5 w-5 fill-white" />
                      </div>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="h-full w-full"
                    >
                      <img
                        src={item.url}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                    </button>
                  )}

                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {item.mediaType === 'video' ? (
                      <Film className="h-3 w-3" />
                    ) : (
                      <ImageIcon className="h-3 w-3" />
                    )}
                    {item.mediaType === 'video' ? 'Video' : 'Photo'}
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-sm font-bold">{item.title}</h2>
                      <button
                        type="button"
                        onClick={() => updateMediaItem(item.id, { isFavorite: !item.isFavorite })}
                        aria-label="Toggle favorite"
                        className="rounded-lg p-1 hover:bg-black/5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            item.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-gray-400'
                          }`}
                        />
                      </button>
                    </div>
                    {item.notes && unlocked && (
                      <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--mv-text-muted)' }}>
                        {item.notes}
                      </p>
                    )}
                    {brokenSessionBlob && (
                      <p className="mt-1 text-[11px] text-amber-600">
                        Large media file (session preview)
                      </p>
                    )}
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between border-t pt-2.5 text-xs"
                    style={{ borderColor: 'var(--mv-border)', color: 'var(--mv-text-muted)' }}
                  >
                    <span>
                      {formatDate(item.createdAt)}
                      {item.sizeLabel ? ` · ${item.sizeLabel}` : ''}
                    </span>

                    <div className="flex items-center gap-1">
                      {item.isProtected && unlocked && (
                        <button
                          type="button"
                          onClick={() => lockRecord(item.id)}
                          title="Lock media"
                          className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-500/10"
                        >
                          <Lock className="h-4 w-4" />
                        </button>
                      )}
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.title}`}
                          className="rounded-lg p-1.5 hover:bg-black/5"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Media Item?',
                            message: `"${item.title}" will be permanently removed from your vault.`,
                            confirmLabel: 'Delete',
                            onConfirm: () => deleteRecord('media', item.id),
                          })
                        }
                        aria-label={`Delete ${item.title}`}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || 'Media Preview'}
        subtitle={previewItem?.notes || previewItem?.sizeLabel}
        maxWidth="max-w-3xl"
      >
        {previewItem && (
          <div className="space-y-3">
            {previewItem.mediaType === 'video' ? (
              <video
                src={previewItem.url}
                controls
                autoPlay
                className="max-h-[65dvh] w-full rounded-xl bg-black"
              />
            ) : (
              <img
                src={previewItem.url}
                alt={previewItem.title}
                className="mx-auto max-h-[65dvh] rounded-xl object-contain"
              />
            )}
          </div>
        )}
      </Modal>

      {/* Edit Metadata Modal */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit Media Details"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <div>
            <label htmlFor="med-title" className="mb-1 block text-xs font-semibold">
              Title *
            </label>
            <input
              id="med-title"
              type="text"
              required
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="mv-input"
            />
          </div>
          <div>
            <label htmlFor="med-notes" className="mb-1 block text-xs font-semibold">
              Notes
            </label>
            <textarea
              id="med-notes"
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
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
                checked={editForm.isFavorite}
                onChange={(e) => setEditForm({ ...editForm, isFavorite: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Favorite
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editForm.isProtected}
                onChange={(e) => setEditForm({ ...editForm, isProtected: e.target.checked })}
                className="h-4 w-4 accent-[#16834A]"
              />
              Password protect
            </label>
          </div>
          {editForm.isProtected && (
            <input
              type="password"
              value={editForm.protectionPassword}
              onChange={(e) => setEditForm({ ...editForm, protectionPassword: e.target.value })}
              placeholder="Protection password (default: vault)"
              className="mv-input"
            />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
              style={{ borderColor: 'var(--mv-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white"
            >
              Save Changes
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
