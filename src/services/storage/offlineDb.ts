import type { CockpitState, OfflineQueueItem } from '../../types/cockpit';

const DB_NAME = 'unterrichts-cockpit-db';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_QUEUE = 'queue';
const STATE_KEY = 'cockpit_master_state';
const LS_STATE_FALLBACK = 'lehrer_cockpit_state_v1';
const LS_QUEUE_FALLBACK = 'lehrer_cockpit_queue_v1';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_QUEUE)) {
          db.createObjectStore(STORE_QUEUE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadStateFromOfflineDb(): Promise<CockpitState | null> {
  const db = await openDb();
  if (db) {
    try {
      const result = await new Promise<CockpitState | null>((resolve) => {
        const tx = db.transaction(STORE_STATE, 'readonly');
        const store = tx.objectStore(STORE_STATE);
        const req = store.get(STATE_KEY);
        req.onsuccess = () => resolve((req.result as CockpitState) || null);
        req.onerror = () => resolve(null);
      });
      if (result) return result;
    } catch {
      // Fallback unten verwenden
    }
  }

  try {
    const raw = localStorage.getItem(LS_STATE_FALLBACK);
    return raw ? (JSON.parse(raw) as CockpitState) : null;
  } catch {
    return null;
  }
}

export async function saveStateToOfflineDb(state: CockpitState): Promise<void> {
  try {
    localStorage.setItem(LS_STATE_FALLBACK, JSON.stringify(state));
  } catch {
    // Speicherlimit ignorieren, IndexedDB übernimmt
  }

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      store.put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveQueueToOfflineDb(queue: OfflineQueueItem[]): Promise<void> {
  try {
    localStorage.setItem(LS_QUEUE_FALLBACK, JSON.stringify(queue));
  } catch {
    // Ignorieren
  }

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_QUEUE, 'readwrite');
      const store = tx.objectStore(STORE_QUEUE);
      store.put(queue, 'items');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadQueueFromOfflineDb(): Promise<OfflineQueueItem[]> {
  const db = await openDb();
  if (db) {
    try {
      const res = await new Promise<OfflineQueueItem[] | null>((resolve) => {
        const tx = db.transaction(STORE_QUEUE, 'readonly');
        const store = tx.objectStore(STORE_QUEUE);
        const req = store.get('items');
        req.onsuccess = () => resolve((req.result as OfflineQueueItem[]) || null);
        req.onerror = () => resolve(null);
      });
      if (res) return res;
    } catch {
      // Fallback
    }
  }

  try {
    const raw = localStorage.getItem(LS_QUEUE_FALLBACK);
    return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

export async function clearOfflineDb(): Promise<void> {
  try {
    localStorage.removeItem(LS_STATE_FALLBACK);
    localStorage.removeItem(LS_QUEUE_FALLBACK);
  } catch {
    // Ignorieren
  }

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([STORE_STATE, STORE_QUEUE], 'readwrite');
      tx.objectStore(STORE_STATE).clear();
      tx.objectStore(STORE_QUEUE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
