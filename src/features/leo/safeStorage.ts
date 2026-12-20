/**
 * SSR & Private-Mode safe localStorage helper adapted from ReFourX.
 */
const memoryFallback = new Map<string, string>();

function getNativeLocalStorage(): Storage | null {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function' &&
      typeof window.localStorage.setItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    // Restricted mode
  }
  return null;
}

export function readSafeStorage(key: string): string | null {
  const store = getNativeLocalStorage();
  if (store) {
    try {
      const val = store.getItem(key);
      if (val !== null) return val;
    } catch {
      // Fallback
    }
  }
  return memoryFallback.get(key) ?? null;
}

export function writeSafeStorage(key: string, value: string): boolean {
  memoryFallback.set(key, value);
  const store = getNativeLocalStorage();
  if (!store) return false;
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
