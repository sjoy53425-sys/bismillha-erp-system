/**
 * IndexedDB High-Capacity Persistent Storage Engine
 * Provides multi-megabyte / gigabyte storage for database backups and cloud object snapshots,
 * completely bypassing browser localStorage 5MB quota restrictions.
 */

const IDB_NAME = 'bismillah_erp_idb';
const IDB_VERSION = 1;

export const STORES = {
  SNAPSHOTS: 'backup_snapshots',
  CLOUD_BUCKET: 'cloud_bucket_objects',
  KV: 'key_value_store'
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function getIDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB is not supported in this environment.'));
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.SNAPSHOTS)) {
        db.createObjectStore(STORES.SNAPSHOTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CLOUD_BUCKET)) {
        db.createObjectStore(STORES.CLOUD_BUCKET, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.KV)) {
        db.createObjectStore(STORES.KV, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      console.error('[IndexedDB] Failed to open database:', request.error);
      reject(request.error);
    };
  });

  return dbPromise;
}

export async function idbGet<T = any>(storeName: string, key: string): Promise<T | undefined> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error(`[IndexedDB] Error reading key "${key}" from store "${storeName}":`, err);
    return undefined;
  }
}

export async function idbGetAll<T = any>(storeName: string): Promise<T[]> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error(`[IndexedDB] Error reading all from store "${storeName}":`, err);
    return [];
  }
}

export async function idbSet<T = any>(storeName: string, value: T): Promise<void> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error(`[IndexedDB] Error setting value in store "${storeName}":`, err);
  }
}

export async function idbDelete(storeName: string, key: string): Promise<void> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error(`[IndexedDB] Error deleting key "${key}" from store "${storeName}":`, err);
  }
}

export async function idbClear(storeName: string): Promise<void> {
  try {
    const db = await getIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error(`[IndexedDB] Error clearing store "${storeName}":`, err);
  }
}
