/**
 * E2E khu 2 Rừng Hoa Linh qua giao diện thật, từ bản lưu nhập bằng JSON (tests/e2e/fixtures/pre-fairy.json).
 * Bản lưu được sinh bằng chính kịch bản logic tests/integration/rung-hoa-linh.test.ts (WRITE_E2E_FIXTURE=pre-fairy),
 * không chỉnh tay chỉ số: chiến binh cấp 21 đã chơi Q1→Q12 và đang nhận Q13 "Hoa Tiên Tử Tha Hóa".
 * Kiểm: cảnh rừng tải được không lỗi, NPC của khu, tự tìm đường tới boss, thắng boss.
 * Chromium + SwiftShader, KHÔNG phải Safari iPad.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { S, SHOTS, closePanels, closeResult, finishBattle, followTracker, screen, vis, waitWorld } from './game';

test('Rừng Hoa Linh: nhập bản lưu → cảnh rừng → tự tìm đường → đánh bại Hoa Tiên Tử', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForSelector('.title-screen');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập bản lưu (JSON)', exact: true }).click();
  await (await chooser).setFiles(path.resolve('tests/e2e/fixtures/pre-fairy.json'));
  await expect(page.locator('.slot-card').first()).toContainText('Tester');
  await page.locator('.slot-card').first().getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await waitWorld(page, 180_000, 'rung_hoa_linh');
  expect(await S(page, (s) => [s.world.zone.id, s.save.player.level >= 21])).toEqual(['rung_hoa_linh', true]);
  // Cảnh rừng có NPC của khu và các nhóm quái.
  expect(await S(page, (s) => [...s.world.npcs.keys()].sort())).toEqual(['npc_druid', 'npc_ranger']);
  expect(await S(page, (s) => s.world.groups.size)).toBeGreaterThan(0);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: SHOTS + '20-forest-entrance.png' });

  // Tốc độ ×4
  if ((await screen(page)) === 'world') {
    await page.locator('.hud-tr-btns .ico-btn').last().click({ timeout: 5000 }).catch(() => {});
    await page.locator('.settings .seg button', { hasText: '×4' }).click({ timeout: 5000 }).catch(() => {});
    await closePanels(page);
  }

  let bossStarted = false;
  let shotPath = false;
  for (let i = 0; i < 10 && !bossStarted; i++) {
    if ((await screen(page)) !== 'battle') {
      await followTracker(page);
      await page.waitForFunction(() => (window as any).__session.ui.screen === 'battle', null, { timeout: 8000, polling: 200 }).catch(() => {});
    }
    if ((await screen(page)) === 'battle' || (await vis(page, '.bhud'))) {
      await page.waitForSelector('.bhud', { timeout: 120_000 });
      const kind = await S(page, (s) => s.ui.battle?.ctx.kind);
      if (kind === 'boss') { bossStarted = true; break; }
      await finishBattle(page, {
        watchMs: 500,
        onWatch: shotPath ? undefined : async () => { shotPath = true; await page.waitForTimeout(3000); await page.screenshot({ path: SHOTS + '21-forest-battle.png' }); },
      });
      await closeResult(page);
    }
  }
  expect(bossStarted).toBe(true);
  const win = await finishBattle(page, {
    skip: false,
    onWatch: async () => {
      await page.waitForTimeout(6000);
      await page.screenshot({ path: SHOTS + '22-fairy-fight.png' });
    },
  });
  await page.screenshot({ path: SHOTS + '23-fairy-result.png' });
  expect(win).toBe(true);
  await closeResult(page);
  expect(await S(page, (s) => s.save.stats.kills['flower_fairy'])).toBe(1);
  expect(await S(page, (s) => s.save.quests.active.find((q: { id: string }) => q.id === 'q_main_13')?.progress[0])).toBe(1);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: SHOTS + '24-forest-shrine.png' });
  expect(errors).toEqual([]);
});
