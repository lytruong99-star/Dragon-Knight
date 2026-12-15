/**
 * Thích ứng với môi trường chạy. Ngoài trang web thường, game còn có thể chạy trong một khung
 * nhúng sandbox, ví dụ trang artifact trên claude.ai. Ở đó trình duyệt thường cấm tải file xuống
 * và service worker; localStorage/IndexedDB có thể không có hoặc ném lỗi ngay khi truy cập.
 */

/** Trang đang chạy trong iframe (khung nhúng) hay không. */
export function inEmbeddedFrame(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true; // truy cập window.top bị chặn ⇒ chắc chắn là khung nhúng khác nguồn
  }
}

/** localStorage nếu dùng được, ngược lại null (sandbox có thể ném SecurityError khi đọc thuộc tính). */
export function safeLocalStorage(): Storage | null {
  try {
    const ls = globalThis.localStorage;
    return ls ?? null;
  } catch {
    return null;
  }
}

/** IDBFactory nếu có, ngược lại null. */
export function idbFactory(): IDBFactory | null {
  try {
    return typeof indexedDB === 'undefined' ? null : indexedDB;
  } catch {
    return null;
  }
}

/** Namespace "downloads" của trang artifact trên claude.ai (nếu được cấp). */
interface DownloadsNs { save(r: { filename: string; data: string | Blob }): Promise<{ status: string }> }
let downloadsNs: DownloadsNs | null = null;

/**
 * Gọi một lần khi khởi động. Khi chạy như artifact trên claude.ai, trang có `window.claude.use`; xin
 * capability "downloads" để lưu file thật (trình duyệt cấm frame tự tải file). Không có thì bỏ qua.
 */
export function initHostCapabilities(): void {
  try {
    const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
    if (c && typeof c.use === 'function') c.use('downloads').then((d) => { downloadsNs = (d as DownloadsNs | null) ?? null; }, () => {});
  } catch {
    /* không phải môi trường artifact */
  }
}

/**
 * Xuất một đoạn văn bản (JSON) cho người chơi. Trên trang thường thì tải file xuống. Trong khung
 * nhúng, việc tải file bị trình duyệt chặn mà không báo lỗi, nên sao chép vào bộ nhớ tạm thay thế.
 * Phải gọi trực tiếp trong trình xử lý click. Ném lỗi nếu trình duyệt từ chối sao chép.
 */
export async function exportText(filename: string, text: string): Promise<'downloaded' | 'copied' | 'declined'> {
  if (!inEmbeddedFrame()) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return 'downloaded';
  }
  if (downloadsNs) {
    try {
      await downloadsNs.save({ filename, data: text });
      return 'downloaded';
    } catch (e) {
      if ((e as { code?: string })?.code === 'declined') return 'declined';
      // lỗi khác (không khả dụng, giới hạn…) ⇒ thử sao chép bên dưới
    }
  }
  if (!navigator.clipboard?.writeText) throw new Error('Trình duyệt không cho sao chép vào bộ nhớ tạm');
  await navigator.clipboard.writeText(text);
  return 'copied';
}
