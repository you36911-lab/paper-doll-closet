// Local storage for Paper Doll Closet.
// Everything (records + photos) lives in this browser's IndexedDB.
// Nothing is uploaded anywhere.

const DB_NAME = 'paper-doll-closet';
const VERSION = 1;
let dbPromise;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('records')) {
        const store = db.createObjectStore('records', { keyPath: 'id' });
        store.createIndex('kind', 'kind');
      }
      if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run(storeName, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    const req = fn(store);
    if (req) req.onsuccess = () => { result = req.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function all(kind) {
  const rows = await run('records', 'readonly', s => s.index('kind').getAll(kind));
  return (rows || []).sort((a, b) => (a.created || 0) - (b.created || 0));
}

export const get = id => run('records', 'readonly', s => s.get(id));

export async function put(rec) {
  const now = Date.now();
  if (!rec.id) rec.id = uid();
  if (!rec.created) rec.created = now;
  rec.updated = now;
  await run('records', 'readwrite', s => s.put(rec));
  return rec;
}

export const del = id => run('records', 'readwrite', s => s.delete(id));

export async function putMany(recs) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('records', 'readwrite');
    const s = tx.objectStore('records');
    recs.forEach(r => s.put(r));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const allRecords = () => run('records', 'readonly', s => s.getAll());

export const putBlob = (id, blob) => run('blobs', 'readwrite', s => s.put(blob, id));
export const getBlob = id => run('blobs', 'readonly', s => s.get(id));
export const delBlob = id => run('blobs', 'readwrite', s => s.delete(id));
export const blobKeys = () => run('blobs', 'readonly', s => s.getAllKeys());

export async function clearAll() {
  await run('records', 'readwrite', s => s.clear());
  await run('blobs', 'readwrite', s => s.clear());
}

// Shrink an uploaded photo so the browser storage stays light.
export function resizeImage(file, max = 1200, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? resolve(b) : reject(new Error('Could not read image'))), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}

const urlCache = new Map();
export async function blobUrl(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const b = await getBlob(id);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urlCache.set(id, u);
  return u;
}
export function forgetBlobUrl(id) {
  if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
}

// Backup: everything as one JSON file, photos included as data URLs.
const toDataUrl = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

export async function exportAll() {
  const records = await allRecords();
  const keys = await blobKeys();
  const blobs = {};
  for (const k of keys) {
    const b = await getBlob(k);
    if (b) blobs[k] = await toDataUrl(b);
  }
  return { app: 'paper-doll-closet', version: 1, exported: new Date().toISOString(), records, blobs };
}

export async function importAll(data) {
  if (!data || data.app !== 'paper-doll-closet' || !Array.isArray(data.records)) throw new Error('This is not a Paper Doll Closet backup file.');
  await clearAll();
  urlCache.forEach(u => URL.revokeObjectURL(u));
  urlCache.clear();
  await putMany(data.records);
  for (const [k, dataUrl] of Object.entries(data.blobs || {})) {
    const blob = await (await fetch(dataUrl)).blob();
    await putBlob(k, blob);
  }
}
