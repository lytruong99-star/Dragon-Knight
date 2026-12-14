import { describe, expect, it } from 'vitest';
import { Battle } from '../../src/combat/engine';
import { monsterCombatant } from '../../src/combat/builder';
import type { CombatantInput } from '../../src/combat/types';
import { DB } from '../../src/data';
import { baseCombatStats } from '../../src/core/stats';

function unit(over: Partial<CombatantInput> & { uid: string; side: 'A' | 'B'; slot: number }): CombatantInput {
  return {
    name: over.uid, level: 10, kind: 'monster', modelId: 'x', basicSkill: 'war_basic', skills: [], rageThreshold: 75, passives: [],
    stats: { ...baseCombatStats(), hp: 1000, patk: 50, matk: 50, pdef: 20, mdef: 20, spd: 50 }, ...over,
  };
}

describe('Combat engine', () => {
  it('tất định với cùng seed', () => {
    const mk = () => new Battle({ seed: 7, a: [monsterCombatant('orc_warrior', 8, 'A', 3, 'a1'), monsterCombatant('wolf_wild', 8, 'A', 0, 'a2')], b: [monsterCombatant('goblin_tribal', 8, 'B', 3, 'b1'), monsterCombatant('slime_moss', 8, 'B', 4, 'b2')] });
    const l1 = mk().runToEnd();
    const l2 = mk().runToEnd();
    expect(JSON.stringify(l1)).toEqual(JSON.stringify(l2));
    expect(l1.at(-1)!.t).toBe('end');
  });

  it('thứ tự lượt theo tốc độ', () => {
    const b = new Battle({ seed: 1, a: [unit({ uid: 'slow', side: 'A', slot: 3, stats: { ...baseCombatStats(), hp: 500, patk: 10, spd: 10 } as any })], b: [unit({ uid: 'fast', side: 'B', slot: 3, stats: { ...baseCombatStats(), hp: 500, patk: 10, spd: 200 } as any })] });
    const ev = b.step();
    expect(ev.find((e) => e.t === 'turn')).toMatchObject({ uid: 'fast' });
  });

  it('Rage tăng khi đánh/bị đánh và kích hoạt Ultimate đúng ngưỡng', () => {
    const hero = unit({ uid: 'h', side: 'A', slot: 3, kind: 'hero', basicSkill: 'war_basic', ultimate: { id: 'war_ult', level: 1 }, rageThreshold: 75, stats: { ...baseCombatStats(), hp: 99999, patk: 5, spd: 100, pdef: 999, mdef: 999 } as any });
    const dummy = unit({ uid: 'd', side: 'B', slot: 3, stats: { ...baseCombatStats(), hp: 99999, patk: 5, spd: 1, pdef: 999, mdef: 999 } as any });
    const b = new Battle({ seed: 3, a: [hero], b: [dummy] });
    const log = b.runToEnd();
    const actions = log.filter((e) => e.t === 'action' && e.uid === 'h') as Extract<typeof log[number], { t: 'action' }>[];
    const firstUlt = actions.findIndex((a) => a.skillId === 'war_ult');
    expect(firstUlt).toBeGreaterThan(0);
    // basic +25, bị đánh +10/lượt → cần ≥2 lượt đánh thường trước khi đủ 75
    expect(firstUlt).toBeGreaterThanOrEqual(2);
    const rages = log.filter((e) => e.t === 'rage' && e.uid === 'h') as { rage: number }[];
    expect(Math.max(...rages.map((r) => r.rage))).toBeLessThanOrEqual(200);
  });

  it('mẫu mục tiêu: hàng ngang / hàng dọc / toàn bộ', () => {
    const enemies = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((s) => unit({ uid: 'e' + s, side: 'B', slot: s }));
    const caster = unit({ uid: 'c', side: 'A', slot: 3 });
    const b = new Battle({ seed: 2, a: [caster], b: enemies });
    const c = b.get('c');
    const front = b.get('e3');
    const sk = (id: string) => DB.skills.get(id);
    const ids = (us: { uid: string }[]) => us.map((u) => u.uid).sort();
    expect(ids(b.expand(front, { ...sk('war_basic'), pattern: 'row' }))).toEqual(['e0', 'e3', 'e6']);
    expect(ids(b.expand(front, { ...sk('war_basic'), pattern: 'column' }))).toEqual(['e3', 'e4', 'e5']);
    expect(b.expand(front, { ...sk('war_basic'), pattern: 'all' })).toHaveLength(9);
    expect(ids(b.expand(b.get('e4'), { ...sk('war_basic'), pattern: 'area' }))).toEqual(['e1', 'e3', 'e4', 'e5', 'e7']);
    void c;
  });

  it('đơn vị bị Choáng mất lượt', () => {
    const a = unit({ uid: 'a', side: 'A', slot: 3, stats: { ...baseCombatStats(), hp: 5000, patk: 10, spd: 100 } as any });
    const z = unit({ uid: 'z', side: 'B', slot: 3, stats: { ...baseCombatStats(), hp: 5000, patk: 10, spd: 1 } as any });
    const b = new Battle({ seed: 4, a: [a], b: [z] });
    b.addStatus(b.get('a'), b.get('z'), 'stun', 1);
    const log = b.runToEnd(6);
    expect(log.some((e) => e.t === 'skip' && e.uid === 'z')).toBe(true);
  });

  it('boss Orc Đại Tướng cuồng nộ và gọi viện binh khi mất máu', () => {
    const boss = monsterCombatant('orc_warlord', 14, 'B', 4, 'boss');
    const heavy = unit({ uid: 'h', side: 'A', slot: 3, stats: { ...baseCombatStats(), hp: 99999, patk: 260, spd: 300, pdef: 400, mdef: 400, acc: 200 } as any });
    const b = new Battle({ seed: 9, a: [heavy], b: [boss], summonFactory: (sp, lv, side, slot) => monsterCombatant(sp, lv, side, slot, 'summon_' + slot) });
    const log = b.runToEnd();
    expect(log.some((e) => e.t === 'phase')).toBe(true);
    expect(log.some((e) => e.t === 'summon')).toBe(true);
    expect(b.winner).toBe('A');
  });

  it('trận quá số hiệp tối đa kết thúc hoà', () => {
    const tank = (uid: string, side: 'A' | 'B') => unit({ uid, side, slot: 3, stats: { ...baseCombatStats(), hp: 1e7, patk: 1, pdef: 1e5, spd: 10 } as any });
    const b = new Battle({ seed: 5, a: [tank('a', 'A')], b: [tank('b', 'B')], maxRounds: 5 });
    b.runToEnd();
    expect(b.winner).toBe('draw');
  });
});
