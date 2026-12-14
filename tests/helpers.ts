import { Rng } from '../src/core/rng';
import { Battle } from '../src/combat/engine';
import { buildBattleSetup, type BattleContext } from '../src/combat/builder';
import { newGame } from '../src/persistence/save';
import type { SaveData } from '../src/persistence/schema';
import { applyBattleResult } from '../src/game/rewards';

export function freshSave(classId: SaveData['player']['classId'] = 'warrior', seed = 42) {
  return newGame({ name: 'Tester', classId, gender: 'male', seed, now: 1_700_000_000_000 });
}

export function fight(save: SaveData, ctx: BattleContext, seed: number) {
  const b = new Battle(buildBattleSetup(save, ctx, seed));
  b.runToEnd();
  const r = applyBattleResult(save, b, ctx, new Rng(seed + 1), 1_700_000_000_000);
  return { battle: b, rewards: r };
}
