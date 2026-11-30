/**
 * LocalStorage helpers preserved for safe, opt-in migration of any existing
 * local data into a user's authenticated Firestore account.
 * Existing local data is never automatically deleted or migrated without user confirmation.
 */

const LEGACY_KEYS = ['roys_myvault_state_v2', 'roys_myvault_state_v1'];

export function findLocalVaultSnapshot() {
  try {
    for (const key of LEGACY_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        const totalCount =
          (parsed.emergencyContacts?.length || 0) +
          (parsed.contactGroups?.length || 0) +
          (parsed.contacts?.length || 0) +
          (parsed.notes?.length || 0) +
          (parsed.mediaItems?.length || 0);
        if (totalCount > 0) {
          return { key, data: parsed, totalCount };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalVaultSnapshot(key) {
  try {
    if (key) localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
