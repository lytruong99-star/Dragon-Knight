/**
 * Điều chỉnh asset do Developer Asset Manager tạo ra — lưu cục bộ (localStorage + IndexedDB cho file GLB tải lên).
 * Renderer đọc các giá trị này khi dựng model; combat engine không bị ảnh hưởng.
 */
import { idbFactory, safeLocalStorage } from '../platform/env';

export interface AssetOverride {
  /** Hệ số nhân chiều cao chuẩn. */
  scale?: number;
  rotY?: number;
  offsetY?: number;
  /** Thay file model: 'idb:<key>' (GLB người dùng tải lên) hoặc đường dẫn tương đối trong assets/. */
  replace?: string;
  /** Đổi tên clip: vai trò → tên clip trong file (vd. attack → 'Punch'). */
  clipMap?: Record<string, string>;
}

const KEY = 'tllv.assetOverrides.v1';
type Listener = () => void;
const listeners = new Set<Listener>();

function read(): Record<string, AssetOverride> {
  try {
    return JSON.parse(safeLocalStorage()?.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

let cache = read();

export function getOverride(id: string): AssetOverride {
  return cache[id] ?? {};
}

export function allOverrides() {
  return { ...cache };
}

export function setOverride(id: string, o: AssetOverride | null) {
  if (o === null) delete cache[id];
  else cache[id] = o;
  safeLocalStorage()?.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function replaceAllOverrides(all: Record<string, AssetOverride>) {
  cache = { ...all };
  safeLocalStorage()?.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export function onOverridesChange(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// ---------------- Lưu file GLB tải lên trong IndexedDB
const DB_NAME = 'tllv-assets';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const f = idbFactory();
    if (!f) return rej(new Error('IndexedDB không dùng được trong môi trường này'));
    const r = f.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function putUpload(key: string, blob: Blob) {
  const db = await idb();
  await new Promise<void>((res, rej) => {
    const t = db.transaction('files', 'readwrite');
    t.objectStore('files').put(blob, key);
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
  });
}

export async function getUpload(key: string): Promise<Blob | undefined> {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', 'readonly');
    const r = t.objectStore('files').get(key);
    r.onsuccess = () => res(r.result as Blob | undefined);
    r.onerror = () => rej(r.error);
  });
}

export async function listUploads(): Promise<string[]> {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', 'readonly');
    const r = t.objectStore('files').getAllKeys();
    r.onsuccess = () => res(r.result.map(String));
    r.onerror = () => rej(r.error);
  });
}
