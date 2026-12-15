import { describe, expect, it } from 'vitest';
import { DB, DB_ISSUES, buildDb } from '../../src/data';
import { readFileSync } from 'node:fs';

describe('Dữ liệu game', () => {
  it('toàn bộ dataset hợp lệ schema + tham chiếu chéo', () => {
    expect(DB_ISSUES).toEqual([]);
  });
  it('đúng 7 khu vực: 1 SAFE + 6 COMBAT', () => {
    const z = DB.zones.all();
    expect(z).toHaveLength(7);
    expect(z.filter((x) => x.type === 'SAFE').map((x) => x.id)).toEqual(['thanh_gio_bac']);
    expect(z.filter((x) => x.type === 'COMBAT')).toHaveLength(6);
    expect(DB.zones.get('thanh_gio_bac').encounters).toHaveLength(0);
    expect(DB.zones.get('thanh_gio_bac').boss).toBeUndefined();
  });
  it('4 nghề, 5 đội hình, 5 Long Ấn', () => {
    expect(DB.classes.all().map((c) => c.id).sort()).toEqual(['mage', 'priest', 'ranger', 'warrior']);
    expect(DB.formations.all()).toHaveLength(5);
    expect(DB.emblems.all()).toHaveLength(5);
  });
  it('mọi modelId tham chiếu asset có trong manifest', () => {
    const manifest = JSON.parse(readFileSync('assets/manifest.json', 'utf8'));
    const ids = new Set(manifest.assets.map((a: { id: string }) => a.id));
    const used = [...DB.species.all().map((s) => s.modelId), ...DB.npcs.all().map((n) => n.modelId), ...DB.classes.all().flatMap((c) => [c.models.male, c.models.female]), ...DB.mounts.all().filter((m) => m.available).map((m) => m.modelId)];
    const missing = [...new Set(used)].filter((id) => !ids.has(id));
    expect(missing).toEqual([]);
  });
  it('override hỏng bị phát hiện, không làm vỡ DB', () => {
    const { issues } = buildDb({ skills: { war_basic: { id: 'war_basic', name: 1 } as unknown as Record<string, unknown> } });
    expect(issues.length).toBeGreaterThan(0);
  });
  it('mọi icon svg: của vật phẩm đều được định nghĩa trong icons.tsx và 4 nguyên liệu Rừng Hoa Linh có icon riêng', () => {
    const src = readFileSync('src/ui/icons.tsx', 'utf8');
    const defined = new Set<string>();
    for (const m of src.matchAll(/^\s{2}([a-z0-9_]+):\s*(?:\{|\[)/gm)) defined.add(m[1]);
    const missing = DB.items
      .all()
      .filter((it) => it.icon.startsWith('svg:'))
      .map((it) => it.icon.slice(4))
      .filter((name) => !defined.has(name));
    expect(missing).toEqual([]);
    const forestIcons = ['mat_spore_dust', 'mat_bee_stinger', 'mat_thorn_vine', 'mat_fairy_petal'].map((id) => DB.items.get(id).icon);
    expect(forestIcons).toEqual(['svg:spore_dust', 'svg:bee_stinger', 'svg:thorn_vine', 'svg:fairy_petal']);
  });
});
