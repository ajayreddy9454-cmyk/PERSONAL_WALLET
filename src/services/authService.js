import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';

export function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/invalid-api-key':
      return 'Firebase API key is not configured yet. Add your Firebase config in .env or src/firebase.js.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export async function loginWithEmail(email, password, rememberMe = true) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet. Please add your Firebase Web App config.');
  }
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function registerWithEmail(fullName, email, password) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet. Please add your Firebase Web App config.');
  }
  await setPersistence(auth, browserLocalPersistence);
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) {
    await firebaseUpdateProfile(credential.user, { displayName: fullName.trim() });
  }
  await sendEmailVerification(credential.user);
  return credential.user;
}

export async function resetPasswordEmail(email) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet. Please add your Firebase Web App config.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('No signed-in user.');
  await sendEmailVerification(auth.currentUser);
}

export async function updateAuthDisplayName(displayName) {
  if (!auth.currentUser) return;
  await firebaseUpdateProfile(auth.currentUser, { displayName: displayName.trim() });
}

export async function logoutUser() {
  await signOut(auth);
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}
