import type { ZoneInput } from './schema';

/** 7 khu vực: 1 thành phố an toàn (SAFE) + 6 bản đồ chiến đấu (COMBAT). */
export const ZONES: ZoneInput[] = [
  {
    id: 'thanh_gio_bac', name: 'Thành Gió Bắc', type: 'SAFE', levelRange: [1, 60], desc: 'Kinh đô an toàn của hiệp sĩ — không có quái vật, không PK.',
    music: 'city', spawn: [0, 14], unlock: { level: 1 }, implemented: true, encounters: [], bgColor: '#a9d4ff', battleGround: 'arena',
  },
  {
    id: 'binh_nguyen_orc', name: 'Bình Nguyên Orc', type: 'COMBAT', levelRange: [1, 15], desc: 'Đồng cỏ, rừng ngoại ô và doanh trại Orc ở phía đông bắc.',
    music: 'plains', spawn: [0, 70], unlock: { level: 1, quest: 'q_main_03' }, implemented: true, bgColor: '#9fd0ff', battleGround: 'grass',
    encounters: [
      { id: 'enc_slime', species: 'slime_moss', companions: [], level: [1, 3], groupSize: [2, 3], center: [-6, 42], radius: 16, count: 5, respawnSec: 20 },
      { id: 'enc_wolf', species: 'wolf_wild', companions: ['slime_moss'], level: [3, 6], groupSize: [2, 3], center: [-44, 8], radius: 18, count: 4, respawnSec: 25 },
      { id: 'enc_goblin', species: 'goblin_tribal', companions: ['wolf_wild'], level: [5, 9], groupSize: [2, 4], center: [12, -2], radius: 16, count: 4, respawnSec: 25 },
      { id: 'enc_orc', species: 'orc_warrior', companions: ['goblin_tribal'], level: [9, 13], groupSize: [3, 4], center: [36, -30], radius: 14, count: 4, respawnSec: 30 },
    ],
    boss: { species: 'orc_warlord', level: 14, pos: [46, -60], escorts: ['orc_warrior', 'goblin_tribal'], requiresQuest: 'q_main_07', cooldownSec: 45 },
  },
  {
    id: 'rung_hoa_linh', name: 'Rừng Hoa Linh', type: 'COMBAT', levelRange: [16, 25], desc: 'Rừng ma thuật với hồ sen, phế tích cổ và tinh linh bị tha hóa. Hoa Tiên Tử ngự ở khoảng rừng thiêng phía bắc.',
    music: 'forest', spawn: [0, 62], unlock: { level: 16, quest: 'q_main_07' }, implemented: true, bgColor: '#c9f0d0', battleGround: 'forest',
    encounters: [
      { id: 'enc_shroom', species: 'shroom_sprite', companions: [], level: [16, 18], groupSize: [2, 3], center: [-26, 30], radius: 15, count: 5, respawnSec: 25 },
      { id: 'enc_bee', species: 'arcane_bee', companions: ['shroom_sprite'], level: [18, 21], groupSize: [2, 3], center: [30, 14], radius: 15, count: 4, respawnSec: 25 },
      { id: 'enc_maneater', species: 'man_eater', companions: ['arcane_bee'], level: [20, 23], groupSize: [2, 3], center: [-28, -22], radius: 14, count: 4, respawnSec: 30 },
      { id: 'enc_grove', species: 'man_eater', companions: ['shroom_sprite', 'arcane_bee'], level: [22, 24], groupSize: [3, 4], center: [24, -34], radius: 12, count: 3, respawnSec: 35 },
    ],
    boss: { species: 'flower_fairy', level: 25, pos: [0, -62], escorts: ['man_eater', 'arcane_bee'], requiresQuest: 'q_main_13', cooldownSec: 60 },
  },
  {
    id: 'thung_lung_thanh_quang', name: 'Thung Lũng Thánh Quang', type: 'COMBAT', levelRange: [26, 35], desc: 'Thung lũng giữa núi tuyết với Hồ Gương, mỏ pha lê và phế tích đền cổ. Độc Giác Thú canh giữ Đền Thánh Quang ở cuối thung lũng.',
    music: 'valley', spawn: [0, 62], unlock: { level: 26, quest: 'q_main_13' }, implemented: true, bgColor: '#e8f4ff', battleGround: 'crystal',
    encounters: [
      { id: 'enc_sprite', species: 'light_sprite', companions: [], level: [26, 28], groupSize: [2, 3], center: [-20, 40], radius: 14, count: 5, respawnSec: 25 },
      { id: 'enc_wraith', species: 'lake_wraith', companions: ['light_sprite'], level: [27, 30], groupSize: [2, 3], center: [-18, 6], radius: 10, count: 4, respawnSec: 25 },
      { id: 'enc_golem', species: 'crystal_golem', companions: ['lake_wraith'], level: [29, 32], groupSize: [2, 3], center: [30, -20], radius: 13, count: 4, respawnSec: 30 },
      { id: 'enc_temple', species: 'crystal_golem', companions: ['light_sprite', 'lake_wraith'], level: [32, 34], groupSize: [3, 4], center: [-24, -38], radius: 11, count: 3, respawnSec: 35 },
    ],
    boss: { species: 'unicorn', level: 35, pos: [0, -62], escorts: ['crystal_golem', 'light_sprite'], requiresQuest: 'q_main_18', cooldownSec: 60 },
  },
  { id: 'sa_mac_vinh_hang', name: 'Sa Mạc Vĩnh Hằng', type: 'COMBAT', levelRange: [36, 45], desc: 'Sa mạc, kim tự tháp và lăng mộ cổ. (Phase 3)', music: 'desert', spawn: [0, 60], unlock: { level: 36 }, implemented: false, bgColor: '#ffe2a8', battleGround: 'sand', boss: { species: 'mummy_king', level: 45, pos: [0, -60], escorts: [], cooldownSec: 60 } },
  { id: 'den_tho_xa_nu', name: 'Đền Thờ Xà Nữ', type: 'COMBAT', levelRange: [46, 55], desc: 'Đền cổ, đầm lầy, tượng hóa đá và phế tích. (Phase 3)', music: 'temple', spawn: [0, 60], unlock: { level: 46 }, implemented: false, bgColor: '#b9d6c2', battleGround: 'swamp', boss: { species: 'medusa', level: 55, pos: [0, -60], escorts: [], cooldownSec: 60 } },
  { id: 'long_vuc_hac_am', name: 'Long Vực Hắc Ám', type: 'COMBAT', levelRange: [56, 60], desc: 'Núi lửa, đảo bay, dung nham và lâu đài hắc long. (Phase 3)', music: 'volcano', spawn: [0, 60], unlock: { level: 56 }, implemented: false, bgColor: '#5a2a2a', battleGround: 'lava', boss: { species: 'bahamut', level: 60, pos: [0, -60], escorts: [], cooldownSec: 300 } },
];
