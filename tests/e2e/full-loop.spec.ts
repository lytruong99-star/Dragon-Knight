/**
 * E2E vòng chơi Vertical Slice qua giao diện thật (Chromium + SwiftShader, KHÔNG phải Safari iPad).
 * Kiểm: tạo nhân vật, di chuyển bàn phím + chạm, xoay camera, nhận nhiệm vụ, chiến đấu, rage/tuyệt kỹ,
 * thắng + phần thưởng, mở Album, thu phục pet, xếp pet vào đội hình, đổi trang bị, nâng kỹ năng, lưu/tải lại.
 */
import { test, expect } from '@playwright/test';
import { S, SHOTS, closePanels, closeResult, engageMonster, finishBattle, followTracker, openMenu, questState, talk, vis, waitWorld } from './game';

test('vòng chơi mới: thành phố → nhiệm vụ → Bình Nguyên Orc → chiến đấu → thu phục pet → đội hình → trang bị → kỹ năng → lưu/tải', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForSelector('.title-screen');

  // 1. Tạo nhân vật
  await page.getByText('Hành Trình Mới').click();
  await page.waitForSelector('.create-screen');
  await page.locator('.class-card', { hasText: 'Chiến Sĩ' }).click();
  await page.locator('.swatches').first().locator('button').nth(1).click();
  await page.locator('.create-right input').fill('Kael');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: SHOTS + '01-character-creation.png' });
  await page.getByText('Bắt đầu hành trình').click();
  await waitWorld(page);
  expect(await S(page, (s) => [s.save.player.name, s.save.player.classId, s.save.world.zoneId])).toEqual(['Kael', 'warrior', 'thanh_gio_bac']);
  expect(await S(page, (s) => s.world.zone.type)).toBe('SAFE');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: SHOTS + '02-city-thanh-gio-bac.png' });

  // 2. Cài đặt: tốc độ ×4, rút ngắn thời gian triệu hồi (chế độ kiểm thử)
  await page.locator('.hud-tr-btns .ico-btn').last().click();
  await page.locator('.settings .seg button', { hasText: '×4' }).click();
  await page.locator('.settings label.check', { hasText: 'Rút ngắn' }).locator('input').check();
  await closePanels(page);
  expect(await S(page, (s) => [s.save.settings.battleSpeed, s.save.settings.devFastTimers])).toEqual([4, true]);

  // 3. Di chuyển bằng bàn phím
  const p0 = await S(page, (s) => s.world.heroPos);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await page.keyboard.up('KeyW');
  const p1 = await S(page, (s) => s.world.heroPos);
  expect(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])).toBeGreaterThan(0.5);
  // Chạm để di chuyển (tap mặt đất)
  await page.touchscreen.tap(560, 520);
  await page.waitForTimeout(2500);
  const p2 = await S(page, (s) => s.world.heroPos);
  expect(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])).toBeGreaterThan(0.5);
  // Joystick ảo
  const joy = await page.locator('.joystick').boundingBox();
  await page.mouse.move(joy!.x + joy!.width / 2, joy!.y + joy!.height / 2);
  await page.mouse.down(); await page.mouse.move(joy!.x + joy!.width / 2 + 40, joy!.y + joy!.height / 2, { steps: 4 });
  await page.waitForTimeout(1000); await page.mouse.up();
  const p3 = await S(page, (s) => s.world.heroPos);
  expect(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])).toBeGreaterThan(0.5);
  // Xoay camera bằng kéo
  const yaw0 = await S(page, (s) => s.world.cameraYaw);
  await page.mouse.move(800, 300); await page.mouse.down(); await page.mouse.move(980, 310, { steps: 8 }); await page.mouse.up();
  const yaw1 = await S(page, (s) => s.world.cameraYaw);
  expect(Math.abs(yaw1 - yaw0)).toBeGreaterThan(0.2);
  await page.locator('.act-btn', { hasText: 'Camera' }).click(); // đặt lại góc

  // 4. Q1: nhận nhiệm vụ từ Aldric (tự tìm đường) → gặp Lyra → trả → nhận pet Cáo Lửa
  await followTracker(page);
  await page.waitForSelector('.dialog');
  await page.screenshot({ path: SHOTS + '03-npc-quest-dialog.png' });
  expect(await talk(page)).toBe('accept');
  expect(await questState(page, 'q_main_01')).toBe('active');
  if (await vis(page, '.dialog')) await page.locator('.dlg-opt.bye').click();
  await followTracker(page);
  await page.waitForSelector('.dialog');
  expect(await talk(page)).toBe('turnin');
  expect(await S(page, (s) => s.save.pets.map((p: any) => p.speciesId))).toEqual(['fire_fox']);

  // 5. Q2: đội hình — kéo pet vào ô trên bàn cờ rồi lưu
  if (!(await vis(page, '.dialog'))) { await followTracker(page); await page.waitForSelector('.dialog'); }
  expect(await talk(page)).toBe('accept');
  if (await vis(page, '.dialog')) await page.locator('.dlg-opt.bye').click();
  await openMenu(page, 'Đội hình');
  const fox = page.locator('.roster-unit', { hasText: 'Cáo Lửa' });
  const cell = page.locator('.cell.ok:not(:has(.unit))').first();
  const a = await fox.boundingBox(), b = await cell.boundingBox();
  await page.mouse.move(a!.x + 30, a!.y + a!.height / 2); await page.mouse.down();
  await page.mouse.move(b!.x + b!.width / 2, b!.y + b!.height / 2, { steps: 12 }); await page.mouse.up();
  await expect(page.locator('.cell .unit')).toHaveCount(2);
  await page.screenshot({ path: SHOTS + '04-formation-editor.png' });
  await page.getByRole('button', { name: 'Lưu đội hình', exact: true }).click();
  expect(await S(page, (s) => s.save.formation.slots.filter(Boolean).length)).toBe(2);
  await closePanels(page);
  await followTracker(page);
  await page.waitForSelector('.dialog');
  expect(await talk(page)).toBe('turnin');

  // 6. Q3: nhận từ Aldric → cổng dịch chuyển → Bình Nguyên Orc → đánh Slime
  if (!(await vis(page, '.dialog'))) { await followTracker(page); await page.waitForSelector('.dialog'); }
  expect(await talk(page)).toBe('accept');
  if (await vis(page, '.dialog')) await page.locator('.dlg-opt.bye').click();
  await followTracker(page, 120_000); // đi tới cổng → chuyển khu
  await waitWorld(page, 180_000, 'binh_nguyen_orc');
  expect(await S(page, (s) => [s.world.zone.id, s.world.zone.type])).toEqual(['binh_nguyen_orc', 'COMBAT']);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: SHOTS + '05-zone-binh-nguyen-orc.png' });

  // Trận đầu: xem đủ lâu để có tuyệt kỹ (rage) rồi chụp
  await engageMonster(page, 'enc_slime');
  let sawUlt = false;
  const win1 = await finishBattle(page, {
    skip: false,
    onWatch: async () => {
      await page.waitForTimeout(2500);
      await page.screenshot({ path: SHOTS + '06-battle.png' });
      // Chờ tuyệt kỹ (rage đầy) hoặc trận kết thúc
      await page.waitForFunction(() => { const s = (window as any).__session; return !s.ui.battle || s.ui.result || s.ui.battle.log.some((l: any) => l.cls === 'ult'); }, null, { timeout: 6 * 60_000, polling: 100 });
      sawUlt = await S(page, (s) => !!s.ui.battle?.log.some((l: any) => l.cls === 'ult'));
      if (sawUlt && (await vis(page, '.ult-splash'))) await page.screenshot({ path: SHOTS + '06b-battle-ultimate.png' });
    },
  });
  expect(win1).toBe(true);
  await page.screenshot({ path: SHOTS + '07-victory-rewards.png' });
  expect(await S(page, (s) => s.ui.result.rewards.exp > 0 && s.ui.result.rewards.gold > 0)).toBe(true);
  await closeResult(page);
  expect(await S(page, (s) => s.save.album['slime_moss'].defeated)).toBeGreaterThan(0);
  console.log('ult-in-first-battle', sawUlt);

  // Các trận còn lại của Q3: bỏ qua hoạt cảnh (kết quả vẫn do engine tính)
  for (let i = 0; i < 6 && (await questState(page, 'q_main_03')) === 'active' && !(await S(page, (s) => s.save.quests.active.find((a: any) => a.id === 'q_main_03') && s.save.quests.active.find((a: any) => a.id === 'q_main_03').progress[1] >= 3)); i++) {
    await engageMonster(page, 'enc_slime');
    expect(await finishBattle(page, { watchMs: 800 })).toBe(true);
    await closeResult(page);
  }
  // Gặp Wren để trả Q3, nhận Q4
  await followTracker(page, 120_000);
  await page.waitForSelector('.dialog');
  expect(await talk(page)).toBe('turnin');
  if (!(await vis(page, '.dialog'))) { await followTracker(page); await page.waitForSelector('.dialog'); }
  expect(await talk(page)).toBe('accept');
  if (await vis(page, '.dialog')) await page.locator('.dlg-opt.bye').click();

  // 7. Đổi trang bị: mặc giáp nhận từ Q3 (nếu tốt hơn thì đã có dấu so sánh)
  await openMenu(page, 'Túi đồ');
  await page.locator('.tabs .tab', { hasText: 'Trang bị' }).click();
  const before = await S(page, (s) => JSON.stringify(s.save.player.equipment));
  const unequipped = page.locator('.grid-items .islot:not(:has(.eqmark))').first();
  await unequipped.click();
  await page.getByRole('button', { name: 'Trang bị', exact: true }).last().click();
  const after = await S(page, (s) => JSON.stringify(s.save.player.equipment));
  expect(after).not.toBe(before);
  await closePanels(page);

  // 8. Q4: đánh Sói → Album → khiêu chiến → triệu hồi → nhận pet
  let guard = 0;
  while (guard++ < 14) {
    const st = await S(page, (s) => {
      const a = s.save.quests.active.find((x: any) => x.id === 'q_main_04');
      const e = s.save.album['wolf_wild'];
      return { kills: a?.progress[0] ?? 0, canCh: !!e && e.defeated > 0, fangs: s.save.inventory.filter((i: any) => i.itemId === 'mat_wolf_fang').reduce((n: number, i: any) => n + i.qty, 0) };
    });
    if (st.kills >= 2 && st.fangs >= 2) break;
    await engageMonster(page, 'enc_wolf');
    expect(await finishBattle(page, { watchMs: 600 })).toBe(true);
    await closeResult(page);
  }
  await openMenu(page, 'Album');
  await page.locator('.album-card', { hasText: 'Sói Hoang' }).click();
  await page.screenshot({ path: SHOTS + '08-album.png' });
  await page.getByRole('button', { name: /Khiêu chiến/ }).click();
  expect(await finishBattle(page, { watchMs: 800 })).toBe(true);
  await closeResult(page);
  expect(await S(page, (s) => s.save.album['wolf_wild'].challengeWon)).toBe(true);
  // Đủ nguyên liệu triệu hồi?
  for (let k = 0; k < 10; k++) {
    const ok = await S(page, (s) => s.save.inventory.filter((i: any) => i.itemId === 'mat_wolf_fang').reduce((n: number, i: any) => n + i.qty, 0));
    await openMenu(page, 'Album');
    await page.locator('.album-card', { hasText: 'Sói Hoang' }).click();
    if (await page.getByRole('button', { name: 'Bắt đầu triệu hồi', exact: true }).isEnabled()) break;
    console.log('cần thêm nanh sói, hiện có', ok);
    await closePanels(page);
    await engageMonster(page, 'enc_wolf');
    await finishBattle(page, { watchMs: 500 });
    await closeResult(page);
  }
  await page.getByRole('button', { name: 'Bắt đầu triệu hồi', exact: true }).click();
  await page.waitForTimeout(3600); // devFastTimers: 3 giây
  await page.getByRole('button', { name: 'Nhận pet!', exact: true }).click();
  expect(await S(page, (s) => s.save.pets.map((p: any) => p.speciesId))).toContain('wolf_wild');
  await page.screenshot({ path: SHOTS + '09-album-pet-claimed.png' });
  await closePanels(page);
  expect(await S(page, (s) => s.save.quests.active.find((a: any) => a.id === 'q_main_04') ? 'active' : 'gone')).toBe('active');

  // 9. Nâng kỹ năng (đã lên cấp ≥2 nên có điểm kỹ năng)
  expect(await S(page, (s) => s.save.player.skillPoints)).toBeGreaterThan(0);
  await openMenu(page, 'Kỹ năng');
  const lv0 = await S(page, (s) => JSON.stringify(s.save.player.skillLevels));
  await page.locator('.skill-card .btn-primary:not([disabled])').first().click();
  expect(await S(page, (s) => JSON.stringify(s.save.player.skillLevels))).not.toBe(lv0);
  await closePanels(page);

  // 10. Lưu → tải lại trang → Tiếp tục → dữ liệu còn nguyên
  const snap = await S(page, (s) => ({ lv: s.save.player.level, gold: s.save.player.gold, pets: s.save.pets.length, zone: s.save.world.zoneId, skills: JSON.stringify(s.save.player.skillLevels) }));
  await page.locator('.hud-tr-btns .ico-btn').last().click();
  await page.getByRole('button', { name: 'Lưu ngay', exact: true }).click();
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForSelector('.title-screen');
  await expect(page.locator('.slot-card').first()).toContainText('Kael');
  await page.locator('.slot-card').first().getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await waitWorld(page);
  const snap2 = await S(page, (s) => ({ lv: s.save.player.level, gold: s.save.player.gold, pets: s.save.pets.length, zone: s.save.world.zoneId, skills: JSON.stringify(s.save.player.skillLevels) }));
  expect(snap2).toEqual(snap);
  expect(errors).toEqual([]);
});
