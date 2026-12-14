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
  // Tốc độ ×4
  await page.locator('.hud-tr-btns .ico-btn').last().click();
  await page.locator('.settings .seg button', { hasText: '×4' }).click();
  await closePanels(page);

  // Tự tìm đường tới boss; nếu quái dọc đường chạm vào thì đánh xong rồi đi tiếp
  let bossStarted = false;
  for (let i = 0; i < 8 && !bossStarted; i++) {
    if ((await screen(page)) !== 'battle') await followTracker(page, 150_000);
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
  await closeResult(page);
  expect(await S(page, (s) => s.save.stats.kills['orc_warlord'])).toBe(1);

  // Về thành bằng nút HUD → trả nhiệm vụ cho Aldric → Long Ấn Lửa mở khóa
  await page.locator('.act-btn[title="Về thành"]').click();
  await waitWorld(page, 180_000, 'thanh_gio_bac');
  expect(await S(page, (s) => s.world.zone.id)).toBe('thanh_gio_bac');
  await followTracker(page, 120_000);
  await page.waitForSelector('.dialog');
  expect(await talk(page)).toBe('turnin');
  expect(await S(page, (s) => s.save.emblems.unlocked)).toContain('emblem_fire');
  await openMenu(page, 'Long Ấn');
  await page.locator('.emblem-card', { hasText: 'Long Ấn Hỏa' }).getByRole('button', { name: 'Kích hoạt', exact: true }).click();
  expect(await S(page, (s) => s.save.emblems.active)).toBe('emblem_fire');
  await page.screenshot({ path: SHOTS + '12-emblem.png' });
  expect(errors).toEqual([]);
});
