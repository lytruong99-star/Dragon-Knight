// Danh sách nguồn tài nguyên 3D đã kiểm tra giấy phép.
// Đường dẫn `src` tương đối với VENDOR_ROOT (mặc định /home/user) — nơi clone các repo tài nguyên công khai.
// Chạy `node scripts/import-assets.mjs` để chuyển đổi sang GLB tối ưu (meshopt) trong assets/<category>/.

const KAYKIT_ADV = 'kaykit-game-assets/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures';
const KAYKIT_SKEL = '_vendor/KayKit-Character-Pack-Skeletons-1.0/addons/kaykit_character_pack_skeletons';
const KAYKIT_HEX = '_vendor/KayKit-Medieval-Hexagon-Pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf';
const KAYKIT_DUN = '_vendor/KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf';
const MIRROR = '_vendor/a2315758011_game-assets/packs';

export const LICENSES = {
  CC0: { license: 'CC0-1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  CCBY4: { license: 'CC-BY-4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' },
  MIT: { license: 'MIT', licenseUrl: 'https://opensource.org/license/mit' },
};

const kaykitAdv = {
  author: 'Kay Lousberg (KayKit)',
  pack: 'KayKit Adventurers Character Pack 1.0',
  sourceUrl: 'https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0',
  ...LICENSES.CC0,
};
const kaykitSkel = {
  author: 'Kay Lousberg (KayKit)',
  pack: 'KayKit Skeletons Character Pack 1.0',
  sourceUrl: 'https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0',
  ...LICENSES.CC0,
};
const kaykitHex = {
  author: 'Kay Lousberg (KayKit)',
  pack: 'KayKit Medieval Hexagon Pack 1.0',
  sourceUrl: 'https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0',
  ...LICENSES.CC0,
};
const kaykitDun = {
  author: 'Kay Lousberg (KayKit)',
  pack: 'KayKit Dungeon Remastered 1.0',
  sourceUrl: 'https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0',
  ...LICENSES.CC0,
};
const qMonsters = {
  author: 'Quaternius',
  pack: 'Quaternius Ultimate Monsters',
  sourceUrl: 'https://quaternius.com/packs/ultimatemonsters.html',
  mirror: 'https://github.com/a2315758011/game-assets/tree/main/packs/quaternius-ultimate-monsters (Draco GLB từ drcmda/projects)',
  ...LICENSES.CC0,
};
const qMonsters2 = {
  author: 'Quaternius',
  pack: 'Quaternius Monster Pack (Patreon free, 2018–2019)',
  sourceUrl: 'https://github.com/beep2bleep/FreeAssetsByKenneyNLandQuaternius',
  mirror: 'https://github.com/a2315758011/game-assets/tree/main/packs/quaternius-monster-pack-2',
  ...LICENSES.CC0,
};
const qAnimals = {
  author: 'Quaternius',
  pack: 'Quaternius Animal Pack Vol.2 / Animals Pack',
  sourceUrl: 'https://github.com/beep2bleep/FreeAssetsByKenneyNLandQuaternius',
  mirror: 'https://github.com/a2315758011/game-assets/tree/main/packs/quaternius-animal-pets',
  ...LICENSES.CC0,
};
const vinish = {
  author: 'vinish.dev',
  pack: 'Vinish.dev Free Animated Dragons',
  sourceUrl: 'https://vinish.dev/free-3d-models/dragons',
  mirror: 'https://github.com/a2315758011/game-assets/tree/main/packs/vinish-animated-dragons-2026',
  attribution: 'Dragon models by vinish.dev (https://vinish.dev/free-3d-models/dragons), licensed under CC BY 4.0.',
  ...LICENSES.CCBY4,
};

const hexB = (name, id, tags = []) => ({ id, category: 'environments', src: `${KAYKIT_HEX}/buildings/blue/${name}.gltf`, ...kaykitHex, tags: ['building', ...tags] });
const hexR = (name, id, tags = []) => ({ id, category: 'environments', src: `${KAYKIT_HEX}/buildings/red/${name}.gltf`, ...kaykitHex, tags: ['building', 'orc-camp', ...tags] });
const hexN = (name, id, tags = []) => ({ id, category: 'environments', src: `${KAYKIT_HEX}/buildings/neutral/${name}.gltf`, ...kaykitHex, tags: ['building', ...tags] });
const nat = (name, id, tags = []) => ({ id, category: 'environments', src: `${KAYKIT_HEX}/decoration/nature/${name}.gltf`, ...kaykitHex, tags: ['nature', ...tags] });
const prop = (name, id, tags = []) => ({ id, category: 'environments', src: `${KAYKIT_HEX}/decoration/props/${name}.gltf`, ...kaykitHex, tags: ['prop', ...tags] });

export const SOURCES = [
  // ---------- Nhân vật người chơi & NPC ----------
  { id: 'char_knight', category: 'characters', src: `${KAYKIT_ADV}/Characters/gltf/Knight.glb`, ...kaykitAdv, tags: ['warrior', 'male'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  { id: 'char_mage', category: 'characters', src: `${KAYKIT_ADV}/Characters/gltf/Mage.glb`, ...kaykitAdv, tags: ['mage', 'priest'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  { id: 'char_rogue_hooded', category: 'characters', src: `${KAYKIT_ADV}/Characters/gltf/Rogue_Hooded.glb`, ...kaykitAdv, tags: ['ranger', 'male'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  { id: 'char_rogue', category: 'characters', src: `${KAYKIT_ADV}/Characters/gltf/Rogue.glb`, ...kaykitAdv, tags: ['ranger', 'female'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  { id: 'char_barbarian', category: 'npc', src: `${KAYKIT_ADV}/Characters/gltf/Barbarian.glb`, ...kaykitAdv, tags: ['npc', 'blacksmith'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  // Model thử nghiệm T-311 (chưa thay thế char_knight mặc định khi chưa duyệt đồ họa)
  {
    id: 'hero_warrior_m',
    category: 'characters',
    src: 'hero_warrior_m_processed.glb',
    author: 'Dragon Knight project (generated with microsoft/TRELLIS.2-4B via suvadityamuk/trellis2-cuda; processed & rigged in Blender)',
    pack: 'Dragon Knight T-311 HF Asset Factory (Trial)',
    sourceUrl: 'https://huggingface.co/microsoft/TRELLIS.2-4B',
    mirror: 'https://huggingface.co/spaces/suvadityamuk/trellis2-cuda (CUDA C++ port Apache-2.0: https://github.com/suvadityamuk/trellis2-cuda; raw sha256: 6929639fbf8a8dfbe6b5f33076108cedd186223205a9d45292b794a59beed4d4)',
    attribution: 'Generated with microsoft/TRELLIS.2-4B (MIT License, https://huggingface.co/microsoft/TRELLIS.2-4B) via suvadityamuk/trellis2-cuda (Apache-2.0, https://github.com/suvadityamuk/trellis2-cuda); rigged and retargeted from KayKit Rig_Medium (CC0-1.0).',
    ...LICENSES.MIT,
    tags: ['warrior', 'male', 't311', 'trial'],
  },
  // Thư viện animation dùng chung cho mọi nhân vật KayKit (cùng bộ xương Rig_Medium, 95 clip)
  { id: 'anim_kaykit_rig_medium', category: 'animations', src: `${KAYKIT_SKEL}/Characters/gltf/Skeleton_Warrior.glb`, ...kaykitSkel, tags: ['animation-library', 'rig_medium'], stripMeshes: true },
  // ---------- Vũ khí (mô hình rời để làm icon / gắn tay) ----------
  ...['sword_1handed', 'sword_2handed', 'shield_badge', 'shield_round', 'staff', 'wand', 'crossbow_2handed', 'spellbook_open', 'axe_1handed', 'dagger', 'quiver', 'arrow_bundle'].map((n) => ({
    id: `wpn_${n}`, category: 'weapons', src: `${KAYKIT_ADV}/Assets/gltf/${n}.gltf`, ...kaykitAdv, tags: ['weapon', 'icon'],
  })),
  // ---------- Quái vật Bình Nguyên Orc & các map sau ----------
  { id: 'mon_greenblob', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/GreenBlob.glb`, ...qMonsters, tags: ['slime', 'map1'] },
  { id: 'mon_pinkblob', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/PinkBlob.glb`, ...qMonsters, tags: ['slime'] },
  { id: 'mon_wolf', category: 'monsters', src: `${MIRROR}/quaternius-animal-pets/wolf.glb`, ...qAnimals, tags: ['wolf', 'map1', 'mount'] },
  { id: 'mon_tribal', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Tribal.glb`, ...qMonsters, tags: ['goblin', 'map1'] },
  { id: 'mon_orc', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Orc.glb`, ...qMonsters, tags: ['orc', 'map1'] },
  { id: 'boss_orc_skull', category: 'bosses', src: `${MIRROR}/quaternius-ultimate-monsters/models/Orc_Skull.glb`, ...qMonsters, tags: ['boss', 'map1'] },
  { id: 'mon_mushnub', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Mushnub.glb`, ...qMonsters, tags: ['map2'] },
  { id: 'mon_mushnub_evolved', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Mushnub_Evolved.glb`, ...qMonsters, tags: ['map2'] },
  { id: 'mon_mushroomking', category: 'bosses', src: `${MIRROR}/quaternius-ultimate-monsters/models/MushroomKing.glb`, ...qMonsters, tags: ['map2'] },
  { id: 'mon_armabee', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Armabee.glb`, ...qMonsters, tags: ['map2'] },
  { id: 'mon_cactoro', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Cactoro.glb`, ...qMonsters, tags: ['map2', 'map4'] },
  { id: 'mon_hywirl', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Hywirl.glb`, ...qMonsters, tags: ['map3', 'sprite'] },
  { id: 'mon_goleling', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Goleling_Evolved.glb`, ...qMonsters, tags: ['map3'] },
  { id: 'mon_ghost', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Ghost.glb`, ...qMonsters, tags: ['map4', 'demon'] },
  { id: 'mon_demon', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Demon.glb`, ...qMonsters, tags: ['map6', 'demon'] },
  { id: 'mon_bluedemon', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/BlueDemon.glb`, ...qMonsters, tags: ['map5', 'demon'] },
  { id: 'mon_dragon_baby', category: 'monsters', src: `${MIRROR}/quaternius-ultimate-monsters/models/Dragon_Evolved.glb`, ...qMonsters, tags: ['map6', 'dragonkin'] },
  { id: 'mon_snake', category: 'monsters', src: `${MIRROR}/quaternius-monster-pack-2/models/Snake_Angry.glb`, ...qMonsters2, tags: ['map5'] },
  { id: 'mon_spider', category: 'monsters', src: `${MIRROR}/quaternius-monster-pack-2/models/Spider.glb`, ...qMonsters2, tags: ['map4'] },
  { id: 'mon_skeleton_warrior', category: 'monsters', src: `${KAYKIT_SKEL}/Characters/gltf/Skeleton_Warrior.glb`, ...kaykitSkel, tags: ['map4', 'tomb-guard'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  { id: 'mon_skeleton_mage', category: 'bosses', src: `${KAYKIT_SKEL}/Characters/gltf/Skeleton_Mage.glb`, ...kaykitSkel, tags: ['map4'], stripAnimations: true, animLibrary: 'anim_kaykit_rig_medium' },
  // ---------- Pet đặc biệt ----------
  { id: 'pet_red_fox', category: 'pets', src: `${MIRROR}/quaternius-animal-pets/red_fox.glb`, ...qAnimals, tags: ['pet', 'fire-fox'] },
  { id: 'pet_yeti', category: 'pets', src: `${MIRROR}/quaternius-ultimate-monsters/models/Yeti.glb`, ...qMonsters, tags: ['pet', 'tank'] },
  { id: 'pet_cat', category: 'pets', src: `${MIRROR}/quaternius-ultimate-monsters/models/Cat.glb`, ...qMonsters, tags: ['pet'] },
  { id: 'pet_ice_dragon', category: 'pets', src: `${MIRROR}/vinish-animated-dragons-2026/models/ice-dragon.glb`, ...vinish, tags: ['pet', 'dragonkin', 'mount-fly'] },
  { id: 'pet_fire_dragon', category: 'pets', src: `${MIRROR}/vinish-animated-dragons-2026/models/fire-dragon.glb`, ...vinish, tags: ['pet', 'dragonkin', 'mount-fly'] },
  { id: 'boss_shadow_dragon', category: 'bosses', src: `${MIRROR}/vinish-animated-dragons-2026/models/shadow-dragon.glb`, ...vinish, tags: ['boss', 'bahamut', 'map6'] },
  // ---------- Thú cưỡi ----------
  { id: 'mount_horse', category: 'mounts', src: `${MIRROR}/quaternius-animal-pets/horse.glb`, ...qAnimals, tags: ['mount', 'ground'] },
  { id: 'mount_saddled_drake', category: 'mounts', src: `${MIRROR}/vinish-animated-dragons-2026/models/saddled-drake.glb`, ...vinish, tags: ['mount', 'ground'] },
  // ---------- Sinh vật môi trường ----------
  { id: 'amb_eagle', category: 'environments', src: `${MIRROR}/quaternius-animal-pets/eagle.glb`, ...qAnimals, tags: ['ambient', 'bird'] },
  // ---------- Kiến trúc Thành Gió Bắc (xanh lam) ----------
  hexB('building_castle_blue', 'bld_castle', ['city']),
  hexB('building_church_blue', 'bld_church', ['city', 'summon-hall']),
  hexB('building_tavern_blue', 'bld_tavern', ['city']),
  hexB('building_market_blue', 'bld_market', ['city']),
  hexB('building_blacksmith_blue', 'bld_blacksmith', ['city']),
  hexB('building_home_A_blue', 'bld_home_a', ['city']),
  hexB('building_home_B_blue', 'bld_home_b', ['city']),
  hexB('building_windmill_blue', 'bld_windmill', ['city', 'farm']),
  hexB('building_well_blue', 'bld_well', ['city']),
  hexB('building_tower_A_blue', 'bld_tower_a', ['city', 'academy']),
  hexB('building_tower_B_blue', 'bld_tower_b', ['city']),
  hexB('building_barracks_blue', 'bld_barracks', ['city', 'guild']),
  hexB('building_archeryrange_blue', 'bld_archery', ['city', 'arena']),
  hexB('building_watermill_blue', 'bld_watermill', ['city']),
  hexB('building_lumbermill_blue', 'bld_lumbermill', ['city', 'stable']),
  // ---------- Doanh trại Orc (đỏ) ----------
  hexR('building_barracks_red', 'bld_orc_barracks'),
  hexR('building_tower_A_red', 'bld_orc_tower'),
  hexR('building_tower_catapult_red', 'bld_orc_catapult'),
  hexR('building_mine_red', 'bld_orc_mine'),
  hexN('building_destroyed', 'bld_ruin', ['ruin']),
  hexN('building_scaffolding', 'bld_scaffold', []),
  hexN('building_grain', 'bld_grain', ['farm']),
  hexN('building_bridge_A', 'bld_bridge', []),
  hexN('wall_straight', 'wall_straight', ['wall']),
  hexN('wall_straight_gate', 'wall_gate', ['wall']),
  hexN('wall_corner_A_outside', 'wall_corner', ['wall']),
  hexN('fence_wood_straight', 'fence_wood', ['fence']),
  hexN('fence_stone_straight', 'fence_stone', ['fence']),
  // ---------- Thiên nhiên ----------
  nat('tree_single_A', 'tree_a'), nat('tree_single_B', 'tree_b'), nat('trees_A_large', 'trees_a_large'), nat('trees_B_large', 'trees_b_large'),
  nat('trees_A_medium', 'trees_a_medium'), nat('trees_B_small', 'trees_b_small'),
  nat('rock_single_A', 'rock_a'), nat('rock_single_C', 'rock_c'), nat('rock_single_E', 'rock_e'),
  nat('hill_single_A', 'hill_a'), nat('hills_B_trees', 'hills_b_trees'), nat('mountain_A_grass_trees', 'mountain_a'), nat('mountain_C_grass', 'mountain_c'),
  nat('cloud_big', 'cloud_big'), nat('cloud_small', 'cloud_small'), nat('waterlily_A', 'waterlily'), nat('waterplant_B', 'waterplant'),
  // ---------- Đạo cụ ----------
  prop('barrel', 'prop_barrel'), prop('crate_A_big', 'prop_crate'), prop('crate_open', 'prop_crate_open'), prop('sack', 'prop_sack'),
  prop('tent', 'prop_tent', ['orc-camp']), prop('weaponrack', 'prop_weaponrack'), prop('flag_red', 'prop_flag_red', ['orc-camp']),
  prop('flag_blue', 'prop_flag_blue'), prop('target', 'prop_target'), prop('wheelbarrow', 'prop_wheelbarrow'), prop('bucket_water', 'prop_bucket'),
  prop('resource_lumber', 'prop_lumber'), prop('resource_stone', 'prop_stone'),
  { id: 'prop_chest', category: 'environments', src: `${KAYKIT_DUN}/chest.glb`, ...kaykitDun, tags: ['prop', 'icon'] },
  { id: 'prop_chest_gold', category: 'environments', src: `${KAYKIT_DUN}/chest_gold.glb`, ...kaykitDun, tags: ['prop', 'icon'] },
  { id: 'prop_coins', category: 'environments', src: `${KAYKIT_DUN}/coin_stack_large.gltf.glb`, ...kaykitDun, tags: ['prop', 'icon'] },
  { id: 'prop_torch', category: 'environments', src: `${KAYKIT_DUN}/torch_lit.gltf.glb`, ...kaykitDun, tags: ['prop'] },
  { id: 'prop_banner_red', category: 'environments', src: `${KAYKIT_DUN}/banner_patternA_red.gltf.glb`, ...kaykitDun, tags: ['prop', 'orc-camp'] },
  { id: 'prop_banner_blue', category: 'environments', src: `${KAYKIT_DUN}/banner_shield_blue.gltf.glb`, ...kaykitDun, tags: ['prop', 'city'] },
  { id: 'prop_barrel_large', category: 'environments', src: `${KAYKIT_DUN}/barrel_large_decorated.gltf.glb`, ...kaykitDun, tags: ['prop'] },
];
