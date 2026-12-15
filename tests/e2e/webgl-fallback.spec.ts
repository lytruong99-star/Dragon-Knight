import { expect, test } from '@playwright/test';

test('hiển thị màn hình báo lỗi tiếng Việt rõ ràng khi trình duyệt không có WebGL (T-401)', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
      return orig.apply(this, [type, ...args] as Parameters<typeof orig>);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.goto('/');
  const fallback = page.locator('.webgl-fallback');
  await expect(fallback).toBeVisible({ timeout: 20_000 });
  await expect(fallback.locator('h2')).toContainText('WebGL');
  await expect(fallback.getByRole('button', { name: 'Tải lại trang' })).toBeVisible();
  await page.screenshot({ path: 'screenshots/30-webgl-fallback.png' });
  expect(pageErrors).toEqual([]);
});
