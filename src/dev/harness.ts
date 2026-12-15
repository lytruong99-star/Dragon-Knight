import { DB } from '../data';
import { Engine, WebGLUnavailableError } from '../rendering/engine';
import { WorldView } from '../rendering/world-view';

function renderHarnessWebglError(root: HTMLElement, err: unknown) {
  const detail = err instanceof WebGLUnavailableError ? err.detail : err instanceof Error ? err.message : String(err);
  const msg = err instanceof WebGLUnavailableError ? err.message : 'Thiết bị hoặc trình duyệt hiện không bật WebGL để hiển thị đồ họa 3D.';
  root.innerHTML = `<div class="webgl-fallback" role="alert"><div class="webgl-card ornate"><div class="webgl-badge">WebGL</div><h1 class="logo">Tàn Lửa Long Vực</h1><h2>Không thể khởi tạo đồ họa 3D (WebGL)</h2><p class="webgl-msg"></p><p class="webgl-detail small muted"></p><div class="row gap center webgl-actions"><button class="btn btn-primary" onclick="location.reload()">Tải lại trang</button></div></div></div>`;
  root.querySelector('.webgl-msg')!.textContent = msg;
  root.querySelector('.webgl-detail')!.textContent = detail ? `Chi tiết kỹ thuật: ${detail}` : '';
}

/** Khung kiểm thử nhanh một khu vực: /?harness=world&zone=thanh_gio_bac */
export async function runWorldHarness(root: HTMLElement, zoneId: string) {
  root.innerHTML = '<div class="stage"><canvas></canvas></div><div id="hx" style="position:fixed;left:8px;bottom:8px;color:#fff;font:12px monospace;z-index:9"></div>';
  const stage = root.querySelector('.stage') as HTMLElement;
  const canvas = root.querySelector('canvas')!;
  let engine: Engine;
  try {
    engine = new Engine(canvas);
  } catch (e) {
    renderHarnessWebglError(root, e);
    return;
  }
  const zone = DB.zones.get(zoneId);
  const view = new WorldView(stage, canvas, zone, {
    onNpc: (id) => console.log('npc', id), onMonster: (g) => console.log('monster', g), onBoss: () => console.log('boss'), onGate: (g) => console.log('gate', g),
    onLoadProgress: (p, l) => ((root.querySelector('#hx') as HTMLElement).textContent = `${Math.round(p * 100)}% ${l}`),
  });
  engine.setView(view);
  engine.start();
  const cls = new URLSearchParams(location.search).get('class') ?? 'warrior';
  const c = DB.classes.get(cls as 'warrior');
  await view.load({ modelId: c.models.male, classId: c.id, loadout: c.loadout, capeColor: c.color, armorColor: '#ffffff', costume: new URLSearchParams(location.search).get('costume') ?? undefined }, zone.spawn, 'high');
  (window as unknown as Record<string, unknown>).__view = view;
  (window as unknown as Record<string, unknown>).__engine = engine;
  setInterval(() => ((root.querySelector('#hx') as HTMLElement).textContent = JSON.stringify(engine.stats)), 1000);
}

/** /?harness=battle&boss=1 — trận đấu mẫu để kiểm tra dựng hình. */
export async function runBattleHarness(root: HTMLElement) {
  const [{ Battle }, { buildBattleSetup, bossGroup, rollEncounterGroup }, { newGame }, { createPet }, { Rng }, { BattleView }, { autoArrange, setFormation }, { tankScore }, { heroAppearance }] = await Promise.all([
    import('../combat/engine'), import('../combat/builder'), import('../persistence/save'), import('../pets/pets'), import('../core/rng'), import('../rendering/battle-view'), import('../formation/formation'), import('../combat/builder'), import('../characters/hero'),
  ]);
  const q = new URLSearchParams(location.search);
  const save = newGame({ name: 'Hiệp Sĩ', classId: (q.get('class') ?? 'warrior') as 'warrior', gender: 'male', seed: 5 });
  save.player.level = 13;
  const rng = new Rng(3);
  for (const sp of ['fire_fox', 'snow_yeti', 'slime_moss', 'wolf_wild']) { const p = createPet(sp, rng, 12); save.pets.push(p); }
  setFormation(save, 'iron_wall', autoArrange(save, 'iron_wall', save.pets.map((p) => p.uid), (u) => tankScore(save, u)));
  const zone = DB.zones.get('binh_nguyen_orc');
  const boss = q.get('boss') === '1';
  const ctx = { kind: boss ? 'boss' as const : 'wild' as const, zoneId: zone.id, enemies: boss ? bossGroup(zone) : rollEncounterGroup(zone, 'enc_goblin', rng) };
  const battle = new Battle(buildBattleSetup(save, ctx, 11));
  root.innerHTML = '<div class="stage"><canvas></canvas></div><div id="hx" style="position:fixed;left:8px;bottom:8px;color:#fff;font:12px monospace;z-index:9;max-width:60vw"></div>';
  const stage = root.querySelector('.stage') as HTMLElement;
  const canvas = root.querySelector('canvas')!;
  let engine: Engine;
  try {
    engine = new Engine(canvas);
  } catch (e) {
    renderHarnessWebglError(root, e);
    return;
  }
  const hx = root.querySelector('#hx') as HTMLElement;
  const view = new BattleView(stage, canvas, battle, {
    onLog: (t) => (hx.textContent = t), onBanner: (t) => console.log('banner', t), onUltimate: (n, s) => console.log('ULT', n, s), onEnd: (w) => console.log('END', w),
  }, zone.battleGround);
  const ap = heroAppearance(save);
  await view.load(ap);
  engine.setView(view);
  engine.start();
  view.speed = Number(q.get('speed') ?? 1);
  (window as unknown as Record<string, unknown>).__view = view;
  (window as unknown as Record<string, unknown>).__engine = engine;
}
