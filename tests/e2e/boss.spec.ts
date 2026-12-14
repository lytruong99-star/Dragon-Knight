/**
 * E2E trận boss Orc Đại Tướng qua giao diện thật, từ bản lưu nhập bằng JSON (tests/e2e/fixtures/pre-boss.json,
 * sinh bởi scripts/make-e2e-fixture.ts bằng chính logic trò chơi — không chỉnh tay chỉ số).
 * Kiểm thêm: nhập JSON ở màn hình tiêu đề, theo dõi nhiệm vụ tự tìm đường tới boss, thắng boss,
 * về thành, trả nhiệm vụ, mở khóa Long Ấn đầu tiên. Chromium + SwiftShader, KHÔNG phải Safari iPad.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { S, SHOTS, closePanels, closeResult, finishBattle, followTracker, openMenu, screen, talk, vis, waitWorld } from './game';

test('boss Bình Nguyên Orc: nhập bản lưu → tự tìm đường → đánh boss → về thành → Long Ấn', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForSelector('.title-screen');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập bản lưu (JSON)', exact: true }).click();
  await (await chooser).setFiles(path.resolve('tests/e2e/fixtures/pre-boss.json'));
  await expect(page.locator('.slot-card').first()).toContainText('Kael');
  await page.locator('.slot-card').first().getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await waitWorld(page);
  expect(await S(page, (s) => [s.save.world.zoneId, s.save.player.level >= 11])).toEqual(['binh_nguyen_orc', true]);
  // Tốc độ ×4 (nếu quái đã chạm vào người chơi thì finishBattle sẽ đặt lại trên HUD trận)
  if ((await screen(page)) === 'world') {
    await page.locator('.hud-tr-btns .ico-btn').last().click({ timeout: 5000 }).catch(() => {});
    await page.locator('.settings .seg button', { hasText: '×4' }).click({ timeout: 5000 }).catch(() => {});
    await closePanels(page);
  }

  // Tự tìm đường tới boss; nếu quái dọc đường chạm vào thì đánh xong rồi đi tiếp
  let bossStarted = false;
  for (let i = 0; i < 8 && !bossStarted; i++) {
    if ((await screen(page)) !== 'battle') {
      await followTracker(page);
      // Tới nơi → callback tương tác mở trận sau một nhịp; chờ ngắn trước khi kiểm tra
      await page.waitForFunction(() => (window as any).__session.ui.screen === 'battle', null, { timeout: 8000, polling: 200 }).catch(() => {});
    }
    if ((await screen(page)) === 'battle' || (await vis(page, '.bhud'))) {
      await page.waitForSelector('.bhud', { timeout: 120_000 });
      const kind = await S(page, (s) => s.ui.battle?.ctx.kind);
      if (kind === 'boss') { bossStarted = true; break; }
      await finishBattle(page, { watchMs: 500 });
      await closeResult(page);
    }
  }
  expect(bossStarted).toBe(true);
  const win = await finishBattle(page, {
    skip: false,
    onWatch: async () => {
      await page.waitForTimeout(5000);
      await page.screenshot({ path: SHOTS + '10-boss-fight.png' });
    },
  });
  await page.screenshot({ path: SHOTS + '11-boss-result.png' });
  expect(win).toBe(true);
  // Hồi quy: nhật ký trận vẫn tự cuộn xuống cuối sau khi chạm giới hạn 80 dòng
  const blog = await page.evaluate(() => { const el = document.querySelector('.blog'); return el ? { lines: el.children.length, gap: el.scrollHeight - el.scrollTop - el.clientHeight } : null; });
  expect(blog).not.toBeNull();
  expect(blog!.lines).toBe(80);
  expect(blog!.gap).toBeLessThan(40);
  await closeResult(page);
  expect(await S(page, (s) => s.save.stats.kills['orc_warlord'])).toBe(1);

  // Về thành bằng nút HUD → trả nhiệm vụ cho Aldric → Long Ấn Lửa mở khóa
  await page.locator('.act-btn[title="Về thành"]').click();
  await waitWorld(page, 180_000, 'thanh_gio_bac');
  expect(await S(page, (s) => s.world.zone.id)).toBe('thanh_gio_bac');
  await followTracker(page);
  await page.waitForSelector('.dialog');
  expect(await talk(page)).toBe('turnin');
  expect(await S(page, (s) => s.save.emblems.unlocked)).toContain('emblem_fire');
  await openMenu(page, 'Long Ấn');
  const card = page.locator('.emblem-card', { hasText: 'Long Ấn Hỏa' });
  // Phần thưởng nhiệm vụ tự kích hoạt Long Ấn đầu tiên → thử tắt rồi bật lại qua UI
  if (await card.getByRole('button', { name: 'Tắt', exact: true }).isVisible()) {
    await card.getByRole('button', { name: 'Tắt', exact: true }).click();
    expect(await S(page, (s) => s.save.emblems.active)).toBe(null);
  }
  await card.getByRole('button', { name: 'Kích hoạt', exact: true }).click();
  expect(await S(page, (s) => s.save.emblems.active)).toBe('emblem_fire');
  await page.screenshot({ path: SHOTS + '12-emblem.png' });
  expect(errors).toEqual([]);
});
