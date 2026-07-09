/** Progress photos — stored locally in IndexedDB (too large for localStorage). */

export interface ProgressPhoto {
  id: number;
  ts: number;
  note?: string;
  url: string; // object URL, created on read
}

const DB_NAME = "fettle-photos";
const STORE = "photos";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function addPhoto(file: File, note?: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).add({ ts: Date.now(), note: note ?? "", blob: file });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listPhotos(): Promise<ProgressPhoto[]> {
  const db = await openDb();
  const rows = await new Promise<any[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return rows
    .map((r) => ({
      id: r.id as number,
      ts: r.ts as number,
      note: (r.note as string) || undefined,
      url: URL.createObjectURL(r.blob as Blob),
    }))
    .sort((a, b) => a.ts - b.ts);
}

export async function deletePhoto(id: number): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
