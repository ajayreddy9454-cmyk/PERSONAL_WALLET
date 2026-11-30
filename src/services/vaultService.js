import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { getInitials } from '../utils/formatters';

const COLLECTION_MAP = {
  emergency: 'emergencyContacts',
  group: 'contactGroups',
  contact: 'contacts',
  note: 'notes',
  media: 'mediaItems',
  activity: 'activityLog',
};

function userDocRef(uid) {
  return doc(db, 'users', uid);
}

function userSubCol(uid, colName) {
  return collection(db, 'users', uid, colName);
}

/**
 * Ensures the user's root profile document exists in Firestore.
 * Does NOT auto-import local demo data.
 */
export async function ensureUserProfile(firebaseUser) {
  const ref = userDocRef(firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data();
  }
  const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Vault User';
  const profile = {
    uid: firebaseUser.uid,
    displayName,
    email: firebaseUser.email || '',
    avatarInitials: getInitials(displayName),
    role: 'Personal Vault Owner',
    joinedAt: new Date().toISOString(),
    notifications: {
      activityAlerts: true,
      securityReminders: true,
      weeklyDigest: false,
    },
  };
  await setDoc(ref, profile);
  return profile;
}

export async function updateUserProfileDoc(uid, updates) {
  await updateDoc(userDocRef(uid), updates);
}

export async function fetchUserVaultData(uid) {
  const [profileSnap, emSnap, grpSnap, cntSnap, noteSnap, medSnap, actSnap] = await Promise.all([
    getDoc(userDocRef(uid)),
    getDocs(query(userSubCol(uid, 'emergencyContacts'), orderBy('createdAt', 'desc'))),
    getDocs(query(userSubCol(uid, 'contactGroups'), orderBy('createdAt', 'asc'))),
    getDocs(query(userSubCol(uid, 'contacts'), orderBy('createdAt', 'desc'))),
    getDocs(query(userSubCol(uid, 'notes'), orderBy('updatedAt', 'desc'))),
    getDocs(query(userSubCol(uid, 'mediaItems'), orderBy('createdAt', 'desc'))),
    getDocs(query(userSubCol(uid, 'activityLog'), orderBy('timestamp', 'desc'), limit(30))),
  ]);

  return {
    profile: profileSnap.exists() ? profileSnap.data() : null,
    emergencyContacts: emSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    contactGroups: grpSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    contacts: cntSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    notes: noteSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    mediaItems: medSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    activityLog: actSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function saveRecordDoc(uid, entityType, id, data) {
  const colName = COLLECTION_MAP[entityType];
  if (!colName) throw new Error(`Unknown entity type: ${entityType}`);
  // Strip any accidental plaintext password before writing to Firestore
  const { protectionPassword: _omit, ...safeData } = data;
  await setDoc(doc(db, 'users', uid, colName, id), safeData);
}

export async function updateRecordDoc(uid, entityType, id, updates) {
  const colName = COLLECTION_MAP[entityType];
  if (!colName) throw new Error(`Unknown entity type: ${entityType}`);
  const { protectionPassword: _omit, ...safeUpdates } = updates;
  await updateDoc(doc(db, 'users', uid, colName, id), safeUpdates);
}

export async function deleteRecordDoc(uid, entityType, id) {
  const colName = COLLECTION_MAP[entityType];
  if (!colName) throw new Error(`Unknown entity type: ${entityType}`);
  await deleteDoc(doc(db, 'users', uid, colName, id));
}

/**
 * Bulk inserts contacts (15, 40, 100+) using chunked Firestore writeBatch (450 ops/batch).
 */
export async function bulkSaveContacts(uid, contactDocs) {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < contactDocs.length; i += CHUNK_SIZE) {
    const chunk = contactDocs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((c) => {
      const { protectionPassword: _omit, ...safeData } = c;
      const ref = doc(db, 'users', uid, 'contacts', c.id);
      batch.set(ref, safeData);
    });
    await batch.commit();
  }
}

export async function appendActivityDoc(uid, entry) {
  await setDoc(doc(db, 'users', uid, 'activityLog', entry.id), entry);
}
