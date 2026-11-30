import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loginWithEmail,
  logoutUser,
  mapAuthError,
  registerWithEmail,
  resendVerificationEmail,
  resetPasswordEmail,
  subscribeAuthState,
  updateAuthDisplayName,
} from '../services/authService';
import {
  appendActivityDoc,
  bulkSaveContacts,
  deleteRecordDoc,
  ensureUserProfile,
  fetchUserVaultData,
  saveRecordDoc,
  updateRecordDoc,
  updateUserProfileDoc,
} from '../services/vaultService';
import { decryptSensitivePayload, encryptSensitivePayload } from '../utils/crypto';
import { findLocalVaultSnapshot } from '../utils/storage';
import { createId, getInitials } from '../utils/formatters';

const VaultContext = createContext(null);

const EMPTY_VAULT = {
  user: {
    uid: '',
    displayName: 'MyVault User',
    email: '',
    avatarInitials: 'MV',
    role: 'Personal Vault Owner',
    emailVerified: false,
    joinedAt: '',
  },
  emergencyContacts: [],
  contactGroups: [],
  contacts: [],
  notes: [],
  mediaItems: [],
  activityLog: [],
  notifications: {
    activityAlerts: true,
    securityReminders: true,
    weeklyDigest: false,
  },
};

function extractSensitiveFields(entityType, data) {
  if (entityType === 'emergency') {
    return {
      sensitive: {
        phone: data.phone || '',
        altPhone: data.altPhone || '',
        email: data.email || '',
        address: data.address || '',
        notes: data.notes || '',
      },
      masked: {
        phone: 'Protected',
        altPhone: '',
        email: '',
        address: '',
        notes: '',
      },
    };
  }
  if (entityType === 'contact') {
    return {
      sensitive: {
        phone: data.phone || '',
        email: data.email || '',
        notes: data.notes || '',
      },
      masked: {
        phone: 'Protected',
        email: '',
        notes: '',
      },
    };
  }
  if (entityType === 'group') {
    return {
      sensitive: { description: data.description || '' },
      masked: { description: 'Protected group' },
    };
  }
  if (entityType === 'note') {
    return {
      sensitive: {
        description: data.description || '',
        content: data.content || '',
      },
      masked: {
        description: 'Protected note',
        content: '',
      },
    };
  }
  if (entityType === 'media') {
    return {
      sensitive: {
        url: data.url || '',
        notes: data.notes || '',
      },
      masked: {
        url: '',
        notes: '',
      },
    };
  }
  return { sensitive: {}, masked: {} };
}

export function VaultProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [vault, setVault] = useState(EMPTY_VAULT);
  const [localSnapshot, setLocalSnapshot] = useState(() => findLocalVaultSnapshot());

  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('roys_color_scheme');
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system';
    }
  });

  // In-memory unlocked decrypted payloads (never persisted)
  const [unlockedPayloads, setUnlockedPayloads] = useState({});
  const [toasts, setToasts] = useState([]);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [quickAddState, setQuickAddState] = useState({ open: false, initialAction: null });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    tone: 'danger',
    onConfirm: null,
  });

  // Theme sync
  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme === 'system' ? 'light dark' : theme);
    }
    try {
      if (theme === 'system') {
        localStorage.removeItem('roys_color_scheme');
      } else {
        localStorage.setItem('roys_color_scheme', theme);
      }
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'roys_color_scheme') {
        setThemeState(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load user profile and Firestore data when Firebase Auth changes
  const refreshVault = useCallback(async (userObj) => {
    if (!userObj) return;
    setDataLoading(true);
    try {
      const profile = await ensureUserProfile(userObj);
      const data = await fetchUserVaultData(userObj.uid);
      const resolvedProfile = data.profile || profile;
      setVault({
        user: {
          uid: userObj.uid,
          displayName: resolvedProfile.displayName || userObj.displayName || 'Vault User',
          email: resolvedProfile.email || userObj.email || '',
          avatarInitials: getInitials(resolvedProfile.displayName || userObj.displayName),
          role: resolvedProfile.role || 'Personal Vault Owner',
          emailVerified: userObj.emailVerified,
          joinedAt: resolvedProfile.joinedAt || new Date().toISOString(),
        },
        emergencyContacts: data.emergencyContacts,
        contactGroups: data.contactGroups,
        contacts: data.contacts,
        notes: data.notes,
        mediaItems: data.mediaItems,
        activityLog: data.activityLog,
        notifications: resolvedProfile.notifications || EMPTY_VAULT.notifications,
      });
    } catch (err) {
      console.error('Error loading Firestore vault:', err);
      addToast('Unable to load cloud data. Check Firebase config and Firestore rules.', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    const unsubscribe = subscribeAuthState(async (user) => {
      setFirebaseUser(user);
      setUnlockedPayloads({});
      if (user) {
        await refreshVault(user);
      } else {
        setVault(EMPTY_VAULT);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [refreshVault]);

  const logActivity = useCallback(
    async (action, target, category) => {
      if (!firebaseUser) return;
      const entry = {
        id: createId('act'),
        action,
        target,
        category,
        timestamp: new Date().toISOString(),
      };
      setVault((prev) => ({
        ...prev,
        activityLog: [entry, ...prev.activityLog].slice(0, 30),
      }));
      try {
        await appendActivityDoc(firebaseUser.uid, entry);
      } catch {
        // non-blocking
      }
    },
    [firebaseUser]
  );

  // Auth actions
  const login = useCallback(
    async (email, password, rememberMe) => {
      try {
        await loginWithEmail(email, password, rememberMe);
        addToast('Signed in to ROYS · MyVault.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [addToast]
  );

  const register = useCallback(
    async (fullName, email, password) => {
      try {
        await registerWithEmail(fullName, email, password);
        addToast('Account created! Please check your email to verify your address.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [addToast]
  );

  const sendPasswordReset = useCallback(
    async (email) => {
      try {
        await resetPasswordEmail(email);
        addToast('Password reset email sent. Check your inbox.', 'info');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [addToast]
  );

  const resendVerification = useCallback(async () => {
    try {
      await resendVerificationEmail();
      addToast('Verification email sent!', 'info');
    } catch (err) {
      addToast(mapAuthError(err), 'error');
    }
  }, [addToast]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
      setUnlockedPayloads({});
      addToast('You have been logged out securely.', 'info');
    } catch (err) {
      addToast(mapAuthError(err), 'error');
    }
  }, [addToast]);

  const updateProfile = useCallback(
    async (updates) => {
      if (!firebaseUser) return;
      const displayName = updates.displayName ?? vault.user.displayName;
      const nextProfile = {
        displayName,
        avatarInitials: getInitials(displayName),
      };
      setVault((prev) => ({
        ...prev,
        user: { ...prev.user, ...nextProfile },
      }));
      try {
        await updateAuthDisplayName(displayName);
        await updateUserProfileDoc(firebaseUser.uid, nextProfile);
        addToast('Profile settings saved to cloud.');
      } catch (err) {
        addToast(err.message || 'Failed to update profile.', 'error');
      }
    },
    [firebaseUser, vault.user.displayName, addToast]
  );

  const updateNotifications = useCallback(
    async (updates) => {
      if (!firebaseUser) return;
      const nextNotifs = { ...vault.notifications, ...updates };
      setVault((prev) => ({ ...prev, notifications: nextNotifs }));
      try {
        await updateUserProfileDoc(firebaseUser.uid, { notifications: nextNotifs });
        addToast('Notification preferences updated.');
      } catch (err) {
        addToast(err.message || 'Failed to update preferences.', 'error');
      }
    },
    [firebaseUser, vault.notifications, addToast]
  );

  const requestConfirm = useCallback(
    ({ title, message, confirmLabel = 'Delete', tone = 'danger', onConfirm }) => {
      setConfirmState({ open: true, title, message, confirmLabel, tone, onConfirm });
    },
    []
  );

  const closeConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, open: false, onConfirm: null }));
  }, []);

  // Protection & Encryption helpers
  const unlockedIds = useMemo(() => new Set(Object.keys(unlockedPayloads)), [unlockedPayloads]);

  const unlockRecordWithPassword = useCallback(async (record, password) => {
    if (!record?.cryptoMeta) {
      throw new Error('Encrypted payload is missing.');
    }
    const decrypted = await decryptSensitivePayload(record.cryptoMeta, password);
    setUnlockedPayloads((prev) => ({ ...prev, [record.id]: decrypted }));
    return decrypted;
  }, []);

  const lockRecord = useCallback((id) => {
    setUnlockedPayloads((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const lockAll = useCallback(() => {
    setUnlockedPayloads({});
    addToast('All protected records locked.', 'info');
  }, [addToast]);

  const changeRecordPassword = useCallback(
    async (entityType, record, currentPassword, newPassword) => {
      if (!firebaseUser) return;
      const decrypted = await decryptSensitivePayload(record.cryptoMeta, currentPassword);
      const cryptoMeta = await encryptSensitivePayload(decrypted, newPassword);
      await updateRecordDoc(firebaseUser.uid, entityType, record.id, { cryptoMeta });

      const updater = (list) =>
        list.map((x) => (x.id === record.id ? { ...x, cryptoMeta } : x));

      setVault((prev) => ({
        ...prev,
        emergencyContacts: entityType === 'emergency' ? updater(prev.emergencyContacts) : prev.emergencyContacts,
        contactGroups: entityType === 'group' ? updater(prev.contactGroups) : prev.contactGroups,
        contacts: entityType === 'contact' ? updater(prev.contacts) : prev.contacts,
        notes: entityType === 'note' ? updater(prev.notes) : prev.notes,
        mediaItems: entityType === 'media' ? updater(prev.mediaItems) : prev.mediaItems,
      }));
      addToast(`Protection password updated for "${record.name || record.title}".`);
    },
    [firebaseUser, addToast]
  );

  // Generic encrypted-aware record builder
  const prepareRecordForStorage = async (entityType, rawData) => {
    const { protectionPassword, ...rest } = rawData;
    if (rest.isProtected) {
      if (!protectionPassword || protectionPassword.trim().length < 4) {
        throw new Error('Protection password must be at least 4 characters.');
      }
      const { sensitive, masked } = extractSensitiveFields(entityType, rest);
      const cryptoMeta = await encryptSensitivePayload(sensitive, protectionPassword.trim());
      return { ...rest, ...masked, isProtected: true, cryptoMeta };
    }
    return { ...rest, isProtected: false, cryptoMeta: null };
  };

  // Emergency Contacts CRUD
  const addEmergencyContact = useCallback(
    async (data) => {
      if (!firebaseUser) return null;
      const now = new Date().toISOString();
      const base = {
        id: createId('em'),
        name: data.name.trim(),
        relationship: data.relationship.trim(),
        folder: (data.folder || 'Family').trim(),
        phone: data.phone.trim(),
        altPhone: (data.altPhone || '').trim(),
        email: (data.email || '').trim(),
        address: (data.address || '').trim(),
        notes: (data.notes || '').trim(),
        isFavorite: Boolean(data.isFavorite),
        isProtected: Boolean(data.isProtected),
        protectionPassword: data.protectionPassword || '',
        createdAt: now,
        updatedAt: now,
      };
      const item = await prepareRecordForStorage('emergency', base);
      await saveRecordDoc(firebaseUser.uid, 'emergency', item.id, item);
      setVault((prev) => ({ ...prev, emergencyContacts: [item, ...prev.emergencyContacts] }));
      logActivity('Added emergency contact', item.name, 'Emergency Contacts');
      addToast(`Emergency contact "${item.name}" saved to cloud.`);
      return item;
    },
    [firebaseUser, addToast, logActivity]
  );

  const updateEmergencyContact = useCallback(
    async (id, updates) => {
      if (!firebaseUser) return;
      const existing = vault.emergencyContacts.find((c) => c.id === id);
      if (!existing) return;

      let nextFields = { ...updates, updatedAt: new Date().toISOString() };
      if ('isProtected' in updates || 'protectionPassword' in updates) {
        const merged = { ...existing, ...(unlockedPayloads[id] || {}), ...updates };
        const prepared = await prepareRecordForStorage('emergency', merged);
        nextFields = { ...prepared, updatedAt: nextFields.updatedAt };
        delete nextFields.id;
      }

      await updateRecordDoc(firebaseUser.uid, 'emergency', id, nextFields);
      setVault((prev) => ({
        ...prev,
        emergencyContacts: prev.emergencyContacts.map((c) =>
          c.id === id ? { ...c, ...nextFields } : c
        ),
      }));
      addToast('Emergency contact updated.');
    },
    [firebaseUser, vault.emergencyContacts, unlockedPayloads, addToast]
  );

  // Contact Groups CRUD
  const addContactGroup = useCallback(
    async (data) => {
      if (!firebaseUser) return null;
      const base = {
        id: createId('grp'),
        name: data.name.trim(),
        description: (data.description || '').trim(),
        color: data.color || '#16834A',
        isFavorite: Boolean(data.isFavorite),
        isProtected: Boolean(data.isProtected),
        protectionPassword: data.protectionPassword || '',
        createdAt: new Date().toISOString(),
      };
      const group = await prepareRecordForStorage('group', base);
      await saveRecordDoc(firebaseUser.uid, 'group', group.id, group);
      setVault((prev) => ({ ...prev, contactGroups: [...prev.contactGroups, group] }));
      logActivity('Created contact group', group.name, 'Contact Book');
      addToast(`Group "${group.name}" created.`);
      return group;
    },
    [firebaseUser, addToast, logActivity]
  );

  const updateContactGroup = useCallback(
    async (id, updates) => {
      if (!firebaseUser) return;
      const existing = vault.contactGroups.find((g) => g.id === id);
      if (!existing) return;

      let nextFields = { ...updates };
      if ('isProtected' in updates || 'protectionPassword' in updates) {
        const merged = { ...existing, ...(unlockedPayloads[id] || {}), ...updates };
        const prepared = await prepareRecordForStorage('group', merged);
        nextFields = { ...prepared };
        delete nextFields.id;
      }

      await updateRecordDoc(firebaseUser.uid, 'group', id, nextFields);
      setVault((prev) => ({
        ...prev,
        contactGroups: prev.contactGroups.map((g) => (g.id === id ? { ...g, ...nextFields } : g)),
      }));
      addToast('Contact group updated.');
    },
    [firebaseUser, vault.contactGroups, unlockedPayloads, addToast]
  );

  // Contacts CRUD & Bulk Batch Insert
  const addContact = useCallback(
    async (data) => {
      if (!firebaseUser) return null;
      const base = {
        id: createId('cnt'),
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: (data.email || '').trim(),
        groupId: data.groupId || vault.contactGroups[0]?.id || 'default',
        notes: (data.notes || '').trim(),
        isFavorite: Boolean(data.isFavorite),
        isProtected: Boolean(data.isProtected),
        protectionPassword: data.protectionPassword || '',
        createdAt: new Date().toISOString(),
      };
      const item = await prepareRecordForStorage('contact', base);
      await saveRecordDoc(firebaseUser.uid, 'contact', item.id, item);
      setVault((prev) => ({ ...prev, contacts: [item, ...prev.contacts] }));
      logActivity('Added contact', item.name, 'Contact Book');
      addToast(`Contact "${item.name}" saved.`);
      return item;
    },
    [firebaseUser, vault.contactGroups, addToast, logActivity]
  );

  const addBulkContacts = useCallback(
    async (entries, defaultGroupId) => {
      if (!firebaseUser) return 0;
      const now = new Date().toISOString();
      const targetGroup = defaultGroupId || vault.contactGroups[0]?.id || 'default';
      const newItems = entries.map((e) => ({
        id: createId('cnt'),
        name: e.name.trim(),
        phone: e.phone.trim(),
        email: (e.email || '').trim(),
        groupId: e.groupId || targetGroup,
        notes: (e.notes || '').trim(),
        isFavorite: false,
        isProtected: false,
        cryptoMeta: null,
        createdAt: now,
      }));
      await bulkSaveContacts(firebaseUser.uid, newItems);
      setVault((prev) => ({ ...prev, contacts: [...newItems, ...prev.contacts] }));
      logActivity('Bulk added contacts', `${newItems.length} contacts`, 'Contact Book');
      addToast(`${newItems.length} contact${newItems.length === 1 ? '' : 's'} saved to Firestore!`);
      return newItems.length;
    },
    [firebaseUser, vault.contactGroups, addToast, logActivity]
  );

  const updateContact = useCallback(
    async (id, updates) => {
      if (!firebaseUser) return;
      const existing = vault.contacts.find((c) => c.id === id);
      if (!existing) return;

      let nextFields = { ...updates };
      if ('isProtected' in updates || 'protectionPassword' in updates) {
        const merged = { ...existing, ...(unlockedPayloads[id] || {}), ...updates };
        const prepared = await prepareRecordForStorage('contact', merged);
        nextFields = { ...prepared };
        delete nextFields.id;
      }

      await updateRecordDoc(firebaseUser.uid, 'contact', id, nextFields);
      setVault((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === id ? { ...c, ...nextFields } : c)),
      }));
      addToast('Contact updated.');
    },
    [firebaseUser, vault.contacts, unlockedPayloads, addToast]
  );

  // Personal Notes CRUD
  const addNote = useCallback(
    async (data) => {
      if (!firebaseUser) return null;
      const now = new Date().toISOString();
      const base = {
        id: createId('note'),
        title: data.title.trim(),
        category: (data.category || 'General').trim(),
        description: (data.description || '').trim(),
        content: data.content || '',
        isFavorite: Boolean(data.isFavorite),
        isPinned: Boolean(data.isPinned),
        isProtected: Boolean(data.isProtected),
        protectionPassword: data.protectionPassword || '',
        createdAt: now,
        updatedAt: now,
      };
      const item = await prepareRecordForStorage('note', base);
      await saveRecordDoc(firebaseUser.uid, 'note', item.id, item);
      setVault((prev) => ({ ...prev, notes: [item, ...prev.notes] }));
      logActivity('Created personal note', item.title, 'Personal Notes');
      addToast(`Note "${item.title}" saved.`);
      return item;
    },
    [firebaseUser, addToast, logActivity]
  );

  const updateNote = useCallback(
    async (id, updates) => {
      if (!firebaseUser) return;
      const existing = vault.notes.find((n) => n.id === id);
      if (!existing) return;

      let nextFields = { ...updates, updatedAt: new Date().toISOString() };
      if ('isProtected' in updates || 'protectionPassword' in updates) {
        const merged = { ...existing, ...(unlockedPayloads[id] || {}), ...updates };
        const prepared = await prepareRecordForStorage('note', merged);
        nextFields = { ...prepared, updatedAt: nextFields.updatedAt };
        delete nextFields.id;
      }

      await updateRecordDoc(firebaseUser.uid, 'note', id, nextFields);
      setVault((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...nextFields } : n)),
      }));
      addToast('Note updated.');
    },
    [firebaseUser, vault.notes, unlockedPayloads, addToast]
  );

  // Photos & Videos CRUD
  const addMediaItems = useCallback(
    async (items) => {
      if (!firebaseUser) return [];
      const now = new Date().toISOString();
      const prepared = await Promise.all(
        items.map(async (m) => {
          const item = {
            id: createId('med'),
            title: m.title.trim() || 'Untitled Media',
            mediaType: m.mediaType,
            mimeType: m.mimeType || '',
            url: m.url,
            sizeLabel: m.sizeLabel || '',
            notes: (m.notes || '').trim(),
            isFavorite: Boolean(m.isFavorite),
            isProtected: Boolean(m.isProtected),
            cryptoMeta: null,
            createdAt: now,
          };
          await saveRecordDoc(firebaseUser.uid, 'media', item.id, item);
          return item;
        })
      );
      setVault((prev) => ({ ...prev, mediaItems: [...prepared, ...prev.mediaItems] }));
      logActivity(
        'Uploaded media',
        `${prepared.length} ${prepared.length === 1 ? 'file' : 'files'}`,
        'Photos & Videos'
      );
      addToast(`${prepared.length} media ${prepared.length === 1 ? 'file' : 'files'} saved.`);
      return prepared;
    },
    [firebaseUser, addToast, logActivity]
  );

  const updateMediaItem = useCallback(
    async (id, updates) => {
      if (!firebaseUser) return;
      const existing = vault.mediaItems.find((m) => m.id === id);
      if (!existing) return;

      let nextFields = { ...updates };
      if ('isProtected' in updates || 'protectionPassword' in updates) {
        const merged = { ...existing, ...(unlockedPayloads[id] || {}), ...updates };
        const prepared = await prepareRecordForStorage('media', merged);
        nextFields = { ...prepared };
        delete nextFields.id;
      }

      await updateRecordDoc(firebaseUser.uid, 'media', id, nextFields);
      setVault((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.map((m) => (m.id === id ? { ...m, ...nextFields } : m)),
      }));
      addToast('Media item updated.');
    },
    [firebaseUser, vault.mediaItems, unlockedPayloads, addToast]
  );

  const deleteRecord = useCallback(
    async (entityType, id) => {
      if (!firebaseUser) return;
      await deleteRecordDoc(firebaseUser.uid, entityType, id);
      setVault((prev) => {
        const nextState = { ...prev };
        if (entityType === 'emergency') {
          nextState.emergencyContacts = prev.emergencyContacts.filter((x) => x.id !== id);
        } else if (entityType === 'contact') {
          nextState.contacts = prev.contacts.filter((x) => x.id !== id);
        } else if (entityType === 'group') {
          nextState.contactGroups = prev.contactGroups.filter((x) => x.id !== id);
        } else if (entityType === 'note') {
          nextState.notes = prev.notes.filter((x) => x.id !== id);
        } else if (entityType === 'media') {
          nextState.mediaItems = prev.mediaItems.filter((x) => x.id !== id);
        }
        return nextState;
      });
      addToast('Record deleted from cloud.', 'info');
    },
    [firebaseUser, addToast]
  );

  // Opt-in migration of existing localStorage data (never automatic)
  const importLocalDataToCloud = useCallback(async () => {
    if (!firebaseUser || !localSnapshot?.data) return;
    const d = localSnapshot.data;
    try {
      for (const g of d.contactGroups || []) {
        const { protectionPassword: _p, ...safeG } = g;
        await saveRecordDoc(firebaseUser.uid, 'group', g.id, { ...safeG, isProtected: false, cryptoMeta: null });
      }
      if ((d.contacts || []).length > 0) {
        const safeContacts = d.contacts.map(({ protectionPassword: _p, ...c }) => ({
          ...c,
          isProtected: false,
          cryptoMeta: null,
        }));
        await bulkSaveContacts(firebaseUser.uid, safeContacts);
      }
      for (const em of d.emergencyContacts || []) {
        const { protectionPassword: _p, ...safeEm } = em;
        await saveRecordDoc(firebaseUser.uid, 'emergency', em.id, { ...safeEm, isProtected: false, cryptoMeta: null });
      }
      for (const n of d.notes || []) {
        const { protectionPassword: _p, ...safeN } = n;
        await saveRecordDoc(firebaseUser.uid, 'note', n.id, { ...safeN, isProtected: false, cryptoMeta: null });
      }
      await refreshVault(firebaseUser);
      setLocalSnapshot(null);
      addToast('Local records imported to your cloud account!');
    } catch (err) {
      addToast(err.message || 'Failed to import local records.', 'error');
    }
  }, [firebaseUser, localSnapshot, refreshVault, addToast]);

  const stats = useMemo(() => {
    const protectedCount =
      vault.emergencyContacts.filter((x) => x.isProtected).length +
      vault.contactGroups.filter((x) => x.isProtected).length +
      vault.contacts.filter((x) => x.isProtected).length +
      vault.notes.filter((x) => x.isProtected).length +
      vault.mediaItems.filter((x) => x.isProtected).length;

    const totalSaved =
      vault.emergencyContacts.length +
      vault.contacts.length +
      vault.notes.length +
      vault.mediaItems.length;

    return {
      totalSaved,
      emergencyCount: vault.emergencyContacts.length,
      groupsCount: vault.contactGroups.length,
      notesCount: vault.notes.length,
      mediaCount: vault.mediaItems.length,
      protectedCount,
    };
  }, [vault]);

  const value = {
    vault,
    stats,
    firebaseUser,
    isAuthenticated: Boolean(firebaseUser),
    authLoading,
    dataLoading,
    theme,
    setTheme: setThemeState,
    unlockedIds,
    unlockedPayloads,
    unlockRecordWithPassword,
    lockRecord,
    lockAll,
    changeRecordPassword,
    toasts,
    addToast,
    dismissToast,
    globalSearchOpen,
    setGlobalSearchOpen,
    quickAddState,
    openQuickAdd: (initialAction = null) => setQuickAddState({ open: true, initialAction }),
    closeQuickAdd: () => setQuickAddState({ open: false, initialAction: null }),
    confirmState,
    requestConfirm,
    closeConfirm,
    login,
    register,
    sendPasswordReset,
    resendVerification,
    logout,
    updateProfile,
    updateNotifications,
    addEmergencyContact,
    updateEmergencyContact,
    addContactGroup,
    updateContactGroup,
    addContact,
    addBulkContacts,
    updateContact,
    addNote,
    updateNote,
    addMediaItems,
    updateMediaItem,
    deleteRecord,
    localSnapshot,
    importLocalDataToCloud,
  };

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}
