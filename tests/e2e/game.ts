/* Trình điều khiển E2E dùng chung: thao tác qua UI thật; chỉ ĐỌC trạng thái qua window.__session để kiểm chứng. */
import { expect, type Page } from '@playwright/test';

export const SHOTS = 'screenshots/';

export async function S<T>(page: Page, fn: (s: any) => T): Promise<T> {
  return page.evaluate(`(${fn.toString()})(window.__session)`) as Promise<T>;
}

export async function vis(page: Page, sel: string) {
  return page.locator(sel).first().isVisible().catch(() => false);
}

export async function screen(page: Page): Promise<string> {
  return S(page, (s) => s.ui.screen);
}

export async function waitWorld(page: Page, timeout = 180_000, zoneId?: string) {
  await page.waitForFunction((z) => {
    const s = (window as any).__session;
    return s?.ui.screen === 'world' && !s.ui.loading && s.world?.loaded && (!z || s.world.zone.id === z);
  }, zoneId, { timeout, polling: 250 });
  await page.waitForSelector('.hud', { timeout });
}

const panelOpen = (page: Page) => S(page, (s) => s.ui.panel != null);

export async function closePanels(page: Page) {
  // Bảng có thể tự đóng giữa chừng (vd. quái chạm vào người chơi → vào trận) — khi đó bỏ qua.
  // Dưới SwiftShader, click đôi khi đã được xử lý nhưng Playwright vẫn báo quá giờ, nên kiểm
  // bằng trạng thái thật; nếu bảng vẫn mở thì dùng phím Esc (HUD hỗ trợ Esc để đóng bảng).
  // Esc bị HUD bỏ qua khi focus nằm trong <input> (vd. checkbox vừa tick) → bỏ focus trước khi nhấn.
  for (let i = 0; i < 4 && (await panelOpen(page)); i++) {
    if (i % 2 === 0) await page.locator('.panel-wrap .btn-close').last().click({ timeout: 15_000 }).catch(() => {});
    else {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      if (await panelOpen(page)) await page.keyboard.press('Escape');
    }
    await page.waitForFunction(() => (window as any).__session.ui.panel == null, null, { timeout: 10_000, polling: 200 }).catch(() => {});
  }
  expect(await panelOpen(page)).toBe(false);
}

/** Mở bảng bằng thanh menu dưới cùng (chữ trên nút). */
export async function openMenu(page: Page, label: string) {
  await closePanels(page);
  await page.locator('.hud-menu button', { hasText: label }).click();
  await page.waitForSelector('.panel', { timeout: 15_000 });
}

/** Chờ trận kết thúc; `skip` bấm nút "Bỏ qua" sau `watchMs`. Trả về true nếu thắng. */
export async function finishBattle(page: Page, opts: { skip?: boolean; watchMs?: number; onWatch?: () => Promise<void> } = {}) {
  await page.waitForFunction(() => (window as any).__session.ui.screen === 'battle', null, { timeout: 60_000 });
  await page.waitForSelector('.bhud', { timeout: 120_000 });
  // Bảo đảm tốc độ ×4 bằng nút trên HUD trận (phòng khi chưa kịp đặt trong Cài đặt)
  for (let i = 0; i < 3 && (await S(page, (s) => s.save.settings.battleSpeed)) !== 4; i++) {
    await page.locator('.ctrl-btn[title^="Tốc độ"]').click({ timeout: 3000 }).catch(() => {});
  }
  if (opts.watchMs) await page.waitForTimeout(opts.watchMs);
  if (opts.onWatch) await opts.onWatch();
  if (opts.skip !== false) {
    const skip = page.locator('.ctrl-btn', { hasText: 'Bỏ qua' });
    if (await skip.isVisible().catch(() => false)) await skip.click();
  }
  await page.waitForSelector('.result-wrap', { timeout: 10 * 60_000 });
  const win = await vis(page, '.result-wrap.win');
  return win;
}

export async function closeResult(page: Page) {
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await waitWorld(page);
}

/** Tương tác hội thoại NPC: trả nhiệm vụ sẵn sàng → nhận nhiệm vụ mới → tạm biệt. */
export async function talk(page: Page): Promise<'turnin' | 'accept' | 'bye'> {
  const ready = page.locator('.dlg-opt.q-ready');
  if (await ready.count()) {
    await ready.first().click();
    const b = page.getByRole('button', { name: 'Trả nhiệm vụ', exact: true });
    if (await b.count()) {
      await b.click();
      await page.waitForSelector('.quest-done', { timeout: 10_000 });
      await page.getByRole('button', { name: 'Nhận thưởng', exact: true }).click();
      return 'turnin';
    }
    await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  }
  const avail = page.locator('.dlg-opt.q-available:not(:has(em))');
  if (await avail.count()) {
    await avail.first().click();
    await page.getByRole('button', { name: 'Nhận nhiệm vụ', exact: true }).click();
    return 'accept';
  }
  await page.locator('.dlg-opt.bye').click();
  return 'bye';
}

/**
 * Bấm mục nhiệm vụ đầu tiên trên HUD (tự tìm đường) và chờ tới khi có hội thoại/trận/đổi khu.
 * Dưới SwiftShader khung hình rất thấp nên nhân vật đi chậm; vì vậy chỉ báo lỗi khi nhân vật
 * ĐỨNG YÊN quá `stallMs` (kẹt thật), còn tổng thời gian được phép tới `maxMs`.
 */
export async function followTracker(page: Page, stallMs = 45_000, maxMs = 8 * 60_000) {
  await closePanels(page);
  await page.locator('.hq-item').first().click();
  await page.waitForTimeout(600);
  const start = Date.now();
  let last = '', lastMove = Date.now();
  for (;;) {
    const st = await S(page, (s) => {
      const w = s.world, p = w?.player?.position;
      const done = !!s.ui.dialog || s.ui.screen === 'battle' || !!s.ui.loading || (w && !w.path?.length);
      return { done, pos: p ? `${p.x.toFixed(1)},${p.z.toFixed(1)}` : '' };
    });
    if (st.done) return;
    if (st.pos !== last) { last = st.pos; lastMove = Date.now(); }
    if (Date.now() - lastMove > stallMs) throw new Error(`followTracker: nhân vật đứng yên tại ${last} quá ${stallMs} ms`);
    if (Date.now() - start > maxMs) throw new Error(`followTracker: quá ${maxMs} ms vẫn chưa tới nơi (vị trí ${last})`);
    await page.waitForTimeout(500);
  }
}

export async function questState(page: Page, id: string): Promise<string> {
  return S(page, new Function('s', `const a = s.save.quests; if (a.completed.includes('${id}')) return 'done'; return a.active.find((x) => x.id === '${id}') ? 'active' : 'none';`) as any);
}

/** Toạ độ màn hình của một nhóm quái (chiếu từ 3D), null nếu ngoài màn hình. */
export async function monsterScreenPos(page: Page, encounterId: string) {
  return page.evaluate((enc) => {
    const s = (window as any).__session, w = s.world;
    const hero = w.player.position;
    let best: any = null, bd = 1e9;
    for (const g of w.groups.values()) {
      if (!g.actor || g.encounterId !== enc) continue;
      const d = g.actor.root.position.distanceTo(hero);
      if (d < bd) { bd = d; best = g; }
    }
    if (!best) return null;
    const p = best.actor.root.position.clone();
    p.y += 0.6;
    const v = p.project(w.camera);
    const W = innerWidth, H = innerHeight;
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
    return { x, y, dist: bd, world: [best.actor.root.position.x, best.actor.root.position.z], onScreen: v.z < 1 && x > 200 && x < W - 200 && y > 160 && y < H - 160 };
  }, encounterId);
}

/** Đi tới quái gần nhất của encounter rồi CHẠM vào nó trên màn hình (như người chơi) để vào trận. */
export async function engageMonster(page: Page, encounterId: string) {
  for (let tries = 0; tries < 40; tries++) {
    if ((await screen(page)) === 'battle') return;
    const m = await monsterScreenPos(page, encounterId);
    if (!m) { await page.waitForTimeout(1500); continue; }
    if (m.onScreen && m.dist < 22) {
      await page.touchscreen.tap(m.x, m.y);
      await page.waitForTimeout(2500);
    } else {
      // Chạm xuống mặt đất về phía quái (tap-to-move) — dùng goTo như khi chạm đất
      await page.evaluate(([x, z]) => (window as any).__session.world.goTo(x, z), m.world);
      await page.waitForTimeout(2500);
    }
  }
  expect(await screen(page)).toBe('battle');
}
