import { inEmbeddedFrame } from './env';

/**
 * Đăng ký service worker (chỉ bản build production) và tải sẵn tài nguyên cho chơi offline.
 * Ở chế độ dev không đăng ký để tránh bộ nhớ đệm che mất thay đổi mã.
 */
export function registerServiceWorker(): void {
  if (!offlineSupported()) return;
  window.addEventListener('load', () => {
    try {
      navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[pwa] không đăng ký được service worker', e));
    } catch (e) {
      console.warn('[pwa] service worker bị chặn trong môi trường này', e);
    }
  });
}

/** Chỉ bản build production, ngoài khung nhúng (sandbox cấm service worker), và trình duyệt cho phép. */
export function offlineSupported(): boolean {
  if (!import.meta.env.PROD || inEmbeddedFrame()) return false;
  try {
    return 'serviceWorker' in navigator && !!navigator.serviceWorker && 'caches' in window;
  } catch {
    return false;
  }
}

export interface PrecacheProgress { done: number; failed: number; total: number; finished: boolean }

/** Gửi danh sách file trong assets/manifest.json cho service worker tải về bộ nhớ đệm. */
export async function precacheAllAssets(onProgress: (p: PrecacheProgress) => void): Promise<PrecacheProgress> {
  if (!offlineSupported()) throw new Error('Tính năng này chỉ có ở bản build (PWA), không có ở chế độ dev.');
  const reg = await navigator.serviceWorker.ready;
  const sw = reg.active;
  if (!sw) throw new Error('Service worker chưa sẵn sàng, hãy tải lại trang.');
  const base = new URL('./', location.href);
  const manifest = await (await fetch(new URL('assets/manifest.json', base))).json() as { assets: { file: string }[] };
  const urls = [new URL('assets/manifest.json', base).href, ...new Set(manifest.assets.map((a) => new URL(a.file, base).href))];
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = (ev) => {
      const d = ev.data as { type: string; done: number; failed: number; total: number };
      const p = { done: d.done, failed: d.failed, total: d.total, finished: d.type === 'done' };
      onProgress(p);
      if (p.finished) resolve(p);
    };
    sw.postMessage({ type: 'precache', urls }, [ch.port2]);
  });
}
