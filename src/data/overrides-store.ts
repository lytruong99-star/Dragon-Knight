/** Lưu/tải ghi đè dữ liệu của Game Data Editor (localStorage). Áp dụng khi khởi động. */
import { applyDataOverrides, buildDb, type DataOverrides, type ValidationIssue } from './index';

const KEY = 'tllv.dataOverrides.v1';

export function loadDataOverrides(): DataOverrides {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Kiểm tra trước; chỉ lưu và áp dụng khi không có lỗi (không bao giờ làm hỏng dữ liệu đang chạy). */
export function saveDataOverrides(o: DataOverrides): ValidationIssue[] {
  const test = buildDb(o);
  if (test.issues.length) return test.issues;
  applyDataOverrides(o);
  globalThis.localStorage?.setItem(KEY, JSON.stringify(o));
  return [];
}

export function clearDataOverrides() {
  globalThis.localStorage?.removeItem(KEY);
  applyDataOverrides({});
}

/** Gọi một lần khi khởi động. Nếu ghi đè có lỗi thì bỏ qua toàn bộ (dùng dữ liệu gốc). */
export function applyStoredDataOverrides(): ValidationIssue[] {
  const o = loadDataOverrides();
  if (!Object.keys(o).length) return [];
  const test = buildDb(o);
  if (test.issues.length) {
    console.warn('Ghi đè dữ liệu có lỗi — dùng dữ liệu gốc:', test.issues);
    return test.issues;
  }
  applyDataOverrides(o);
  return [];
}
