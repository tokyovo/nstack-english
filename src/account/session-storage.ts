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

// The device token the server gives at sign-up and sign-in (server/accounts.ts). It is not a
// session: it only lets this device keep its own sign-in limit while others guess the email, so
// it is kept after signing out.
const DEVICE_KEY = 'hocenglish.device';

export async function readDeviceToken(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(DEVICE_KEY);
  try {
    return await SecureStore.getItemAsync(DEVICE_KEY);
  } catch {
    return null;
  }
}

export async function writeDeviceToken(value: string): Promise<void> {
  if (Platform.OS === 'web') localStorage.setItem(DEVICE_KEY, value);
  else await SecureStore.setItemAsync(DEVICE_KEY, value);
}

/** For tests: a device that has never signed in. */
export async function deleteDeviceToken(): Promise<void> {
  if (Platform.OS === 'web') localStorage.removeItem(DEVICE_KEY);
  else await SecureStore.deleteItemAsync(DEVICE_KEY);
}
