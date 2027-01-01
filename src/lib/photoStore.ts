import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

const DB_NAME = 'quotapulse_media_v1';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

const memoryCache = new Map<string, string>();
let dbPromise: Promise<IDBDatabase> | null = null;

function openMediaDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open photo DB'));
  });
  return dbPromise;
}

export async function savePhoto(photoId: string, dataUrl: string): Promise<void> {
  memoryCache.set(photoId, dataUrl);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Keep in memory cache as fallback if IndexedDB is blocked
  }
}

export async function getPhoto(photoId: string): Promise<string | null> {
  const cached = memoryCache.get(photoId);
  if (cached) return cached;
  try {
    const db = await openMediaDb();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(photoId);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    if (result) {
      memoryCache.set(photoId, result);
    }
    return result;
  } catch {
    return null;
  }
}

export async function deletePhoto(photoId: string): Promise<void> {
  memoryCache.delete(photoId);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup failure
  }
}

export async function deletePhotos(photoIds: string[]): Promise<void> {
  const unique = photoIds.filter(Boolean);
  if (unique.length === 0) return;
  for (const id of unique) memoryCache.delete(id);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of unique) store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup failure
  }
}

export async function clearAllPhotos(): Promise<void> {
  memoryCache.clear();
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(
  source: File | string,
  maxDimension: number = 960,
  quality: number = 0.72
): Promise<string> {
  const rawUrl = typeof source === 'string' ? source : await readFileAsDataUrl(source);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) {
        resolve(rawUrl);
        return;
      }
      const scale = Math.min(1, maxDimension / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawUrl);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function isNativeCameraAvailable(): boolean {
  return Capacitor.isNativePlatform();
}

export async function captureNativePhoto(
  mode: 'camera' | 'gallery'
): Promise<string | null> {
  try {
    const photo = await Camera.getPhoto({
      quality: 75,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      width: 1080,
      correctOrientation: true,
    });
    if (!photo.dataUrl) return null;
    return await compressImageToDataUrl(photo.dataUrl, 960, 0.74);
  } catch (err) {
    // User cancelled camera/picker -> return null silently
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('cancel')) return null;
    throw err;
  }
}
