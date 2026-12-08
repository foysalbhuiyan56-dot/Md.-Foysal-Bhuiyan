/**
 * Offline-First IndexedDB Wrapper for AlluraVentures Global
 * Stores 2,000+ SKU states, processed image blobs, and offline sync queue.
 */

const DB_NAME = 'AlluraOfflineCatalogDB_v1';
const DB_VERSION = 1;

export interface OfflineSyncTask {
  id: string;
  type: string;
  payload: any;
  timestamp: number;
}

export function initOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('skus')) {
        db.createObjectStore('skus', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id' });
      }
    };
  });
}

export async function saveSkuState(skuId: string, data: any): Promise<void> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('skus', 'readwrite');
    const store = tx.objectStore('skus');
    const record = { id: skuId, ...data, updatedAt: Date.now() };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getSkuState(skuId: string): Promise<any | null> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('skus', 'readonly');
    const store = tx.objectStore('skus');
    const req = store.get(skuId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllSkuStates(): Promise<any[]> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('skus', 'readonly');
    const store = tx.objectStore('skus');
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function saveImageBlob(id: string, blob: Blob): Promise<void> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('blobs', 'readwrite');
    const store = tx.objectStore('blobs');
    const req = store.put({ id, blob, savedAt: Date.now() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getImageBlob(id: string): Promise<Blob | null> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('blobs', 'readonly');
    const store = tx.objectStore('blobs');
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result?.blob || null);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueSyncTask(task: { type: string; payload: any }): Promise<void> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('syncQueue', 'readwrite');
    const store = tx.objectStore('syncQueue');
    const record: OfflineSyncTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: task.type,
      payload: task.payload,
      timestamp: Date.now(),
    };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getSyncQueue(): Promise<OfflineSyncTask[]> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('syncQueue', 'readonly');
    const store = tx.objectStore('syncQueue');
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function clearSyncQueue(taskIds: string[]): Promise<void> {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('syncQueue', 'readwrite');
    const store = tx.objectStore('syncQueue');
    taskIds.forEach((id) => store.delete(id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function autoWarmUpOfflineDatabase(): Promise<void> {
  try {
    const db = await initOfflineDB();
    const tx = db.transaction('skus', 'readwrite');
    const store = tx.objectStore('skus');
    const req = store.get('app_warmed_up');
    req.onsuccess = () => {
      if (!req.result) {
        store.put({
          id: 'app_warmed_up',
          warmedAt: Date.now(),
          version: '12.0',
          status: 'cached-offline-ready',
        });
      }
    };
  } catch {
    // ignore offline DB errors
  }
}

