// Where the session lives: the device keychain (expo-secure-store) on iOS and Android,
// localStorage on web (the browser has no keychain a web app can use).
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'hocenglish.session';

export async function readSession(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(KEY);
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    // A keychain entry that cannot be decrypted (e.g. restored from a backup) is no session.
    return null;
  }
}

export async function writeSession(value: string): Promise<void> {
  if (Platform.OS === 'web') localStorage.setItem(KEY, value);
  else await SecureStore.setItemAsync(KEY, value);
}

export async function deleteSession(): Promise<void> {
  if (Platform.OS === 'web') localStorage.removeItem(KEY);
  else await SecureStore.deleteItemAsync(KEY);
}

// The device tokens the server gives at sign-up and sign-in (server/accounts.ts), one per email
// that signed in here. A token is not a session: it only lets this device keep its own sign-in
// limit while others guess the email, so the tokens are kept after signing out.
const DEVICE_KEY = 'hocenglish.devices';
/** Emails whose token is kept; the oldest is forgotten past this. */
const KEPT_DEVICE_EMAILS = 10;

async function readRaw(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(DEVICE_KEY);
  try {
    return await SecureStore.getItemAsync(DEVICE_KEY);
  } catch {
    return null;
  }
}

async function readTokens(): Promise<[string, string][]> {
  try {
    const saved: unknown = JSON.parse((await readRaw()) ?? '[]');
    return Array.isArray(saved)
      ? saved.filter((entry): entry is [string, string] => Array.isArray(entry) && entry.every((x) => typeof x === 'string'))
      : [];
  } catch {
    return [];
  }
}

const key = (email: string) => email.trim().toLowerCase();

/** The token this device was given for `email`, if any. */
export async function readDeviceToken(email: string): Promise<string | null> {
  return (await readTokens()).find(([saved]) => saved === key(email))?.[1] ?? null;
}

export async function writeDeviceToken(email: string, token: string): Promise<void> {
  const others = (await readTokens()).filter(([saved]) => saved !== key(email));
  const value = JSON.stringify([...others, [key(email), token]].slice(-KEPT_DEVICE_EMAILS));
  if (Platform.OS === 'web') localStorage.setItem(DEVICE_KEY, value);
  else await SecureStore.setItemAsync(DEVICE_KEY, value);
}

/** For tests: a device that has never signed in. */
export async function deleteDeviceTokens(): Promise<void> {
  if (Platform.OS === 'web') localStorage.removeItem(DEVICE_KEY);
  else await SecureStore.deleteItemAsync(DEVICE_KEY);
}
