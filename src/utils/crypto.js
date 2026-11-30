/**
 * Client-side Web Crypto utilities for individually password-protected records.
 *
 * Uses PBKDF2 (SHA-256, 100,000 iterations) + random 16-byte salt to derive an
 * AES-GCM 256-bit key, and encrypts sensitive fields before writing to Firestore.
 * Plaintext record passwords are NEVER stored in Firestore or localStorage.
 */

const ITERATIONS = 100_000;

function toBase64(bytes) {
  let binary = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKey(password, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey', 'deriveBits']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a JSON-serializable payload with AES-GCM using a password-derived key.
 * Returns { salt, iv, encryptedPayload } as base64 strings.
 */
export async function encryptSensitivePayload(payloadObj, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);

  const enc = new TextEncoder();
  const plaintext = enc.encode(JSON.stringify(payloadObj));

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );

  return {
    salt: toBase64(salt),
    iv: toBase64(iv),
    encryptedPayload: toBase64(ciphertext),
  };
}

/**
 * Decrypts { salt, iv, encryptedPayload } with the user's password.
 * Throws an error if the password is incorrect or the data was tampered with.
 */
export async function decryptSensitivePayload({ salt, iv, encryptedPayload }, password) {
  const saltBytes = fromBase64(salt);
  const ivBytes = fromBase64(iv);
  const cipherBytes = fromBase64(encryptedPayload);

  const key = await deriveKey(password, saltBytes);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    cipherBytes
  );

  const dec = new TextDecoder();
  return JSON.parse(dec.decode(plainBuffer));
}
