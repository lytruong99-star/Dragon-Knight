/**
 * E2E khu 3 Thung Lũng Thánh Quang qua giao diện thật, từ bản lưu nhập bằng JSON (tests/e2e/fixtures/pre-unicorn.json).
 * Bản lưu được sinh bằng chính kịch bản logic tests/integration/thung-lung-thanh-quang.test.ts (WRITE_E2E_FIXTURE=pre-unicorn),
 * không chỉnh tay chỉ số: chiến binh cấp 31 đã chơi Q1→Q17 và đang nhận Q18 "Độc Giác Thú".
 * Kiểm: cảnh thung lũng tải được không lỗi, NPC của khu, tự tìm đường tới boss, thắng boss.
 * Chromium + SwiftShader, KHÔNG phải Safari iPad.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { S, SHOTS, closePanels, closeResult, finishBattle, followTracker, screen, vis, waitWorld } from './game';

test('Thung Lũng Thánh Quang: nhập bản lưu → cảnh thung lũng → tự tìm đường → đánh bại Độc Giác Thú', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForSelector('.title-screen');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Nhập bản lưu (JSON)', exact: true }).click();
  await (await chooser).setFiles(path.resolve('tests/e2e/fixtures/pre-unicorn.json'));
  await expect(page.locator('.slot-card').first()).toContainText('Tester');
  await page.locator('.slot-card').first().getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await waitWorld(page, 180_000, 'thung_lung_thanh_quang');
  expect(await S(page, (s) => [s.world.zone.id, s.save.player.level >= 31])).toEqual(['thung_lung_thanh_quang', true]);
  // Cảnh thung lũng có NPC của khu và các nhóm quái.
  expect(await S(page, (s) => [...s.world.npcs.keys()].sort())).toEqual(['npc_miner', 'npc_paladin']);
  expect(await S(page, (s) => s.world.groups.size)).toBeGreaterThan(0);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: SHOTS + '25-valley-entrance.png' });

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
        onWatch: shotPath ? undefined : async () => { shotPath = true; await page.waitForTimeout(3000); await page.screenshot({ path: SHOTS + '26-valley-battle.png' }); },
      });
      await closeResult(page);
    }
  }
  expect(bossStarted).toBe(true);
  const win = await finishBattle(page, {
    skip: false,
    onWatch: async () => {
      await page.waitForTimeout(6000);
      await page.screenshot({ path: SHOTS + '27-unicorn-fight.png' });
    },
  });
  await page.screenshot({ path: SHOTS + '28-unicorn-result.png' });
  expect(win).toBe(true);
  await closeResult(page);
  expect(await S(page, (s) => s.save.stats.kills['unicorn'])).toBe(1);
  expect(await S(page, (s) => s.save.quests.active.find((q: { id: string }) => q.id === 'q_main_18')?.progress[0])).toBe(1);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: SHOTS + '29-valley-temple.png' });
  expect(errors).toEqual([]);
});
