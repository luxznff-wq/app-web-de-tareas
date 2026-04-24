/**
 * Typed wrapper around localStorage.
 * Keeps all serialisation logic in one place.
 * The Zustand `persist` middleware calls this internally;
 * you can also use it directly in tests or SSR guards.
 */

export interface StorageService<T> {
  getItem: (key: string) => T | null;
  setItem: (key: string, value: T) => void;
  removeItem: (key: string) => void;
}

function createLocalStorageService<T>(): StorageService<T> {
  return {
    getItem(key) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        console.warn(`[storage] Failed to read key "${key}"`);
        return null;
      }
    },

    setItem(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        console.warn(`[storage] Failed to write key "${key}"`);
      }
    },

    removeItem(key) {
      try {
        localStorage.removeItem(key);
      } catch {
        console.warn(`[storage] Failed to remove key "${key}"`);
      }
    },
  };
}

export const storageService = createLocalStorageService<unknown>();
