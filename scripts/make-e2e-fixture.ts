/**
 * Sinh bản lưu mẫu cho E2E (tests/e2e/fixtures/pre-boss.json): một chiến binh đã chơi thật qua
 * Q1→Q6 bằng chính logic trò chơi (cùng đường đi với tests/integration/vertical-slice.test.ts),
 * đã nhận Q7 "Orc Đại Tướng" và đang đứng ở Bình Nguyên Orc. Không chỉnh tay chỉ số/cấp độ.
 *
 *   npx vite-node scripts/make-e2e-fixture.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { Rng } from '../src/core/rng';
import { DB } from '../src/data';
import { accept, questState, talkTo, turnIn, onQuestEvent } from '../src/quests/quests';
import { travel, zone, bossReady } from '../src/world/zones';
import { challengeGroup, rollEncounterGroup, tankScore, type BattleContext } from '../src/combat/builder';
import { autoArrange, setFormation } from '../src/formation/formation';
import { canChallenge, claimSummon, startSummon } from '../src/album/album';
import { equipBest, equipItem } from '../src/characters/hero';
import { itemScore } from '../src/equipment/equipment';
import { countItem } from '../src/inventory/inventory';
import { exportJson } from '../src/persistence/save';
import type { SaveData } from '../src/persistence/schema';
import { fight, freshSave } from '../tests/helpers';

const T0 = 1_700_000_000_000;
function must(cond: unknown, msg: string): asserts cond { if (!cond) throw new Error('Fixture: ' + msg); }
function grind(save: SaveData, encId: string, n: number, seedBase: number) {
  const z = zone(save.world.zoneId);
  for (let i = 0; i < n; i++) {
    const rng = new Rng(seedBase + i);
    const ctx: BattleContext = { kind: 'wild', zoneId: z.id, encounterId: encId, enemies: rollEncounterGroup(z, encId, rng) };
    fight(save, ctx, seedBase * 31 + i);
  }
}
function complete(save: SaveData, id: string, rng: Rng) {
  must(questState(save, DB.quests.get(id)) === 'ready', `${id} chưa sẵn sàng`);
  must(typeof turnIn(save, id, rng) !== 'string', `không trả được ${id}`);
  equipBest(save, itemScore);
}
function autoFormation(save: SaveData) {
  const errs = setFormation(save, save.formation.id, autoArrange(save, save.formation.id, save.pets.map((p) => p.uid), (u) => tankScore(save, u)));
  must(errs.length === 0, errs.join(', '));
}

const save = freshSave('warrior', 1234);
save.player.name = 'Kael';
const rng = new Rng(99);
accept(save, 'q_main_01'); talkTo(save, 'npc_summoner'); complete(save, 'q_main_01', rng);
accept(save, 'q_main_02'); autoFormation(save); onQuestEvent(save, { type: 'formation' }); complete(save, 'q_main_02', rng);
accept(save, 'q_main_03'); must(travel(save, 'binh_nguyen_orc') === null, 'travel');
onQuestEvent(save, { type: 'enterZone', target: 'binh_nguyen_orc' });
grind(save, 'enc_slime', 3, 100); complete(save, 'q_main_03', rng);
accept(save, 'q_main_04'); grind(save, 'enc_slime', 4, 150); grind(save, 'enc_wolf', 6, 200);
must(canChallenge(save, 'wolf_wild') === null, 'challenge wolf');
for (let k = 0; k < 3 && !save.album['wolf_wild']?.challengeWon; k++) fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'wolf_wild', enemies: challengeGroup('wolf_wild') }, 777 + k);
const cost = DB.species.get('wolf_wild').summonCost;
let g = 0;
while (countItem(save.inventory, 'mat_wolf_fang') < (cost.items[0]?.qty ?? 0) && g++ < 30) grind(save, 'enc_wolf', 2, 300 + save.stats.battles);
must(save.player.gold >= cost.gold, 'không đủ vàng triệu hồi sói');
must(startSummon(save, 'wolf_wild', T0) === null, 'startSummon');
must(claimSummon(save, 'wolf_wild', rng, T0 + 24 * 3600e3)?.speciesId === 'wolf_wild', 'claim wolf');
complete(save, 'q_main_04', rng);
// Thu phục thêm Slime Rêu (hồi máu) như người chơi bình thường
for (let k = 0; k < 3 && !save.album['slime_moss']?.challengeWon && canChallenge(save, 'slime_moss') === null; k++) fight(save, { kind: 'challenge', zoneId: 'thanh_gio_bac', speciesId: 'slime_moss', enemies: challengeGroup('slime_moss') }, 880 + k);
g = 0; while (countItem(save.inventory, 'mat_slime_gel') < (DB.species.get('slime_moss').summonCost.items[0]?.qty ?? 0) && g++ < 30) grind(save, 'enc_slime', 2, 900 + save.stats.battles);
if (startSummon(save, 'slime_moss', T0) === null) claimSummon(save, 'slime_moss', rng, T0 + 24 * 3600e3);
autoFormation(save);
g = 0; while (save.player.level < 4 && g++ < 40) grind(save, 'enc_wolf', 2, 380 + save.stats.battles);
accept(save, 'q_main_05');
g = 0; while (questState(save, DB.quests.get('q_main_05')) !== 'ready' && g++ < 60) grind(save, save.player.level < 5 ? 'enc_wolf' : 'enc_goblin', 2, 400 + save.stats.battles);
complete(save, 'q_main_05', rng);
g = 0; while (save.player.level < 8 && g++ < 80) grind(save, 'enc_goblin', 2, 560 + save.stats.battles);
accept(save, 'q_main_06');
g = 0; while (questState(save, DB.quests.get('q_main_06')) !== 'ready' && g++ < 100) grind(save, save.player.level < 9 ? 'enc_goblin' : 'enc_orc', 2, 600 + save.stats.battles);
complete(save, 'q_main_06', rng);
autoFormation(save);
const w2 = save.inventory.find((i) => DB.items.get(i.itemId).slot === 'weapon' && DB.items.get(i.itemId).levelReq > 1);
if (w2) equipItem(save, w2.uid);
g = 0; while (save.player.level < 12 && g++ < 120) grind(save, 'enc_orc', 2, 900 + save.stats.battles);
must(accept(save, 'q_main_07') === null, 'accept q7');
must(bossReady(save, 'binh_nguyen_orc', Date.now()) === null, 'boss ready');
save.trackedQuest = 'q_main_07';
// Mốc thời gian thật để đồng hồ triệu hồi/huấn luyện không lệch khi nạp trong trình duyệt
save.createdAt = save.savedAt = Date.now();
const out = path.resolve('tests/e2e/fixtures/pre-boss.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, exportJson(save));
console.log(`Đã ghi ${out}: cấp ${save.player.level}, ${save.stats.battles} trận, pet ${save.pets.map((p) => p.speciesId + '@' + p.level).join(', ')}, vàng ${save.player.gold}`);
