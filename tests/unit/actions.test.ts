import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { DB } from '../../src/data';
import * as A from '../../src/game/actions';
import { ARENA_DAILY_REWARDS, arenaOpponents, arenaReward, arenaState } from '../../src/game/arena';
import { classBaseStats, heroStats } from '../../src/characters/hero';
import { petStats, speciesStats, createPet } from '../../src/pets/pets';
import { countItem } from '../../src/inventory/inventory';
import { freshSave } from '../helpers';

const rng = () => new Rng(7);
const uidOf = (save: ReturnType<typeof freshSave>, itemId: string) => save.inventory.find((i) => i.itemId === itemId)!.uid;

describe('Chỉ số mặc định không bị cộng dồn', () => {
  it('chỉ số % của nhân vật lấy đúng giá trị dữ liệu nghề (không nhân đôi)', () => {
    for (const cls of DB.classes.all()) {
      const s = classBaseStats(cls, 1);
      expect(s.acc).toBe(cls.baseStats.acc);
      expect(s.crit).toBe(cls.baseStats.crit);
      expect(s.critDmg).toBe(cls.baseStats.critDmg);
      expect(s.dodge).toBe(cls.baseStats.dodge);
    }
    const save = freshSave('priest');
    expect(heroStats(save).total.acc).toBeLessThanOrEqual(100);
  });
  it('quái hoang dã và pet dùng chỉ số % của loài', () => {
    const sp = DB.species.get('wolf_wild');
    expect(speciesStats(sp, 5).critDmg).toBe(sp.baseStats.critDmg);
    const pet = createPet('wolf_wild', new Rng(3), 5);
    expect(petStats(pet).acc).toBe(sp.baseStats.acc ?? 95);
  });
});

describe('Cửa hàng', () => {
  it('mua trừ vàng, bán thu 30% giá, từ chối khi thiếu vàng/cấp', () => {
    const save = freshSave();
    save.player.gold = 1000;
    expect(A.buy(save, 'con_exp_book', 2, rng())).toBeNull();
    expect(save.player.gold).toBe(1000 - 2 * DB.items.get('con_exp_book').price);
    expect(countItem(save.inventory, 'con_exp_book')).toBeGreaterThanOrEqual(2);
    expect(A.buy(save, 'gem_ruby', 1, rng())).toMatch(/Cần cấp/);
    expect(A.buy(save, 'eq_weapon_w_9', 1, rng())).toMatch(/không bán/);
    save.player.gold = 0;
    expect(A.buy(save, 'con_exp_book', 1, rng())).toMatch(/Không đủ vàng/);
    const g = save.player.gold;
    expect(A.sell(save, uidOf(save, 'con_exp_book'), 1)).toBeNull();
    expect(save.player.gold).toBe(g + A.sellPrice(DB.items.get('con_exp_book')));
  });
  it('không bán đồ đang mặc', () => {
    const save = freshSave();
    const weaponUid = save.player.equipment.weapon!;
    expect(A.sell(save, weaponUid, 1)).toMatch(/trang bị/);
  });
});

describe('Dùng vật phẩm', () => {
  it('sách kinh nghiệm cộng EXP và tiêu hao 1', () => {
    const save = freshSave();
    save.player.gold = 500;
    A.buy(save, 'con_exp_book', 1, rng());
    const n = countItem(save.inventory, 'con_exp_book');
    const r = A.consumeItem(save, uidOf(save, 'con_exp_book'), {}, Date.now());
    expect(typeof r).toBe('object');
    expect(save.player.level > 1 || save.player.exp > 0).toBe(true);
    expect(countItem(save.inventory, 'con_exp_book')).toBe(n - 1);
  });
  it('thịt cho pet cần chọn pet', () => {
    const save = freshSave();
    save.player.gold = 500;
    A.buy(save, 'con_pet_meat', 1, rng());
    expect(A.consumeItem(save, uidOf(save, 'con_pet_meat'), {}, Date.now())).toMatch(/chọn pet/);
  });
});

describe('Lò rèn', () => {
  it('cường hóa tiêu vàng + đá; thất bại không mất cấp', () => {
    const save = freshSave();
    save.player.gold = 5000;
    A.buy(save, 'mat_enhance_stone', 20, rng());
    const uid = save.player.equipment.weapon!;
    const inst = save.inventory.find((i) => i.uid === uid)!;
    let last = inst.enhance;
    const r = new Rng(11);
    for (let i = 0; i < 5; i++) {
      const res = A.enhance(save, uid, r);
      if (typeof res === 'string') break;
      expect(inst.enhance).toBeGreaterThanOrEqual(last);
      last = inst.enhance;
    }
    expect(save.stats.enhances).toBeGreaterThan(0);
    expect(save.player.gold).toBeLessThan(5000);
  });
  it('phù phép cần cuộn + vàng', () => {
    const save = freshSave();
    const uid = save.player.equipment.weapon!;
    save.player.gold = 1000;
    expect(A.enchant(save, uid, rng())).toMatch(/Cần 1/);
  });
});

describe('Kho đồ', () => {
  it('gửi và rút giữ nguyên vật phẩm; không gửi đồ đang mặc', () => {
    const save = freshSave();
    save.player.gold = 500;
    A.buy(save, 'mat_enhance_stone', 5, rng());
    const uid = uidOf(save, 'mat_enhance_stone');
    const total = countItem(save.inventory, 'mat_enhance_stone');
    expect(A.deposit(save, uid, 2)).toBeNull();
    expect(countItem(save.inventory, 'mat_enhance_stone')).toBe(total - 2);
    expect(countItem(save.storage, 'mat_enhance_stone')).toBe(2);
    expect(A.withdraw(save, save.storage[0].uid)).toBeNull();
    expect(countItem(save.inventory, 'mat_enhance_stone')).toBe(total);
    expect(A.deposit(save, save.player.equipment.weapon!)).toMatch(/trang bị/);
  });
});

describe('Thú cưỡi, pet, nông trại', () => {
  it('mua ngựa cần cấp 5 và đủ vàng', () => {
    const save = freshSave();
    save.player.gold = 1000;
    expect(A.buyMount(save, 'mount_horse')).toMatch(/Cần cấp/);
    save.player.level = 5;
    expect(A.buyMount(save, 'mount_horse')).toBeNull();
    expect(save.mounts.owned).toContain('mount_horse');
    expect(save.mounts.active).toBe('mount_horse');
  });
  it('huấn luyện: tối đa 2 pet, không cho pet trong đội hình, nhận EXP khi xong', () => {
    const save = freshSave();
    save.player.gold = 10_000;
    save.player.level = 10;
    save.settings.devFastTimers = true;
    const r = new Rng(5);
    const pets = [createPet('wolf_wild', r, 1), createPet('slime_moss', r, 1), createPet('fire_fox', r, 1)];
    save.pets.push(...pets);
    const t0 = 1_000_000;
    expect(A.startTraining(save, pets[0].uid, 'short', t0)).toBeNull();
    expect(A.startTraining(save, pets[1].uid, 'short', t0)).toBeNull();
    expect(A.startTraining(save, pets[2].uid, 'short', t0)).toMatch(/2 chuồng/);
    expect(A.claimTraining(save, pets[0].uid, t0 + 1000)).toBe('Chưa xong');
    const res = A.claimTraining(save, pets[0].uid, t0 + 3000);
    expect(typeof res).toBe('object');
    expect(pets[0].level).toBeGreaterThan(1);
    save.formation.slots[0] = pets[2].uid;
    expect(A.startTraining(save, pets[2].uid, 'long', t0)).toMatch(/đội hình/);
  });
  it('phong ấn pet dư thành Ấn Thú theo chủng tộc', () => {
    const save = freshSave();
    save.player.gold = 1000;
    const r = new Rng(4);
    const a = createPet('fire_fox', r, 1), b = createPet('wolf_wild', r, 3);
    save.pets.push(a, b);
    expect(A.sealPet(save, a.uid, r)).toMatchObject({}); // ok
    expect(save.pets.find((p) => p.uid === a.uid)).toBeUndefined();
    const race = DB.species.get('fire_fox').race;
    expect(countItem(save.inventory, A.SEAL_SIGIL_BY_RACE[race])).toBe(1);
    expect(save.player.gold).toBe(1000 - A.sealCost(1));
    expect(A.sealPet(save, b.uid, r)).toMatch(/ít nhất 1/);
  });
  it('không phóng thích pet cuối cùng hoặc pet trong đội hình', () => {
    const save = freshSave();
    const p = createPet('wolf_wild', new Rng(1), 1);
    save.pets.push(p);
    expect(A.releasePet(save, p.uid)).toMatch(/ít nhất 1/);
  });
});

describe('Đấu Trường luyện tập (AI)', () => {
  it('thưởng có giới hạn mỗi ngày, thua chỉ trừ điểm hạng', () => {
    const save = freshSave();
    save.player.level = 10;
    const g0 = save.player.gold;
    const r = arenaReward(save, 1, true);
    expect(r.gold).toBe(100);
    expect(save.player.gold).toBe(g0 + 100);
    expect(arenaReward(save, 0, false)).toMatchObject({ gold: 0, rating: -8 });
    for (let i = 1; i < ARENA_DAILY_REWARDS; i++) arenaReward(save, 0, true);
    expect(arenaState(save).wins).toBe(ARENA_DAILY_REWARDS);
    expect(arenaReward(save, 2, true).capped).toBe(true);
  });
  it('đối thủ là quái thường (không boss) từ khu đã mở, đúng số lượng', () => {
    const save = freshSave();
    const opp = arenaOpponents(save, 2, new Rng(2));
    expect(opp).toHaveLength(5);
    for (const o of opp) expect(DB.species.get(o.speciesId).isBoss).toBeFalsy();
  });
});
